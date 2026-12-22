import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import {
  closeSync,
  constants,
  existsSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import { promisify } from "node:util";
import type { VideoStore } from "./cache.js";

export type Roots = { workspace: string; cache: string };
export interface FileRef {
  path: string;
  stamp: string;
  bytes: number;
  updated: number;
}
export interface Video extends FileRef {
  id: string;
  name: string;
  title: string;
  version: string;
  format: string;
  primary: boolean;
  at: number;
  extras: FileRef[];
  copy?: FileRef;
}
const hash = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);
const stamp = (stat: NonNullable<ReturnType<typeof lstatSync>>) =>
  [stat.dev, stat.ino, stat.size, stat.mtimeMs].join(":");

// The interface never accepts a client-supplied path. Only regular files in fixed directories qualify.
function file(path: string, max = Infinity): FileRef | undefined {
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || !stat.size || stat.size > max || realpathSync(path) !== path) return;
    return { path, stamp: stamp(stat), bytes: stat.size, updated: stat.mtimeMs };
  } catch {
    return;
  }
}

export function checkedFD(ref: FileRef) {
  if (file(ref.path)?.stamp !== ref.stamp) throw Error("素材已变化，请刷新作品库");
  const fd = openSync(ref.path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    if (stamp(fstatSync(fd)) !== ref.stamp) throw Error("素材已变化");
    return fd;
  } catch (e) {
    closeSync(fd);
    throw e;
  }
}

export function read(ref: FileRef) {
  const fd = checkedFD(ref);
  try {
    return readFileSync(fd);
  } finally {
    closeSync(fd);
  }
}
function json(path: string) {
  const ref = file(path, 1024 * 1024);
  if (ref) return JSON.parse(read(ref).toString());
}
function dirs(root: string) {
  if (!existsSync(root) || !lstatSync(root).isDirectory() || realpathSync(root) !== root) return [];
  return readdirSync(root, { withFileTypes: true });
}
function packages(workspace: string) {
  const out = new Map<string, Pick<Video, "extras" | "copy">>();
  const root = join(workspace, "video-projects");
  for (const entry of dirs(root)) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    for (const sub of ["dist_pack", "dist"]) {
      const dir = join(root, entry.name, sub);
      try {
        const data = json(join(dir, "manifest.json"));
        if (typeof data?.video !== "string") continue;
        const local = join(dir, "copy.json");
        const shared = join(root, entry.name, "copy.json");
        const sources = data.copyJson === "../copy.json" ? [shared, local] : [local, shared];
        const copy = file(sources[0], 256 * 1024) ?? file(sources[1], 256 * 1024);

        const extras: FileRef[] = [];
        for (const candidate of [
          "cover_3x4_xhs.png", "cover_4x3_douyin.png", "cover_16x9.png",
          data.xhsCover, data.douyinCover, data.xCover,
        ]) {
          if (typeof candidate !== "string") continue;
          const path = resolve(dir, candidate);
          if (!path.startsWith(dir + sep) || !/\.(?:png|jpe?g)$/i.test(path)) continue;
          // The publishing desk flattens attachments into one directory.
          if (extras.some(ref => basename(ref.path) === basename(path))) continue;
          const image = file(path, 20 * 1024 * 1024);
          if (image) extras.push(image);
        }
        const view = file(join(dir, "distribution_pack.md"), 256 * 1024);
        if (view) extras.push(view);
        if (extras.length || copy) out.set(data.video, { extras, copy });
      } catch {
        /* One unreadable historical pack must not hide other works. */
      }
    }
  }
  return out;
}
function label(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 100) : fallback;
}
const run = promisify(execFile);
function binary(command: string) {
  return (
    ["/opt/homebrew/bin", "/usr/local/bin"].map((dir) => join(dir, command)).find((p) => existsSync(p)) ?? command
  );
}

export const canZip = (refs: FileRef[]) => refs.length < 65535 && refs.reduce((n, ref) => n + ref.bytes, 0) <= 60 * 1024 * 1024;

const platformLabels = new Map([["wechat", "微信贴图"], ["xhs", "小红书"], ["douyin", "抖音"], ["x", "X"]]);
const copyText = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim() ? value : fallback;

export const albumPackId = (key: string) => hash("album:" + key);

