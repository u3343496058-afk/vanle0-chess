"use strict";
const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto"),{WebSocketServer}=require("ws"),E=require("./engine.js");
const DB=path.join(process.env.DATA_DIR||__dirname,"data.json");
let D={users:{}};try{D=JSON.parse(fs.readFileSync(DB,"utf8"))}catch(e){}
for(const u of Object.values(D.users))if(typeof u.r!="number")u.r=1200;
const save=()=>{try{fs.writeFileSync(DB,JSON.stringify(D))}catch(e){console.error(e)}};
const MIME={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json",".txt":"text/plain"};
const PUB=new Set(["index.html","engine.js","app.js","favicon.ico","favicon-32.png","icon-maskable-512.png","icon-192.png","icon-512.png","apple-touch-icon.png","manifest.webmanifest","robots.txt","bot.js","coach-rarenta.png","coach-taszarenski.png"]);
const srv=http.createServer((q,r)=>{let n="index.html";try{n=decodeURIComponent(q.url.split("?")[0]).slice(1)||n}catch(e){}
  if(!PUB.has(n)){r.writeHead(404);return r.end("Not found")}
  r.writeHead(200,{"Content-Type":MIME[path.extname(n)]||"application/octet-stream","Cache-Control":"no-cache"});fs.createReadStream(path.join(__dirname,n)).pipe(r)});
const wss=new WebSocketServer({server:srv,maxPayload:200000});
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString("hex");
const same=(a,b)=>a.length==b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
const clients=new Map(),games=new Map(),chals=new Map(),TM=new Map(),SP=new Map(),RT=new Map(),PK=new Map(),TS=new Map();
const send=(ws,o)=>{if(ws.readyState==1)ws.send(JSON.stringify(o))};
const to=(k,o)=>(clients.get(k)||[]).forEach(w=>send(w,o));
const pub=u=>({nick:u.nick,k:u.k,photo:u.photo||"",coach:u.coach||"t",r:u.r,w:u.w,l:u.l,d:u.d});
const gameOf=k=>[...games.values()].find(g=>!g.res&&(g.w==k||g.b==k));
const nm=c=>c=="w"?"White":"Black";
const okPhoto=p=>typeof p=="string"&&p.length<60000&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(p)?p:"";
function online(){const m=JSON.stringify({t:"online",list:[...clients.keys()].map(k=>({...pub(D.users[k]),busy:!!gameOf(k),gid:(gameOf(k)||{}).id}))});wss.clients.forEach(w=>w.k&&w.readyState==1&&w.send(m))}
function pushGame(g){const m={t:"game",g,now:Date.now()};[g.w,g.b].forEach(k=>to(k,m));(SP.get(g.id)||[]).forEach(w=>send(w,m))}
function unwatch(ws){SP.forEach(s=>s.delete(ws))}
const top=()=>Object.values(D.users).sort((a,b)=>b.r-a.r).slice(0,10).map(u=>({nick:u.nick,r:u.r}));
function sendTop(ws){const m=JSON.stringify({t:"top",list:top()});(ws?[ws]:[...wss.clients]).forEach(w=>(ws||w.k)&&w.readyState==1&&w.send(m))}
function elo(g,sa){const a=D.users[g.w],b=D.users[g.b],ea=1/(1+Math.pow(10,(b.r-a.r)/400)),da=Math.round(32*(sa-ea));a.r+=da;b.r-=da;g.rd={w:da,b:-da}}
const locked=k=>{const f=RT.get(k);return f&&f.n>=5&&Date.now()-f.t<600000};
const fail=k=>{const f=RT.get(k)||{n:0,t:0};f.n=Date.now()-f.t>600000?1:f.n+1;f.t=Date.now();RT.set(k,f)};
const ALPH="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newRec(u){let c="";for(let i=0;i<12;i++){c+=ALPH[crypto.randomInt(ALPH.length)];if(i%4==3&&i<11)c+="-"}u.rh=hash(c.replace(/-/g,""),u.salt);return c}
function finish(g,res,win,mate){if(g.res)return;clearTimeout(TM.get(g.id));Object.assign(g,{res,win,mate});
  const a=D.users[g.w],b=D.users[g.b];
  if(g.tid)tourResult(g,win);else{if(win){(win=="w"?a:b).w++;(win=="w"?b:a).l++}else{a.d++;b.d++}elo(g,win=="w"?1:win=="b"?0:.5)}
  PK.delete(g.id);save();pushGame(g);online();sendTop();setTimeout(()=>{games.delete(g.id);SP.delete(g.id)},600000)}
function flag(g,col){const o=col=="w"?"b":"w";g[col+"t"]=0;
  if(E.lacks(JSON.parse(g.s).b,o))finish(g,nm(col)+" ran out of time — draw ("+nm(o)+" cannot mate)","","");else finish(g,nm(col)+" ran out of time — "+nm(o)+" wins",o,"")}
function arm(g){clearTimeout(TM.get(g.id));const col=JSON.parse(g.s).t;
  TM.set(g.id,setTimeout(()=>flag(g,col),Math.max(0,g[col+"t"]-(Date.now()-g.ts))+30))}
function start(c){const cw=c.color=="r"?(Math.random()<.5?"w":"b"):c.color,wk=cw=="w"?c.from:c.to,bk=cw=="w"?c.to:c.from;
  const mt=c.mine*60000,tt=c.theirs*60000;
  const g={id:crypto.randomBytes(5).toString("hex"),s:JSON.stringify(E.initState()),h:"",w:wk,b:bk,wn:D.users[wk].nick,bn:D.users[bk].nick,wt:wk==c.from?mt:tt,bt:bk==c.from?mt:tt,inc:c.inc*1000,ts:Date.now(),res:"",last:"",mate:"",win:"",dr:"",rd:null,mv:"",hm:0};
  if(c.tid)g.tid=c.tid;PK.set(g.id,{[E.posKey(E.initState())]:1});
  games.set(g.id,g);[wk,bk].forEach(k=>(clients.get(k)||[]).forEach(unwatch));arm(g);pushGame(g);online()}
/* ---------- tournaments (round-robin, 1 / 0.5 / 0 points, no rating change) ---------- */
const tourOf=k=>[...TS.values()].find(t=>t.p.includes(k)&&!t.gone.has(k));
function snap(t){const table=t.p.map(k=>({k,nick:D.users[k].nick,photo:D.users[k].photo||"",...t.pts[k]}));
  table.sort((a,b)=>b.p-a.p||b.w-a.w||a.nick.localeCompare(b.nick));
  return{id:t.id,name:t.name,host:t.host,st:t.st,mins:t.mins,inc:t.inc,rnd:t.rnd,total:t.rounds.length,table,
    cur:t.cur.map(x=>({wn:D.users[x.w].nick,bn:D.users[x.b].nick,r:x.r,gid:x.gid||""}))}}
function pushTour(t){t.p.forEach(k=>!t.gone.has(k)&&to(k,{t:"tour",tour:snap(t)}))}
function pairings(p){const a=p.slice().sort(()=>Math.random()-.5);if(a.length%2)a.push(null);const n=a.length,out=[];
  for(let r=0;r<n-1;r++){const ps=[];for(let i=0;i<n/2;i++){const x=a[i],y=a[n-1-i];if(x&&y)ps.push((i+r)%2?{w:y,b:x}:{w:x,b:y})}out.push(ps);a.splice(1,0,a.pop())}return out}
function nextRound(t){if(t.rnd>=t.rounds.length){t.st="done";t.cur=[];return pushTour(t)}
  t.cur=t.rounds[t.rnd++].map(x=>({...x,r:"",since:Date.now()}));pushTour(t);tourTick()}
function tourScore(t,x,win){x.r=win=="w"?"1-0":win=="b"?"0-1":win=="x"?"0-0":"½-½";
  const P=t.pts,add=(k,p,f)=>{P[k].p+=p;P[k].g++;P[k][f]++};
  if(win=="w"){add(x.w,1,"w");add(x.b,0,"l")}else if(win=="b"){add(x.b,1,"w");add(x.w,0,"l")}
  else if(win=="x"){add(x.w,0,"l");add(x.b,0,"l")}else{add(x.w,.5,"d");add(x.b,.5,"d")}
  if(t.cur.every(y=>y.r))nextRound(t);else pushTour(t)}
function tourResult(g,win){const t=TS.get(g.tid);if(!t)return;const x=t.cur.find(y=>y.gid==g.id);if(x&&!x.r)tourScore(t,x,win)}
function tourTick(){for(const t of TS.values()){if(t.st!="run")continue;
  for(const x of t.cur){if(x.r||x.gid)continue;
    const ok=k=>clients.has(k)&&!gameOf(k)&&!t.gone.has(k);
    if(ok(x.w)&&ok(x.b)){start({from:x.w,to:x.b,color:"w",mine:t.mins,theirs:t.mins,inc:t.inc,tid:t.id});const g=gameOf(x.w);x.gid=g.id;pushTour(t)}
    else if(Date.now()-x.since>120000){const a=ok(x.w),b=ok(x.b);tourScore(t,x,a&&!b?"w":b&&!a?"b":"x");break}}}}
setInterval(tourTick,3000);
function login(ws,u,token,rec){if(!rec&&!u.rh){rec=newRec(u);save()}ws.k=u.k;if(!clients.has(u.k))clients.set(u.k,new Set());clients.get(u.k).add(ws);
  send(ws,{t:"auth",token,me:pub(u),rec});sendTop(ws);{const t=tourOf(u.k);if(t)send(ws,{t:"tour",tour:snap(t)})}const g=gameOf(u.k);if(g)send(ws,{t:"game",g,now:Date.now()});online()}
const err=(ws,m)=>send(ws,{t:"err",m});
const cl=(v,a,b)=>Math.min(b,Math.max(a,+v||a));
function handle(ws,m){
  if(m.t=="reg"){const nick=String(m.nick||"").trim(),k=nick.toLowerCase();
    if(!/^[A-Za-z0-9_\-А-Яа-яЁё]{3,16}$/.test(nick))return err(ws,"Nickname: 3–16 letters, digits, _ or -");
    if(String(m.pass||"").length<6)return err(ws,"Password must be at least 6 characters");
    if(D.users[k])return err(ws,"This nickname is already taken");
    const salt=crypto.randomBytes(8).toString("hex"),token=crypto.randomBytes(24).toString("hex");
    const u=D.users[k]={k,nick,salt,h:hash(m.pass,salt),photo:okPhoto(m.photo),r:1200,w:0,l:0,d:0,tok:[token]};const rec=newRec(u);save();return login(ws,u,token,rec)}
  if(m.t=="reset"){const k=String(m.nick||"").trim().toLowerCase(),u=D.users[k];if(locked(k))return err(ws,"Too many attempts. Try again in 10 minutes");
    const code=String(m.code||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
    if(!u||!u.rh||!same(u.rh,hash(code,u.salt))){fail(k);return err(ws,"Wrong nickname or recovery code")}
    if(String(m.pass||"").length<6)return err(ws,"Password must be at least 6 characters");
    RT.delete(k);u.h=hash(m.pass,u.salt);const token=crypto.randomBytes(24).toString("hex");u.tok=[token];const rec=newRec(u);save();return login(ws,u,token,rec)}
  if(m.t=="login"){const k=String(m.nick||"").trim().toLowerCase(),u=D.users[k];if(locked(k))return err(ws,"Too many attempts. Try again in 10 minutes");
    if(!u||!same(u.h,hash(String(m.pass||""),u.salt))){fail(k);return err(ws,"Wrong nickname or password")}RT.delete(k);
    const token=crypto.randomBytes(24).toString("hex");u.tok=[...u.tok.slice(-4),token];save();return login(ws,u,token)}
  if(m.t=="resume"){const u=Object.values(D.users).find(x=>x.tok.includes(m.token));return u?login(ws,u,m.token):send(ws,{t:"noauth"})}
  if(!ws.k)return;const u=D.users[ws.k];
  switch(m.t){
    case"logout":u.tok=u.tok.filter(t=>t!=m.token);save();unwatch(ws);clients.get(ws.k)&&clients.get(ws.k).delete(ws);ws.k=null;online();break;
    case"coach":if(m.c=="r"||m.c=="t"){u.coach=m.c;save();to(ws.k,{t:"coach",c:u.coach})}break;
    case"photo":u.photo=okPhoto(m.photo);save();online();break;
    case"chal":{const t=D.users[m.to];if(!t||t.k==u.k||!clients.has(t.k))return err(ws,"Player is offline");
      if(gameOf(u.k)||gameOf(t.k))return err(ws,"Someone is already in a game");
      const c={id:crypto.randomBytes(4).toString("hex"),from:u.k,to:t.k,mine:cl(m.mine,.5,180),theirs:cl(m.theirs,.5,180),inc:Math.round(cl(m.inc||0,0,60)),color:["w","b"].includes(m.color)?m.color:"r"};
      chals.set(c.id,c);to(t.k,{t:"chal",c:{id:c.id,nick:u.nick,mine:c.mine,theirs:c.theirs,inc:c.inc,color:c.color}});
      setTimeout(()=>{if(chals.delete(c.id)){to(t.k,{t:"chalend",id:c.id});to(u.k,{t:"chalend",id:c.id,msg:t.nick+" did not answer the challenge"})}},60000);break}
    case"decline":{const c=chals.get(m.id);if(c&&c.to==ws.k){chals.delete(c.id);to(c.to,{t:"chalend",id:c.id});to(c.from,{t:"chalend",id:c.id,msg:u.nick+" declined your challenge"})}break}
    case"accept":{const c=chals.get(m.id);if(!c||c.to!=ws.k)break;chals.delete(c.id);
      if(!clients.has(c.from)||gameOf(c.from)||gameOf(c.to)){to(c.to,{t:"chalend",id:c.id,msg:"The challenge is no longer available"});break}
      start(c);break}
    case"move":{const g=games.get(m.g);if(!g||g.res)break;const S=JSON.parse(g.s),col=S.t,k=col+"t";if(g[col=="w"?"w":"b"]!=ws.k)break;
      const mv=E.legal(S).find(x=>x.f==m.f&&x.t==m.to&&(x.pr||"")==(m.pr||""));if(!mv)return send(ws,{t:"game",g,now:Date.now()});
      const now=Date.now();g[k]-=now-g.ts;
      if(g[k]<=0)return flag(g,col);
      g[k]+=g.inc;g.ts=now;g.dr="";const n=E.apply(S,mv);g.h+=(g.h?"|":"")+E.san(S,mv,n);g.s=JSON.stringify(n);g.last=mv.f+","+mv.t;
      g.mv+=(g.mv?"|":"")+mv.f+"-"+mv.t+"-"+(mv.pr||"");
      g.hm=(S.b[mv.t]||mv.ep||S.b[mv.f].toUpperCase()=="P")?0:(g.hm||0)+1;
      const end=E.gameEnd(n,PK.get(g.id)||{},g.hm,col);
      if(end)finish(g,end.res,end.win,end.mate);else{arm(g);pushGame(g)}break}
    case"resign":{const g=games.get(m.g);if(!g||g.res)break;const c=g.w==ws.k?"w":g.b==ws.k?"b":null;if(!c)break;const o=c=="w"?"b":"w";finish(g,nm(c)+" resigned — "+nm(o)+" wins",o,"");break}
    case"draw":{const g=games.get(m.g);if(!g||g.res)break;const c=g.w==ws.k?"w":g.b==ws.k?"b":null;if(!c||!g.h)break;
      if(g.dr&&g.dr!=c)return finish(g,"Draw by agreement","","");if(!g.dr){g.dr=c;pushGame(g)}break}
    case"drawno":{const g=games.get(m.g);if(!g||g.res||!g.dr)break;const c=g.w==ws.k?"w":g.b==ws.k?"b":null;if(c&&g.dr!=c){g.dr="";pushGame(g)}break}
    case"watch":{const g=games.get(m.g);if(!g||g.res)return err(ws,"This game has ended");if(gameOf(ws.k))return err(ws,"Finish your own game first");
      unwatch(ws);if(!SP.has(g.id))SP.set(g.id,new Set());SP.get(g.id).add(ws);send(ws,{t:"game",g,now:Date.now()});break}
    case"unwatch":unwatch(ws);break;
    case"tcreate":{if(tourOf(u.k))return err(ws,"You are already in a tournament");
      const t={id:crypto.randomBytes(3).toString("hex").toUpperCase(),name:String(m.name||"").trim().slice(0,30)||u.nick+"’s tournament",host:u.k,st:"lobby",p:[u.k],gone:new Set(),inv:new Set(),
        mins:cl(m.mins,.5,180),inc:Math.round(cl(m.inc||0,0,60)),rnd:0,rounds:[],cur:[],pts:{[u.k]:{p:0,g:0,w:0,d:0,l:0}}};
      TS.set(t.id,t);pushTour(t);break}
    case"tinvite":{const t=tourOf(u.k),o=D.users[m.to];if(!t||t.host!=u.k||t.st!="lobby"||!o||!clients.has(o.k)||tourOf(o.k))return err(ws,"Cannot invite this player");
      t.inv.add(o.k);to(o.k,{t:"tinv",id:t.id,nick:u.nick,name:t.name});break}
    case"tjoin":{const id=String(m.id||"").trim().toUpperCase(),t=TS.get(id);if(!t||t.st!="lobby")return err(ws,"Tournament not found or already started");
      if(tourOf(u.k))return err(ws,"You are already in a tournament");if(t.p.length>=16)return err(ws,"The tournament is full");
      t.p.push(u.k);t.pts[u.k]={p:0,g:0,w:0,d:0,l:0};pushTour(t);break}
    case"tstart":{const t=tourOf(u.k);if(!t||t.host!=u.k||t.st!="lobby")break;if(t.p.length<2)return err(ws,"Need at least 2 players");
      t.st="run";t.rounds=pairings(t.p);nextRound(t);break}
    case"tleave":{const t=tourOf(u.k);if(!t)break;
      if(t.st=="lobby"){if(t.host==u.k){t.p.forEach(k=>to(k,{t:"tour",tour:null}));TS.delete(t.id)}else{t.p=t.p.filter(k=>k!=u.k);delete t.pts[u.k];send(ws,{t:"tour",tour:null});pushTour(t)}}
      else{t.gone.add(u.k);send(ws,{t:"tour",tour:null});if(t.p.every(k=>t.gone.has(k)))TS.delete(t.id);else pushTour(t)}break}
    case"newrec":{const c=newRec(u);save();send(ws,{t:"rec",code:c});break}
  }
}
wss.on("connection",ws=>{ws.on("pong",()=>ws.dead=false);
  ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}try{handle(ws,m)}catch(e){console.error(e)}});
  ws.on("close",()=>{unwatch(ws);if(ws.k){const s=clients.get(ws.k);if(s){s.delete(ws);if(!s.size)clients.delete(ws.k)}online()}})});
setInterval(()=>wss.clients.forEach(w=>{if(w.dead)return w.terminate();w.dead=true;w.ping()}),30000);
srv.listen(process.env.PORT||3000,()=>console.log("VanLeO.Chess on :"+(process.env.PORT||3000)));
