// Offline cache. The small app shell is refreshed with every update; the 12 MB readers are
// cached separately and only downloaded again when they change.
const SHELL = "wpl-shell-38f6e20a03", LIBS = "wpl-libs-c1f41b3288";
const SHELL_FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"], LIB_FILES = ["lang/eng-traineddata-gz.wasm", "lib/core/tesseract-core-lstm.wasm.js", "lib/core/tesseract-core-simd-lstm.wasm.js", "lib/ocr-worker.js", "lib/pdf.min.js", "lib/pdf.worker.min.js", "lib/tesseract.min.js", "lib/worker.min.js", "lib/zxing.min.js"];
self.addEventListener("install", e => e.waitUntil((async () => {
  await (await caches.open(SHELL)).addAll(SHELL_FILES.map(u => new Request(u, { cache: "reload" })));
  const lc = await caches.open(LIBS);
  for (const u of LIB_FILES) if (!(await lc.match(u))) await lc.add(new Request(u, { cache: "reload" }));
  await self.skipWaiting();
})()));
// The handwriting reader (~85 MB) is not downloaded with the app: it is saved the first time it is used, then kept.
const HW = "wpl-hw-633f20e582";
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== LIBS && k !== HW).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).pathname.includes("/hw/")) {
    e.respondWith(caches.open(HW).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
