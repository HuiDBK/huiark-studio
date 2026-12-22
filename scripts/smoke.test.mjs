import { unzipSync } from "fflate";
import { albumFields, albumSaver } from "../dist/studio/albums.mjs";
import { fieldSummary, parseCopy } from "../dist/studio/copy.mjs";
import { canZip } from "../dist/studio/library.js";
import { studioNavigation } from "../src/studio/navigation.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, realpathSync, symlinkSync, writeFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { StudioCache } from "../dist/studio/cache.js";
import { startStudio } from "../dist/studio/server.js";

test("视频适配器、预览和发布台", async t => {
  const workspace = mkdtempSync(join(tmpdir(), "studio-"));
  const roots = { workspace, cache: join(workspace, "cache") };
  const store = new StudioCache(roots.cache);
  let server;
  t.after(async () => {
    await server?.close();
    store.close();
    rmSync(workspace, { recursive: true, force: true });
  });
  server = await startStudio(store, roots, 0, async () => {});
  const get = (path, options) => fetch(server.origin + path, options);
  const library = async () => (await get("/library")).json();
  assert.deepEqual((await library()).videos, []);
  assert.equal((await library()).finder, ["darwin", "win32", "linux"].includes(process.platform));
  for (const path of ["/", "/studio.css", "/client.mjs", "/viewer.mjs", "/copy.mjs",
                      "/navigation.mjs", "/work-peek.mjs", "/transport.mjs"]) {
    assert.equal((await (await get(path)).text()).length > 100, true, path);
  }
  const result = JSON.parse(execFileSync(process.execPath,
    ["examples/video-adapter/mock.mjs", "examples/video-adapter/task.json"],
    { env: { ...process.env, STUDIO_HOME: workspace } }));
  assert.equal(result.dryRun, true);
  assert.equal(Object.keys(result.fields).length, 9);
  assert.deepEqual(JSON.parse(readFileSync(result.meta)).fields, result.fields);
  const [v] = (await library()).videos;
  assert.equal(v.extras.length, 1);
  const clip = await get("/video/" + v.id, { headers: { Range: "bytes=0-15" } });
  assert.equal(clip.status, 206);
  assert.equal((await clip.arrayBuffer()).byteLength, 16);
  assert.equal((await (await get("/info/" + v.id)).json()).width, 360);
  assert.equal((await get("/poster/" + v.id)).headers.get("content-type"), "image/jpeg");
  const png = await get("/extra/" + v.id + "/0");
  assert.deepEqual(Buffer.from(await png.arrayBuffer()), readFileSync(result.cover));
  const prepare = "/prepare/" + v.id;
  assert.equal((await get(prepare, { method: "POST" })).status, 403);
  assert.equal((await get(prepare, {
    method: "POST", headers: { origin: server.origin, "X-HuiArk": "studio" }
  })).status, 200);
  assert.equal((await library()).selected, v.id);
  assert.ok(statSync(join(workspace, "HuiArk 发布台", "00 当前发布")).isDirectory());
});

