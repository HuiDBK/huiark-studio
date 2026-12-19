import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { isIPv4 } from "node:net";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const cookieName = "huiark_lan";
const sessionSeconds = 24 * 60 * 60;
const attemptsWindow = 5 * 60 * 1000;
const asset = /^\/(video|poster)\/([a-f0-9]{32})$/;
const idPattern = /^[a-f0-9]{32}$/;
const digest = (code) => createHash("sha256").update(code).digest();

export function hashPairCode(code) {
  return digest(code).toString("hex");
}

function ipNumber(ip) {
  if (!isIPv4(ip ?? "")) return null;
  return ip.split(".").reduce((n, part) => (n * 256 + Number(part)) >>> 0, 0);
}

export function privateIpv4(ip) {
  const n = ipNumber(ip);
  return n !== null && (n >>> 24 === 10 || n >>> 20 === 0xac1 || n >>> 16 === 0xc0a8);
}

export function sameSubnet(address, netmask, remote) {
  if (!privateIpv4(address) || !privateIpv4(remote)) return false;
  const a = ipNumber(address), b = ipNumber(remote), mask = ipNumber(netmask);
  // Do not allow a missing/broad/wildcard mask to turn this into all private networks.
  const inverse = mask === null ? -1 : (~mask) >>> 0;
  return mask !== null && mask >= 0xffff0000 && (inverse & (inverse + 1)) === 0
    && (a & mask) === (b & mask);
}

function pairBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0, value = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      size += Buffer.byteLength(chunk);
      if (size <= 96) value += chunk;
      else reject(new Error("large body"));
    });
    req.once("end", () => resolve(value));
    req.once("error", reject);
    req.once("aborted", () => reject(new Error("aborted")));
  });
}

export function publicRecords(data) {
  if (!Array.isArray(data?.videos)) return [];
  return data.videos.filter((row) => row && typeof row.id === "string" && idPattern.test(row.id)
    && typeof row.title === "string" && typeof row.version === "string").map((row) => ({
    id: row.id, title: row.title.slice(0, 100), version: row.version.slice(0, 100),
    format: typeof row.format === "string" ? row.format.slice(0, 100) : "",
    primary: row.primary === true,
  }));
}

const login = (notice = "") => page('<main class="connect"><h1>HuiArk 局域网审片</h1><p>在同一个可信 Wi‑Fi 下，输入 Mac 的一次性配对码。只提供视频预览，不会发布或修改素材。</p>' +
  (notice ? '<p role="alert">' + notice + '</p>' : '') +
  '<form method="post" action="/pair"><label for="code">配对码</label><input required id="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8" placeholder="8 位数字"><button>配对并进入</button></form></main>');
