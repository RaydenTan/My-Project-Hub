import {
    cpSync,
    existsSync,
    mkdirSync,
    readdirSync,
    rmSync,
    copyFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const output = resolve(root, "dist");

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const file of ["index.html", "styles.css", "app.js"]) {
    copyFileSync(resolve(root, file), resolve(output, file));
}
for (const file of readdirSync(root, { withFileTypes: true })) {
    if (
        file.isFile() &&
        /\.(?:png|jpe?g|gif|webp|svg|ico)$/i.test(file.name)
    ) {
        copyFileSync(resolve(root, file.name), resolve(output, file.name));
    }
}
const publicAssets = resolve(root, "public");
if (existsSync(publicAssets)) cpSync(publicAssets, resolve(output, "public"), { recursive: true });
const imageAssets = resolve(root, "image");
if (existsSync(imageAssets)) cpSync(imageAssets, resolve(output, "image"), { recursive: true });
console.log("Static site copied to dist/");
