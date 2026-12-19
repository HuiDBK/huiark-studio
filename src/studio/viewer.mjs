import { setupCenterPlay } from "./transport.mjs";

function paintSeek(seek) {
  const min = Number(seek.min), max = Number(seek.max);
  const fraction = !seek.disabled && max > min ? (seek.valueAsNumber - min) / (max - min) : 0;
  seek.style.setProperty("--seek-progress", Math.max(0, Math.min(100, fraction * 100)) + "%");
}


function updatePlayIcon(button, playing, label, ended) {
  button.toggleAttribute("data-ended", !playing && ended);
  button.toggleAttribute("data-playing", playing);
  button.setAttribute("aria-label", label);
  button.title = label;
}

// Temporary constraints must never overwrite the user's preferred layout.
export function effectiveLayout(preferred, available, compact) {
  if (!available) return "original";
  if (preferred === "compare" && !compact) return "compare";
  return preferred === "platform" || preferred === "compare" ? "platform" : "original";
}

export function setupViewer(dialog, player, preference, clock) {
  const find = (selector) => dialog.querySelector(selector);
  const buttons = [...dialog.querySelectorAll("[data-layout]")];
  let preferred = preference("viewer"), available = false, compact = false;
  function update() {
    const layout = effectiveLayout(preferred, available, compact);
    dialog.dataset.layout = layout;
    find("#compare").hidden = layout === "original";
    for (const button of buttons) {
      const mode = button.dataset.layout;
      button.setAttribute("aria-pressed", String(!dialog.hasAttribute("data-version-compare") && mode === layout));
      button.disabled = mode !== "original" && (!available || (mode === "compare" && compact));
      button.title = !button.disabled ? button.dataset.tip
        : !available ? "当前版本没有可预览的平台文案" : "加宽窗口后可并排对照";
    }
  }
  for (const button of buttons) {
    button.onclick = () => {
      preferred = button.dataset.layout;
      preference("viewer", preferred);
      update();
      if (preferred !== "original") find("#copyTab").click();
      dialog.querySelector(".detail").scrollTop = 0;
    };
  }
  new ResizeObserver(([entry]) => {
    if (!entry.contentRect.width) return;
    compact = entry.contentRect.width <= 540;
    update();
  }).observe(find(".stage"));

  const seek = find("#seek"), volume = find("#level"), play = find("#playToggle");
  const toggle = () => player.paused ? player.play().catch(() => {}) : player.pause();
  const updateCenter = setupCenterPlay({ button: find("#normalCenterPlay"), surfaces: [find(".screen")], toggle });
  let fresh = true;
  function playback() {
    const playing = !player.paused && !player.ended;
    if (playing) fresh = false;
    play.disabled = player.readyState < 1 || !!player.error;
    updatePlayIcon(play, playing, playing ? "暂停" : player.ended ? "重播" : "播放", player.ended);
    updateCenter({ paused: !playing, available: !play.disabled, fresh, ended: player.ended });
  }
  function sync() {
    if (!Number.isFinite(player.duration)) {
      seek.disabled = true;
      seek.value = 0;
      paintSeek(seek);
      find("#elapsed").textContent = "00:00";
      return;
    }
    seek.disabled = false;
    seek.max = player.duration;
    seek.value = player.currentTime;
    paintSeek(seek);
    find("#elapsed").textContent = (player.currentTime ? clock(player.currentTime) : "00:00") + " / " + clock(player.duration);
  }
  const mute = find("#mute");
  function syncVolume() {
    const silent = player.muted || !player.volume;
    volume.value = silent ? 0 : player.volume;
    mute.toggleAttribute("data-muted", silent);
    mute.title = silent ? "取消静音" : "静音";
    mute.setAttribute("aria-label", mute.title);
  }
  mute.onclick = () => {
    if (!player.volume) player.volume = 1;
    player.muted = !mute.hasAttribute("data-muted");
  };
  seek.oninput = () => { paintSeek(seek); player.currentTime = seek.valueAsNumber; };
  volume.oninput = () => {
    player.muted = false;
    player.volume = volume.valueAsNumber;
  };
  play.onclick = toggle;
  for (const event of ["play", "playing", "pause", "ended", "loadedmetadata", "seeked", "error"])
    player.addEventListener(event, playback);
  for (const event of ["emptied", "loadstart"])
    player.addEventListener(event, () => { fresh = true; playback(); });
  playback();
  for (const event of ["timeupdate", "durationchange", "emptied"]) player.addEventListener(event, sync);
  player.addEventListener("volumechange", syncVolume);
  sync();
  syncVolume();
  return (ready) => {
    available = ready;
    update();
  };
}

