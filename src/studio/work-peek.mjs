// A thumbnail must never change the playback surface, even in a narrow comparison.
export function peekSpace(strip, viewport, frame) {
  const left = strip.right + 10;
  const width = Math.min(248, Math.floor(frame.left - left - 12));
  if (!strip.width || !frame.width || width < 100 || viewport.height < 60) return null;
  return { left, width, compact: width < 212 || viewport.height < 96 };
}

export function setupWorkPeek(dialog, clock) {
  const strip = dialog.querySelector("#strip");
  const viewport = dialog.querySelector(".mediaViewport");
  const screen = dialog.querySelector(".screen");
  const platform = dialog.querySelector("#compare");
  const peek = dialog.querySelector("#workPeek");
  const cover = peek.querySelector("img");
  const picker = dialog.querySelector("#workPicker select");
  let timer, current, space;

  function close() {
    const wasOpen = !!current || !!timer;
    clearTimeout(timer);
    timer = current = null;
    peek.removeAttribute("data-open");
    return wasOpen;
  }

  function measure() {
    // Use the actual leftmost pane, not the window width: the inspector, aspect
    // ratio, platform controls and comparison mode all affect usable space.
    const area = viewport.getBoundingClientRect();
    const frame = dialog.dataset.layout === "platform" ? platform : screen;
    space = peekSpace(strip.getBoundingClientRect(), area, frame.getBoundingClientRect());
    picker.parentElement.toggleAttribute("data-tight", !space && !!strip.clientWidth);
    for (const button of strip.children) {
      if (space) button.removeAttribute("title");
      else button.title = button.getAttribute("aria-label");
    }
    position();
  }

  function position() {
    if (!current) return;
    if (!space) return close();
    const area = viewport.getBoundingClientRect();
    const rect = current.getBoundingClientRect();
    const middle = rect.top + rect.height / 2;
    if (!rect.width || rect.bottom <= area.top || rect.top >= area.bottom) return close();
    peek.toggleAttribute("data-compact", space.compact);
    peek.style.left = space.left + "px";
    peek.style.width = space.width + "px";
    peek.style.top = Math.max(area.top, Math.min(area.bottom - peek.offsetHeight, middle - peek.offsetHeight / 2)) + "px";
    peek.setAttribute("data-open", "");
  }

  function bind(button, file, count) {
    picker.add(new Option(file.title));
    button.title = file.title;
    function show() {
      timer = null;
      if (!space) return;
      current = button;
      const image = button.querySelector("img");
      cover.hidden = image.complete && !image.naturalWidth;
      if (!cover.hidden) cover.src = image.src;
      peek.querySelector("strong").textContent = file.title;
      const meta = [count + " 个版本"];
      if (file.seconds > 0) meta.unshift(clock(file.seconds));
      peek.querySelector("small").textContent = meta.join(" · ");
      position();
    }
    button.onpointerenter = (event) => {
      if (event.pointerType === "touch" || current === button || !space) return;
      close();
      timer = setTimeout(show, 150);
    };
    button.onfocus = () => {
      if (button.matches(":focus-visible")) {
        close();
        show();
      }
    };
    button.onpointerleave = button.onblur = close;
  }

  cover.onerror = () => { cover.hidden = true; };
  const observer = new ResizeObserver(measure);
  for (const node of [strip, viewport, screen, platform]) observer.observe(node);
  strip.addEventListener("scroll", () => {
    if (current?.matches(":focus-visible")) position();
    else close();
  });
  dialog.addEventListener("pointerdown", close);
  picker.onchange = () => strip.children[picker.selectedIndex]?.click();
  return { bind, close, picker, measure };
}
