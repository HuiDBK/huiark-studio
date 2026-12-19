import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
const files = (...args) => git("ls-files", "-z", ...args).split("\0").filter(Boolean);
const digest = word => createHash("sha256").update(word.toLowerCase()).digest("hex");
const blocked = new Set(["5b74fed838b21b9f8e89c925c78371c6a20992b1da0b83f971234d41b40536ea", "a090581ed6e515d8d677dbc7b8cf7dbb610853d33d9b8a2cb27343fbb9705488"]);
const rules = [
  ["个人目录", /(?:\/(?:Users|home)\/|[A-Z]:[\\/]Users[\\/])[^\s/\\]+/i],
  ["内网地址", /\b(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b|\b[\w-]+\.(?:internal|lan|corp|local)\b/i],
  ["外部地址", /https?:\/\/(?!127\.0\.0\.1[:/]|localhost[:/]|example\.invalid\/|www\.w3\.org\/2000\/svg)[a-z0-9]/i],
  ["业务标识", /\b(?:\d{16,}|tbl[a-z0-9]{10,}|cli_[a-z0-9]{10,}|(?:ou|oc)_[a-z0-9]{16,})\b/i],
  ["凭据字段", /\b(?:space[_-]?id|app[_-]?token|table[_-]?id|(?:app|client)?[_-]?secret|api[_-]?key|access[_-]?token|token|password)["']?\s*[:=]\s*["']?[a-z0-9_+/-]{6,}/i],
  ["密钥", /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-|gh[pousr]_|github_pat_|AKIA|AIza|xox[baprs]-|Bearer\s+)[\w.-]{12,}/i]
];
let hits = 0;
function report(file, line, reason) {
  console.error(file + ":" + line, reason);
  hits++;
}
// Only these reviewed images may bypass binary content checks.
const reviewedImages = new Map([
  ["docs/images/00-studio-hero-cover.png", "a432e320881e776a21c9875ab37c86ff15fc523025778702ad7096eb7cceb213"],
  ["docs/images/01-studio-desktop-library.png", "480b8c907276ff22adc49086c48bf97d1258041f965ca3e5b7d37c23ff7194cb"],
  ["docs/images/02-studio-desktop-review.png", "a9df2462ca29c4d3025f1bb7d79de04937c06992dc0295bc68ad1ac842c238f9"],
  ["docs/images/03-feishu-bitable-hub.png", "61d41e856cde1d0cf6425376b8e71be50a0e0814eda4183a011ea478895afc39"],
  ["docs/images/04-feishu-wiki-detail.png", "6f09334fbbb03f8d370315ac7c4b9b7b20efe719420c71817a113be2a6b93056"],
  ["docs/images/05-studio-mobile-library.png", "72d5eb44d8c57e09f27a6fff79ed206b5c393965b43446db5bdfffbce0a77c4f"],
  ["docs/images/06-studio-mobile-preview.png", "0143c0fe832353a637c9a35022c43ba92a28ab37bee3e7039bc5da4a55b65d7c"]
]);
function scan(file, bytes) {
  if (reviewedImages.has(file)) {
    if (createHash("sha256").update(bytes).digest("hex") !== reviewedImages.get(file))
      report(file, 0, "图片已变化，需重新审核");
    return;
  }
  const body = bytes.toString("utf8");
  if (/(^|\/)(?:\.env(?:\.|$)|secrets\/|\.studio\/|config\/(?![^/]+\.example\.json$))|\.(?:key|pem|sqlite|mp4)$/i.test(file))
    report(file, 0, "禁止提交");
  if (body.includes("\0")) report(file, 0, "二进制文件需审核");
  [file, ...body.split("\n")].forEach((line, i) => {
    for (const [name, pattern] of rules) if (pattern.test(line)) report(file, i, name);
    if (line.match(/[a-z0-9]{6,}/ig)?.some(word => blocked.has(digest(word)))) report(file, i, "个人标识");
  });
}
const tracked = files("--cached");
for (const file of new Set([...tracked, ...files("--others", "--exclude-standard")])) {
  if (!existsSync(file)) continue;
  if (!lstatSync(file).isFile()) report(file, 0, "非常规文件");
  else scan(file, readFileSync(file));
}
for (const file of tracked) scan(file, execFileSync("git", ["show", ":" + file], { maxBuffer: 32 * 1024 * 1024 }));
console.log("隐私扫描命中 " + hits + " 项");
if (hits) process.exitCode = 1;
