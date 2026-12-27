const CACHE="bloom-v8";
const ASSETS=[".", "index.html", "style.css?v=8", "data.js?v=8", "audio-data.js?v=8", "logic.js?v=8", "app.js?v=8", "manifest.json", "icon.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// 网络优先：在线时总能拿到最新课程代码并刷新缓存；离线时回退到缓存，旧版本不会卡住更新
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;
  e.respondWith(fetch(e.request).then(res=>{const copy=res.clone();
    caches.open(CACHE).then(c=>c.put(e.request,copy));return res;
  }).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));});
