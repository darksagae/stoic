import { cp, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const source = resolve("node_modules/pdfjs-dist");
const target = resolve("public/vendor/pdf");
await mkdir(target, { recursive: true });
for (const item of [
  "build/pdf.worker.min.mjs",
  "cmaps",
  "standard_fonts",
  "wasm",
])
  await cp(
    resolve(source, item),
    resolve(
      target,
      item === "build/pdf.worker.min.mjs" ? "pdf.worker.min.mjs" : item,
    ),
    { recursive: true },
  );
console.log("Local PDF reader worker, fonts and decoders prepared.");
