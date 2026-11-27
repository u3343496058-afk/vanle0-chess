"use strict";
if(typeof legal!="function"||typeof pieceHtml!="function"){const b=document.getElementById("netbar");b.textContent="Some site files did not load (engine.js). Upload the whole folder, not only index.html.";b.hidden=false;throw new Error("engine.js missing")}
const $=s=>document.querySelector(s);
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function btn(txt,fn,g){const b=el("button","btn"+(g?" g":""),txt);b.type="button";b.onclick=fn;return b}
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let ws=null,me=null,online=[],G=null,S=null,L=[],sel=-1,flip=false,arrows=[],lastH="",curFl=false,drag=-1,premove=null,off=0,pend=[],gv=false,mode="login",photo="",topList=[];
const tx=o=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify(o))};
const now=()=>Date.now()+off;
const myCol=()=>!G||!me?null:G.w==me.k?"w":G.b==me.k?"b":null;
function avatar(u,sz){const a=u.photo?el("img","av"):el("span","av",(u.nick||"?")[0].toUpperCase());if(u.photo){a.src=u.photo;a.alt=""}a.style.width=a.style.height=(sz||40)+"px";return a}
function flash(m){const f=$("#flash");f.textContent=m;f.hidden=false;clearTimeout(flash.t);flash.t=setTimeout(()=>f.hidden=true,3500)}
function modal(...n){const m=$("#modal");m.textContent="";const c=el("div","card");n.forEach(x=>c.appendChild(x));m.appendChild(c);m.hidden=false}
function closeModal(){$("#modal").hidden=true}
$("#modal").addEventListener("click",e=>{if(e.target.id=="modal")closeModal()});
addEventListener("keydown",e=>{if(e.key=="Escape"){closeModal();if(premove||sel>=0){premove=null;sel=-1;if(G&&me)render()}}});
function shrink(file){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const s=Math.min(im.width,im.height),c=document.createElement("canvas");c.width=c.height=128;c.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,128,128);URL.revokeObjectURL(u);ok(c.toDataURL("image/jpeg",.8))};im.onerror=()=>no();im.src=u})}
/* ---------- connection ---------- */
function netbar(m){const b=$("#netbar");b.textContent=m||"";b.hidden=!m}
function conn(){
  if(ws&&ws.readyState<2)return;
  if(location.protocol=="file:"){netbar("This page was opened as a file. Open the website address instead: the game needs its server.");return}
  let w;try{w=new WebSocket((location.protocol=="https:"?"wss://":"ws://")+location.host)}catch(e){netbar("Cannot connect to the server.");return}
  ws=w;if(!$("#netbar").textContent)netbar("Connecting to the server…");
  const slow=setTimeout(()=>{if(w.readyState!=1)netbar("Cannot reach the game server. The site must run on Node.js hosting (Render, Railway…), not on Netlify or GitHub Pages. See README.")},6000);
  w.onopen=()=>{clearTimeout(slow);netbar("");const t=ls.get("tok");if(t)tx({t:"resume",token:t});else view()};
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}on(m)};
  w.onclose=()=>{clearTimeout(slow);if(!$("#netbar").textContent.startsWith("Cannot"))netbar("Connection lost. Reconnecting…");setTimeout(conn,2000)};
}
function on(m){switch(m.t){
  case"auth":me=m.me;ls.set("tok",m.token);view();if(m.rec)showRec(m.rec);break;
  case"rec":showRec(m.code);break;
  case"top":topList=m.list;if(me&&!(G&&gv))renderLobby();break;
  case"noauth":ls.del("tok");me=null;view();break;
  case"err":me?flash(m.m):authErr(m.m);break;
  case"online":online=m.list;if(me){me=online.find(u=>u.k==me.k)||me;renderMe();if(!(G&&gv))renderLobby()}break;
  case"game":off=m.now-Date.now();setGame(m.g);break;
  case"chal":pend.push(m.c);renderToast();break;
  case"chalend":pend=pend.filter(c=>c.id!=m.id);renderToast();if(m.msg)flash(m.msg);break;
}}
function view(){
  $("#auth").hidden=!!me;$("#gv").hidden=!(me&&G&&gv);$("#lobby").hidden=!(me&&!(G&&gv));
  renderMe();if(!me)showAuth();else if(G&&gv)render();else renderLobby();
}
/* ---------- auth ---------- */
function showAuth(){
  const a=$("#auth");a.textContent="";const c=el("div","panel auth");
  const tabs=el("div","row");[["login","Log in"],["reg","Register"],["reset","Forgot password"]].forEach(([k,t])=>tabs.appendChild(btn(t,()=>{mode=k;showAuth()},mode!=k)));c.appendChild(tabs);
  const fld=(l,i)=>{const f=el("div","fld");f.appendChild(el("label","",l));f.appendChild(i);c.appendChild(f)};
  const ni=el("input");ni.placeholder="Nickname";ni.maxLength=16;ni.autocomplete="username";ni.autocapitalize="off";
  const pi=el("input");pi.type="password";pi.placeholder="At least 6 characters";pi.autocomplete=mode!="login"?"new-password":"current-password";
  fld("Nickname",ni);let ci=null;if(mode=="reset"){ci=el("input");ci.placeholder="XXXX-XXXX-XXXX";ci.autocapitalize="characters";fld("Recovery code",ci)}fld(mode=="reset"?"New password":"Password",pi);
  if(mode=="reg"){
    const row=el("div","row");let pv=avatar({nick:"?",photo},56);row.appendChild(pv);
    const fi=el("input");fi.type="file";fi.accept="image/*";
    fi.onchange=async()=>{if(fi.files[0]){try{photo=await shrink(fi.files[0]);const np=avatar({nick:ni.value||"?",photo},56);pv.replaceWith(np);pv=np}catch(e){flash("Could not read the photo")}}};
    row.appendChild(fi);const f=el("div","fld");f.appendChild(el("label","","Profile photo (optional)"));f.appendChild(row);c.appendChild(f);
    c.appendChild(el("p","hint","Your nickname is permanent: it cannot be changed after registration."));
  }
  const er=el("p","hint");er.id="aerr";er.style.color="var(--bad)";c.appendChild(er);
  const go=()=>tx(mode=="reg"?{t:"reg",nick:ni.value.trim(),pass:pi.value,photo}:mode=="reset"?{t:"reset",nick:ni.value.trim(),code:ci.value,pass:pi.value}:{t:"login",nick:ni.value.trim(),pass:pi.value});
  pi.onkeydown=e=>{if(e.key=="Enter")go()};
  c.appendChild(btn(mode=="reg"?"Create account":mode=="reset"?"Reset password":"Log in",go));a.appendChild(c);
}
const authErr=m=>{const e=$("#aerr");if(e)e.textContent=m||""};
function renderMe(){
  const b=$("#me");b.textContent="";if(!me)return;
  const w=el("button","chip");w.type="button";w.appendChild(avatar(me,32));w.appendChild(el("span","",me.nick));w.onclick=()=>profile(me);b.appendChild(w);
  b.appendChild(btn("Log out",()=>{tx({t:"logout",token:ls.get("tok")});ls.del("tok");me=null;G=null;gv=false;pend=[];renderToast();view()},true));
}
/* ---------- lobby ---------- */
function renderLobby(){
  const l=$("#lobby");l.textContent="";if(!me)return;
  const p=el("div","panel");p.appendChild(el("div","status","Players online: "+online.length));
  const list=el("div","plist");
  online.slice().sort((a,b)=>(a.busy-b.busy)||a.nick.localeCompare(b.nick)).forEach(u=>{
    const r=el("button","pl prow");r.type="button";r.appendChild(avatar(u,40));
    const t=el("div");t.appendChild(el("div","",u.nick+(u.k==me.k?" (you)":"")));t.appendChild(el("span","hint","★ "+u.r+" · W "+u.w+" · L "+u.l+" · D "+u.d));r.appendChild(t);
    r.appendChild(el("small",u.busy?"busy":"free",u.busy?"in a game":"online"));r.onclick=()=>profile(u);list.appendChild(r)});
  p.appendChild(list);
  if(online.length<2)p.appendChild(el("p","hint","Nobody else is online yet. Send the link to a friend."));
  if(G&&!G.res&&myCol())p.appendChild(btn("Return to game",()=>{gv=true;view()}));
  l.appendChild(p);
  if(topList.length){const t=el("div","panel");t.style.marginTop="16px";t.appendChild(el("div","status","Leaderboard"));
    topList.forEach((u,i)=>{const r=el("div","pl");r.appendChild(el("span","",(i+1)+"."));r.appendChild(el("span","",u.nick+(u.nick.toLowerCase()==me.k?" (you)":"")));r.appendChild(el("small","","★ "+u.r));t.appendChild(r)});l.appendChild(t)}
}
function showRec(code){
  const b=el("div","status",code);b.style.cssText="font-family:Unbounded,monospace;letter-spacing:.08em;text-align:center;user-select:all";
  modal(el("div","status","Save your recovery code"),el("p","hint","This code is the only way to reset a forgotten password. It is shown once: write it down or keep it somewhere safe."),b,
    btn("Copy",async()=>{try{await navigator.clipboard.writeText(code);flash("Copied")}catch(e){flash("Select the code and copy it by hand")}},true),btn("I saved it",closeModal));
}
function profile(u){
  const c=el("div","pl");c.appendChild(avatar(u,64));const t=el("div");t.appendChild(el("div","status",u.nick));t.appendChild(el("div","hint","Rating "+u.r+" · Wins "+u.w+" · Losses "+u.l+" · Draws "+u.d));c.appendChild(t);
  const nodes=[c];
  if(u.k==me.k){const f=el("div","fld");f.appendChild(el("label","","Change profile photo"));const fi=el("input");fi.type="file";fi.accept="image/*";
    fi.onchange=async()=>{if(fi.files[0]){try{tx({t:"photo",photo:await shrink(fi.files[0])});closeModal()}catch(e){flash("Could not read the photo")}}};f.appendChild(fi);nodes.push(f);nodes.push(btn("Get a new recovery code",()=>tx({t:"newrec"}),true))}
  else if(u.busy){nodes.push(el("p","hint",u.nick+" is playing a game right now."));if(u.gid&&!(G&&!G.res&&myCol()))nodes.push(btn("Watch the game",()=>{tx({t:"watch",g:u.gid});closeModal()}))}
  else if(G&&!G.res&&myCol())nodes.push(el("p","hint","Finish your current game first."));
  else nodes.push(chalForm(u));
  nodes.push(btn("Close",closeModal,true));modal(...nodes);
}
function chalForm(u){
  const w=el("div","fld"),ch=el("div","chips");
  const mk=(l,v)=>{const f=el("div","fld");f.appendChild(el("label","",l));const i=el("input");i.type="number";i.inputMode="decimal";i.min=.5;i.step="any";i.value=v;f.appendChild(i);return[f,i]};
  const[f1,a]=mk("Your time (minutes)",10),[f2,b]=mk("Opponent’s time (minutes)",10),[f3,n]=mk("Increment per move (seconds)",0);
  [1,3,5,10,15,30].forEach(m=>ch.appendChild(btn(m+" min",()=>{a.value=b.value=m},true)));
  const cs=el("select");[["r","Random colour"],["w","I play White"],["b","I play Black"]].forEach(([v,t])=>{const o=el("option","",t);o.value=v;cs.appendChild(o)});
  w.append(ch,f1,f2,f3,cs,btn("Send challenge",()=>{tx({t:"chal",to:u.k,mine:+a.value,theirs:+b.value,inc:+n.value,color:cs.value});closeModal();flash("Challenge sent to "+u.nick)}));
  return w;
}
function renderToast(){
  const t=$("#toast");t.textContent="";
  pend.forEach(c=>{const d=el("div","card toastc");d.appendChild(el("div","status",c.nick+" challenges you"));
    d.appendChild(el("p","hint","You: "+c.theirs+" min · "+c.nick+": "+c.mine+" min"+(c.inc?" · +"+c.inc+" s per move":"")+" · you play "+(c.color=="r"?"a random colour":c.color=="w"?"Black":"White")));
    const r=el("div","row");r.appendChild(btn("Accept",()=>{tx({t:"accept",id:c.id});pend=pend.filter(x=>x!==c);renderToast()}));
    r.appendChild(btn("Decline",()=>{tx({t:"decline",id:c.id});pend=pend.filter(x=>x!==c);renderToast()},true));d.appendChild(r);t.appendChild(d)});
}
/* ---------- game ---------- */
function setGame(g){
  if(!G||G.id!=g.id){gv=true;premove=null;flip=false;pend=[];renderToast();closeModal()}
  if(g.h!==lastH){arrows=[];lastH=g.h}
  G=g;S=JSON.parse(g.s);L=g.res?[]:legal(S);sel=-1;
  if(premove&&!g.res&&myCol()==S.t){const pm=premove;premove=null;const ms=L.filter(x=>x.f==pm.f&&x.t==pm.t);
    if(ms.length){const m=ms.find(x=>x.pr=="Q")||ms[0];tx({t:"move",g:G.id,f:m.f,to:m.t,pr:m.pr||""})}}
  if(g.res)premove=null;
  view();
}
function play(m){sel=-1;tx({t:"move",g:G.id,f:m.f,to:m.t,pr:m.pr||""});render()}
function askPromo(ms,mc){
  const row=el("div","pk-row");
  for(const q of["Q","R","B","N"]){const b=el("button","pk");b.type="button";b.innerHTML=pieceHtml(mc=="w"?q:q.toLowerCase());b.onclick=()=>{closeModal();play(ms.find(x=>x.pr==q))};row.appendChild(b)}
  modal(el("div","status","Promote the pawn to"),row);
}
function click(i){
  if(arrows.length){arrows=[];drawArrows()}
  if(!G||G.res)return;const mc=myCol();if(!mc)return;
  const p=S.b[i],mine=p&&isW(p)==(mc=="w");
  if(mc==S.t){
    premove=null;
    if(sel>=0){const ms=L.filter(x=>x.f==sel&&x.t==i);if(ms.length){if(ms[0].pr)return askPromo(ms,mc);return play(ms[0])}}
    sel=(mine&&L.some(x=>x.f==i))?i:-1;
  }else{
    if(sel>=0&&i!=sel){premove={f:sel,t:i};sel=-1}
    else if(mine){sel=i;premove=null}
    else{sel=-1;premove=null}
  }
  render();
}
function pRow(c){
  const u=online.find(x=>x.k==G[c])||{nick:G[c+"n"]},r=el("div","pl"+(S.t==c&&!G.res?" turn":""));
  r.appendChild(avatar(u,32));r.appendChild(el("span","",G[c+"n"]+(G[c]==me.k?" (you)":"")));
  const k=el("b","ck");k.dataset.ck=c;r.appendChild(k);return r;
}
function render(){
  const mc=myCol(),fl=(mc=="b")!==flip;curFl=fl;
  const bd=$("#board"),lastP=G.last?G.last.split(",").map(Number):[],ck=inCheck(S)?kingOf(S,S.t):-1;
  const my=!G.res&&mc==S.t,tg=new Map();if(my&&sel>=0)L.filter(m=>m.f==sel).forEach(m=>tg.set(m.t,1));
  const pm=premove?[premove.f,premove.t]:[],cells=[];
  bd.textContent="";
  for(let vr=0;vr<8;vr++)for(let vc=0;vc<8;vc++){
    const i=fl?(7-vr)*8+(7-vc):vr*8+vc,r=i>>3,c=i&7,p=S.b[i];
    const d=document.createElement("div");
    d.className="sq "+((r+c)%2?"d":"l")+(lastP.includes(i)?" last":"")+(i==sel?" sel":"")+(i==ck?" chk":"")+(pm.includes(i)?" pm":"")+(tg.has(i)?" tg"+(p?" cap":""):"");
    d.classList.add(((r+c)%2?"dt":"lt")+((r*5+c*3)%12));
    d.setAttribute("role","gridcell");d.setAttribute("aria-label",sqn(i)+(p?" "+p:""));
    if(p){const e=document.createElement("i");e.innerHTML=pieceHtml(p);d.appendChild(e)}
    if(vc==0)d.appendChild(el("span","co r",8-r));
    if(vr==7)d.appendChild(el("span","co f","abcdefgh"[c]));
    d.onclick=()=>click(i);cells[i]=d;bd.appendChild(d);
  }
  if(G.win){const lose=G.win=="w"?"b":"w",wk=kingOf(S,G.win),lk=kingOf(S,lose);
    const bg=(k)=>{const s=el("span","bdg "+k);s.innerHTML=k=="win"?ICON_WIN:ICON_LOSE;return s};
    if(cells[lk])cells[lk].appendChild(bg("lose"));if(cells[wk])cells[wk].appendChild(bg("win"))}
  drawArrows();renderPanel();
}
function renderPanel(){
  const p=$("#panel");p.textContent="";const mc=myCol();
  const st=G.res||((mc?(mc==S.t?"Your move":"Opponent’s move"):(S.t=="w"?"White to move":"Black to move"))+(inCheck(S)?" — check!":""));
  p.appendChild(el("div","status"+(G.res?" over":""),st));
  if(G.rd)p.appendChild(el("p","hint","Rating: White "+(G.rd.w>0?"+":"")+G.rd.w+" · Black "+(G.rd.b>0?"+":"")+G.rd.b));
  if(!mc)p.appendChild(el("p","hint","You are watching this game."));
  const bot=curFl?"b":"w",top=bot=="w"?"b":"w";p.appendChild(pRow(top));p.appendChild(pRow(bot));
  const hs=G.h?G.h.split("|"):[];
  if(hs.length){const m=el("div","moves");for(let i=0;i<hs.length;i+=2){m.appendChild(el("span","",(i/2+1)+"."));m.appendChild(el("span","",hs[i]));m.appendChild(el("span","",hs[i+1]||""))}p.appendChild(m);m.scrollTop=m.scrollHeight}
  const act=el("div","row");act.appendChild(btn("Flip board",()=>{flip=!flip;render()},true));
  if(mc&&!G.res&&G.h){
    if(G.dr&&G.dr!=mc){p.appendChild(el("p","hint","Your opponent offers a draw."));act.appendChild(btn("Accept draw",()=>tx({t:"draw",g:G.id})));act.appendChild(btn("Decline",()=>tx({t:"drawno",g:G.id}),true))}
    else if(G.dr==mc)act.appendChild(el("span","hint","Draw offered…"));
    else act.appendChild(btn("Offer draw",()=>tx({t:"draw",g:G.id}),true));
  }
  if(mc&&!G.res)act.appendChild(btn("Resign",()=>{if(confirm("Resign this game?"))tx({t:"resign",g:G.id})},true));
  if(G.res||!mc)act.appendChild(btn(G.res?"Back to lobby":"Stop watching",()=>{if(!mc)tx({t:"unwatch"});G=null;gv=false;premove=null;view()}));
  p.appendChild(act);
  p.appendChild(el("p","hint","Premove: while your opponent is thinking, tap your piece and then its destination. The squares turn burgundy. Esc cancels."));
  p.appendChild(el("p","hint","Arrows: right mouse button — green, Shift — red, Ctrl — blue, Ctrl+Shift — yellow (on a phone: press and hold, then drag)."));
  const mi=$("#mini");mi.textContent="";mi.appendChild(el("span","",st));
  const sp=el("span");const k=c=>{const b=el("b","ck");b.dataset.ck=c;return b};sp.append("W ",k("w")," · B ",k("b"));mi.appendChild(sp);
  document.title=(!G.res&&mc==S.t?"● Your move — ":"")+"VanLeO.Chess";tick();
}
function tick(){
  if(!G||!S)return;
  document.querySelectorAll("[data-ck]").forEach(e=>{const c=e.dataset.ck;let ms=G[c+"t"];if(!G.res&&S.t==c)ms-=now()-G.ts;ms=Math.max(0,ms);
    const s=Math.ceil(ms/1000);e.textContent=ms<10000?(ms/1000).toFixed(1):Math.floor(s/60)+":"+String(s%60).padStart(2,"0");e.classList.toggle("low",ms<10000)});
}
setInterval(tick,100);
/* ---------- arrows ---------- */
const AC={g:"#3a9d5d",r:"#d64545",b:"#3b82d6",y:"#e0a21a"};
function ctr(i){const vc=curFl?7-(i&7):i&7,vr=curFl?7-(i>>3):i>>3;return[vc+.5,vr+.5]}
function drawArrows(){
  const s=$("#ar");if(!s)return;let h="";
  for(const a of arrows){const col=AC[a.c];
    if(a.f==a.t){const[x,y]=ctr(a.f);h+=`<circle cx="${x}" cy="${y}" r=".44" fill="none" stroke="${col}" stroke-width=".08" opacity=".85"/>`;continue}
    const[x1,y1]=ctr(a.f),[x2,y2]=ctr(a.t),dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,hl=.4,hw=.26,bx=x2-ux*hl,by=y2-uy*hl;
    h+=`<g fill="${col}" stroke="${col}" opacity=".82"><line x1="${x1+ux*.2}" y1="${y1+uy*.2}" x2="${bx}" y2="${by}" stroke-width=".17" stroke-linecap="round"/><polygon stroke="none" points="${x2},${y2} ${bx-uy*hw},${by+ux*hw} ${bx+uy*hw},${by-ux*hw}"/></g>`}
  s.innerHTML=h}
