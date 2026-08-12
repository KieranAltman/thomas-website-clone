import { readFileSync } from "node:fs";

const files = [
  "index.html",
  "styles.css",
  "src/app.js",
  "src/avatar-field.js",
  "src/pixel-color.js",
  "public/avatar.avif",
  "public/favicon.ico",
  "public/avatar-linus.png"
];

for (const file of files) readFileSync(file);
JSON.parse(readFileSync("package.json", "utf8"));
console.log("Static project structure is valid.");
