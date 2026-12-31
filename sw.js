if(!/github\.io$/.test(self.location.hostname))importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
/* Guarda o aplicativo no celular: abre mesmo sem internet ou se a hospedagem parar. */
var C="cvu-app-1",OK='id="v-inicio"';
var BASE=["avisos.js","data/envios.json","img/veterinup.png","img/cavalo-laranja.png","img/cachorro.png","img/cavalo-avatar.png","img/cachorro-avatar.png","img/e-cavalo.webp","img/e-cachorro.webp","img/e-balde.webp","img/e-gold.webp"];
var R=new URL("./",self.location.href).pathname; /* pasta onde o app esta */
/* As atualizacoes ficam na copia do GitHub; o link principal busca la e, se nao der, usa o que tem aqui. */
var G=/netlify\.app$/.test(self.location.hostname)?"https://geovanapublicidade1-dot.github.io/central-parceiros/":"";
function buscar(cam,op,vale){
  function tenta(u,o){return fetch(u,o).then(function(r){
    if(!r.ok)throw 0;
    return r.blob().then(function(b){return Promise.resolve(vale(r,b)).then(function(v){
      if(!v)throw 0;
      return new Response(b,{status:200,headers:{"content-type":r.headers.get("content-type")||""}})})})})}
  function daqui(){return tenta(R+cam,op)}
  if(!G)return daqui();
  var ab=new AbortController(),t=setTimeout(function(){ab.abort()},3000);
  return tenta(G+cam,{cache:"no-cache",credentials:"omit",signal:ab.signal}).then(function(r){clearTimeout(t);return r},function(){clearTimeout(t);return caches.match(R+cam,{cacheName:C}).then(function(r){return r||daqui()})})
}
function tipo(re){return function(r){return re.test(r.headers.get("content-type")||"")}}
function pagina(){
  /* pagina de aviso da hospedagem nao substitui o app */
  return buscar("",{cache:"no-cache"},function(r,b){return b.text().then(function(t){return t.indexOf(OK)>=0})}).then(function(r){
    return caches.open(C).then(function(c){return c.put(R,r.clone())}).then(function(){return r})
  })
}
self.addEventListener("install",function(e){
  self.skipWaiting();
  e.waitUntil(Promise.all([pagina().catch(function(){}),caches.open(C).then(function(c){
    return Promise.all(BASE.map(function(u){return c.add(u).catch(function(){})}))
  })]))
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf("cvu-app-")===0&&n!==C}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))
});
self.addEventListener("fetch",function(e){
  var q=e.request;if(q.method!=="GET")return;
  var u=new URL(q.url);if(u.origin!==self.location.origin)return;
  if(q.mode==="navigate"&&(u.pathname===R||u.pathname===R+"index.html")){
    e.respondWith(new Promise(function(ok,no){
      var feito=false;function guardado(){return caches.match(R,{cacheName:C})}
      var t=setTimeout(function(){guardado().then(function(r){if(r&&!feito){feito=true;ok(r)}})},4000);
      pagina().then(function(r){clearTimeout(t);if(!feito){feito=true;ok(r)}},function(){clearTimeout(t);if(feito)return;guardado().then(function(r){feito=true;r?ok(r):fetch(q).then(ok,no)})})
    }));return
  }
  var cam=u.pathname.indexOf(R)===0?u.pathname.slice(R.length):"";
  if(/^img\//.test(cam)){
    e.respondWith(caches.open(C).then(function(c){return c.match(u.pathname).then(function(r){
      return r||buscar(cam,undefined,tipo(/^image\//)).then(function(n){c.put(u.pathname,n.clone());return n}).catch(function(){return fetch(q)})})}));return
  }
  if(cam==="avisos.js"||cam==="data/envios.json"){
    e.respondWith(caches.open(C).then(function(c){return buscar(cam,{cache:"no-cache"},tipo(/\.js$/.test(cam)?/javascript/:/json/)).then(function(n){
      c.put(u.pathname,n.clone());return n
    }).catch(function(){return c.match(u.pathname).then(function(r){return r||Response.error()})})}))
  }
});
