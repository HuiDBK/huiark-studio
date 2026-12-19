// One history entry per dialog visit. Switching files or tabs updates that entry.
export function studioNavigation(browser, show, hide) {
  const { history, location } = browser;
  let groups, currentHash, visit;

  function home() {
    visit = null;
    currentHash = "";
    if (location.hash || history.state?.studioFile)
      history.replaceState(null, "", location.pathname + location.search);
    hide();
  }

  function restore() {
    if (!groups || location.hash === currentHash) return;
    const params = new URLSearchParams(location.hash.slice(1));
    const file = params.get("file");
    if (!file) return home();
    const group = groups.find((g) => g.some((v) => v.key === file))
      ?? groups.find((g) => g.some((v) => v.id === file));
    if (!group) return home();
    const platform = params.get("platform");
    const video = group.find((v) => v.key === file) ?? group.find((v) => v.id === file);
    show(group, video, {
      copy: params.get("tab") === "copy" || !!platform,
      platform,
    });
  }
  browser.addEventListener("popstate", restore);
  browser.addEventListener("hashchange", restore);

  return {
    load(library) {
      groups = library;
      currentHash = undefined;
      restore();
    },
    begin({ key }, restoring) {
      const token = {};
      visit = token;
      currentHash = location.hash;
      let push = !restoring && !location.hash;
      const fromList = push || history.state?.studioFromList === true;
      return (copy, platform) => {
        // Ignore late copy responses and tab resets from a previous dialog.
        if (visit !== token || currentHash !== location.hash) return;
        const params = new URLSearchParams({ file: key });
        if (copy) {
          params.set("tab", "copy");
          if (platform) params.set("platform", platform);
        }
        currentHash = "#" + params;
        const state = { studioFile: key, studioFromList: fromList };
        if (push) history.pushState(state, "", currentHash);
        else if (location.hash !== currentHash || history.state?.studioFile !== key)
          history.replaceState(state, "", currentHash);
        push = false;
      };
    },
    close() {
      if (history.state?.studioFromList) history.back();
      else home(); // Direct links have no guaranteed in-app predecessor.
    },
  };
}
