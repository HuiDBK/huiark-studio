import { structuredCopy, parseCopy } from "./copy.mjs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { closeSync, createReadStream, readFileSync } from "node:fs";
import { zipSync } from "fflate";
import { dirname, extname } from "node:path";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { Desk } from "./desk.js";
import { Library, albumPackId, canZip, checkedFD, read, type Video, type Roots } from "./library.js";
import type { VideoStore } from "./cache.js";
import { touchIcon } from "./touch-icon.js";
import { page, css } from "./ui.js";

export const studioPort = 43131;
const canOpen = ["darwin", "win32", "linux"].includes(process.platform);
const openLocation = async (target: string, select: boolean) => {
  const run = promisify(execFile);
  switch (process.platform) {
    case "darwin":
      await run("/usr/bin/open", select ? ["-R", target] : [target], { timeout: 5000 });
      break;
    case "linux":
      await run("xdg-open", [select ? dirname(target) : target], { timeout: 5000 });
      break;
    case "win32":
      // Explorer can stay running after opening the window.
      await new Promise<void>((resolve, reject) => {
        const child = spawn("explorer.exe", [select ? "/select," + target : target], { stdio: "ignore" });
        child.once("error", reject);
        child.once("spawn", () => {
          child.unref();
          resolve();
        });
      });
      break;
    default:
      throw Error("File manager unavailable");
  }
};

function stream(req: IncomingMessage, res: ServerResponse, v: Video) {
  const size = v.bytes;
  let start = 0,
    end = size - 1;
  const range = req.headers.range;
  if (range !== undefined) {
    const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (parts) {
      start = parts[1] ? Number(parts[1]) : Math.max(0, size - Number(parts[2]));
      if (parts[1] && parts[2]) end = Math.min(end, Number(parts[2]));
    }
    if (!parts || start > end || !Number.isSafeInteger(start)) {
      res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
      return;
    }
  }
  const fd = checkedFD(v);
  res.setHeader("Accept-Ranges", "bytes");
  if (range) res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
  res.writeHead(range ? 206 : 200, { "Content-Type": "video/mp4", "Content-Length": end - start + 1 });
  if (req.method === "HEAD") {
    closeSync(fd);
    res.end();
    return;
  }
  const body = createReadStream(v.path, { fd, start, end });
  body.on("error", () => res.destroy());
  res.once("close", () => body.destroy());
  body.pipe(res);
}

