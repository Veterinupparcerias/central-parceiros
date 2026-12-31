/* Avisos do parceiro: logica pura (sem DOM). Dados em data/envios.json, cifrados pelo ID da pasta do parceiro. */
(function(root){
"use strict";
var SALT="vup-avisos-v1",S={data:null};
function hex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(x){return ("0"+x.toString(16)).slice(-2)}).join("")}
function enc(s){return new TextEncoder().encode(s)}
function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function sha(s){return crypto.subtle.digest("SHA-256",enc(s)).then(function(b){return hex(b).slice(0,32)})}
function key(pw){
  return crypto.subtle.importKey("raw",enc(pw),"PBKDF2",false,["deriveKey"]).then(function(k){
    return crypto.subtle.deriveKey({name:"PBKDF2",salt:enc(SALT),iterations:100000,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["decrypt"])})
}
function load(){
  if(S.data)return Promise.resolve(S.data);
  return fetch("data/envios.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.json()}).then(function(d){S.data=d;return d})
}
/* fid = ID da pasta do parceiro no Drive (guardado no aparelho quando ele acha ou cria a pasta) */
var LIVE="https://script.google.com/macros/s/AKfycbzZS4VhZ72rMGdyCaLNxWc6cO_FVgOg5bepyfmP1C6-Q4MavLLH_MmtuDltLEeAtetl/exec";
function live(fid){
  if(!LIVE)return Promise.reject();
  return fetch(LIVE+"?f="+encodeURIComponent(fid),{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    if(j&&j.ok&&j.person)return {status:"ok",person:j.person,gen:j.gen};
    throw 0})
}
function lookup(fid){
  fid=String(fid||"").trim();
  if(!/^[A-Za-z0-9_-]{15,}$/.test(fid))return Promise.resolve({status:"empty"});
  return live(fid).catch(function(){return bundled(fid)})
}
function bundled(fid){
  return load().then(function(d){
    return sha("fid:"+fid).then(function(id){
      var rec=d.p&&d.p[id];if(!rec)return {status:"none",gen:d.gen};
      return key("vup:fid:"+fid).then(function(k){return crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(rec.iv)},k,unb64(rec.ct))})
        .then(function(pt){return {status:"ok",person:JSON.parse(new TextDecoder().decode(pt)),gen:d.gen}})
        .catch(function(){return {status:"none"}})
    })
  })
}
function today(){try{return new Date().toLocaleDateString("en-CA",{timeZone:"America/Sao_Paulo"})}catch(e){return new Date().toISOString().slice(0,10)}}
function diff(a,b){return Math.round((Date.parse(a+"T12:00:00Z")-Date.parse(b+"T12:00:00Z"))/86400000)}
function fmt(d){var p=String(d).split("-");return p[2]+"/"+p[1]}
function plural(n,s,p){return n+" "+(n===1?s:p)}
function trk(e){
  if(!e.tr)return null;
  if(e.tr==="Braspress")return {nome:"Braspress",cod:"",url:"https://www.braspress.com/rastreie-sua-encomenda/",nota:"Na Braspress, o rastreio é feito com o seu CPF."};
  return {nome:e.tr,cod:e.cod||"",url:"https://rastreamento.correios.com.br/app/index.php",nota:""}
}
/* acoes: prod = ficha dos produtos, how = como postar, reg = registrar post, wa = WhatsApp */
var TIPS=[
 ["Que tal um post hoje?","As pessoas compram de quem elas confiam. Mostre um pedacinho da sua rotina com o {m}: é isso que aproxima quem te acompanha.",["how","reg"]],
 ["Conte como foi usar","Um relato sincero vale mais do que qualquer propaganda. Conte, do seu jeito, como tem sido usar o {m} no dia a dia.",["how"]],
 ["Comece com um bom gancho","Nos primeiros 3 segundos, mostre o que a pessoa vai ver. Por exemplo: \"olha como é a nossa rotina com o {m}\".",["how"]],
 ["Constância faz diferença","Não precisa postar todo dia. Um post por semana, sempre, cria o hábito de quem acompanha você.",["how","reg"]],
 ["Mostre o produto em uso","Mostre o produto na sua rotina, do jeito que você usa. Quem te acompanha gosta de ver o que é real.",["prod","how"]],
 ["Responda quem comenta","Quando alguém pergunta algo nos comentários, responda com carinho. É assim que a confiança cresce.",["how"]],
 ["Use os stories","Stories curtinhos, de 10 a 15 segundos, mostrando o produto em uso funcionam bem e são rápidos de fazer.",["how"]],
 ["Postou? Registre aqui","Depois de postar, registre na aba Registrar. Assim a gente acompanha a sua parceria e consegue te apoiar melhor.",["reg"]],
 ["Conheça bem os produtos","Dê uma olhada na ficha dos produtos. Quanto mais você conhece, mais natural fica falar deles.",["prod"]],
 ["Convide quem assiste","Termine o vídeo dizendo o que a pessoa pode fazer. Por exemplo: \"o link está na minha bio\".",["how"]],
 ["Seja você mesmo","Fale do seu jeito. Quem acompanha percebe quando é verdadeiro, e isso gera confiança.",["how"]],
 ["Vídeo curto já ajuda","Não precisa ser um vídeo grande. Um vídeo de 15 a 30 segundos, bem feito, já faz um ótimo trabalho.",["how","reg"]],
 ["Obrigada pela parceria","A sua participação faz diferença para o {m}. Qualquer dúvida, é só chamar a gente no WhatsApp.",["wa"]]
];
var NIGHT=[
 ["Já postou hoje?","Se já postou, registre na aba Registrar. Se ainda não, que tal gravar um vídeo curtinho amanhã cedo?",["reg","how"]],
 ["Um lembrete carinhoso","Um post por semana já faz diferença. Se ainda não postou, pense numa ideia hoje para gravar amanhã.",["how"]],
 ["Pense na ideia de amanhã","Escolha um momento da sua rotina com o {m} para mostrar amanhã. Pode ser bem simples.",["how"]],
 ["Postou e não registrou?","Registre na aba Registrar. Assim a gente acompanha a sua parceria e consegue te apoiar melhor.",["reg"]],
 ["Conheça um produto por noite","Antes de dormir, dê uma olhada na ficha de um produto. Fica mais fácil falar dele depois.",["prod"]],
 ["Responda os comentários","Aproveite a noite para responder quem comentou nos seus posts. Isso aproxima quem acompanha você.",["how"]],
 ["Obrigada pela parceria","A sua participação faz diferença para o {m}. Qualquer dúvida, é só chamar a gente no WhatsApp.",["wa"]]
];
function dayNum(d){return Math.floor(Date.parse(d+"T12:00:00Z")/86400000)}
function hour(){try{return parseInt(new Date().toLocaleString("en-GB",{timeZone:"America/Sao_Paulo",hour:"numeric",hour12:false}),10)%24}catch(e){return new Date().getHours()}}
function addDays(d,n){return new Date(Date.parse(d+"T12:00:00Z")+n*86400000).toISOString().slice(0,10)}
function mk(d,slot,t,marca,tag){return {id:"tip:"+d+":"+slot,kind:"tip",tag:tag,date:d,title:t[0],text:t[1].replace(/\{m\}/g,marca||"produto"),acts:t[2]}}
/* 2 avisos por dia: manha (a partir das 8h) e noite (a partir das 19h). Antes das 8h, aparece o da noite anterior. */
function tips(hoje,hora,marca,posts){
  posts=posts||[];var out=[],n=dayNum(hoje);
  var recent=posts.some(function(p){var k=diff(hoje,p);return k>=0&&k<=3});
  if(hora>=19)out.push(mk(hoje,"pm",NIGHT[n%NIGHT.length],marca,"Aviso da noite"));
  if(hora>=8){
    var am=recent?["Obrigada por postar","Vimos que você registrou uma publicação há pouco. Continue assim: quem acompanha você confia no que você mostra.",["how"]]:TIPS[n%TIPS.length];
    out.push(mk(hoje,"am",am,marca,"Aviso da manhã"))
  }
  if(hora<8){var y=addDays(hoje,-1);out.push(mk(y,"pm",NIGHT[dayNum(y)%NIGHT.length],marca,"Aviso da noite"))}
  return out
}
function build(person,hoje,posts){
  hoje=hoje||today();posts=posts||[];var out=[],es=person.e||[];
  es.forEach(function(e){
    var k=(e.env||"")+":"+(e.cod||e.tr||""),t=trk(e),arrival=null,n;
    if(e.rec){
      n=diff(hoje,e.rec);arrival=e.rec;
      if(n<=10)out.push({id:k+":rec",kind:"rec",date:e.rec,title:"Seu pedido chegou",text:n<=0?"Chegou hoje. Já pode gravar e postar. Depois, registre a publicação na aba Registrar.":"Chegou há "+plural(n,"dia","dias")+". Já pode gravar e postar. Depois, registre a publicação na aba Registrar.",trk:null,acts:["how","reg","prod"]})
    }else if(e.prev){
      var d=diff(e.prev,hoje);
      var ds=e.env?diff(hoje,e.env):99;
      var recent=ds>=0&&ds<=2;
      if(d>=3){if(!recent)out.push({id:k+":way",kind:"way",date:e.env||hoje,title:"Seu pedido chega em "+plural(d,"dia","dias"),text:"Previsão de chegada: "+fmt(e.prev)+".",trk:t,acts:["prod","how"]})}
      else if(d>=1)out.push({id:k+":d"+d,kind:"soon",date:e.prev,title:"Seu pedido chega em "+plural(d,"dia","dias"),text:"Previsão de chegada: "+fmt(e.prev)+".",trk:t,acts:["prod","how"]});
      else if(d===0){arrival=e.prev;out.push({id:k+":d0",kind:"soon",date:e.prev,title:"Seu pedido chega hoje",text:"Hoje é a previsão de chegada. Chegou? Já pode postar e registrar na aba Registrar.",trk:t,acts:["how","reg"]})}
      else{arrival=e.prev;out.push({id:k+":late:"+(-d),kind:"late",date:hoje,title:"A previsão de chegada passou",text:"A previsão era "+fmt(e.prev)+". Se já chegou, poste e registre na aba Registrar. Se ainda não chegou, chame a gente no WhatsApp.",trk:t,acts:["reg","how","wa"]})}
    }
    if(!e.rec&&e.env&&diff(hoje,e.env)<=2&&diff(hoje,e.env)>=0)out.push({id:k+":sent",kind:"way",date:e.env,title:"Seu pedido foi enviado",text:"Enviado em "+fmt(e.env)+(e.prev?". Previsão de chegada: "+fmt(e.prev)+".":"."),trk:t,acts:["prod","how"]});
    if(arrival){
      var days=diff(hoje,arrival);
      if(days>=2&&days<=30&&!posts.some(function(p){return p>=arrival}))out.push({id:k+":post:"+days,kind:"post",date:hoje,title:"Já postou o seu produto?",text:"Se já postou e ainda não registrou, vá na aba Registrar. Se ainda não postou, que tal gravar hoje?",trk:null,acts:["reg","how"]})
    }
  });
  /* envio solicitado, ainda sem rastreio: so vale se o dado e do mes atual */
  var mes=hoje.slice(0,7);
  var jaTem=es.some(function(e){return e.env&&e.env.slice(0,7)===mes});
  if(person.sol===mes&&!jaTem)out.push({id:"sol:"+mes,kind:"sol",date:hoje,title:"Envio solicitado",text:"Pedimos o envio dos seus produtos. Assim que sair o rastreio, você recebe um aviso aqui. Enquanto isso, veja a ficha dos produtos e como postar.",trk:null,acts:["prod","how"]});
  if(person.pr)out.forEach(function(x){if(x.kind==="way"||x.kind==="soon"||x.kind==="sol"||x.kind==="late")x.prod=person.pr});
  var order={late:0,soon:1,sol:1,post:2,way:3,rec:4};
  out.sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:order[a.kind]-order[b.kind]});
  return out
}
function extra(marca){return [{id:"tt:1",kind:"tt",tag:"Novidade",date:"2026-12-19",title:"Amplie a sua parceria no TikTok Shop",text:"Você também pode vender pelo TikTok Shop. Os parceiros da "+(marca||"marca")+" estão com ótimas vendas por lá. Quer conhecer?",acts:["tt","wa"]}]}
/* novidade de conteudo, um aviso separado para cada marca */
var NOVO={cavalo:"Tem cenas que são obrigatórias nos seus vídeos e aumentam a sua performance como influenciador. Você sabe quais são?",cachorro:"Tem cenas que são obrigatórias nos seus vídeos e aumentam a sua performance como influenciador. Você sabe quais são?"};
function novo(m){return NOVO[m]?[{id:"vd25:"+m,kind:"tip",tag:"Próximo envio",date:"2026-12-31",title:"25 vídeos para cada marca",text:"Entregou os 25 na sua pasta, uma maior quantidade de produtos no seu próximo envio já está garantida.",acts:["vd"]},{id:"ess1:"+m,kind:"tip",tag:"Importante",date:"2026-12-31",title:"O que não pode faltar nos seus conteúdos",text:NOVO[m],acts:["ess"]}]:[]}
root.VUAV={novo:novo,lookup:lookup,build:build,tips:tips,extra:extra,hour:hour,today:today,fmt:fmt,diff:diff};
})(typeof window!=="undefined"?window:globalThis);
