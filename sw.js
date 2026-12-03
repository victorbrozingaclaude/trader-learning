// Trader Learning: guarda o app no aparelho para abrir sem internet. Versão 659aab5319
const CACHE = 'tl-659aab5319';
const CORE = ["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tl-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// página: tenta a versão nova (até 3 s); sem internet ou lenta, abre a guardada
function pagina(req) {
  return caches.open(CACHE).then(c => new Promise(resolve => {
    let done = false;
    const fallback = () => c.match('index.html').then(r => r || c.match('./'));
    const t = setTimeout(() => fallback().then(r => { if (r && !done) { done = true; resolve(r); } }), 3000);
    fetch(req).then(r => {
      if (r && r.ok) c.put('index.html', r.clone());
      if (!done) { done = true; clearTimeout(t); resolve(r); }
    }).catch(() => fallback().then(r => { if (!done) { done = true; clearTimeout(t); resolve(r || Response.error()); } }));
  }));
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') { e.respondWith(pagina(req)); return; }
  // fontes do Google e arquivos do app: usa o guardado, busca e guarda o que faltar
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
      return r;
    }))));
  }
});