export async function startStudio(store: VideoStore, roots: Roots, port = studioPort, open = openLocation) {
  const library = new Library(roots, store);
  const navigation = readFileSync(new URL("./navigation.mjs", import.meta.url));
  const albums = readFileSync(new URL("./albums.mjs", import.meta.url));
  const client = readFileSync(new URL("./client.mjs", import.meta.url));
  const workPeek = readFileSync(new URL("./work-peek.mjs", import.meta.url));
  const viewer = readFileSync(new URL("./viewer.mjs", import.meta.url));
  const transport = readFileSync(new URL("./transport.mjs", import.meta.url));
  const copy = readFileSync(new URL("./copy.mjs", import.meta.url));
  let origin: string, desk: Desk;
  async function route(req: IncomingMessage, res: ServerResponse) {
    const path = req.url ?? "";
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("Cache-Control", "no-store");
    const send = (body: string | Buffer, type: string) => res.writeHead(200, { "Content-Type": type }).end(body);
    const json = (value: unknown) => send(JSON.stringify(value), "application/json; charset=utf-8");
    const fail = (status: number) => res.writeHead(status).end();
    const site = req.headers["sec-fetch-site"];
    const post = req.method === "POST";
    if (!desk) return fail(403);
    if (
      "http://" + req.headers.host !== origin ||
      (req.headers.origin && req.headers.origin !== origin) ||
      (site && site !== "none" && site !== "same-origin" && !(path === "/" && !post)) ||
      (post && (req.headers.origin !== origin || req.headers["x-huiark"] !== "studio"))
    )
      return fail(403);
    if (!post && req.method !== "GET" && req.method !== "HEAD") return fail(405);
    if (!post) {
      if (path === "/") {
        return send(page, "text/html; charset=utf-8");
      }
      if (path === "/apple-touch-icon.png" || path === "/apple-touch-icon-precomposed.png")
        return send(touchIcon, "image/png");
      if (path === "/mark.svg")
        return send(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><path fill="#e35424" d="M2 9 11 4V17L2 22ZM2 25 34 7V18L2 35ZM25 23 34 18V30L25 35Z"/></svg>',
          "image/svg+xml",
        );
      if (path === "/studio.css") return send(css, "text/css; charset=utf-8");
      if (path === "/navigation.mjs") return send(navigation, "text/javascript; charset=utf-8");
      if (path === "/client.mjs") return send(client, "text/javascript; charset=utf-8");
      if (path === "/work-peek.mjs") return send(workPeek, "text/javascript; charset=utf-8");
      if (path === "/viewer.mjs") return send(viewer, "text/javascript; charset=utf-8");
      if (path === "/transport.mjs") return send(transport, "text/javascript; charset=utf-8");
      if (path === "/copy.mjs") return send(copy, "text/javascript; charset=utf-8");
      if (path === "/albums.mjs") return send(albums, "text/javascript; charset=utf-8");
      if (path === "/library") return json({ videos: library.scan(), albums: library.scanAlbums(), selected: desk.selected(), finder: canOpen });
    } else if (path === "/desk") {
      await open(desk.root, false);
      return json({ ok: true });
    }
    async function openPack(target: string) {
      const opened = await open(target, false).then(() => true, () => false);
      return json({ opened });
    }
    const image = /^\/album\/([a-f0-9]{32})\/(\d+|zip|prepare|reveal\/\d+)(?:\?platform=([a-zA-Z][a-zA-Z0-9_-]*))?$/.exec(path);
    if (image) {
      const [, id, action, platform] = image;
      const key = platform ? id + ":" + platform : id;
      const refs = library.sets.get(key);
      if (!refs) return fail(404);
      const reveal = action.startsWith("reveal/");
      if (post !== (reveal || action === "prepare")) return fail(post ? 404 : 405);
      if (action === "prepare") return openPack(desk.prepareAlbum(albumPackId(key), refs));
      if (action === "zip") {
        if (!canZip(refs)) return fail(413);
        res.setHeader("Content-Disposition", 'attachment; filename="tietu.zip"');
        const files = refs.map((ref, index) => [
          String(index + 1).padStart(3, "0") + extname(ref.path), read(ref),
        ]);
        const zip = zipSync(Object.fromEntries(files), { level: 0 });
        return send(Buffer.from(zip.buffer, zip.byteOffset, zip.length), "application/zip");
      }
      const ref = refs[Number(reveal ? action.slice(7) : action)];
      if (!ref) return fail(404);
      if (reveal) {
        closeSync(checkedFD(ref));
        await open(ref.path, true);
        return json({ ok: true });
      }
      return send(read(ref), /\.png$/i.test(ref.path) ? "image/png" : "image/jpeg");
    }
    const match = /^\/(video|poster|info|copy|extra|prepare|reveal)\/([a-f0-9]{32})(?:\/(\d+))?$/.exec(path);
    if (!match) return fail(404);
    const [, action, id, index] = match;
    const v = library.videos.get(id);
    if (!v || (index !== undefined && action !== "extra")) return fail(404);
    if (post !== ["prepare", "reveal"].includes(action)) return fail(405);
    if (action === "video") return stream(req, res, v);
    if (action === "poster") return send(await library.poster(v), "image/jpeg");
    if (action === "info") return json(await library.info(v));
    if (action === "copy") {
      if (v.copy) {
        const source = read(v.copy).toString();
        try {
          const platforms = structuredCopy(JSON.parse(source));
          if (platforms.size) return json(Array.from(platforms));
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
      }
      const view = v.extras.find(ref => ref.path.endsWith(".md"));
      return json(view ? Array.from(parseCopy(read(view).toString())) : []);
    }
    if (action === "extra") {
      const ref = v.extras[Number(index)];
      if (!ref) return fail(404);
      return send(
        read(ref),
        ref.path.endsWith(".md")
          ? "text/plain; charset=utf-8"
          : ref.path.toLowerCase().endsWith(".png")
            ? "image/png"
            : "image/jpeg",
      );
    }
    closeSync(checkedFD(v));
    if (action === "reveal") {
      await open(v.path, true);
      return json({ ok: true });
    }
    return openPack(desk.prepare(v));
  }
  const server = createServer((req, res) => {
    void route(req, res).catch(() => {
      if (res.headersSent) res.destroy();
      else res.writeHead(409).end();
    });
  });
  server.requestTimeout = 15000;
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
  server.on("error", () => console.warn(JSON.stringify({ event: "studio_http_error" })));
  const close = () => new Promise<void>((resolve) => {
    const deadline = setTimeout(() => server.closeAllConnections(), 5000).unref();
    server.close(() => {
      clearTimeout(deadline);
      resolve();
    });
  });
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw Error("studio bind failed");
    origin = "http://127.0.0.1:" + address.port;
    desk = new Desk(library.workspace, origin);
    return { origin, close };
  } catch (e) {
    await close();
    throw e;
  }
}