const workspace = page('<main><header><div><h1>HuiArk 审片</h1><span>局域网 · 只读</span></div><form method="post" action="/signout"><button>退出配对</button></form></header><p id="state" role="status">正在读取作品…</p><div id="desk" hidden><section><h2 id="title"></h2><label for="versions">视频版本</label><select id="versions"></select><video controls playsinline preload="metadata" aria-label="视频预览"></video></section><section><label for="search">搜索作品</label><input id="search" type="search" placeholder="输入片名"><div id="works"></div></section></div></main><script type="module" src="/app.mjs"></script>');
function page(content) {
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HuiArk 局域网审片</title><link rel="stylesheet" href="/style.css"><body>' + content + '</body></html>';
}
const css = '[hidden]{display:none!important}*{box-sizing:border-box}body{margin:0;background:#161719;color:#f4f2ed;font:16px/1.55 -apple-system,BlinkMacSystemFont,sans-serif}main{max-width:980px;margin:auto;padding:18px}.connect{max-width:420px;margin:9vh auto}header{display:flex;align-items:center;justify-content:space-between;gap:12px}h1,h2{margin:0;line-height:1.24}h1{font-size:25px}h2{font-size:20px}p,header span{color:#c3c2bd}form,section{min-width:0}label{display:block;color:#ddd7ce;font-size:14px;margin:12px 0 4px}input,select,button{font:inherit;color:inherit;background:#26282b;border:1px solid #55575b;border-radius:8px;padding:8px 12px;min-height:44px}button{cursor:pointer}input,select{width:100%}.connect button{margin-top:14px;background:#a93b19;border-color:#e28055}#state:empty{display:none}#desk{margin-top:18px;display:grid;gap:20px;grid-template-columns:minmax(0,3fr) minmax(0,2fr)}video{display:block;width:100%;height:min(66svh,650px);background:#08090a;object-fit:contain;border-radius:8px;margin-top:10px}#works{display:grid;gap:7px;margin-top:10px}#works button{width:100%;display:flex;align-items:center;text-align:left;gap:10px;padding:5px 8px}#works [aria-pressed=true]{border-color:#ff9d73}#works img{width:37px;height:50px;object-fit:cover;border-radius:4px;background:#101112;flex:none}#works span{overflow-wrap:anywhere}@media(max-width:620px){#desk{grid-template-columns:1fr}video{height:min(58svh,560px)}}';
const client = [
  'const $=s=>document.querySelector(s);',
  'const groups=new Map(), list=$("#works"), versions=$("#versions"), video=$("video"), state=$("#state");',
  'let active=null;',
  'const main=rows=>rows.find(x=>x.primary)||rows[0];',
  'function rowsFor(rows){const by=new Map();for(const row of rows){const label=row.version+(row.format?" · "+row.format:"");if(!by.has(label)||row.primary)by.set(label,row);}return by;}',
  'function load(id){video.pause();video.poster="/poster/"+id;video.src="/video/"+id;}',
  'function choose(title){const rows=groups.get(title);if(!rows)return;active=title;$("#title").textContent=title;const by=rowsFor(rows),options=[...by].map(([label,x])=>new Option(label,x.id));versions.replaceChildren(...options);const initial=main([...by.values()]);versions.value=initial.id;load(initial.id);draw();}',
  'function draw(){const search=$("#search").value.trim().toLowerCase();list.replaceChildren();for(const [title,rows] of groups){if(!title.toLowerCase().includes(search))continue;const button=document.createElement("button"),cover=document.createElement("img"),name=document.createElement("span");button.type="button";button.setAttribute("aria-pressed",String(title===active));cover.alt="";cover.loading="lazy";cover.src="/poster/"+main(rows).id;name.textContent=title;button.append(cover,name);button.onclick=()=>choose(title);list.append(button);}}',
  'versions.onchange=()=>load(versions.value);$("#search").oninput=draw;',
  'video.onerror=()=>{state.textContent="视频未能加载。请确认 Mac 的工作台仍在运行。"};video.onloadedmetadata=()=>{state.textContent="";};',
  'try{const r=await fetch("/library");if(r.status===401){location.reload();}else{if(!r.ok)throw Error();for(const row of await r.json()){if(!groups.has(row.title))groups.set(row.title,[]);groups.get(row.title).push(row);}if(groups.size){$("#desk").hidden=false;choose(groups.keys().next().value);state.textContent="";}else state.textContent="没有可预览的作品。";}}catch{state.textContent="暂时读不到作品。请确认 Mac 的创作空间在运行，再刷新。";}',
].join("\n");

