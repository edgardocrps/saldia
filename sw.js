// Guarda la app para abrirla sin conexión y recibe comprobantes compartidos
const V='saldia-235d855df4',BASE=['./','index.html','manifest.webmanifest','icons/192.png','f/figtree-latin-400-normal.woff2','f/figtree-latin-600-normal.woff2','f/sora-latin-700-normal.woff2'],LEC='saldia-lector';
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
// en el mismo dominio puede haber otras apps: solo se borran las copias viejas de esta
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('saldia-')&&x!==V&&x!==LEC&&x!=='saldia-compartido').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  if(e.request.method==='POST'&&u.pathname.endsWith('/compartir'))return e.respondWith((async()=>{const f=await e.request.formData(),c=await caches.open('saldia-compartido');for(const k of await c.keys())await c.delete(k);let i=0;for(const x of f.getAll('fotos'))if(x&&x.size)await c.put('compartido/'+i++,new Response(x));const t=f.get('texto');if(!i&&t)await c.put('compartido/texto',new Response(t));return Response.redirect('./?compartido=1',303)})());
  if(e.request.method!=='GET')return;
  if(u.pathname.includes('/ocr/'))return e.respondWith(caches.open(LEC).then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r})));
  if(e.request.mode==='navigate')return e.respondWith(fetch(e.request).then(r=>{if(r.ok&&/\/(?:index\.html)?$/.test(u.pathname)){const k=r.clone();caches.open(V).then(c=>c.put('index.html',k))}return r}).catch(()=>caches.open(V).then(c=>c.match('index.html'))));
  e.respondWith(caches.open(V).then(async c=>await c.match(e.request)||fetch(e.request)))});