// The shared cursor uses the left video's time. Do not seek past either clip.
export function comparisonWindow(leftDuration, rightDuration, offset) {
  if (![leftDuration, rightDuration, offset].every(Number.isFinite)) return null;
  const start = Math.max(0, -offset);
  const end = Math.min(leftDuration, rightDuration - offset);
  return end > start ? { start, end } : null;
}

// State follows the actual media elements, not merely the last button pressed.
export function versionPlaybackState({ error, loading, linked, seeking, ended, requested, started, buffering, active }) {
  if (error) return "error";
  if (loading) return "loading";
  if (seeking) return "seeking";
  if (linked && ended) return "ended";
  if (requested && !started) return "starting";
  if (buffering) return "buffering";
  return active ? "playing" : linked ? "paused" : "independent";
}

export function setupVersionComparison(dialog, original) {
  const find = (id) => dialog.querySelector("#" + id);
  const panel = find("versionComparison"), open = find("openVersionComparison");
  const toolbar = find("toolbarVersionComparison"), modeButtons = [...dialog.querySelectorAll("#layouts [data-layout]")];
  const panes = [...panel.querySelectorAll(".versionPane")];
  const players = panes.map((pane) => pane.querySelector("video"));
  const selectors = panes.map((pane) => pane.querySelector("select"));
  const paneStates = panes.map((pane) => pane.querySelector(".versionPaneState"));
  const pairArea = panel.querySelector(".versionPair");
  const frames = panes.map((pane) => pane.querySelector(".versionFrame"));
  const speakers = panes.map((pane) => pane.querySelector(".versionSound"));
  const times = find("versionTimes");
  const [left, right] = players;
  const offsetField = find("versionOffset"), linkedButton = find("versionLinked"), alignment = find("versionAlignment");
  const seek = find("versionSeek"), play = find("versionPlay"), badge = find("versionState"), notice = find("versionNotice");
  const compareCenter = setupCenterPlay({ button: find("compareCenterPlay"), surfaces: frames, toggle: () => play.click() });
  const busySince = [0, 0], busyTimers = [0, 0];
  const ratios = new Map();
  const waiting = new Set();
  const words = { error: "无法播放", loading: "正在加载", seeking: "正在定位", ended: "已播放完毕",
    starting: "正在开始", buffering: "缓冲中", playing: "播放中", paused: "已暂停", independent: "独立播放" };
  let base, choices = [], pair = [], pending = [null, null], sync = true, audible = 0, offset = 0;
  let showing = false, requested = false, started = false, ended = false, frame = 0, epoch = 0, fresh = true;
  let problem = "", switching = false, priorTab, priorPlatform;

  const range = () => comparisonWindow(left.duration, right.duration, offset);
  const label = (file) => file.version + " · " + file.format;
  const stamp = (time) => {
    if (!Number.isFinite(time)) return "—";
    const nums = [Math.floor(time / 60), Math.floor(time % 60)];
    return nums.map((n) => String(n).padStart(2, "0")).join(":");
  };
  const setText = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  function sound() {
    for (const [i, player] of players.entries()) {
      player.muted = i !== audible;
      speakers[i].setAttribute("aria-pressed", String(i === audible));
    }
  }
  for (const [i, speaker] of speakers.entries()) speaker.onclick = () => { audible = i; sound(); };

  function layoutPair() {
    if (!showing) return;
    const values = pair.map((file) => file.width > 0 && file.height > 0 ? file.width / file.height : ratios.get(file.id) ?? 9 / 16);
    const [lr, rr] = values, max = Math.max(...values);
    pairArea.style.setProperty("--left-ratio", lr);
    pairArea.style.setProperty("--right-ratio", rr);
    pairArea.style.setProperty("--sum-ratio", lr + rr);
    pairArea.style.setProperty("--max-ratio", max);
    const w = pairArea.clientWidth, h = pairArea.clientHeight, gap = 10;
    const side = Math.min(h - 35, (w - gap) / (lr + rr));
    const stack = Math.min((h - gap - 70) / 2, w / max);
    pairArea.toggleAttribute("data-stacked", w > 0 && w <= 720 && stack > 1.08 * side);
  }
  new ResizeObserver(layoutPair).observe(pairArea);
  function reflectBuffer(i, busy, failure) {
    const marker = paneStates[i];
    if (!busy || failure) {
      busySince[i] = 0;
      clearTimeout(busyTimers[i]);
    } else if (!busySince[i]) {
      busySince[i] = performance.now();
      busyTimers[i] = setTimeout(render, 260);
    }
    const visible = busy && performance.now() - busySince[i] >= 250 && !failure;
    marker.hidden = !(visible || failure);
    marker.toggleAttribute("data-busy", visible);
    setText(marker, failure ? "加载失败" : "");
  }

  function mode() {
    toolbar.setAttribute("aria-pressed", String(showing));
    open.setAttribute("aria-pressed", String(showing));
    open.textContent = showing ? "退出版本对比" : "对比版本";
    for (const button of modeButtons)
      button.setAttribute("aria-pressed", String(!showing && button.dataset.layout === dialog.dataset.layout));
    for (const button of dialog.querySelectorAll("#versions [data-version]")) {
      button.setAttribute("aria-pressed", String(button.dataset.version === (showing ? pair[0]?.version : base?.version)));
    }
  }
  function render() {
    if (!showing) return;
    const bounds = range(), failed = players.some((v) => v.error);
    const loading = players.some((v) => !v.error && v.readyState < 2);
    const active = players.some((v) => !v.paused && !v.ended);
    const seeking = players.some((v) => v.seeking);
    const buffering = players.some((v) => !v.paused && (waiting.has(v) || (v.readyState < 3 && !v.ended)));
    const state = versionPlaybackState({ error: failed || !!problem, loading: loading && !requested, linked: sync,
      seeking, ended, requested, started, buffering, active });
    if (badge.dataset.state !== state) badge.dataset.state = state;
    setText(badge, state === "loading" && switching ? "正在切换版本" : words[state]);
    if (!loading) switching = false;
    play.disabled = !requested && (!bounds || failed || loading);
    seek.disabled = !bounds || failed || loading;
    if (bounds) {
      seek.min = bounds.start;
      seek.max = bounds.end;
      seek.value = left.currentTime;
    }
    paintSeek(seek);
    if (requested) fresh = false;
    updatePlayIcon(play, requested, requested ? "同步暂停" : ended ? "同步重播" : "同步播放", ended);
    compareCenter({ paused: !requested, available: sync && !play.disabled, fresh, ended });
    setText(notice, problem || (failed ? "视频未能加载，可以改选其他版本。"
      : !loading && sync && !bounds ? "当前偏移没有重叠片段，调整偏移或关闭同步。" : ""));
    for (const [i, player] of players.entries()) {
      const busy = player.readyState < 2 || player.seeking
        || !player.paused && (waiting.has(player) || player.readyState < 3) && !player.ended;
      reflectBuffer(i, busy, !!player.error);
    }
    const time = bounds ? offset
      ? "左 " + stamp(left.currentTime) + " · 右 " + stamp(right.currentTime)
      : stamp(left.currentTime) + " / " + stamp(bounds.end) : "—";
    setText(times, time);
  }
  function position(cursor, force = false) {
    const bounds = range();
    if (!bounds) return;
    const at = Math.min(bounds.end, Math.max(bounds.start, cursor));
    if (Math.abs(left.currentTime - at) > 0.001) left.currentTime = at;
    const target = Math.min(right.duration, Math.max(0, at + offset));
    if (Math.abs(right.currentTime - target) > (force ? 0.001 : 0.22)) right.currentTime = target;
  }
  function stop() {
    epoch++;
    requested = started = false;
    waiting.clear();
    cancelAnimationFrame(frame);
    for (const player of players) player.pause();
  }
  function tick() {
    if (!showing || !requested || !sync) return;
    const bounds = range();
    if (bounds && (left.ended || right.ended || left.currentTime >= bounds.end)) {
      ended = true;
      stop();
      position(bounds.end, true);
      render();
      return;
    }
    if (bounds && players.every((v) => v.readyState >= 3 && !v.seeking) && !waiting.size)
      position(left.currentTime);
    render();
    frame = requestAnimationFrame(tick);
  }
  function updateLinked() {
    linkedButton.setAttribute("aria-pressed", String(sync));
    linkedButton.title = sync ? "关闭联动播放" : "开启联动播放";
    alignment.hidden = !sync;
    if (!sync) alignment.open = false;
    for (const player of players) player.controls = !sync;
    find("versionTransport").hidden = !sync;
    offsetField.disabled = !sync;
    sound();
    if (sync) position(left.currentTime, true);
    render();
  }
  function load(i, file, at) {
    pending[i] = at;
    const player = players[i];
    player.poster = "/poster/" + file.id;
    player.src = "/video/" + file.id;
  }
  function select(i, file) {
    if (!file || file.id === pair[i]?.id) return;
    const other = 1 - i;
    const was = [...pair], at = players.map((v) => v.currentTime);
    stop();
    ended = false;
    problem = "";
    switching = true;
    const swap = was[other]?.version === file.version;
    pair[i] = file;
    if (swap) {
      pair[other] = was[i];
      offset = -offset;
      audible = 1 - audible;
    } else {
      offset = 0;
    }
    offsetField.value = String(offset);
    load(i, pair[i], at[other]);
    if (swap) load(other, pair[other], at[i]);
    for (const [index, selector] of selectors.entries()) selector.value = pair[index].id;
    sound();
    mode();
    layoutPair();
    render();
  }
  function close() {
    if (!showing) return;
    showing = false;
    stop();
    compareCenter({ paused: true, available: false, fresh: false });
    for (const i of [0, 1]) reflectBuffer(i, false, false);
    alignment.open = false;
    panel.hidden = true;
    delete dialog.dataset.versionCompare;
    if (priorPlatform?.isConnected && priorPlatform.getAttribute("aria-pressed") !== "true") priorPlatform.click();
    priorTab?.click();
    priorTab = priorPlatform = null;
    mode();
    for (const player of players) {
      player.removeAttribute("src");
      player.removeAttribute("poster");
      player.load();
    }
  }
  open.onclick = toolbar.onclick = () => {
    if (showing) { close(); return; }
    if (!base || choices.length < 2) return;
    original.pause();
    priorTab = find("copyPanel").hidden ? find("filesTab") : find("copyTab");
    priorPlatform = dialog.querySelector("#copyPanel .platforms [aria-pressed=true]");
    find("filesTab").click();
    sync = true;
    offset = audible = 0;
    ended = false;
    problem = "";
    switching = false;
    fresh = true;
    pair = [base, choices.find((file) => file.version !== base.version)];
    offsetField.value = "0";
    for (const [i, selector] of selectors.entries()) {
      selector.replaceChildren(...choices.map((file) => new Option(label(file), file.id)));
      selector.value = pair[i].id;
    }
    showing = true;
    panel.hidden = false;
    dialog.dataset.versionCompare = "";
    for (const [i, file] of pair.entries()) load(i, file, 0);
    mode();
    updateLinked();
    layoutPair();
    dialog.querySelector(".detail").scrollTop = 0;
  };
  // Restore the pre-comparison tab after the layout button's own default action.
  for (const button of modeButtons) button.addEventListener("click", close);
  for (const [i, selector] of selectors.entries())
    selector.onchange = () => select(i, choices.find((file) => file.id === selector.value));
  linkedButton.onclick = () => {
    stop();
    ended = false;
    problem = "";
    sync = !sync;
    updateLinked();
  };
  offsetField.onchange = () => {
    stop();
    ended = false;
    const next = offsetField.valueAsNumber;
    if (Number.isFinite(next)) offset = next;
    offsetField.value = String(offset);
    position(left.currentTime, true);
    render();
  };
  seek.oninput = () => {
    ended = false;
    position(seek.valueAsNumber, true);
    render();
  };
  play.onclick = async () => {
    if (requested) { stop(); render(); return; }
    const bounds = range();
    if (!bounds) return;
    const fromStart = ended || left.ended || right.ended || left.currentTime >= bounds.end;
    ended = false;
    problem = "";
    position(fromStart ? bounds.start : left.currentTime, true);
    const startEpoch = ++epoch;
    requested = true;
    render();
    try {
      await Promise.all(players.map((player) => player.play()));
      if (epoch !== startEpoch) return;
      started = true;
      tick();
    } catch {
      if (epoch !== startEpoch) return;
      stop();
      problem = "没有成功开始播放，请重试，或关闭同步后单独播放。";
      render();
    }
  };
  for (const [i, player] of players.entries()) {
    player.addEventListener("loadedmetadata", () => {
      if (!showing || pending[i] === null) return;
      const at = pending[i];
      pending[i] = null;
      if (player.videoWidth && player.videoHeight) {
        ratios.set(pair[i].id, player.videoWidth / player.videoHeight);
        layoutPair();
      }
      if (at && Number.isFinite(player.duration)) player.currentTime = Math.min(at, Math.max(0, player.duration - 0.04));
      if (sync && pending.every((value) => value === null)) position(left.currentTime, true);
      render();
    });
    for (const event of ["loadeddata", "durationchange", "emptied", "seeking", "seeked", "timeupdate", "play"])
      player.addEventListener(event, render);
    player.addEventListener("waiting", () => { waiting.add(player); render(); });
    for (const event of ["canplay", "playing"])
      player.addEventListener(event, () => { waiting.delete(player); render(); });
    player.addEventListener("pause", () => {
      waiting.delete(player);
      if (showing && requested && started && player.paused && !player.ended) stop();
      render();
    });
    player.addEventListener("ended", () => {
      if (showing && sync && requested) { ended = true; stop(); }
      render();
    });
    player.addEventListener("error", () => { if (showing && player.error) { stop(); render(); } });
  }
  return {
    close,
    selectLeft(file) {
      if (!showing) return false;
      select(0, choices.find((candidate) => candidate.version === file.version));
      return true;
    },
    configure(file, alternatives) {
      base = file;
      choices = [file, ...alternatives];
      open.hidden = toolbar.hidden = !alternatives.length;
    },
  };
}