export function makeLanPreview({ host, netmask, takeCode, upstreamOrigin = "http://127.0.0.1:43131",
  peerAllowed = (ip) => sameSubnet(host.split(":")[0], netmask, ip), now = Date.now, onTrace = () => {} }) {
  // The launcher supplies a literal, single LAN interface and validates it again at boot.
  const origin = "http://" + host, sessions = new Map(), attempts = new Map(), ids = new Set();
  let total = { count: 0, until: 0 };

  function sweep() {
    for (const [token, expiry] of sessions) if (expiry.until <= now()) sessions.delete(token);
    for (const [ip, record] of attempts) if (record.until <= now()) attempts.delete(ip);
  }
  function limited(ip) {
    const t = now();
    if (total.until <= t) total = { count: 0, until: t + attemptsWindow };
    if (total.count >= 32) return true;
    let record = attempts.get(ip);
    if (!record) attempts.set(ip, record = { count: 0, until: t + attemptsWindow });
    if (record.count >= 8) return true;
    total.count++;
    record.count++;
    return false;
  }

  async function route(req, res) {
    const send = (status, body = "", type = "text/plain; charset=utf-8") => {
      res.writeHead(status, {"Content-Type": type});
      res.end(req.method === "HEAD" ? "" : body);
    };
    const html = (status, body) => send(status, body, "text/html; charset=utf-8");
    const ip = req.socket.remoteAddress;
    const site = req.headers["sec-fetch-site"];
    const path = req.url;
    const phase = path === "/" ? "landing" : path === "/pair" ? "pair"
      : path === "/library" ? "library" : asset.test(path ?? "") ? "media" : "other";
    const trace = (reason) => {
      try { onTrace({ phase, method: req.method === "POST" ? "POST" : req.method === "GET" ? "GET" : "other", reason }); } catch {}
    };
    let denied;
    if (!peerAllowed(ip)) denied = "subnet";
    else if (req.headers.host !== host) denied = "host";
    else if (req.headers.origin && req.headers.origin !== origin)
      denied = req.headers.origin === "null" ? "origin-null" : "origin-other";
    else if (req.headers.forwarded || req.headers["x-forwarded-for"] || req.headers["x-forwarded-host"]
      || req.headers["x-forwarded-proto"]) denied = "forwarded";
    else if (site && site !== "none" && site !== "same-origin" && !(req.method === "GET" && path === "/"))
      denied = "cross-site";
    if (denied) {
      trace(denied);
      return send(403, "仅允许同一局域网直接访问。");
    }
    sweep();
    const token = /(?:^|;\s*)huiark_lan=([A-Za-z0-9_-]{43})(?:;|$)/.exec(req.headers.cookie ?? "")?.[1];
    const authorized = !!token && sessions.get(token)?.ip === ip;
    if (req.method === "POST") {
      if (req.headers.origin !== origin) { trace("origin-absent"); return send(403); }
      if (path === "/signout" && authorized) {
        sessions.delete(token);
        res.setHeader("Set-Cookie", cookieName + "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0");
        res.writeHead(303, { Location: "/" }).end();
        return;
      }
      if (path !== "/pair") return send(405);
      if (limited(ip)) { trace("rate-limit"); return html(429, login("尝试太多，请等几分钟后再试。")); }
      if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers["content-type"] ?? ""))
        return send(415);
      if (Number(req.headers["content-length"]) > 96) return send(413);
      let code;
      try { code = new URLSearchParams(await pairBody(req)).get("code"); }
      catch { return send(413); }
      if (!/^\d{8}$/.test(code ?? "") || !takeCode(code, now())) {
        trace("code-invalid-or-expired");
        return html(401, login("配对码不正确、已使用或已过期。请在 Mac 上生成新码。"));
      }
      trace("paired");
      if (authorized) sessions.delete(token);
      while (sessions.size >= 8) sessions.delete(sessions.keys().next().value);
      const next = randomBytes(32).toString("base64url");
      sessions.set(next, { ip, until: now() + sessionSeconds * 1000 });
      res.setHeader("Set-Cookie", cookieName + "=" + next + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + sessionSeconds);
      res.writeHead(303, { Location: "/" }).end();
      return;
    }
    if (!["GET", "HEAD"].includes(req.method)) return send(405);
    if (path === "/") { trace(authorized ? "workspace" : "pairing-page"); return html(200, authorized ? workspace : login()); }
    if (path === "/style.css") return send(200, css, "text/css; charset=utf-8");
    if (!authorized) { trace("session-missing"); return send(401, "需要先在首页配对。"); }
    if (path === "/app.mjs") return send(200, client, "text/javascript; charset=utf-8");
    if (path === "/library") {
      const reply = await fetch(upstreamOrigin + "/library", { signal: AbortSignal.timeout(8000), redirect: "error" });
      if (!reply.ok) return send(503, "本机工作台暂不可用。");
      const rows = publicRecords(await reply.json());
      ids.clear();
      for (const row of rows) ids.add(row.id);
      return send(200, JSON.stringify(rows), "application/json; charset=utf-8");
    }
    const match = asset.exec(path ?? "");
    if (!match || !ids.has(match[2])) return send(404);
    const headers = {};
    if (req.headers.range) {
      if (match[1] !== "video" || !/^bytes=(?:\d{1,16}-\d{0,16}|-\d{1,16})$/.test(req.headers.range)) return send(416);
      headers.Range = req.headers.range;
    }
    const abort = new AbortController();
    res.once("close", () => abort.abort());
    const reply = await fetch(upstreamOrigin + path, { method: req.method, headers, redirect: "error",
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(180000)]) });
    if (![200, 206, 416].includes(reply.status)) return send(reply.status === 404 ? 404 : 503);
    for (const name of ["accept-ranges", "content-range", "content-length"]) {
      const value = reply.headers.get(name);
      if (value !== null) res.setHeader(name, value);
    }
    res.writeHead(reply.status, { "Content-Type": match[1] === "video" ? "video/mp4" : "image/jpeg" });
    if (!reply.body || req.method === "HEAD") return res.end();
    await pipeline(Readable.fromWeb(reply.body), res);
  }

  const server = createServer({ maxHeaderSize: 8192, requestTimeout: 20000, headersTimeout: 12000 }, (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
    // Ordinary form POSTs under no-referrer send Origin: null. Allow the
    // same-origin referrer without leaking any referrer to other origins.
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    route(req, res).catch(() => {
      if (res.destroyed) return;
      if (res.headersSent) return res.destroy();
      res.writeHead(503, {"Content-Type":"text/plain; charset=utf-8"}).end("本机工作台暂不可用。");
    });
  });
  server.maxConnections = 40;
  return server;
}

export function codeMatches(record, code, time) {
  return record?.expires > time && /^[a-f0-9]{64}$/.test(record.digest ?? "")
    && timingSafeEqual(Buffer.from(record.digest, "hex"), digest(code));
}