function sqAt(e){const r=$("#board").getBoundingClientRect(),vc=Math.floor((e.clientX-r.left)/r.width*8),vr=Math.floor((e.clientY-r.top)/r.height*8);
  if(vc<0||vc>7||vr<0||vr>7)return -1;return curFl?(7-vr)*8+(7-vc):vr*8+vc}
$("#board").addEventListener("contextmenu",e=>e.preventDefault());
$("#board").addEventListener("mousedown",e=>{if(e.button==2){drag=sqAt(e);e.preventDefault()}});
addEventListener("mouseup",e=>{
  if(e.button!=2||drag<0)return;
  const t=sqAt(e),f=drag;drag=-1;if(t<0)return;
  toggleArrow(f,t,e.ctrlKey&&e.shiftKey?"y":e.shiftKey?"r":e.ctrlKey?"b":"g")});
function toggleArrow(f,t,c){
  const k=arrows.findIndex(a=>a.f==f&&a.t==t);
  if(k>=0){const same=arrows[k].c==c;arrows.splice(k,1);if(!same)arrows.push({f,t,c})}else arrows.push({f,t,c});
  drawArrows()}
/* phones: press and hold a square, then drag to another one to draw an arrow */
{let tm=0,from=-1,on=false,x0=0,y0=0;const bd=$("#board");
 bd.addEventListener("touchstart",e=>{if(e.touches.length!=1)return;const t=e.touches[0];on=false;x0=t.clientX;y0=t.clientY;from=sqAt(t);clearTimeout(tm);
   tm=setTimeout(()=>{on=true;try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}},450)},{passive:true});
 bd.addEventListener("touchmove",e=>{const t=e.touches[0];if(on){e.preventDefault();return}if(Math.hypot(t.clientX-x0,t.clientY-y0)>10)clearTimeout(tm)},{passive:false});
 bd.addEventListener("touchend",e=>{clearTimeout(tm);if(!on)return;e.preventDefault();on=false;const to=sqAt(e.changedTouches[0]);if(from>=0&&to>=0)toggleArrow(from,to,"g")},{passive:false});
 bd.addEventListener("touchcancel",()=>{clearTimeout(tm);on=false})}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible")conn()});
addEventListener("online",conn);
addEventListener("pageshow",e=>{if(e.persisted)conn()});
conn();
