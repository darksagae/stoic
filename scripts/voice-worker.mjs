// Run beside the local admin. One job at a time; Vercel never runs inference.
import { cloudEbooksConfigured } from "../lib/library/ebook-cloud.js";
import { all, put, libraryRoot } from "../lib/library/store.js";
import { uploadEbookFile } from "../lib/library/ebook-service.js";
import { mkdtemp, writeFile, readFile, rm, open } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
if (process.env.VERCEL || cloudEbooksConfigured())
  throw Error(
    "This worker supports the local admin database. Use audio import for a cloud-hosted admin.",
  );
let stopping = false;
process.on("SIGINT", () => {
  stopping = true;
});
process.on("SIGTERM", () => {
  stopping = true;
});
const python =
  process.env.STOIC_KOKORO_PYTHON ||
  join(process.cwd(), ".local/voice-envs/kokoro/bin/python");
const run = (args) =>
  new Promise((resolve, reject) => {
    const p = spawn(python, args, {
      stdio: "inherit",
      env: { ...process.env, OMP_NUM_THREADS: "4" },
    });
    p.on("error", reject);
    p.on("close", (c) =>
      c === 0
        ? resolve()
        : reject(Error("Voice generation failed; check the worker terminal.")),
    );
  });
const lockPath = join(
  tmpdir(),
  "stoic-voice-worker-" + Buffer.from(process.cwd()).toString("hex") + ".lock",
);
let lock;
try {
  lock = await open(lockPath, "wx");
} catch {
  const prior = Number(await readFile(lockPath, "utf8").catch(() => ""));
  let stale = false;
  if (prior > 0) {
    try {
      process.kill(prior, 0);
    } catch (e) {
      if (e.code === "ESRCH") stale = true;
    }
  }
  if (!stale)
    throw Error(
      "A worker lock exists. Stop the other worker; after a crash remove " +
        lockPath,
    );
  await rm(lockPath, { force: true });
  lock = await open(lockPath, "wx");
}
await lock.writeFile(String(process.pid));
try {
  for (const job of all("voice_jobs").filter((j) => j.state === "running"))
    put("voice_jobs", {
      ...job,
      state: "failed",
      error: "Worker interrupted. Queue this line again.",
    });
  console.log("CPU voice worker ready. Keep this terminal running.");
  do {
    for (const job of all("voice_jobs")
      .filter((j) => j.state === "queued")
      .reverse()) {
      if (stopping) break;
      const dir = await mkdtemp(join(tmpdir(), "stoic-voice-"));
      put("voice_jobs", { ...job, state: "running" });
      try {
        if (job.type === "video") {
          const scenes = job.lesson.lines.map((l) => ({
            name: job.lesson.cast[l.role].name,
            text: l.text,
            pauseMs: l.pauseMs,
            audio: join(libraryRoot(), "media", l.assetId),
          }));
          await writeFile(
            join(dir, "video.json"),
            JSON.stringify({ title: job.lesson.title, scenes }),
          );
          await run([
            "scripts/render-teaching-video.py",
            "--input",
            join(dir, "video.json"),
            "--output",
            join(dir, "lesson.mp4"),
          ]);
          const bytes = await readFile(join(dir, "lesson.mp4"));
          const { file } = await uploadEbookFile(
            job.bookId,
            new File([bytes], "lesson.mp4", { type: "video/mp4" }),
            "video",
          );
          put("voice_jobs", { ...job, state: "complete", assetId: file.id });
          continue;
        }
        await writeFile(join(dir, "script.txt"), job.text);
        await run([
          "voice/make_audio.py",
          "--text-file",
          join(dir, "script.txt"),
          "--voice",
          job.voice,
          "--speed",
          String(job.speed),
          "--output",
          join(dir, "speech.wav"),
        ]);
        const bytes = await readFile(join(dir, "speech.wav"));
        const { file } = await uploadEbookFile(
          job.bookId,
          new File([bytes], "teaching.wav", { type: "audio/wav" }),
          "audio",
        );
        put("voice_jobs", { ...job, state: "complete", assetId: file.id });
      } catch (e) {
        put("voice_jobs", { ...job, state: "failed", error: e.message });
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    }
    if (process.argv.includes("--once")) break;
    await new Promise((r) => setTimeout(r, 1500));
  } while (!stopping);
} finally {
  await lock.close();
  await rm(lockPath, { force: true });
}