test("发布包优先使用结构化文案并限制封面目录", async t => {
  const workspace = realpathSync(mkdtempSync(join(tmpdir(), "studio-")));
  const roots = { workspace, cache: join(workspace, "cache") };
  const store = new StudioCache(roots.cache);
  const server = await startStudio(store, roots, 0, async () => {});
  t.after(async () => {
    await server.close();
    store.close();
    rmSync(workspace, { recursive: true, force: true });
  });
  const get = async path => {
    const response = await fetch(server.origin + path);
    assert.equal(response.status, 200);
    return response.json();
  };
  const scan = async () => (await get("/library")).videos[0];
  const fields = async v => Object.fromEntries(await get("/copy/" + v.id));
  mkdirSync(join(workspace, "videos"));
  const video = join(workspace, "videos", "sample.mp4");
  writeFileSync(video, "sample");
  const project = join(workspace, "video-projects", "sample");
  const pack = join(project, "dist_pack");
  mkdirSync(join(pack, "images"), { recursive: true });
  const manifest = join(pack, "manifest.json");
  writeFileSync(manifest, JSON.stringify({ video }));
  const local = join(pack, "copy.json");
  writeFileSync(local, JSON.stringify({
    xhs: { title: " 标题 ", body: "正文", tags: ["#A", "#B"], comment: "单独首评" },
    douyin: { body: "简介", tags: "#C" }, comment: "通用首评",
    youtube: { title: "Demo", description: "Preview", tags: ["#demo", "#shorts"] },
    x_zh: "中文", x_en: "English", notes: "ignored",
  }));
  const first = await scan();
  assert.equal(first.hasCopy, true);
  assert.deepEqual(first.extras, []);
  const expected = {
    小红书: [
      { name: "标题", text: "标题" }, { name: "正文", text: "正文" },
      { name: "话题", text: "#A #B" }, { name: "首评", text: "单独首评" },
    ],
    抖音: [{ name: "简介", text: "简介\n#C" }, { name: "首评", text: "通用首评" }],
    YouTube: [
      { name: "标题", text: "Demo" }, { name: "简介", text: "Preview\n\n#demo #shorts" },
      { name: "置顶首评", text: "通用首评" },
    ],
    X: [{ name: "中文", text: "中文" }, { name: "英文", text: "English" }],
  };
  assert.deepEqual(await fields(first), expected);

  writeFileSync(join(project, "outside.jpg"), "outside");
  const windows = process.platform === "win32";
  if (windows) {
    const external = join(project, "covers");
    mkdirSync(external);
    writeFileSync(join(external, "outside.jpg"), "outside");
    symlinkSync(external, join(pack, "external"), "junction");
  } else symlinkSync(join(project, "outside.jpg"), join(pack, "link.jpg"));
  writeFileSync(join(pack, "cover_16x9.png"), "wide");
  writeFileSync(join(pack, "images", "custom.PNG"), "custom");
  const covers = { xCover: "images/custom.PNG", xhsCover: "../outside.jpg", douyinCover: windows ? "external/outside.jpg" : "link.jpg" };
  writeFileSync(manifest, JSON.stringify({ video, ...covers }));
  writeFileSync(join(pack, "distribution_pack.md"), "### 小红书\n**首评**\n```\n旧文案\n```");
  const packed = await scan();
  assert.deepEqual(packed.extras, ["cover_16x9.png", "custom.PNG", "distribution_pack.md"]);
  assert.deepEqual(await fields(packed), expected);
  // Opening a legacy link upgrades it before subsequent asset changes.
  const location = { hash: "#" + new URLSearchParams({ file: packed.id, tab: "copy", platform: "小红书" }) };
  const history = { replaceState(state, _, hash) { this.state = state; location.hash = hash; } };
  let restored;
  const navigation = studioNavigation({ location, history, addEventListener() {} }, (_, item, route) => {
    restored = { item, ...route };
    navigation.begin(item, true)(route.copy, route.platform);
  }, () => assert.fail("刷新详情时不应返回首页"));
  function refresh(item) {
    restored = null;
    navigation.load([[item]]);
    assert.deepEqual(restored, { item, copy: true, platform: "小红书" });
    assert.equal(new URLSearchParams(location.hash.slice(1)).get("file"), packed.key);
  }
  refresh(packed);
  writeFileSync(join(pack, "cover_16x9.png"), "updated cover");
  const updated = await scan();
  assert.notEqual(updated.id, packed.id);
  refresh(updated);
  const fallback = { 小红书: [{ name: "首评", text: "旧文案" }] };
  writeFileSync(local, "{");
  const broken = await scan();
  assert.notEqual(broken.id, updated.id);
  refresh(broken);
  writeFileSync(video, "updated video");
  const replaced = await scan();
  assert.notEqual(replaced.id, broken.id);
  refresh(replaced);
  assert.deepEqual(await fields(replaced), fallback);
  writeFileSync(local, "{}");
  assert.deepEqual(await fields(await scan()), fallback);
  rmSync(local);
  assert.deepEqual(await fields(await scan()), fallback);
  writeFileSync(join(project, "copy.json"), JSON.stringify({ x_en: "shared" }));
  const shared = { X: [{ name: "英文", text: "shared" }] };
  assert.deepEqual(await fields(await scan()), shared);
  writeFileSync(local, JSON.stringify({ x_en: "local" }));
  assert.deepEqual(await fields(await scan()), { X: [{ name: "英文", text: "local" }] });
  writeFileSync(manifest, JSON.stringify({ video, copyJson: "../copy.json" }));
  assert.deepEqual(await fields(await scan()), shared);
});

