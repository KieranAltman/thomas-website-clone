import { readFileSync } from "node:fs";

const files = [
  "index.html",
  "styles.css",
  "src/app.js",
  "src/avatar-field.js",
  "public/avatar.avif",
  "public/favicon.ico",
  "public/20260225-175219.jpg"
];

for (const file of files) readFileSync(file);
JSON.parse(readFileSync("package.json", "utf8"));
console.log("Static project structure is valid.");
