import { renderAlbums, previewAlbum } from "./albums.mjs";
import { studioNavigation } from "./navigation.mjs";
import { setupViewer, setupVersionComparison } from "./viewer.mjs";
import { setupWorkPeek } from "./work-peek.mjs";
import { loadCopy, mirrorFrame } from "./copy.mjs";
const $ = (selector) => document.querySelector(selector);
$("#original").hidden = $("#download").hidden = false;
const icons = {
  chevron: "M9 5l7 7-7 7",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  like: "M3 10h4v11H3z M7 10l5-8q4 0 2 7h6q2 0 1 4l-2 8H7",
  dislike: "M21 14h-4V3h4z M17 14l-5 8q-4 0-2-7H4q-2 0-1-4l2-8h12",
  heart: "M12 21 3 12C-3 4 8 0 12 7C16 0 27 4 21 12Z",
  chat: "M20 16a10 9 0 1 0-4 4l6 1Z M8 11h.2M12 11h.2M16 11h.2",
  share: "M3 20Q3 9 14 8V3L22 11 14 18V13Q7 13 3 20Z",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  copy: "M9 9h12v12H9z M15 6V3H3v12h3",
  star: "m12 2 3 6.4 7 1-5 5 .9 7-5.9-3.3-6 3.3 1-7-5-5 7-1Z",
  compact: "M3 3h3v3H3z M10.5 3h3v3h-3z M18 3h3v3h-3z M3 10.5h3v3H3z M10.5 10.5h3v3h-3z M18 10.5h3v3h-3z M3 18h3v3H3z M10.5 18h3v3h-3z M18 18h3v3h-3z",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  list: "M4 5h16M4 12h16M4 19h16",
  layers: "m2 7 10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
  folder: "M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z M2 10h20",
  image: "M3 3h18v18H3Z M3 17l6-6 4 4 3-3 5 5M16 7h.5v.5H16z",
  search: "M16 16l5 5M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5",
  reload: "M21 10a9 9 0 1 0-2 8M21 4v6h-6",
  focus: "M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5",
  arrow: "M4 12H20M14 6l6 6-6 6",
  play: "M7 4l13 8-13 8Z",
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [key, value] of Object.entries({
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: name === "play" ? "currentColor" : "none",
    stroke: "currentColor",
    "stroke-width": 1.7,
    "stroke-linejoin": "round",
    "stroke-linecap": "round",
    "aria-hidden": true,
  }))
    svg.setAttribute(key, value);
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", icons[name]);
  svg.append(path);
  return svg;
}
function el(tag, text = "", cls = "") {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
const filters = [...document.querySelectorAll("[data-filter]")];
for (const item of document.querySelectorAll("[data-icon]")) item.prepend(icon(item.dataset.icon));
const dialog = $("dialog"),
  video = $("video"),
  search = $("input"),
  works = $("#works");
function preference(key, value) {
  try {
    const name = "huiark.studio." + key;
    if (value === undefined) return JSON.parse(localStorage.getItem(name));
    localStorage.setItem(name, JSON.stringify(value));
  } catch {
    toast("浏览器无法保存偏好，本次仍可使用");
  }
}
let groups = [],
  albums = [],
  visible = [],
  filter = "all",
  active,
  selected,
  timer;
const saved = preference("stars");
const stars = new Set(Array.isArray(saved) ? saved : []);
const versions = (g) => new Set(g.map((v) => v.version)).size;
const size = (v) => (v.bytes / 1048576).toFixed(1) + " MB";
const date = (time) => new Date(time).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
const clock = (s) =>
  s ? [Math.floor(s / 60), Math.floor(s % 60)].map((t) => String(t).padStart(2, "0")).join(":") : "—";
const main = (g) => g.find((v) => v.primary) ?? g[0];
const newest = (g) => Math.max(...g.map((v) => v.updated));
const matches = (g, key) =>
  key === "star" ? stars.has(g[0].title) : key === "multi" ? versions(g) > 1 : key === "pack" ? g.some((v) => (v.hasCopy || v.extras.length)) : true;
const description = (g) => versions(g) + " 个版本 · " + g.length + " 个文件";
async function request(path, post = false) {
  const r = await fetch(path, post ? { method: "POST", priority: "high", headers: { "X-HuiArk": "studio" } } : {});
  if (!r.ok) throw Error("操作失败，请刷新后检查文件与目录权限。");
  return r.json();
}
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
function thumbnail(v) {
  const image = el("img");
  image.alt = "";
  image.loading = "lazy";
  image.src = "/poster/" + v.id;
  image.onerror = () => {
    image.alt = "暂无预览";
  };
  return image;
}
async function info(v) {
  if (!v.width) Object.assign(v, await request("/info/" + v.id));
  return v;
}
// Keep focus and suppress duplicate requests without flashing the global wait cursor.
async function locate(button, path) {
  if (button.hasAttribute("aria-busy")) return;
  button.setAttribute("aria-busy", "true");
  const label = button.lastChild;
  const original = label.textContent;
  const timer = setTimeout(() => {
    if (label.nodeType === Node.TEXT_NODE) label.textContent = "正在定位…";
  }, 350);
  try {
    await request(path, true);
  } finally {
    clearTimeout(timer);
    if (label.nodeType === Node.TEXT_NODE) label.textContent = original;
    button.removeAttribute("aria-busy");
  }
}
async function prepareAlbum(path, packId) {
  const result = await request(path, true);
  selected = packId;
  showCurrent();
  return result.opened ? "已准备好，已打开发布目录。" : "已准备好，请打开工作目录中的发布台。";
}
function openAlbum(work, platform, collection = albums) {
  previewAlbum(work, { el, icon, prepareAlbum, collection, locate: $("#reveal").hidden ? null : locate }, platform);
}
function showCurrent() {
  const place = $("#current");
  place.replaceChildren();
  const g = groups.find((g) => g.some((v) => v.id === selected));
  if (!g) {
    if (!selected) return;
    for (const work of albums) {
      const platform = work.platforms?.find(view => view.packId === selected);
      if (!platform && work.packId !== selected) continue;
      const btn = el("button"), text = el("div"), img = el("img");
      img.alt = "";
      img.src = "/album/" + work.id + "/0" + (platform ? "?platform=" + platform.key : "");
      text.append(el("small", "当前发布 · " + (platform?.label ?? "图文")), el("strong", work.series));
      btn.append(img, text);
      btn.onclick = () => openAlbum(work, platform ?? null);
      place.append(btn);
      return;
    }
    return;
  }
  const v = g.find((v) => v.id === selected);
  const btn = el("button");
  const text = el("div");
  text.append(el("small", "当前发布 · " + v.version + " · " + v.format), el("strong", v.title));
  btn.title = v.title + " · " + v.version + " · " + v.format;
  btn.append(thumbnail(v), text);
  btn.onclick = () => detail(g, v);
  place.append(btn);
}
function render() {
  const query = search.value.trim().toLowerCase();
  $("kbd").textContent = query ? "↵" : "/";
  const terms = query.split(/\s+/);
  for (const btn of filters)
    btn.querySelector("small").textContent =
      btn.dataset.filter === "albums" ? albums.length : groups.filter((g) => matches(g, btn.dataset.filter)).length;
  if (filter === "albums") {
    visible = [];
    const count = renderAlbums(albums, terms, $("#sort").value, works, el, openAlbum);
    $("#counts").textContent = count + " 套图文";
    $("#empty p").textContent = "没有找到匹配的图文";
    $("#empty").hidden = count !== 0;
    return;
  }
  const sorted = groups
    .filter((g) => matches(g, filter))
    .map((g) => {
      const hit = g.filter((v) => {
        if (filter === "pack" && !(v.hasCopy || v.extras.length)) return false;
        const fields = [v.name, v.title, v.version, v.format].join(" ").toLowerCase();
        return terms.every((term) => fields.includes(term));
      });
      return { g, hit };
    })
    .filter((x) => x.hit.length);
  const sort = $("#sort").value;
  sorted.sort(({ g: a }, { g: b }) =>
    sort === "title"
      ? a[0].title.localeCompare(b[0].title, "zh")
      : sort === "files"
        ? b.length - a.length
        : newest(b) - newest(a),
  );
  visible = sorted;
  $("#empty p").textContent = filter === "star" && !query ? "点击封面上的星标，收藏常用作品" : "没有找到匹配的作品";
  $("#counts").textContent =
    (query ? sorted.length + " 个作品 / " : "") + sorted.reduce((n, x) => n + x.hit.length, 0) + " 个文件";
  $("#empty").hidden = sorted.length !== 0;
  works.replaceChildren();
  for (const { g, hit } of sorted) {
    const v = main(hit);
    const btn = el("button", "", "work"),
      thumb = el("div", "", "thumb"),
      play = el("span", "", "play");
    play.append(icon("play"));
    const duration = el("small", clock(v.seconds));
    thumb.append(thumbnail(v), duration, play);
    const desc = el("div", "", "desc"),
      row = el("div", "", "info");
    const list = works.classList.contains("rows");
    if (list) {
      row.append(el("span", v.version, "rowVersion"), el("span", v.format, "rowFormat"), el("span", size(v), "rowSize"));
      desc.append(el("h3", v.title), el("small", v.name, "file"), row, el("time", date(newest(g))));
    } else {
      const caption = query || filter === "pack" ? v.version + " · " + v.format : description(g);
      row.append(el("span", caption), el("time", date(newest(g))));
      desc.append(el("h3", v.title), row);
    }
    btn.title = [v.title, v.version, v.format, ...(list ? [v.name] : [])].join(" · ");
    btn.append(thumb, desc);
    btn.onclick = (event) => {
      detail(g, v);
      if (event.target.closest(".thumb")) video.play().catch(() => {});
    };
    const card = el("article");
    card.append(btn, quickActions(g, v, btn.title));
    works.append(card);
    info(v)
      .then(() => (duration.textContent = clock(v.seconds)))
      .catch(() => (duration.textContent = "待检查"));
  }
}
function quickActions(g, v, title) {
  const quick = el("div", "", "quick");
  const reveal = el("button"), star = el("button");
  reveal.title = "定位原件 · " + title;
  reveal.setAttribute("aria-label", reveal.title);
  reveal.append(icon("folder"));
  reveal.onclick = async () => {
    try { await locate(reveal, "/reveal/" + v.id); }
    catch (e) { toast(e.message); }
  };
  star.title = stars.has(v.title) ? "取消收藏" : "收藏";
  star.setAttribute("aria-label", star.title + " " + v.title);
  star.setAttribute("aria-pressed", String(stars.has(v.title)));
  star.append(icon("star"));
  star.onclick = () => {
    if (stars.has(v.title)) stars.delete(v.title);
    else stars.add(v.title);
    preference("stars", [...stars]);
    const index = visible.findIndex((item) => item.g === g);
    render();
    (works.children[Math.min(index, visible.length - 1)]?.querySelector("[aria-pressed]") ?? $("#reset")).focus({ preventScroll: true });
  };
  if (!$("#reveal").hidden) quick.append(reveal);
  quick.append(star);
  return quick;
}
function fitVideo(width, height) {
  dialog.toggleAttribute("data-wide", height > 0 && width > height);
  if (width && height) dialog.style.setProperty("--ratio", String(width / height));
}
video.onloadedmetadata = () => fitVideo(video.videoWidth, video.videoHeight);

mirrorFrame(video);
const setPreviewReady = setupViewer(dialog, video, preference, clock);
const versionComparison = setupVersionComparison(dialog, video);
const workPeek = setupWorkPeek(dialog, clock);
const inspector = $("#studioInspector"), inspectorToggle = $("#inspectorToggle");
// Only an explicit choice changes the preference. Focus hides the rail temporarily.
let detailsOpen = preference("details") !== false;
function showInspector() {
  const focused = dialog.classList.contains("focus");
  inspectorToggle.hidden = focused;
  inspector.hidden = focused || !detailsOpen;
  inspectorToggle.setAttribute("aria-expanded", String(!inspector.hidden));
  inspectorToggle.title = inspector.hidden ? "显示详情" : "收起详情";
}
function setInspector(open) {
  detailsOpen = open;
  preference("details", open);
  showInspector();
  if (!open) inspectorToggle.focus({ preventScroll: true });
  else if (matchMedia("(max-width: 979px)").matches)
    inspector.scrollIntoView({ block: "start" });
}
showInspector();
inspectorToggle.onclick = () => setInspector(!detailsOpen);
$("#inspectorClose").onclick = () => setInspector(false);
$("#compare").addEventListener("click", (event) => {
  if (!event.target.closest(".jump")) return;
  $("#copyTab").click();
  setInspector(true);
});
function showExtras(v, route, sync) {
  let platform = route?.platform;
  const preview = el("div", "", "preview");
  setPreviewReady(false);
  $("#compare").replaceChildren(preview);
  const files = $("#files"), panel = $("#copyPanel");
  $("#panels").hidden = !v.hasCopy;
  // A late response for the last selection can only update its detached element.
  const content = el("div");
  panel.replaceChildren(content);
  function select(copy) {
    sync(copy, platform);
    files.hidden = copy;
    panel.hidden = !copy;
    $("#filesTab").setAttribute("aria-pressed", String(!copy));
    $("#copyTab").setAttribute("aria-pressed", String(copy));
  }
  if (v.hasCopy) {
    loadCopy(content, v, el, icon, preview, video, platform, (name) => {
      if (!preview.isConnected || !dialog.open) return;
      platform = name;
      sync(!panel.hidden, platform);
    }).then(() => {
      if (preview.isConnected) setPreviewReady(!!preview.querySelector(".device"));
    });
  }
  $("#filesTab").onclick = () => select(false);
  $("#copyTab").onclick = () => {
    select(true);
  };
  const copy = route?.copy ?? (dialog.open ? !panel.hidden : ["platform", "compare"].includes(preference("viewer")));
  select(v.hasCopy && copy);
  $("#extras").replaceChildren();
  v.extras.forEach((name, i) => {
    if (name.endsWith(".md")) return;
    const link = el("a");
    link.href = "/extra/" + v.id + "/" + i;
    link.target = "_blank";
    link.rel = "noopener";
    const image = el("img");
    image.alt = "";
    image.src = link.href;
    link.append(image, name.includes("3x4") ? "3:4 封面" : name.includes("4x3") ? "4:3 封面" : name.includes("16x9") ? "16:9 封面" : "配套封面");
    $("#extras").append(link);
  });
}
const navigation = studioNavigation(window, detail, () => dialog.close());
function detail(g, v, route) {
  const sync = navigation.begin(v, !!route);
  workPeek.close();
  versionComparison.close();
  const changed = !active || active.title !== v.title;
  const resumeAt = !changed && active.version === v.version ? video.currentTime : 0;
  active = v;
  const index = visible.findIndex((item) => item.g === g);
  const strip = $("#strip");
  strip.hidden = $(".pager").hidden = index < 0 || visible.length < 2;
  if (!dialog.open) {
    strip.replaceChildren();
    workPeek.picker.replaceChildren();
    if (!strip.hidden) for (const { g: group, hit } of visible) {
      const file = main(hit);
      const button = el("button");
      button.setAttribute("aria-label", file.title);
      button.append(thumbnail(file));
      workPeek.bind(button, file, versions(group));
      button.onclick = () => detail(group, file);
      strip.append(button);
    }
  }
  for (const [i, button] of [...strip.children].entries())
    button.setAttribute("aria-current", String(i === index));
  workPeek.picker.selectedIndex = index;
  $(".pager span").textContent = (index + 1) + " / " + visible.length;
  for (const [id, step] of [["prev", -1], ["next", 1]]) {
    $("#" + id).onclick = () => {
      const next = visible[(index + step + visible.length) % visible.length];
      detail(next.g, main(next.hit));
    };
  }
  $("#title").textContent = $("#viewerWork").textContent = v.title;
  // Comparison panes are for auditioning. Only this active file is prepared.
  const versionTag = v.version.split("·")[0].trim();
  $("#sourceHead").textContent = "原片 · " + versionTag;
  $("#prepareVersion").textContent = versionTag;
  $("#prepare").title = "准备发布：" + v.version + " · " + v.format + " · " + v.name;
  $("#summary").textContent = v.version + " · " + v.format + "　/　" + description(g);
  $("#message").textContent = "";
  video.pause();
  fitVideo(v.width, v.height);
  video.poster = "/poster/" + v.id;
  video.src = "/video/" + v.id;
  $("#original").href = $("#download").href = video.src;
  $("#download").download = v.name;
  if (resumeAt) video.currentTime = resumeAt;
  const byVersion = new Map();
  for (const item of [...g].sort((a, b) => Number(b.primary) - Number(a.primary))) {
    if (!byVersion.has(item.version)) byVersion.set(item.version, []);
    byVersion.get(item.version).push(item);
  }
  function choices(id, files) {
    const isVersion = id === "versions";
    const container = $("#" + id);
    container.replaceChildren();
    for (const item of files) {
      const pressed = isVersion ? item.version === v.version : item.id === v.id;
      const btn = el("button", isVersion ? item.version : item.format);
      if (isVersion) {
        btn.prepend(thumbnail(item));
        const variants = byVersion.get(item.version);
        if (variants.some((file) => file.primary)) btn.append(el("small", "主版"));
      } else {
        btn.append(el("small", size(item)));
        if (item.primary && files.length > 1) btn.append(el("small", "主版"));
      }
      if (isVersion) btn.dataset.version = item.version;
      btn.title = item.name;
      btn.setAttribute("aria-pressed", String(pressed));
      btn.onclick = () => {
        if (isVersion && versionComparison.selectLeft(item)) return;
        if (pressed) return;
        detail(g, item);
        container.querySelector("[aria-pressed=true]").focus({ preventScroll: true });
      };
      container.append(btn);
    }
  }
  choices("versions", [...byVersion.values()].map((files) =>
    files.find((item) => item.format === v.format) ?? main(files)));
  choices("formats", byVersion.get(v.version));
  versionComparison.configure(v, [...byVersion.values()].filter((files) => files[0].version !== v.version)
    .map((files) => files.find((item) => item.format === v.format) ?? main(files)));
  $("#filename").textContent = v.name;
  $("#meta").textContent = size(v);
  info(v)
    .then(() => {
      if (v === active)
        $("#meta").textContent = [v.width + " × " + v.height, clock(v.seconds), size(v)].join("  ·  ");
    })
    .catch(() => {});
  showExtras(v, route, sync);
  if (!dialog.open) {
    dialog.showModal();
    workPeek.measure();
  }
  const thumb = strip.children[index];
  if (thumb) {
    strip.scrollTop = thumb.offsetTop - strip.offsetTop - (strip.clientHeight - thumb.clientHeight) / 2;
    strip.scrollLeft = thumb.offsetLeft - strip.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2;
  }
  if (changed) {
    $(".side").scrollTop = $("#files").scrollTop = $("#copyPanel").scrollTop = $(".detail").scrollTop = 0;
  }
}
$("#focusView").onclick = () => {
  const focused = dialog.classList.toggle("focus");
  $("#focusView").setAttribute("aria-pressed", String(focused));
  $("#focusView").setAttribute("aria-label", focused ? "退出专注预览" : "专注预览");
  $("#focusView").title = focused ? "退出专注预览" : "专注预览";
  showInspector();
  if (!focused) $("#strip [aria-current=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  $(".detail").scrollTop = 0;
};
$("#close").onclick = () => navigation.close();
dialog.oncancel = (event) => {
  event.preventDefault();
  if (workPeek.close()) return;
  if (dialog.classList.contains("focus")) return $("#focusView").click();
  if (dialog.hasAttribute("data-version-compare")) return $("#toolbarVersionComparison").click();
  navigation.close();
};
dialog.onclose = () => {
  if (dialog.open) return;
  workPeek.close();
  workPeek.picker.replaceChildren();
  versionComparison.close();
  video.pause();
  video.removeAttribute("src");
  video.load();
  active = null;
  $("#compare").replaceChildren();
  setPreviewReady(false);
  if (dialog.classList.contains("focus")) $("#focusView").click();
  $("#strip").replaceChildren();
};
for (const action of ["prepare", "reveal", "desk"]) {
  const button = $("#" + action);
  button.onclick = async () => {
    const v = active;
    if (action !== "reveal") button.disabled = true;
    if (action === "prepare") $("#refresh").disabled = true;
    try {
      if (action === "reveal") return await locate(button, "/reveal/" + v.id);
      const data = await request("/" + action + (action === "desk" ? "" : "/" + v.id), true);
      if (action === "prepare") {
        selected = v.id;
        showCurrent();
        const text = data.opened ? "已准备好，已打开发布目录。" : "已准备好，请打开工作目录中的发布台。";
        if (active === v) $("#message").textContent = text;
        else toast(text);
      }
    } catch (e) {
      const msg = action === "prepare" ? "准备失败。请检查素材是否存在、当前发布目录是否被占用。" : e.message;
      if (dialog.open) $("#message").textContent = msg;
      else toast(msg);
    } finally {
      button.disabled = false;
      if (action === "prepare") $("#refresh").disabled = false;
    }
  };
}
for (const button of filters) {
  button.append(el("small"));
  button.onclick = () => {
    filter = button.dataset.filter;
    for (const b of filters) b.setAttribute("aria-current", String(b === button));
    render();
  };
}
async function refresh() {
  $("#refresh").disabled = true;
  works.inert = $("#current").inert = true;
  try {
    const data = await request("/library"),
      map = new Map();
    $("#desk").hidden = $("#reveal").hidden = !data.finder;
    if (!data.finder) $("footer .note").textContent = "成片与封面将放在工作目录的「HuiArk 发布台」中。";
    for (const v of data.videos) {
      if (!map.has(v.title)) map.set(v.title, []);
      map.get(v.title).push(v);
    }
    albums = data.albums ?? [];
    groups = [...map.values()];
    selected = data.selected;
    showCurrent();
    render();
    navigation.load(groups);
  } catch {
    toast("作品库读取失败，请检查本地服务或素材索引后刷新");
    $("#counts").textContent = "刷新失败";
  } finally {
    $("#refresh").disabled = false;
    works.inert = $("#current").inert = false;
  }
}
filters[0].setAttribute("aria-current", "true");
$("#refresh").onclick = refresh;
$("#reset").onclick = () => {
  search.value = "";
  filters[0].click();
  search.focus();
};
const sort = $("#sort");
sort.value = preference("sort") || "time";
if (!sort.value) sort.value = "time";
sort.onchange = () => {
  preference("sort", sort.value);
  render();
};
search.oninput = render;
const modes = ["grid", "compact", "list"];
function setMode(mode) {
  works.classList.toggle("rows", mode === "list");
  works.classList.toggle("compact", mode === "compact");
  for (const id of modes) $("#" + id).setAttribute("aria-pressed", String(mode === id));
}
const mode = preference("view");
setMode(modes.includes(mode) ? mode : "compact");
for (const id of modes) {
  $("#" + id).onclick = () => {
    setMode(id);
    preference("view", id);
    render();
  };
}
document.onkeydown = (e) => {
  if ($("#albumViewer").open) return;
  if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
  if (dialog.open) {
    const nativeControl = e.target.closest?.("button,input,select,summary,a,textarea,[contenteditable],video[controls]");
    if (e.code === "Space" && !e.repeat && !nativeControl && !inspector.contains(e.target)) {
      const control = dialog.hasAttribute("data-version-compare") ? $("#versionPlay") : $("#playToggle");
      if (!control.disabled && !control.closest("[hidden]")) {
        e.preventDefault();
        control.click();
      }
      return;
    }
    if (e.target === workPeek.picker || inspector.contains(e.target) || e.target === video || e.target.closest?.("#versionComparison") || e.target.type === "range" || !["ArrowLeft", "ArrowRight"].includes(e.key) || $(".pager").hidden) return;
    e.preventDefault();
    $(e.key === "ArrowLeft" ? "#prev" : "#next").click();
  } else if (e.key === "/" && e.target !== search) {
    e.preventDefault();
    search.select();
  } else if (e.key === "Enter" && e.target === search && !works.inert) {
    e.preventDefault();
    if (filter === "albums") works.querySelector(".work")?.click();
    else if (visible.length) detail(visible[0].g, main(visible[0].hit));
  }
};
refresh();
