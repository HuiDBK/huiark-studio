import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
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