test("YouTube Markdown 与标题长度提示", () => {
  const copy = parseCopy(["### YouTube / Shorts", "**首评**", "```", "Hello", "```"].join("\n"));
  assert.deepEqual(copy.get("YouTube"), [{ name: "置顶首评", text: "Hello" }]);
  assert.equal(fieldSummary("YouTube", "标题", "A".repeat(100)).warning, "");
  assert.equal(fieldSummary("YouTube", "标题", "A".repeat(101)).warning, "超 1 字");
});

test("图文按清单排序，支持下载原图与 ZIP，过滤无效套图", async t => {
  const workspace = mkdtempSync(join(tmpdir(), "studio-"));
  const roots = { workspace, cache: join(workspace, "cache") };
  const store = new StudioCache(roots.cache);
  let server;
  t.after(async () => {
    await server?.close();
    store.close();
    rmSync(workspace, { recursive: true, force: true });
  });
  server = await startStudio(store, roots, 0, async () => {});
  const get = path => fetch(server.origin + path);
  const folder = join(workspace, "assets", "tietu", "demo");
  mkdirSync(folder, { recursive: true });
  const save = images => writeFileSync(join(folder, "copy.json"), JSON.stringify({
    title: "Gallery", tags: "#demo", body: "Sample", images,
  }));
  const albums = async () => (await (await get("/library")).json()).albums;
  writeFileSync(join(folder, "b.png"), "first");
  writeFileSync(join(folder, "a.jpg"), "second");
  writeFileSync(join(folder, "..", "outside.jpg"), "outside");
  for (const images of [["../outside.jpg"], ["b.png", "b.png"], ["a.jpg", "missing.png"]]) {
    save(images);
    assert.deepEqual(await albums(), []);
  }
  save(["b.png", "a.jpg"]);
  const [album] = await albums();
  assert.equal(albumFields(album).at(-1).text, "Sample\n\n#demo");
  assert.equal(album.canZip, true);
  assert.equal(canZip([{ bytes: 60 * 1024 * 1024 + 1 }]), false);
  assert.equal((await get("/albums.mjs")).status, 200);
  const base = "/album/" + album.id + "/";
  assert.equal(await (await get(base + "0")).text(), "first");
  assert.equal((await get(base + "2")).status, 404);
  const zip = unzipSync(new Uint8Array(await (await get(base + "zip")).arrayBuffer()));
  assert.deepEqual(Object.keys(zip), ["001.png", "002.jpg"]);
  assert.equal(Buffer.from(zip["002.jpg"]).toString(), "second");
  writeFileSync(join(folder, "a.jpg"), "replaced");
  assert.equal((await get(base + "1")).ok, false);
});

