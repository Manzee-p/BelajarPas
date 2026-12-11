(() => {
  const storageKey = "belajarpas-demo-state";
  let fallbackState = {};

  function read() {
    try { return JSON.parse(sessionStorage.getItem(storageKey) || "{}"); }
    catch { return fallbackState; }
  }

  function write(patch) {
    fallbackState = { ...read(), ...patch };
    try { sessionStorage.setItem(storageKey, JSON.stringify(fallbackState)); }
    catch { /* The current page can still render if browser storage is unavailable. */ }
  }

  function clear() {
    fallbackState = {};
    try { sessionStorage.removeItem(storageKey); }
    catch { /* Storage may be unavailable for local file previews. */ }
  }

  window.BelajarPas = { read, write, clear };
})();
