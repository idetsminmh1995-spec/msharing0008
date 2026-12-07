import { copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../dist/browser/notation-engine.js", import.meta.url));
const target = fileURLToPath(new URL("../../../Web/Web/notation-engine-public.js", import.meta.url));

await copyFile(source, target);
console.log("Synchronized the standalone Notation Engine browser bundle to Website/Web/Web/notation-engine-public.js");
