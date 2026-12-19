// Keep the frame clear once a paused shot is being inspected. The native
// button stays reachable by keyboard; CSS reveals it on :focus-visible.
export function setupCenterPlay({ button, surfaces, toggle }) {
  let last = "off", timer;
  button.hidden = true;
  button.type = "button";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!button.hidden) toggle();
  });

  const controls = "button, a, input, select, textarea, label, video[controls], audio[controls], [role=button], [role=slider], [contenteditable]";
  for (const surface of new Set(surfaces)) {
    surface.addEventListener("click", (event) => {
      if (button.hidden || event.defaultPrevented || event.target.closest?.(controls)) return;
      event.stopPropagation();
      toggle();
    });
  }

  return ({ paused, available, fresh, ended = false }) => {
    const replay = available && paused && ended;
    const next = !available ? "off" : !paused ? "playing" : fresh ? "fresh" : "paused";
    if (next === last && button.hasAttribute("data-ended") === replay) return;
    button.toggleAttribute("data-ended", replay);
    clearTimeout(timer);
    button.hidden = !available;
    button.setAttribute("aria-label", replay ? "重播" : paused ? "播放" : "暂停");
    button.toggleAttribute("data-playing", next === "playing");
    const pulse = last === "playing" && next === "paused";
    button.toggleAttribute("data-visible", next === "fresh" || pulse);
    if (pulse) timer = setTimeout(() => button.removeAttribute("data-visible"), 850);
    last = next;
  };
}
