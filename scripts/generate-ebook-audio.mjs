import { readFile, writeFile, access } from "node:fs/promises";
import { resolve } from "node:path";
// Dry run is the default. --generate explicitly makes one billable ElevenLabs request.
const args = process.argv.slice(2);
const get = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args[i + 1];
};
const input = get("--input");
if (!input)
  throw new Error(
    "Use --input SCRIPT.txt; add --generate only after reviewing the script and budget.",
  );
const text = (await readFile(resolve(input), "utf8")).trim(),
  words = text.split(/\s+/).length,
  limit = Number(get("--max-characters") || 2500);
console.log(
  JSON.stringify(
    {
      characters: text.length,
      words,
      estimatedMinutes: Number((words / 140).toFixed(2)),
      requestMode: args.includes("--generate")
        ? "billable generation"
        : "dry run; no API request",
    },
    null,
    2,
  ),
);
if (!args.includes("--generate")) process.exit(0);
if (!Number.isInteger(limit) || limit < 1 || text.length > limit)
  throw new Error(
    "Script exceeds the approved character cap. Review it or explicitly raise --max-characters.",
  );
if (!process.env.ELEVENLABS_API_KEY || !process.env.ELEVENLABS_VOICE_ID)
  throw new Error(
    "Configure ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID securely first.",
  );
if (!/^[A-Za-z0-9_-]{10,100}$/.test(process.env.ELEVENLABS_VOICE_ID))
  throw new Error("Invalid voice ID.");
const output = resolve(get("--output") || "narration.mp3");
try {
  await access(output);
  throw new Error(
    "Output already exists. Choose a new file before making a billable request.",
  );
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const response = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`,
  {
    method: "POST",
    headers: {
      "xi-api-key": process.env.ELEVENLABS_API_KEY,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2",
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
    signal: AbortSignal.timeout(120000),
  },
);
if (!response.ok)
  throw new Error(
    `ElevenLabs request failed (${response.status}). No automatic paid retry was attempted.`,
  );
if (!response.headers.get("content-type")?.includes("audio"))
  throw new Error("Provider did not return audio.");
await writeFile(output, Buffer.from(await response.arrayBuffer()), {
  flag: "wx",
});
console.log("Audio saved: " + output);
