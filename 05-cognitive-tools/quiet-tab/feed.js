(() => {
  const attr = "data-quiet-tab-route";
  let applied = "";
  let root;
  function update() {
    const doc = document.documentElement;
    if (!doc) return;
    const {hostname, pathname} = location;
    let route = "";
    if (hostname === "www.youtube.com") {
      if (pathname === "/") route = "youtube-home";
      else if (/^\/shorts(?:\/|$)/.test(pathname)) route = "youtube-shorts";
    } else if (hostname === "www.reddit.com" && pathname === "/") {
      route = "reddit-home";
    }
    if (route === applied && root === doc) return;
    root = doc;
    applied = route;
    if (route) doc.setAttribute(attr, route);
    else doc.removeAttribute(attr);
  }

  // Chromium's Navigation API covers same-document history changes without polling.
  globalThis.navigation?.addEventListener("currententrychange", update);
  addEventListener("popstate", update);
  addEventListener("pageshow", update);
  document.addEventListener("yt-navigate-finish", update);
  document.addEventListener("DOMContentLoaded", update, {once:true});
  update();
})();
