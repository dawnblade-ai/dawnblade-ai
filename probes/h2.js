/* an HTTP/2 server that answers for Pages, the CDNs and the art host (gzip as Pages does) */
const h2=require("http2"),fs=require("fs"),path=require("path"),z=require("zlib");
const T={".js":"text/javascript",".css":"text/css",".html":"text/html",".png":"image/png",".svg":"image/svg+xml",".webmanifest":"application/json",".json":"application/json"};
module.exports=(ROOT)=>{const D=require(ROOT+"tools/page.js"),ans=D.makeAnswer(D.depsDir()),gz=new Map(),log=[];
 const art=u=>{const f=path.join("/tmp/dawnblade-art",Buffer.from(u).toString("hex").slice(-80)+".img");return fs.existsSync(f)?fs.readFileSync(f):null;};
 const zip=(k,b)=>{if(!gz.has(k))gz.set(k,z.gzipSync(b));return gz.get(k);};
 const s=h2.createSecureServer({key:fs.readFileSync(__dirname+"/k.pem"),cert:fs.readFileSync(__dirname+"/c.pem"),allowHTTP1:true},(q,r)=>{const host=(q.headers[":authority"]||q.headers.host||"").split(":")[0],url="https://"+host+q.url;log.push(url);
  const send=(st,ct,b,g)=>{const h={"content-type":ct,"access-control-allow-origin":"*","cache-control":"max-age=600"};if(g){h["content-encoding"]="gzip";b=zip(url.split("?")[0],b);}r.writeHead(st,h);r.end(b);};
  if(host==="dawn.test"){const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return send(404,"text/plain","");return send(200,T[path.extname(f)]||"text/plain",fs.readFileSync(f),!/\.png$/.test(f));}
  if(/legendstory/.test(host)){const b=art(url);return b?send(200,/webp/.test(url)?"image/webp":"image/png",b):send(404,"text/plain","");}
  const a=ans(url,/\.js/.test(q.url)?"script":"other");if(a.error)return send(404,"text/plain",a.error);send(a.status||200,a.contentType,a.body,/css|javascript/.test(a.contentType));});
 /* every host the browser names is this machine: a CONNECT proxy that always ends at the server above */
 const net=require("net"),px=require("http").createServer((q,r)=>{r.writeHead(404);r.end();});px.on("connect",(q,c,head)=>{const u=net.connect(s.address().port,"127.0.0.1",()=>{c.write("HTTP/1.1 200 OK\r\n\r\n");if(head.length)u.write(head);u.pipe(c);c.pipe(u);});u.on("error",()=>c.destroy());c.on("error",()=>u.destroy());});
 return new Promise(f=>s.listen(0,"127.0.0.1",()=>px.listen(0,"127.0.0.1",()=>f({port:s.address().port,proxy:"http://127.0.0.1:"+px.address().port,log,close:()=>{s.close();px.close();}}))));};