test("图文按平台定位、打包并准备发布，拒绝越界和失效请求", async t => {
  const workspace = realpathSync(mkdtempSync(join(tmpdir(), "huiark-test-gallery-")));
  const roots = { workspace, cache: join(workspace, "cache") };
  const store = new StudioCache(roots.cache);
  const calls = [];
  let server;
  t.after(async () => {
    await server?.close();
    store.close();
    rmSync(workspace, { recursive: true, force: true });
  });
  server = await startStudio(store, roots, 0, async (...args) => { calls.push(args); });
  const get = (path, options) => fetch(server.origin + path, options);
  const post = path => get(path, { method: "POST", headers: { origin: server.origin, "X-HuiArk": "studio" } });
  const library = async () => (await get("/library")).json();
  const dir = join(workspace, "assets", "tietu", "walk");
  mkdirSync(dir, { recursive: true });
  const images = ["a.jpg", "b.png", "c.jpg"];
  for (const name of images) writeFileSync(join(dir, name), name);
  const save = selection => writeFileSync(join(dir, "copy.json"), JSON.stringify({
    title: "Walk", body: "Coast", tags: "#walk", images,
    platforms: {
      wechat: {}, x: { title: "", body: "Sunset", images: selection },
      bad: { images: ["../other.png"] }, duplicate: { images: ["a.jpg", "a.jpg"] },
    },
  }));
  save(["c.jpg", "b.png"]);
  const [album] = (await library()).albums;
  assert.deepEqual(album.platforms.map(v => v.label), ["微信贴图", "X"]);
  const [full, short] = album.platforms;
  assert.deepEqual(full.images, images);
  assert.deepEqual(albumFields(short).map(f => f.text), ["Sunset", "#walk", "Sunset\n\n#walk"]);
  const base = "/album/" + album.id + "/";
  assert.equal((await get(base + "prepare?platform=x")).status, 405);
  assert.equal((await get(base + "prepare?platform=x", { method: "POST" })).status, 403);
  assert.equal((await post(base + "prepare?platform=bad")).status, 404);
  assert.equal((await post(base + "reveal/2?platform=x")).status, 404);
  assert.equal(await (await get(base + "0?platform=x")).text(), "c.jpg");
  const zip = unzipSync(new Uint8Array(await (await get(base + "zip?platform=x")).arrayBuffer()));
  assert.deepEqual(Object.values(zip).map(data => Buffer.from(data).toString()), short.images);
  assert.ok((await post(base + "reveal/0?platform=x")).ok);
  assert.deepEqual(calls[0], [join(dir, "c.jpg"), true]);
  const current = join(workspace, "HuiArk 发布台", "00 当前发布");
  for (const view of [full, short, short]) {
    assert.ok((await post(base + "prepare?platform=" + view.key)).ok);
    assert.deepEqual(calls.at(-1), [current, false]);
    assert.equal((await library()).selected, view.packId);
    assert.deepEqual(readdirSync(current).sort().map(name => readFileSync(join(current, name), "utf8")), view.images);
  }
  save(["a.jpg"]);
  const [fresh] = (await library()).albums;
  assert.equal((await post(base + "prepare?platform=x")).status, 404);
  writeFileSync(join(dir, "a.jpg"), "changed");
  assert.equal((await post("/album/" + fresh.id + "/prepare?platform=x")).status, 409);
  assert.equal(readdirSync(current).length, 2);
});

test("保存全部按倒序分享，手势过期后复用文件，拦截重复点击", async () => {
  const images = ["1.png", "2.png", "3.png", "4.png"];
  const urls = [];
  const button = { disabled: false, textContent: "保存全部", closest: () => true };
  const status = { textContent: "" };
  const userActivation = { isActive: false };
  const shared = [];
  const save = albumSaver(images, "/album/a/", button, status, {
    userActivation,
    canShare: ({ files }) => files.length === 4,
    share: ({ files }) => shared.push(files),
  }, async (url) => {
    urls.push(url);
    return new Response(url, { headers: { "Content-Type": "image/png" } });
  });
  await Promise.all([save(), save()]);
  assert.match(status.textContent, /再点/);
  assert.equal(shared.length, 0);
  userActivation.isActive = true;
  const retry = save();
  assert.equal(shared.length, 1);
  await retry;
  assert.deepEqual(urls, [3, 2, 1, 0].map(i => "/album/a/" + i));
  assert.deepEqual(shared[0].map(f => f.name), [...images].reverse());
  assert.ok(shared[0].every(f => f instanceof File && f.type === "image/png"));
  assert.deepEqual(await Promise.all(shared[0].map(f => f.text())), urls);
  assert.equal(button.disabled, false);
  assert.equal(status.textContent, "");
});

test("保存全部兼容缺失 API、拒绝文件、加载失败、取消分享及关闭弹窗", async () => {
  let calls = 0, open = true, error = false;
  const button = { disabled: false, textContent: "", closest: () => open };
  const status = { textContent: "" };
  const share = () => { calls++; throw new DOMException("cancel", "AbortError"); };
  const request = async () => new Response("data", {
    status: error ? 409 : 200, headers: { "Content-Type": "image/jpeg" },
  });
  const run = (api) => albumSaver(["1.jpg"], "/album/a/", button, status, api, request)();
  for (const api of [{}, { share }, { canShare: () => true }, { share, canShare: () => false }]) {
    await run(api);
    assert.match(status.textContent, /长按/);
  }
  const api = { share, canShare: () => true };
  error = true;
  await run(api);
  assert.match(status.textContent, /加载失败/);
  error = false;
  open = false;
  await run(api);
  assert.equal(calls, 0);
  open = true;
  await run(api);
  assert.equal(calls, 1);
  assert.equal(status.textContent, "");
  assert.equal(button.disabled, false);
});
