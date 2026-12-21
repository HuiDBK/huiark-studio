import { showFields } from "./copy.mjs";

export function albumFields({ title, body, tags }) {
  return [
    { name: "标题", text: title },
    { name: "正文", text: body },
    { name: "标签", text: tags },
    { name: "正文+标签", text: body + "\n\n" + tags, combined: true },
  ];
}

export function renderAlbums(items, terms, sort, works, el, icon) {
  const results = items.filter((a) => {
    const text = [a.series, a.title, a.body, a.tags, ...a.images].join(" ").toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  results.sort((a, b) => sort === "title" ? a.title.localeCompare(b.title, "zh")
    : sort === "files" ? b.images.length - a.images.length : b.updated - a.updated);
  works.replaceChildren();
  for (const album of results) {
    const card = el("article", "", "album");
    const button = el("button", "", "work");
    const thumb = el("div", "", "thumb");
    const cover = el("img");
    cover.alt = "";
    cover.loading = "lazy";
    cover.src = "/album/" + album.id + "/0";
    thumb.append(cover, el("small", album.images.length + " 张"));
    const desc = el("div", "", "desc");
    desc.append(el("h3", album.title), el("small", album.series));
    button.append(thumb, desc);
    button.onclick = () => preview(album, el, icon);
    card.append(button);
    works.append(card);
  }
  return results.length;
}

function preview(album, el, icon) {
  const dialog = document.querySelector("#albumViewer");
  const base = "/album/" + album.id + "/";
  const image = el("img");
  const prev = el("button", "上一张"), next = el("button", "下一张");
  const count = el("span");
  count.setAttribute("aria-live", "polite");
  const single = el("a", "下载当前图片"), zip = el("a", "整套下载 ZIP");
  zip.href = base + "zip";
  zip.download = album.id + ".zip";
  zip.hidden = !album.canZip;
  const close = el("button", "关闭");
  close.onclick = () => dialog.close();
  const bar = el("div", "", "albumBar");
  bar.append(el("strong", album.series), close);
  const stage = el("div", "", "albumStage");
  const controls = el("div"), downloads = el("div");
  controls.append(prev, count, next);
  downloads.append(single, zip);
  stage.append(image, controls, downloads);
  const fields = el("div");
  showFields(fields, "", albumFields(album), el, icon);
  const body = el("div", "", "albumBody");
  body.append(stage, fields);
  dialog.replaceChildren(bar, body);
  let index = 0, start;
  function move(step) {
    index = Math.max(0, Math.min(album.images.length - 1, index + step));
    image.alt = album.title + " · 第 " + (index + 1) + " 张";
    image.src = single.href = base + index;
    single.download = album.images[index];
    count.textContent = (index + 1) + " / " + album.images.length;
    prev.disabled = index === 0;
    next.disabled = index === album.images.length - 1;
  }
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  dialog.onkeydown = (event) => {
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  };
  image.ontouchstart = (event) => { start = event.touches.length === 1 ? event.touches[0] : null; };
  image.ontouchend = (event) => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - start.clientY))) move(dx < 0 ? 1 : -1);
    start = null;
  };
  move(0);
  dialog.showModal();
}
