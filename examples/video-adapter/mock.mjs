import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const task = read(process.argv[2] ?? 0);
const { platforms } = read(new URL("../../config/feishu-hub.example.json", import.meta.url));
if (![task.title, task.summary, task.source, task.document].every(v => typeof v === "string" && v.trim()) ||
    !Array.isArray(task.platforms) || !task.platforms.length ||
    !task.platforms.every(p => platforms.includes(p)) ||
    ![task.document, task.source].every(v => new URL(v).protocol === "https:")) {
  throw Error("请检查标题、摘要、HTTPS 链接和平台列表");
}

const home = process.env.STUDIO_HOME || ".studio";
mkdirSync(join(home, "videos"), { recursive: true });
const root = realpathSync(home);
const id = randomUUID();
const pack = join(root, "video-projects", id, "dist");
mkdirSync(pack, { recursive: true });
const video = join(root, "videos", id + ".mp4");
const cover = join(pack, "cover_3x4_xhs.png");
const meta = join(pack, "meta.json");
execFileSync("ffmpeg", [
  "-nostdin", "-v", "error", "-n", "-f", "lavfi", "-i", "color=c=0x16678a:s=360x480:d=2",
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", video,
  "-frames:v", "1", "-update", "1", cover
]);
const fields = {
  "标题": task.title, "类型": "视频", "状态": "待审片", "目标平台": task.platforms,
  "详情飞书文档": { text: "详情", link: task.document },
  "原视频/素材链接": { text: "来源", link: task.source },
  "文稿/脚本摘要": task.summary, "本地路径": video, "产出日期": Date.now()
};
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
save(meta, { id, video, cover, fields });
save(join(pack, "manifest.json"), { video });
console.log(JSON.stringify({ video, cover, meta, dryRun: true, fields }));
