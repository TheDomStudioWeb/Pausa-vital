const V='pausa-v3';
const SHELL=['./','index.html','manifest.json','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function audio(req){
  const c=await caches.open(V),url=req.url.split('#')[0];
  let res=await c.match(url);
  if(!res){const full=await fetch(url);if(!full.ok)return full;await c.put(url,full.clone());res=full}
  const range=req.headers.get('range');if(!range)return res;
  const buf=await res.clone().arrayBuffer(),m=/bytes=(\d*)-(\d*)/.exec(range),size=buf.byteLength;
  const start=m&&m[1]?+m[1]:0,end=m&&m[2]?+m[2]:size-1;
  return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.endsWith('.mp3')){e.respondWith(audio(e.request));return}
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
