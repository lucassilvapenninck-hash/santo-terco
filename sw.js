// Ao publicar mudanças, suba a versão: os aparelhos trocam sozinhos para a nova.
const V='terco-v4';
const CORE=['./','index.html','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const fresh=(r,key)=>fetch(r.url,{cache:'no-cache',credentials:'same-origin'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(key||r,cp))}return res});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 const fonts=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
 if(u.origin!==location.origin&&!fonts)return;
 // páginas, scripts e manifesto: sempre a versão mais nova da rede; o cache só serve offline
 if(r.mode==='navigate'){e.respondWith(fresh(r,'index.html').catch(()=>caches.match('index.html')));return}
 if(u.origin===location.origin&&!/\.(png|svg)$/.test(u.pathname)){e.respondWith(fresh(r).catch(()=>caches.match(r)));return}
 // imagens e fontes: cache primeiro
 e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
});