function albums(workspace: string) {
  const root = join(workspace, "assets", "tietu");
  const sets = new Map<string, FileRef[]>();
  const items = [];
  for (const dir of dirs(root)) {
    if (!dir.isDirectory() || dir.name.startsWith(".")) continue;
    try {
      const folder = join(root, dir.name);
      const { title, body, tags, series, images, platforms } = json(join(folder, "copy.json")) ?? {};
      if (![title, body, tags].every((s) => typeof s === "string" && s.trim())) continue;
      if (!Array.isArray(images) || !images.length || new Set(images).size !== images.length) continue;
      const refs: FileRef[] = [];
      for (const name of images) {
        if (typeof name !== "string" || name.startsWith(".") || /[\\:]/.test(name) || basename(name) !== name || !/\.(png|jpe?g)$/i.test(name)) break;
        const ref = file(join(folder, name), 20 * 1024 * 1024);
        if (!ref) break;
        refs.push(ref);
      }
      if (refs.length !== images.length) continue;
      const byName = new Map<string, FileRef>(images.map((name, i) => [name, refs[i]]));
      const views = [];
      for (const [key, value] of Object.entries(platforms ?? {})) {
        if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(key) || !value || typeof value !== "object" || Array.isArray(value)) continue;
        const entry = value as Record<string, unknown>;
        const names = entry.images === undefined ? images : entry.images;
        if (!Array.isArray(names) || !names.length || new Set(names).size !== names.length ||
            !names.every(name => byName.has(name))) continue;
        const selected = names.map(name => byName.get(name)!);
        views.push({
          key, label: label(entry.label, platformLabels.get(key) ?? key),
          title: key === "x" && entry.title === "" ? "" : copyText(entry.title, title),
          body: copyText(entry.body, body), tags: copyText(entry.tags, tags),
          images: names, canZip: canZip(selected),
        });
      }
      // Invalidate old download links if a platform changes its selection.
      const id = hash(JSON.stringify(views.length ? [refs, views.map(v => [v.key, v.images])] : refs));
      for (const view of views) sets.set(id + ":" + view.key, view.images.map(name => byName.get(name)!));
      sets.set(id, refs);
      const platformsWithIds = views.map(view => ({ ...view, packId: albumPackId(id + ":" + view.key) }));
      items.push({ id, packId: albumPackId(id), ...(views.length ? { platforms: platformsWithIds } : {}), canZip: canZip(refs), title, body, tags, series: label(series, dir.name), images,
        updated: refs.reduce((time, ref) => Math.max(time, ref.updated), 0) });
    } catch {
      // Ignore incomplete or malformed sets without affecting video discovery.
    }
  }
  return { sets, items };
}

