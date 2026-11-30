import { z } from "zod";
export const VOICES = [
  "af_alloy",
  "af_aoede",
  "af_bella",
  "af_heart",
  "af_jessica",
  "af_kore",
  "af_nicole",
  "af_nova",
  "af_river",
  "af_sarah",
  "af_sky",
  "am_adam",
  "am_echo",
  "am_eric",
  "am_fenrir",
  "am_liam",
  "am_michael",
  "am_onyx",
  "am_puck",
  "am_santa",
  "bf_alice",
  "bf_emma",
  "bf_isabella",
  "bf_lily",
  "bm_daniel",
  "bm_fable",
  "bm_george",
  "bm_lewis",
];
export const ROLES = ["teacher", "student", "host"];
export const CAST = {
  teacher: { name: "Teacher", voice: "af_heart", speed: 0.98 },
  student: { name: "Curious learner", voice: "am_puck", speed: 1.03 },
  host: { name: "Quiz host", voice: "bf_emma", speed: 1.04 },
};
const checkSchema = z
  .object({
    question: z.string().trim().min(1).max(400),
    options: z.array(z.string().trim().min(1).max(180)).min(2).max(4),
    answer: z.number().int().min(0).max(3),
    feedback: z.string().trim().min(1).max(500),
  })
  .superRefine((v, c) => {
    if (v.answer >= v.options.length)
      c.addIssue({
        code: "custom",
        message: "Select an available correct answer.",
      });
  });
const character = z.object({
  name: z.string().trim().min(1).max(60),
  voice: z.enum(VOICES),
  speed: z.number().min(0.7).max(1.3),
});
export const castSchema = z.object({
  teacher: character,
  student: character,
  host: character,
});
export const teachingSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    cast: castSchema,
    lines: z
      .array(
        z.object({
          id: z.string().uuid(),
          role: z.enum(ROLES),
          text: z.string().trim().min(1).max(1000),
          check: checkSchema.optional(),
          pauseMs: z.number().int().min(0).max(10000),
          assetId: z.string().uuid().or(z.literal("")).default(""),
          audioKey: z.string().max(2200).default(""),
        }),
      )
      .min(1)
      .max(60),
  })
  .superRefine((v, c) => {
    if (new Set(v.lines.map((l) => l.id)).size !== v.lines.length)
      c.addIssue({
        code: "custom",
        message: "Dialogue line IDs must be unique.",
      });
  });
export function lineKey(line, cast) {
  const c = cast[line.role];
  return JSON.stringify([line.text.trim(), c.voice, c.speed]);
}
export function readyLine(line, cast) {
  return !!line.assetId && line.audioKey === lineKey(line, cast);
}
export function teachingAssets(config) {
  return config.overlays.flatMap((o) =>
    o.kind === "teaching"
      ? (o.teaching?.lines || []).map((l) => l.assetId).filter(Boolean)
      : [],
  );
}
export function validateTeaching(config, media, publish) {
  for (const o of config.overlays.filter((o) => o.kind === "teaching"))
    for (const line of o.teaching.lines) {
      if (
        line.assetId &&
        !media.some((a) => a.id === line.assetId && a.kind === "audio")
      )
        throw Error("Teaching lesson references missing audio.");
      if (publish && !readyLine(line, o.teaching.cast))
        throw Error(
          "Generate or import current audio for every teaching line before publishing.",
        );
    }
}
export function starterLesson() {
  return {
    title: "Meet the cell team",
    cast: structuredClone(CAST),
    lines: [
      [
        "teacher",
        "Imagine your school gate let absolutely anything inside. What could go wrong?",
      ],
      [
        "student",
        "Even animals could walk into class! How does a cell control that?",
      ],
      [
        "teacher",
        "Exactly. The cell membrane regulates what enters and leaves. It is selectively permeable.",
      ],
      [
        "host",
        "Your turn. Which structure controls entry and exit? Pause and choose.",
      ],
      ["teacher", "The cell membrane! Explain its job in your own words."],
    ].map(([role, text]) => ({
      id: crypto.randomUUID(),
      role,
      text,
      pauseMs: role === "host" ? 3000 : 600,
      assetId: "",
      audioKey: "",
      ...(role === "host"
        ? {
            check: {
              question:
                "Which structure regulates what enters and leaves the cell?",
              options: ["Cell membrane", "Nucleus"],
              answer: 0,
              feedback:
                "The cell membrane regulates entry and exit. The nucleus contains genetic instructions.",
            },
          }
        : {}),
    })),
  };
}

export function videoKey(lesson) {
  return (
    "video:" +
    JSON.stringify([
      lesson.title,
      lesson.lines.map((l) => [
        l.assetId,
        lineKey(l, lesson.cast),
        lesson.cast[l.role].name,
        l.pauseMs,
      ]),
    ])
  );
}
