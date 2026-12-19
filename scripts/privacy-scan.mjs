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
function scan(file, body) {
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
  else scan(file, readFileSync(file, "utf8"));
}
for (const file of tracked) scan(file, git("show", ":" + file));
console.log("隐私扫描命中 " + hits + " 项");
if (hits) process.exitCode = 1;
