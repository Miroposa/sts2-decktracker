const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("tracker", {
  onProgress: (handler) => ipcRenderer.on("setup-progress", (_event, payload) => handler(payload)),
  onLive: (handler) => ipcRenderer.on("live-state", (_event, payload) => handler(payload)),
  onGuides: (handler) => ipcRenderer.on("guides-updated", (_event, payload) => handler(payload)),
  onArt: (handler) => ipcRenderer.on("art-updated", (_event, payload) => handler(payload)),
  ready: () => ipcRenderer.invoke("app-ready"),
  setManualOffers: (ids) => ipcRenderer.invoke("set-manual-offers", ids),
  setAlwaysOnTop: (value) => ipcRenderer.invoke("set-always-on-top", value),
  imageUrl: (kind, slug, variant) => ipcRenderer.invoke("image-url", kind, slug, variant),
  fetchGuideRun: (hash) => ipcRenderer.invoke("fetch-guide-run", hash),
  setLanguage: (lang) => ipcRenderer.invoke("set-language", lang),
  characterStats: () => ipcRenderer.invoke("character-stats"),
  runHistory: () => ipcRenderer.invoke("run-history"),
});