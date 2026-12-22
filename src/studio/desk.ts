import {
  closeSync,
  constants,
  copyFileSync,
  linkSync,
  openSync,
  readSync,
  lstatSync,
  mkdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { checkedFD, type FileRef, type Video } from "./library.js";

const directoryLink = process.platform === "win32" ? "junction" : "dir";
const currentName = "00 当前发布";
const entry = (path: string) => lstatSync(path, { throwIfNoEntry: false });
function directory(path: string) {
  if (!entry(path)) mkdirSync(path, { mode: 0o700 });
  if (!entry(path)?.isDirectory() || realpathSync(path) !== path) throw Error("目录冲突");
}
function safeTitle(text: string) {
  if (process.platform === "win32") text = text.replace(/[<>"|?*]/g, "-");
  return Array.from(text.replace(/[\\/:\x00-\x1f]/g, "-"))
    .slice(0, 54)
    .join("");
}

// Cross-volume copies have independent inodes. Compare in bounded chunks on reselect.
function sameContents(src: string, path: string) {
  const flags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
  const left = openSync(src, flags);
  try {
    const right = openSync(path, flags);
    try {
      const a = Buffer.allocUnsafe(1024 * 1024);
      const b = Buffer.allocUnsafe(a.length);
      while (true) {
        const n = readSync(left, a);
        if (readSync(right, b) !== n || !a.subarray(0, n).equals(b.subarray(0, n))) return false;
        if (!n) return true;
      }
    } finally {
      closeSync(right);
    }
  } finally {
    closeSync(left);
  }
}

function createAsset(src: string, path: string) {
  try {
    linkSync(src, path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
    copyFileSync(src, path, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
  }
}

function prepareAsset(src: string, path: string) {
  const target = entry(path);
  if (!target) return createAsset(src, path);
  if (target.isFile()) {
    const source = lstatSync(src);
    if (source.dev === target.dev) {
      if (source.ino === target.ino) return;
    } else if (source.size === target.size && sameContents(src, path)) return;
  }
  if (!target.isSymbolicLink() || readlinkSync(path) !== src) throw Error("素材链接冲突");

  const temp = join(dirname(path), ".next-" + randomUUID());
  createAsset(src, temp);
  try {
    renameSync(temp, path);
  } catch (error) {
    unlinkSync(temp);
    throw error;
  }
}

export class Desk {
  readonly root: string;
  private packs: string;
  readonly current: string;
  constructor(workspace: string, origin: string) {
    this.root = join(workspace, "HuiArk 发布台");
    this.packs = join(this.root, ".packages");
    this.current = join(this.root, currentName);
    this.ensure();
    const all = join(this.root, "01 全部成片");
    if (!entry(all)) symlinkSync(join(workspace, "videos"), all, directoryLink);
    const shortcut = join(this.root, "打开创作空间.webloc");
    if (!entry(shortcut))
      writeFileSync(
        shortcut,
        `<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>URL</key><string>${origin}/</string></dict></plist>`,
        { flag: "wx", mode: 0o600 },
      );
  }
  private ensure() {
    directory(this.root);
    directory(this.packs);
  }
  selected() {
    if (!entry(this.current)?.isSymbolicLink()) return;
    const target = readlinkSync(this.current);
    const id = basename(target);
    if (/^[a-f0-9]{32}$/.test(id) && target === join(this.packs, id)) return id;
  }
  prepare(video: Video) {
    const name = safeTitle([video.title, video.version, video.format].join(" · "));
    return this.publish(video.id, [video, ...video.extras], (ref, i) => i ? basename(ref.path) : name + ".mp4");
  }
  prepareAlbum(id: string, refs: FileRef[]) {
    return this.publish(id, refs, (ref, i) => String(i + 1).padStart(3, "0") + extname(ref.path));
  }
  private publish(id: string, refs: FileRef[], filename: (ref: FileRef, i: number) => string) {
    this.ensure();
    const selected = this.selected();
    if (entry(this.current) && !selected) throw Error("当前发布已被占用");
    const pack = join(this.packs, id);
    directory(pack);
    const links = refs.map((ref, i) => {
      closeSync(checkedFD(ref));
      return { path: join(pack, filename(ref, i)), src: ref.path };
    });
    for (const { path, src } of links) prepareAsset(src, path);
    if (process.platform === "win32" && selected === id) return this.current;
    const temp = join(this.root, ".next-" + randomUUID());
    symlinkSync(pack, temp, directoryLink);
    try {
      // Windows cannot rename a junction over an existing directory entry.
      if (process.platform === "win32" && selected) {
        const previous = join(this.root, ".previous-" + randomUUID());
        renameSync(this.current, previous);
        try {
          renameSync(temp, this.current);
        } catch (error) {
          renameSync(previous, this.current);
          throw error;
        }
        unlinkSync(previous);
      } else {
        renameSync(temp, this.current);
      }
    } catch (e) {
      if (entry(temp)) unlinkSync(temp);
      throw e;
    }
    return this.current;
  }
}
