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
    const id = params.get("file");
    const group = groups.find((g) => g.some((v) => v.id === id));
    if (!group) return home();
    const platform = params.get("platform");
    show(group, group.find((v) => v.id === id), {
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
    begin(id, restoring) {
      const token = {};
      visit = token;
      currentHash = location.hash;
      let push = !restoring && !location.hash;
      const fromList = push || history.state?.studioFromList === true;
      return (copy, platform) => {
        // Ignore late copy responses and tab resets from a previous dialog.
        if (visit !== token || currentHash !== location.hash) return;
        const params = new URLSearchParams({ file: id });
        if (copy) {
          params.set("tab", "copy");
          if (platform) params.set("platform", platform);
        }
        currentHash = "#" + params;
        const state = { studioFile: id, studioFromList: fromList };
        if (push) history.pushState(state, "", currentHash);
        else if (location.hash !== currentHash || history.state?.studioFile !== id)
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
