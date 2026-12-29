// Regenerate the mizanpos app icons (src-tauri/icons + assets/brand PNGs) from
// assets/brand/mizanpos-mark.svg. Run after `pnpm install` (uses @resvg/resvg-js,
// already a devDependency):  node assets/brand/gen-mizanpos-icons.mjs
// The release workflow runs this before building, so the installer always ships
// the mizanpos icon even though binary icons cannot be pushed through every tool.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const mark = readFileSync(path.join(root, "assets/brand/mizanpos-mark.svg"), "utf8");
const horizontal = readFileSync(
  path.join(root, "assets/brand/mizanpos-logo-horizontal.svg"),
  "utf8",
);

function render(svg, width) {
  return new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { loadSystemFonts: true },
  })
    .render()
    .asPng();
}

function write(rel, data) {
  const file = path.join(root, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, data);
  console.log(rel);
}

// Brand PNGs
write("assets/brand/mizanpos-mark.png", render(mark, 512));
write("assets/brand/mizanpos-mark@1024.png", render(mark, 1024));
write("assets/brand/app-icon.png", render(mark, 1024));
write("assets/brand/mizanpos-logo-horizontal.png", render(horizontal, 1200));

// Tauri icons
const sizes = {
  "32x32.png": 32,
  "64x64.png": 64,
  "128x128.png": 128,
  "128x128@2x.png": 256,
  "icon.png": 512,
  "Square30x30Logo.png": 30,
  "Square44x44Logo.png": 44,
  "Square71x71Logo.png": 71,
  "Square89x89Logo.png": 89,
  "Square107x107Logo.png": 107,
  "Square142x142Logo.png": 142,
  "Square150x150Logo.png": 150,
  "Square284x284Logo.png": 284,
  "Square310x310Logo.png": 310,
  "StoreLogo.png": 50,
};
for (const [name, size] of Object.entries(sizes)) {
  write(`src-tauri/icons/${name}`, render(mark, size));
}

// icon.ico: PNG-compressed entries (16/24/32/48/64/128/256), valid on Windows Vista+.
const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const pngs = icoSizes.map((s) => render(mark, s));
const header = Buffer.alloc(6 + 16 * icoSizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(icoSizes.length, 4);
let offset = header.length;
icoSizes.forEach((size, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(size >= 256 ? 0 : size, at);
  header.writeUInt8(size >= 256 ? 0 : size, at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(pngs[i].length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += pngs[i].length;
});
write("src-tauri/icons/icon.ico", Buffer.concat([header, ...pngs]));
console.log("mizanpos icons regenerated");
