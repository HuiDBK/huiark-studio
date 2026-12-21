export function structuredCopy(data) {
  const result = new Map();
  const clean = value => typeof value === "string" ? value.trim() : "";
  function set(platform, entries) {
    const fields = entries.filter(([, text]) => text).map(([name, text]) => ({ name, text }));
    if (fields.length) result.set(platform, fields);
  }
  for (const [key, platform] of [["xhs", "小红书"], ["douyin", "抖音"], ["youtube", "YouTube"]]) {
    const item = data?.[key];
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const youtube = key === "youtube";
    const body = clean(item.body ?? (youtube ? item.description : ""));
    const tags = [item.tags].flat().map(clean).filter(Boolean).join(" ");
    const content = key === "xhs"
      ? [["正文", body], ["话题", tags]]
      : [["简介", [body, tags].filter(Boolean).join(youtube ? "\n\n" : "\n")]];
    set(platform, [
      ["标题", clean(item.title)], ...content, [youtube ? "置顶首评" : "首评", clean(item.comment ?? data.comment)],
    ]);
  }
  set("X", [["中文", clean(data?.x_zh)], ["英文", clean(data?.x_en)]]);
  return result;
}

// Distribution packs contain private source links and notes outside the copy blocks.
export function parseCopy(markdown) {
  const platforms = new Map();
  let platform, label, block;
  function add(name, text) {
    if (!platform || !text.trim()) return;
    if (!platforms.has(platform)) platforms.set(platform, []);
    platforms.get(platform).push({ name, text: text.trim() });
  }
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (block) {
      if (!/^```\s*$/.test(line)) {
        block.push(line);
        continue;
      }
      const text = block.join("\n").trim();
      const parts = platform === "抖音" && label === "标题和简介"
        ? /^([^\n]+)\n\s*\n([\s\S]+)$/.exec(text) : null;
      if (parts) {
        add("标题", parts[1]);
        add("简介", parts[2]);
      } else add(label || "正文", text);
      block = undefined;
      label = "";
    } else if (/^```/.test(line)) {
      block = [];
    } else if (/^#{1,6}\s/.test(line)) {
      platform = undefined;
      label = "";
      if (!/^###\s/.test(line)) continue;
      if (line.includes("小红书")) platform = "小红书";
      else if (line.includes("抖音")) platform = "抖音";
      else if (/\bYouTube\b/i.test(line)) platform = "YouTube";
      else if (/\b(?:X|Twitter)\b/i.test(line)) {
        platform = "X";
        label = line.includes("英文") ? "英文" : line.includes("中文") ? "中文" : "正文";
      }
    } else if (line.startsWith("**")) {
      if (line.includes("话题")) add("话题", line.slice(line.lastIndexOf("**") + 2));
      else if (/标题\s*\+\s*简介/.test(line)) label = "标题和简介";
      else if (line.includes("标题")) label = "标题";
      else if (line.includes("首评")) label = platform === "YouTube" ? "置顶首评" : "首评";
      else if (line.includes("正文")) label = "正文";
      else if (line.includes("简介")) label = "简介";
    }
  }
  return platforms;
}

let preferredPlatform;
const titleLimits = new Map([["抖音", 30], ["小红书", 20], ["YouTube", 100]]);
export function fieldSummary(platform, name, text) {
  const count = Array.from(text).length;
  const limit = name === "标题" ? titleLimits.get(platform) : undefined;
  return {
    label: name + " · " + count + (limit ? "/" + limit : "") + " 字",
    warning: limit && count > limit ? "超 " + (count - limit) + " 字" : "",
  };
}

export function showFields(panel, platform, fields, el, icon) {
  panel.replaceChildren();
  for (const { name, text, combined } of fields) {
    const head = el("div", "", "fieldHead");
    const value = el("div", text, "copyText");
    value.hidden = !!combined;
    const { label, warning } = fieldSummary(platform, name, text);
    const summary = el("span", label);
    if (warning) summary.append(el("strong", warning, "copyWarning"));
    const copy = el("button");
    const status = el("span", "复制" + name);
    status.setAttribute("aria-live", "polite");
    copy.append(icon("copy"), status);
    let reset;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = "已复制";
      } catch {
        if (!value.isConnected) return;
        value.hidden = false;
        window.getSelection()?.selectAllChildren(value);
        status.textContent = "手动复制";
      }
      clearTimeout(reset);
      reset = setTimeout(() => { status.textContent = "复制" + name; }, 1800);
    };
    head.append(summary, copy);
    panel.append(head, value);
  }
}
export async function loadCopy(panel, video, el, icon, preview, player, requested, onPlatform) {
  panel.textContent = "正在读取文案…";
  const original = el("a", "查看原文件");
  const index = video.extras.indexOf("distribution_pack.md");
  if (index >= 0) original.href = "/extra/" + video.id + "/" + index;
  else original.hidden = true;
  original.target = "_blank";
  original.rel = "noopener";
  try {
    const response = await fetch("/copy/" + video.id);
    if (!response.ok) throw Error();
    const platforms = new Map(await response.json());
    if (!platforms.size) {
      panel.replaceChildren(el("p", "未识别到平台文案"), original);
      return;
    }
    const tabs = el("div", "", "platforms"), body = el("div");
    function render(name) {
      const fields = platforms.get(name);
      showFields(body, name, fields, el, icon);
      showPreview(preview, name, fields, video, el, icon, player);
      onPlatform?.(name);
      if (panel.parentElement) panel.parentElement.scrollTop = 0;
    }
    const preferred = requested || preferredPlatform;
    const initial = platforms.has(preferred) ? preferred : platforms.keys().next().value;
    for (const [name, fields] of platforms) {
      const button = el("button", name);
      button.setAttribute("aria-pressed", String(name === initial));
      button.onclick = () => {
        preferredPlatform = name;
        for (const tab of tabs.children) tab.setAttribute("aria-pressed", String(button === tab));
        render(name);
      };
      tabs.append(button);
    }
    const jump = el("button", "查看预览", "jump");
    jump.prepend(icon("eye"));
    jump.onclick = () => preview.closest(".detail").scrollTop = 0;
    panel.replaceChildren(tabs, jump, body);
    render(initial);
  } catch {
    panel.replaceChildren(el("p", "文案读取失败，请刷新作品库后重试。"), original);
  }
}
// Only the original player decodes media and produces audio. Mirror its current frame.
function draw(player) {
  const canvas = document.querySelector("#compare canvas");
  if (!canvas?.offsetWidth || player.readyState < 2) return;
  const scale = Math.min(1, 720 / player.videoWidth, 1280 / player.videoHeight);
  const w = Math.round(player.videoWidth * scale), h = Math.round(player.videoHeight * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  canvas.getContext("2d").drawImage(player, 0, 0, w, h);
  canvas.previousElementSibling.hidden = true;
}
export function mirrorFrame(player) {
  for (const event of ["loadeddata", "seeked", "pause"]) player.addEventListener(event, () => draw(player));
  if (player.requestVideoFrameCallback) {
    function update() {
      draw(player);
      player.requestVideoFrameCallback(update);
    }
    player.requestVideoFrameCallback(update);
  } else player.addEventListener("timeupdate", () => draw(player));
  new ResizeObserver(() => draw(player)).observe(document.querySelector("#compare"));
}

function showPreview(preview, name, fields, video, el, icon, player) {
  const text = (label) => fields.find((f) => f.name === label)?.text ?? "";
  const x = name === "X", red = name === "小红书";
  const youtube = name === "YouTube";
  const modes = youtube ? [] : x ? fields.map((field) => field.name) : ["视频", "封面"];
  const tabs = el("div", "", "modes");
  const frame = el("div", "", "device");
  const top = el("div", "", "previewHead");
  const jump = el("button", "查看文案", "jump");
  const viewport = el("div", "", "deviceViewport");
  viewport.append(frame);
  top.append(el("strong", youtube ? "YouTube / Shorts" : name));
  if (modes.length) top.append(tabs);
  preview.replaceChildren(top, viewport, jump);
  const byline = el("div", "", "byline");
  const mark = el("img");
  mark.src = "/mark.svg";
  mark.alt = "";
  byline.append(mark, "HuiArk");
  const title = el("strong", text("标题"));
  const playing = el("button", "", "mirror");
  playing.setAttribute("aria-label", "播放或暂停原片");
  playing.onclick = () => player.paused ? player.play().catch(() => {}) : player.pause();
  const placeholder = el("img");
  placeholder.src = player.poster;
  placeholder.alt = "视频缩略图";
  const center = el("span", "", "centerPlay centerMirror");
  center.setAttribute("aria-hidden", "true");
  center.append(icon("play"), document.querySelector("#normalCenterPlay .replayGlyph").cloneNode(true));
  playing.append(placeholder, el("canvas"), center);
  function render(i) {
    for (const [j, tab] of [...tabs.children].entries()) tab.setAttribute("aria-pressed", String(i === j));
    frame.replaceChildren();
    if (x) {
      frame.className = "device tweetPost";
      frame.append(byline, el("div", fields[i].text, "postText"), playing);
    } else if (youtube) {
      frame.className = "device clipPost youtube";
      const header = el("div", "", "feedHead");
      header.append(icon("arrow"), el("strong", "Shorts"), icon("search"));
      const actions = el("div", "", "social");
      for (const key of ["like", "dislike", "chat", "share"]) actions.append(icon(key));
      byline.append(el("span", "订阅", "subscribe"));
      const overlay = el("div", "", "overlay");
      overlay.append(byline, title, el("div", text("简介"), "intro"));
      const bottom = el("div", "", "feedBottom");
      bottom.append("首页", el("strong", "Shorts"), "⊕", "订阅", "我的");
      frame.append(playing, header, actions, overlay, bottom);
    } else if (i === 1) {
      const index = video.extras.findIndex((file) => file.includes(red ? "3x4" : "4x3"));
      const cover = el("img");
      cover.src = index >= 0 ? "/extra/" + video.id + "/" + index : "/poster/" + video.id;
      cover.alt = name + "封面";
      frame.className = "device coverPost " + (red ? "portrait" : "landscape");
      const card = el("div", "", "feedCard");
      card.append(cover, title, byline);
      const caption = el("small", index < 0 ? "未配封面 · 使用视频缩略图" : red ? "3:4 竖封面" : "4:3 横封面");
      if (index >= 0) {
        const save = el("a", "下载封面原图");
        save.href = cover.src;
        save.download = video.extras[index];
        caption.append(" · ", save);
      }
      frame.append(card, caption);
    } else {
      frame.className = "device clipPost " + (red ? "note" : "short");
      const header = el("div", "", "feedHead");
      header.append(icon("arrow"), el("span", red ? "" : "关注　 推荐"), icon("search"));
      const overlay = el("div", "", "overlay");
      overlay.append(byline, title, el("div", text(red ? "正文" : "简介"), "intro"));
      const actions = el("div", "", "social");
      for (const key of red ? ["heart", "star", "chat"] : ["heart", "chat", "star", "share"])
        actions.append(icon(key));
      const bottom = el("div", red ? "说点什么…" : "首页　　 朋友　　 ＋　　 消息　　 我", "feedBottom");
      if (red) bottom.append(actions);
      else frame.append(actions);
      frame.append(playing, header, overlay, bottom);
    }
    draw(player);
  }
  modes.forEach((mode, i) => {
    const button = el("button", mode);
    button.onclick = () => render(i);
    tabs.append(button);
  });
  render(0);
}
