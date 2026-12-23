// Guarda as telas para abrir sem internet. Com sinal, sempre usa a versão nova do servidor.
const CAIXA = "granja-telas", TELAS = ["/", "/logica.js", "/planilha.js", "/dados.js", "/foto.js", "/telas.js", "/app.js", "/manifesto.webmanifest", "/icones/192.png", "/fontes/fontes.css", "/fontes/barlow-400.woff2", "/fontes/barlow-500.woff2", "/fontes/barlow-600.woff2", "/fontes/barlow-semi-condensed-600.woff2", "/fontes/barlow-semi-condensed-700.woff2"];
addEventListener("install", (e) => { skipWaiting(); e.waitUntil(caches.open(CAIXA).then((c) => c.addAll(TELAS.map((u) => new Request(u, { cache: "reload" }))))); });
addEventListener("activate", (e) => e.waitUntil(clients.claim()));
addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  e.respondWith((async () => {
    const c = await caches.open(CAIXA), guardado = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request).then((r) => { if (r.ok && r.type === "basic") e.waitUntil(c.put(e.request, r.clone())); return r; });
    if (!guardado) return rede;
    rede.catch(() => { });
    // Sinal fraco: depois de 4 segundos abre o que está guardado.
    return Promise.race([rede, new Promise((r) => setTimeout(r, 4000, guardado))]).catch(() => guardado);
  })());
});