export class Library {
  sets = new Map<string, FileRef[]>();
  scanAlbums() {
    const { sets, items } = albums(this.workspace);
    this.sets = sets;
    return items;
  }
  videos = new Map<string, Video>();
  readonly workspace: string;
  private cache: string;
  private pending = new Map<string, Promise<Buffer>>();
  private probes = new Map<string, Promise<void>>();
  private used = 0;
  private waiting: (() => void)[] = [];
  constructor(
    roots: Roots,
    private store: VideoStore,
  ) {
    this.workspace = realpathSync(roots.workspace);
    this.cache = join(roots.cache, "content", "studio");
    store.db.exec(`CREATE TABLE IF NOT EXISTS studio_videos(
      id TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL, version TEXT NOT NULL,
      format TEXT NOT NULL, updated REAL NOT NULL, seconds REAL, width INTEGER, height INTEGER)`);
  }
  scan() {
    const root = join(this.workspace, "videos");
    const packs = packages(this.workspace);
    const metadata = json(join(this.workspace, "studio.json")) ?? {};
    const next = new Map<string, Video>();
    for (const item of dirs(root)) {
      const name = item.name;
      if (name.startsWith(".") || !item.isFile() || !/\.mp4$/i.test(name)) continue;
      const ref = file(join(root, name));
      if (!ref) continue;
      const fields = metadata[name] ?? {};
      const title = label(fields.title, name.slice(0, -4));
      const version = label(fields.version, "原版"),
        format = label(fields.format, "原画");
      const { extras = [], copy } = packs.get(ref.path) ?? {};
      if (typeof fields.project === "string" && /^[\w-]+$/.test(fields.project)) {
        const cover = file(join(this.workspace, "video-projects", fields.project, "cover.jpg"), 20 * 1024 * 1024);
        if (cover && !extras.some(ref => basename(ref.path) === "cover.jpg")) extras.push(cover);
      }
      const at = Number.isFinite(fields.at) && fields.at >= 0 ? fields.at : 1;
      const id = hash(JSON.stringify([name, ref.stamp, title, version, format, at, extras, ...(copy ? [copy.stamp] : [])]));
      next.set(id, { ...ref, id, name, title, version, format, at, primary: fields.primary === true, extras, copy });
    }
    const old = this.store.all("SELECT * FROM studio_videos") as {
      id: string; seconds: number | null; width: number | null; height: number | null;
    }[];
    const rows = new Map(old.map((row) => [row.id, row]));
    const added = [...next.values()].filter((v) => !rows.has(v.id));
    const removed = old.filter((r) => !next.has(r.id));
    if (added.length || removed.length)
      this.store.tx(() => {
        for (const row of removed) this.store.run("DELETE FROM studio_videos WHERE id=?", row.id);
        for (const v of added)
          this.store.run(
            "INSERT INTO studio_videos(id,name,title,version,format,updated) VALUES(?,?,?,?,?,?)",
            v.id,
            v.name,
            v.title,
            v.version,
            v.format,
            v.updated,
          );
      });
    this.videos = next;
    return [...next.values()]
      .sort((a, b) => b.updated - a.updated)
      .map((v) => {
        const row = rows.get(v.id);
        return {
          id: v.id,
          key: hash(v.name), // Keep detail links stable across asset revisions.
          name: v.name,
          title: v.title,
          version: v.version,
          format: v.format,
          primary: v.primary,
          bytes: v.bytes,
          updated: v.updated,
          seconds: row?.seconds ?? null,
          width: row?.width ?? null,
          height: row?.height ?? null,
          hasCopy: Boolean(v.copy) || v.extras.some(ref => ref.path.endsWith(".md")),
          extras: v.extras.map((e) => basename(e.path)),
        };
      });
  }
  private async limited<T>(fn: () => Promise<T>) {
    if (this.used >= 2) await new Promise<void>((r) => this.waiting.push(r));
    else this.used++;
    try {
      return await fn();
    } finally {
      const wake = this.waiting.shift();
      if (wake) wake();
      else this.used--;
    }
  }
  async info(v: Video) {
    const query = () => this.store.get("SELECT seconds,width,height FROM studio_videos WHERE id=?", v.id);
    if (!query()?.width && !this.probes.has(v.id))
      this.probes.set(
        v.id,
        this.limited(async () => {
          closeSync(checkedFD(v));
          const { stdout } = await run(
            binary("ffprobe"),
            [
              "-v",
              "error",
              "-protocol_whitelist",
              "file",
              "-f",
              "mov",
              "-select_streams",
              "v:0",
              "-show_entries",
              "stream=width,height:format=duration",
              "-of",
              "json",
              v.path,
            ],
            { timeout: 8000 },
          );
          const data = JSON.parse(stdout);
          const { width, height } = data.streams[0];
          this.store.run(
            "UPDATE studio_videos SET seconds=?,width=?,height=? WHERE id=?",
            Number(data.format.duration) || null,
            width,
            height,
            v.id,
          );
        }).finally(() => this.probes.delete(v.id)),
      );
    await this.probes.get(v.id);
    return query();
  }
  poster(v: Video) {
    if (!this.pending.has(v.id))
      this.pending.set(
        v.id,
        this.limited(async () => {
          closeSync(checkedFD(v));
          mkdirSync(this.cache, { recursive: true, mode: 0o700 });
          const path = join(realpathSync(this.cache), v.id + ".jpg");
          const cached = file(path, 3 * 1024 * 1024);
          if (cached) return read(cached);
          for (const time of [v.at, 0]) {
            const { stdout } = await run(
              binary("ffmpeg"),
              [
                "-v",
                "error",
                "-nostdin",
                "-protocol_whitelist",
                "file",
                "-f",
                "mov",
                "-ss",
                String(time),
                "-threads",
                "2",
                "-i",
                v.path,
                "-frames:v",
                "1",
                "-vf",
                "scale=640:800:force_original_aspect_ratio=decrease",
                "-q:v",
                "3",
                "-f",
                "image2pipe",
                "-c:v",
                "mjpeg",
                "-",
              ],
              { timeout: 12000, encoding: "buffer", maxBuffer: 3 * 1024 * 1024 },
            );
            if (!stdout.length) continue;
            writeFileSync(path, stdout, { flag: "wx", mode: 0o600 });
            return stdout;
          }
          throw Error("无预览帧");
        }).finally(() => this.pending.delete(v.id)),
      );
    return this.pending.get(v.id)!;
  }
}
