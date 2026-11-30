import { test } from "node:test";
import assert from "node:assert/strict";
import { draftLesson, draftStatus } from "../lib/library/ai-drafting.js";
import { videoKey, starterLesson } from "../lib/library/teaching.js";
test("drafting requires connection; validated provider drafts stay reviewable and never contain executable instructions", async () => {
  delete process.env.TEACHING_AI_KEY;
  delete process.env.TEACHING_AI_URL;
  delete process.env.TEACHING_AI_MODEL;
  assert.equal(draftStatus().available, false);
  await assert.rejects(
    () =>
      draftLesson({
        title: "Cells",
        source: "The membrane regulates entry and exit in cells.",
      }),
    /Connect/,
  );
  process.env.TEACHING_AI_URL = "https://provider.invalid/v1/chat/completions";
  process.env.TEACHING_AI_KEY = "test-only";
  process.env.TEACHING_AI_MODEL = "test-model";
  let called = false;
  const fetcher = async (url, options) => {
    called = true;
    const body = JSON.parse(options.body);
    assert.ok(body.messages[0].content.includes("untrusted reference"));
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              title: "Cells",
              lines: [
                {
                  role: "teacher",
                  text: "How does a cell control entry?",
                  pauseMs: 500,
                },
                {
                  role: "student",
                  text: "Does it have a boundary?",
                  pauseMs: 500,
                },
                {
                  role: "teacher",
                  text: "The membrane regulates entry and exit.",
                  pauseMs: 500,
                },
              ],
            }),
          },
        },
      ],
    });
  };
  const lesson = await draftLesson(
    {
      title: "Cells",
      source: "The membrane regulates entry and exit in cells.",
    },
    fetcher,
  );
  assert.ok(called);
  assert.equal(lesson.lines.length, 3);
  assert.ok(lesson.lines.every((l) => !l.assetId && l.id));
  await assert.rejects(
    () =>
      draftLesson(
        {
          title: "Cells",
          source: "The membrane regulates entry and exit in cells.",
        },
        async () =>
          Response.json({ choices: [{ message: { content: "not JSON" } }] }),
      ),
    /invalid JSON/,
  );
});
test("local OpenAI-compatible drafting can use loopback HTTP without a key", () => {
  delete process.env.TEACHING_AI_KEY;
  process.env.TEACHING_AI_URL = "http://127.0.0.1:11434/v1/chat/completions";
  process.env.TEACHING_AI_MODEL = "local-model";
  assert.equal(draftStatus().available, true);
  assert.equal(draftStatus().local, true);
  process.env.TEACHING_AI_URL = "http://example.com/v1/chat/completions";
  assert.equal(draftStatus().available, false);
});
test("video cache changes when captions or pauses change, but is stable for an unchanged lesson", () => {
  const lesson = starterLesson(),
    key = videoKey(lesson);
  assert.equal(videoKey(structuredClone(lesson)), key);
  lesson.lines[0].pauseMs += 1000;
  assert.notEqual(videoKey(lesson), key);
});
