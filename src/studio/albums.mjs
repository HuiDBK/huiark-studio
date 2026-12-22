import { showFields } from "./copy.mjs";

export function albumFields({ title, body, tags }) {
  return [
    ...(title ? [{ name: "标题", text: title }] : []),
    { name: "正文", text: body },
    { name: "标签", text: tags },
    { name: "正文+标签", text: body + "\n\n" + tags, combined: true },
  ];
}

export function renderAlbums(items, terms, sort, works, el, openAlbum) {
  const results = items.filter((a) => {
    const text = [a.series, a.title, a.body, a.tags, ...a.images, ...(a.platforms ?? []).flatMap(p => [p.label, p.title, p.body, p.tags])].join(" ").toLowerCase();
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
    desc.append(el("h3", album.title), el("small", album.series + (album.platforms ? " · " + album.platforms.length + " 个平台" : "")));
    button.append(thumb, desc);
    button.onclick = () => openAlbum(album, undefined, results);
    card.append(button);
    works.append(card);
  }
  return results.length;
}

export function albumSaver(images, base, button, status, browser = navigator, request = fetch, query = "") {
  const fallback = "暂不支持批量保存，请长按图片或下载当前图片";
  let files;
  return async () => {
    if (button.disabled) return;
    if (typeof browser.share !== "function" || typeof browser.canShare !== "function") {
      status.textContent = fallback;
      return;
    }
    button.disabled = true;
    status.textContent = "";
    try {
      if (!files) {
        button.textContent = "准备中…";
        files = await Promise.all([...images].reverse().map(async (name, i) => {
          const response = await request(base + (images.length - 1 - i) + query);
          if (!response.ok) throw new Error("Image unavailable");
          const blob = await response.blob();
          if (!blob.size || !blob.type.startsWith("image/")) throw new Error("Invalid image");
          return new File([blob], name, { type: blob.type });
        }));
      }
      if (!button.closest("dialog[open]")) return;
      if (!browser.canShare({ files })) {
        status.textContent = fallback;
        return;
      }
      // Keep prepared files so a second tap can share synchronously on Safari.
      if (browser.userActivation?.isActive === false) {
        status.textContent = "图片已准备好，请再点一次「保存全部」";
        return;
      }
      await browser.share({ files });
    } catch (error) {
      if (!files) status.textContent = "图片加载失败，请重试";
      else if (error.name === "NotAllowedError") status.textContent = "请再点一次「保存全部」，或下载当前图片";
      else if (error.name !== "AbortError") status.textContent = "分享失败，请重试或下载当前图片";
    } finally {
      button.disabled = false;
      button.textContent = "保存全部";
    }
  };
}

function workRail(work, context, platform) {
  const { el, collection } = context;
  const rail = el("div", "", "albumRail");
  rail.setAttribute("aria-label", "图文作品");
  rail.setAttribute("role", "group");
  for (const item of collection) {
    const button = el("button"), cover = el("img");
    button.title = item.series + " · " + item.title;
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-current", String(item === work));
    cover.alt = "";
    cover.loading = "lazy";
    cover.fetchPriority = "low";
    cover.src = "/album/" + item.id + "/0";
    button.append(cover, el("span", item.series.match(/第\s*\d+\s*套/)?.[0] ?? item.series));
    button.onclick = () => {
      if (item === work) return;
      const view = item.platforms?.find(v => v.key === platform?.key);
      previewAlbum(item, context, view);
    };
    rail.append(button);
  }
  return rail;
}

export function previewAlbum(work, context, platform = work.platforms?.[0], selectedImage) {
  const { el, icon, prepareAlbum, locate } = context;
  const album = platform ?? work;
  const query = platform ? "?platform=" + platform.key : "";
  const dialog = document.querySelector("#albumViewer");
  const base = "/album/" + work.id + "/";
  const image = el("img");
  image.fetchPriority = "high";
  const prev = el("button"), next = el("button");
  for (const [button, text] of [[prev, "上一张"], [next, "下一张"]]) {
    button.title = text;
    button.setAttribute("aria-label", text);
    button.append(icon("chevron"), el("span", text));
  }
  const count = el("span");
  count.setAttribute("aria-live", "polite");
  const single = el("a", "下载当前图片"), zip = el("a", "整套下载 ZIP");
  zip.href = base + "zip" + query;
  zip.download = work.id + (platform ? "-" + platform.key : "") + ".zip";
  zip.hidden = !album.canZip;
  const close = el("button", "关闭");
  close.onclick = () => dialog.close();
  const bar = el("div", "", "albumBar");
  const title = el("strong", work.series);
  title.title = work.series;
  const back = el("button", "作品库", "albumBack");
  back.prepend(icon("arrow"));
  back.onclick = close.onclick;
  const tools = el("div", "", "albumTools");
  const currentDownload = el("a", "下载单张");
  currentDownload.prepend(icon("download"));
  const packDownload = zip.cloneNode();
  packDownload.append(icon("layers"), "整套 ZIP");
  tools.append(currentDownload, packDownload);
  const identity = el("div", "", "albumIdentity");
  identity.append(back, title);
  bar.append(identity, close, tools);
  if (work.platforms?.length > 1) {
    const tabs = el("div", "", "albumTabs");
    for (const view of work.platforms) {
      const tab = el("button", view.label + "（" + view.images.length + "图）");
      tab.setAttribute("aria-pressed", String(view === platform));
      tab.onclick = () => previewAlbum(work, context, view, album.images[index]);
      tabs.append(tab);
    }
    bar.append(tabs);
  } else if (platform) title.textContent += " · " + platform.label;
  const stage = el("div", "", "albumStage");
  const controls = el("div", "", "albumPager"), downloads = el("div", "", "albumDownloads");
  controls.append(prev, count, next);
  const save = el("button", "保存全部", "albumSave");
  const status = el("small");
  status.setAttribute("role", "status");
  save.onclick = albumSaver(album.images, base, save, status, navigator, fetch, query);
  downloads.append(save, single, zip);
  stage.append(image, controls, downloads, status);
  const grid = el("div", "", "albumGrid");
  if (album.images.length > 1) {
    album.images.forEach((name, i) => {
      const button = el("button"), thumb = el("img");
      thumb.alt = "第 " + (i + 1) + " 张 · " + name;
      thumb.loading = "lazy";
      thumb.fetchPriority = "low";
      thumb.src = base + i + query;
      button.append(thumb);
      button.onclick = () => move(i - index);
      grid.append(button);
    });
    if (!platform) grid.classList.add("albumOriginals");
    stage.append(grid);
  }
  const fields = el("div", "", "albumFields");
  showFields(fields, platform?.label ?? "", albumFields(album), el, icon);
  const body = el("div", "", "albumBody");
  const side = el("div", "", "albumSide");
  const heading = el("div", "", "albumHeading");
  heading.append(el("strong", "发布文案"), el("span", platform?.label ?? "图文"));
  side.append(heading, fields);
  if (prepareAlbum) {
    const footer = el("footer");
    const actions = el("div", "", "actions");
    const message = el("small");
    message.setAttribute("role", "status");
    const reveal = el("button", "定位原件"), prepare = el("button", "准备发布", "albumPrepare");
    reveal.hidden = !locate;
    reveal.prepend(icon("folder"));
    prepare.prepend(icon("arrow"));
    prepare.title = "准备发布 · " + (platform?.label ?? work.series) + " · " + album.images.length + " 张";
    prepare.onclick = async () => {
      prepare.disabled = true;
      message.textContent = "";
      try {
        message.textContent = await prepareAlbum(base + "prepare" + query, album.packId);
      } catch (error) {
        message.textContent = error.message;
      } finally {
        prepare.disabled = false;
      }
    };
    reveal.onclick = async () => {
      message.textContent = "";
      try { await locate(reveal, base + "reveal/" + index + query); }
      catch (error) { message.textContent = error.message; }
    };
    actions.append(reveal, prepare);
    footer.append(actions, message);
    side.append(footer);
  }
  const rail = workRail(work, context, platform);
  body.append(rail, stage, side);
  dialog.replaceChildren(bar, body);
  let index = 0, start;
  function move(step) {
    index = Math.max(0, Math.min(album.images.length - 1, index + step));
    image.alt = (album.title || work.title) + " · 第 " + (index + 1) + " 张";
    image.src = single.href = base + index + query;
    Array.from(grid.children).forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    if (dialog.open && grid.scrollWidth > grid.clientWidth)
      grid.children[index]?.scrollIntoView({ block: "nearest", inline: "nearest" });
    currentDownload.href = single.href;
    currentDownload.download = album.images[index];
    single.download = album.images[index];
    count.textContent = (index + 1) + " / " + album.images.length;
    prev.disabled = index === 0;
    next.disabled = index === album.images.length - 1;
  }
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  dialog.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    if ((event.key === "ArrowUp" || event.key === "ArrowDown") && rail.clientWidth && !fields.contains(event.target)) {
      const current = rail.querySelector('[aria-current="true"]');
      const target = event.key === "ArrowUp" ? current.previousElementSibling : current.nextElementSibling;
      event.preventDefault();
      target?.click();
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  image.ontouchstart = (event) => { start = event.touches.length === 1 ? event.touches[0] : null; };
  image.ontouchend = (event) => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - start.clientY))) move(dx < 0 ? 1 : -1);
    start = null;
  };
  move(Math.max(0, album.images.indexOf(selectedImage)));
  if (!dialog.open) dialog.showModal();
  else bar.querySelector('[aria-pressed="true"]')?.focus();
  rail.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
}
