"use strict";
if(typeof legal!="function"||typeof pieceHtml!="function"){const b=document.getElementById("netbar");b.textContent="Some site files did not load (engine.js). Upload the whole folder, not only index.html.";b.hidden=false;throw new Error("engine.js missing")}
const $=s=>document.querySelector(s);
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function btn(txt,fn,g){const b=el("button","btn"+(g?" g":""),txt);b.type="button";b.onclick=fn;return b}
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let ws=null,me=null,online=[],G=null,S=null,L=[],sel=-1,flip=false,arrows=[],lastH="",curFl=false,drag=-1,premoves=[],askResign=false,off=0,pend=[],gv=false,mode="login",photo="",topList=[],H=[],HM=[],hmv="",vp=null,skip="",animDone="",AN=null,LG=null,LPK={},prevN=0,TOUR=null;
const tx=o=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify(o))};
const now=()=>Date.now()+off;
const myCol=()=>!G||!me?null:G.w==me.k?"w":G.b==me.k?"b":null;
function avatar(u,sz){const a=u.photo?el("img","av"):el("span","av",(u.nick||"?")[0].toUpperCase());if(!u.photo&&(u.bot||u.nick==="♞"||/^Bot /.test(u.nick||"")))a.classList.add("xbot");if(u.photo){a.src=u.photo;a.alt=""}a.style.width=a.style.height=(sz||40)+"px";return a}
function flash(m){const f=$("#flash");f.textContent=m;f.hidden=false;clearTimeout(flash.t);flash.t=setTimeout(()=>f.hidden=true,3500)}
function modal(...n){const m=$("#modal");m.textContent="";const c=el("div","card");n.forEach(x=>c.appendChild(x));m.appendChild(c);m.hidden=false}
function closeModal(){$("#modal").hidden=true}
$("#modal").addEventListener("click",e=>{if(e.target.id=="modal")closeModal()});
addEventListener("keydown",e=>{if(e.key=="Escape"){closeModal();if(premoves.length||sel>=0){premoves=[];sel=-1;if(G&&me)render()}}});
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
  case"coach":if(me)me.coach=m.c;ls.set("coach",m.c);if(G&&G.an)render();break;
  case"noauth":ls.del("tok");me=null;view();break;
  case"err":me?flash(m.m):authErr(m.m);break;
  case"online":online=m.list;if(me){const old=me.coach;me=online.find(u=>u.k==me.k)||me;if(old&&!me.coach)me.coach=old;renderMe();if(me.busy&&me.gid&&!(G&&G.id==me.gid))tx({t:"resync"});if(!(G&&gv))renderLobby()}break;
  case"game":off=m.now-Date.now();setGame(m.g);break;
  case"tour":TOUR=m.tour;if(me&&!(G&&gv))renderLobby();break;
  case"tinv":pend.push({id:m.id,tid:1,nick:m.nick,name:m.name});renderToast();break;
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
  b.appendChild(btn("Log out",()=>{tx({t:"logout",token:ls.get("tok")});ls.del("tok");me=null;G=null;gv=false;pend=[];TOUR=null;LG=null;renderToast();view()},true));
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
  l.appendChild(tourPanel());l.appendChild(botPanel());l.appendChild(histPanel());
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
  pend.forEach(c=>{const d=el("div","card toastc");
    if(c.tid){d.appendChild(el("div","status",c.nick+" invites you to a tournament"));d.appendChild(el("p","hint","“"+c.name+"”"));const r=el("div","row");r.appendChild(btn("Join",()=>{tx({t:"tjoin",id:c.id});pend=pend.filter(x=>x!==c);renderToast()}));r.appendChild(btn("Decline",()=>{pend=pend.filter(x=>x!==c);renderToast()},true));d.appendChild(r);t.appendChild(d);return}d.appendChild(el("div","status",c.nick+" challenges you"));
    if(c.tg)d.appendChild(el("p","hint","Tournament game “"+c.tg+"” · no rating change, points count."));
    d.appendChild(el("p","hint","You: "+c.theirs+" min · "+c.nick+": "+c.mine+" min"+(c.inc?" · +"+c.inc+" s per move":"")+" · you play "+(c.color=="r"?"a random colour":c.color=="w"?"Black":"White")));
    const r=el("div","row");r.appendChild(btn("Accept",()=>{tx({t:"accept",id:c.id});pend=pend.filter(x=>x!==c);renderToast()}));
    r.appendChild(btn("Decline",()=>{tx({t:"decline",id:c.id});pend=pend.filter(x=>x!==c);renderToast()},true));d.appendChild(r);t.appendChild(d)});
}

/* ---------- bots, analysis history, tournaments (lobby panels) ---------- */
function botPanel(){const t=el("div","panel");t.style.marginTop="16px";t.appendChild(el("div","status","Play against the computer"));
  t.appendChild(el("p","hint","Practice alone. Bots are not in the players list and do not change your rating."));
  const list=el("div","plist");BOTS.forEach((b,i)=>{if(!i)return;const r=el("button","pl prow");r.type="button";r.appendChild(avatar({nick:"♞"},40));
    const d=el("div");d.appendChild(el("div","",b.n));d.appendChild(el("span","hint","≈ "+b.r+" Elo"));r.appendChild(d);r.onclick=()=>botModal(i);list.appendChild(r)});
  t.appendChild(list);return t}
function histPanel(){let a=[];try{a=JSON.parse(ls.get("vlg")||"[]")}catch(e){}
  const t=el("div","panel");t.style.marginTop="16px";t.appendChild(el("div","status","Game analysis"));
  if(!a.length){t.appendChild(el("p","hint","Finished games appear here. Open one to have the coach rate every move."));return t}
  const list=el("div","plist");a.forEach(g=>{const r=el("button","pl prow");r.type="button";const d=el("div","pn");d.appendChild(el("div","nick",g.wn+" – "+g.bn));d.appendChild(el("span","hint",g.res));r.appendChild(d);r.onclick=()=>openAnalysis(g);list.appendChild(r)});
  t.appendChild(list);return t}
function ttable(rows){const t=el("div","tt");["#","Player","G","W","D","L","Pts"].forEach(x=>t.appendChild(el("b","",x)));
  rows.forEach((r,i)=>{t.appendChild(el("span","",i+1));const n=el("span","nm");n.appendChild(avatar(r,20));n.appendChild(el("span","",r.nick+(r.k==me.k?" (you)":"")));t.appendChild(n);
    [r.g,r.w,r.d,r.l].forEach(x=>t.appendChild(el("span","",x)));t.appendChild(el("b","",r.p))});return t}
function tourPanel(){const p=el("div","panel");p.style.marginTop="16px";const T=TOUR;
  if(!T){p.appendChild(el("div","status","Tournament"));p.appendChild(el("p","hint","Play friends: win = 1 point, draw = 0.5, loss = 0. Tournament games do not change ratings."));
    p.appendChild(btn("Create a tournament",tourModal));const r=el("div","row"),i=el("input");i.placeholder="Tournament code";i.maxLength=8;i.autocapitalize="characters";
    r.append(i,btn("Join",()=>tx({t:"tjoin",id:i.value})));p.appendChild(r);return p}
  p.appendChild(el("div","status",T.name));
  p.appendChild(el("p","hint","Code: "+T.id+" · "+T.mins+" min"+(T.inc?" + "+T.inc+" s":"")+" · "+(T.st=="lobby"?"waiting for players":T.st=="run"?"in progress":"finished")));
  p.appendChild(ttable(T.table));
  if(T.st=="lobby"){
    if(T.host==me.k){const inn=new Set(T.table.map(x=>x.k)),free=online.filter(u=>!inn.has(u.k));
      if(free.length){p.appendChild(el("div","hint","Invite players who are online:"));const r=el("div","chips");free.forEach(u=>r.appendChild(btn(u.nick,()=>{tx({t:"tinvite",to:u.k});flash("Invitation sent to "+u.nick)},true)));p.appendChild(r)}
      else p.appendChild(el("p","hint","Nobody to invite right now. Friends can also join with the code above."));
      p.appendChild(btn("Start tournament",()=>tx({t:"tstart"})))}
    else p.appendChild(el("p","hint","Waiting for the host to start."))}
  else if(T.st=="run"){
    p.appendChild(el("p","hint","Challenge any player below. Each pair plays up to "+T.maxg+" games (one with each colour); the points go to the table."));
    const list=el("div","plist");
    T.table.filter(x=>x.k!=me.k).forEach(x=>{const n=T.pc[x.k<me.k?x.k+"|"+me.k:me.k+"|"+x.k]||0,o=online.find(u=>u.k==x.k),busy=!!(G&&!G.res&&myCol()),
      row=el("div","pl");row.appendChild(avatar(x,32));const d=el("div","pn");d.appendChild(el("div","nick",x.nick));
      d.appendChild(el("span","hint","played "+n+"/"+T.maxg+(o?(o.busy?" · in a game":" · online"):" · offline")));row.appendChild(d);
      const b=btn("Challenge",()=>tx({t:"tchal",to:x.k}),true);if(n>=T.maxg||!o||o.busy||busy){b.disabled=true;b.style.opacity=".45"}row.appendChild(b);list.appendChild(row)});
    p.appendChild(list);
    if(T.host==me.k)p.appendChild(btn("Finish tournament",()=>tx({t:"tfinish"}),true))}
  else if(T.table[0])p.appendChild(el("p","status","Winner: "+T.table[0].nick));
  p.appendChild(btn(T.st=="done"?"Close":"Leave tournament",()=>tx({t:"tleave"}),true));return p}
function tourModal(){const f=(l,v,t)=>{const d=el("div","fld");d.appendChild(el("label","",l));const i=el("input");i.type=t||"text";if(v!=null)i.value=v;if(t=="number"){i.min=0;i.step="any";i.inputMode="decimal"}d.appendChild(i);return[d,i]};
  const[a,n]=f("Name",""),[b,m]=f("Minutes per player",5,"number"),[c,s]=f("Increment per move (seconds)",0,"number");n.maxLength=30;
  modal(el("div","status","New tournament"),a,b,c,btn("Create",()=>{tx({t:"tcreate",name:n.value,mins:+m.value,inc:+s.value});closeModal()}),btn("Cancel",closeModal,true))}
/* ---------- sound (synthesised, no files needed) ---------- */
let AX=null;const snd={on:ls.get("snd")!="0"};
function ax(){if(!AX){try{AX=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AX&&AX.state=="suspended")AX.resume();return AX}
addEventListener("pointerdown",()=>ax());addEventListener("keydown",()=>ax());
/* A piece set down on a wooden board: a few short, damped wood resonances plus a very soft contact tick (no noise burst, no pitch drop). */
function knock(t,f0,v,len){const c=AX,out=c.createGain(),lp=c.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3600;out.gain.value=v;out.connect(lp);lp.connect(c.destination);const k=len||1;
  [[1,1,.085],[1.94,.5,.06],[3.1,.26,.042],[4.9,.1,.028]].forEach(([r,a,d])=>{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f0*r*(1+(Math.random()-.5)*.025);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+d*k);o.connect(g);g.connect(out);o.start(t);o.stop(t+d*k+.03)});
  const n=Math.floor(c.sampleRate*.007),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=1800;const g=c.createGain();g.gain.value=.25;s.connect(f);f.connect(g);g.connect(out);s.start(t)}
function note(t,f,d,v){const c=AX,g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(c.destination);
  [[1,1],[4,.12]].forEach(([r,a])=>{const o=c.createOscillator(),h=c.createGain();o.type="sine";o.frequency.value=f*r;h.gain.value=a;o.connect(h);h.connect(g);o.start(t);o.stop(t+d+.03)})}
function sound(k,mine){if(!snd.on||!ax())return;const t=AX.currentTime+.01,m=mine?1:.9,vv=mine?1:.82;
  switch(k){
    case"move":knock(t,300*m,.95*vv);break;
    case"cap":knock(t,190*m,1*vv,1.5);knock(t+.001,330*m,.7*vv);knock(t+.05,260*m,.55*vv,.9);break;
    case"castle":knock(t,320*m,.8*vv);knock(t+.13,250*m,.85*vv);break;
    case"check":knock(t,300*m,.9*vv);note(t+.09,880,.32,.1);note(t+.2,1175,.4,.09);break;
    case"promo":knock(t,300*m,.8*vv);[523,659,880,1175].forEach((q,i)=>note(t+.08+i*.07,q,.25,.08));break;
    case"mate":knock(t,160*m,1.1*vv,2);knock(t+.002,260*m,.8*vv,1.4);[[392,0],[311,0],[196,0]].forEach(([q])=>note(t+.2,q,1.1,.11));note(t+.55,262,1,.09);break;
    case"end":[523,392,330].forEach((q,i)=>note(t+i*.14,q,.5,.1));break;
    case"draw":[440,440].forEach((q,i)=>note(t+i*.2,q,.5,.1));break;
    case"start":knock(t,300*m,.7);knock(t+.14,300*m,.7)}}
const kindOf=s=>s.includes("#")?"mate":s.includes("+")?"check":s.startsWith("O-O")?"castle":s.includes("=")?"promo":s.includes("x")?"cap":"move";
/* ---------- history, material ---------- */
function replay(k){const Hs=[initState()],Ms=[];if(k)for(const x of k.split("|")){const[f,t,pr]=x.split("-"),m=legal(Hs[Hs.length-1]).find(z=>z.f==+f&&z.t==+t&&(z.pr||"")==pr);if(!m)break;Ms.push(m);Hs.push(apply(Hs[Hs.length-1],m))}return{H:Hs,M:Ms}}
function buildH(){const k=(G&&G.mv)||"";if(k===hmv&&H.length)return;hmv=k;const r=replay(k);H=r.H;HM=r.M}
const total=()=>H.length-1,cur=()=>vp==null?total():Math.max(0,Math.min(vp,total()));
function nav(d){if(!G)return;const t=total(),c=Math.max(0,Math.min(t,cur()+d));vp=(G.an||c<t)?c:null;sel=-1;render()}
const PV={P:1,N:3,B:3,R:5,Q:9},FULL={P:8,N:2,B:2,R:2,Q:1};
function capt(ds,c){const n={};for(const p of ds.b)if(p&&isW(p)==(c=="w")){const u=p.toUpperCase();n[u]=(n[u]||0)+1}
  let extra=0;for(const u of"QRBN")extra+=Math.max(0,(n[u]||0)-FULL[u]);const out=[];
  for(const u of"QRBNP"){let m=FULL[u]-(n[u]||0);if(u=="P")m-=extra;for(let i=0;i<m;i++)out.push(u)}return out}
const matV=(ds,c)=>ds.b.reduce((a,p)=>a+((p&&p.toUpperCase()!="K"&&isW(p)==(c=="w"))?PV[p.toUpperCase()]:0),0);
/* ---------- premoves (several in a row, validated per piece) ---------- */
function pmApply(s,p,mc){const b=s.b.slice(),pc=b[p.f],u=pc.toUpperCase();let cas=s.cas;b[p.t]=pc;b[p.f]="";
  if(u=="P"&&(p.f&7)!=(p.t&7)&&!s.b[p.t]){const side=(p.f&~7)+(p.t&7);if(b[side]&&b[side].toUpperCase()=="P"&&isW(b[side])!=(mc=="w"))b[side]=""}
  if(u=="P"&&((p.t>>3)==0||(p.t>>3)==7)){const q=p.pr||"Q";b[p.t]=mc=="w"?q:q.toLowerCase()}
  if(u=="K"&&Math.abs(p.t-p.f)==2){const row=p.f&~7;if(p.t>p.f){b[row+5]=b[row+7];b[row+7]=""}else{b[row+3]=b[row];b[row]=""}}
  for(const q of[p.f,p.t])if(CR[q])for(const ch of CR[q])cas=cas.replace(ch,"");
  return{b,t:mc,cas,ep:-1}}
function vState(){let s=S;const mc=myCol();for(const p of premoves)s=pmApply(s,p,mc);return s}
/* premove reach: nothing blocks (pieces may move or be captured before our turn); legality is checked when the move is played */
function pmDests(s,i,mc){const b=s.b,p=b[i],w=mc=="w";if(!p||isW(p)!=w)return[];const r=i>>3,c=i&7,u=p.toUpperCase(),out=[],own=q=>q&&isW(q)==w;
  const add=(rr,cc)=>{if(rr<0||rr>7||cc<0||cc>7)return false;const t=rr*8+cc;out.push(t);return true};
  if(u=="N"||u=="K"){for(const[dr,dc]of u=="N"?NN:KK)add(r+dr,c+dc);
    if(u=="K"&&r==(w?7:0)&&c==4){const K=w?"K":"k",R=w?"R":"r";
      if(s.cas.includes(K)&&b[i+3]===R)out.push(i+2);
      if(s.cas.includes(w?"Q":"q")&&b[i-4]===R)out.push(i-2)}}
  else if(u=="P"){const d=w?-1:1,st=w?6:1;if(r+d>=0&&r+d<8){const t1=(r+d)*8+c;
    if(!own(b[t1])){out.push(t1);if(r==st&&!own(b[t1+d*8]))out.push(t1+d*8)}
    for(const dc of[-1,1])if(c+dc>=0&&c+dc<8)out.push(t1+dc)}}
  else for(const set of u=="B"?[DD]:u=="R"?[OO]:[DD,OO])for(const[dr,dc]of set){let rr=r+dr,cc=c+dc;while(add(rr,cc)){rr+=dr;cc+=dc}}
  return out}
/* ---------- game ---------- */
const gtx=o=>G&&G.local&&!G.an?lsrv(o):tx(o);
function setGame(g){
  const nw=!G||G.id!=g.id,wasRes=!nw&&!!G.res;
  if(nw){askResign=false;gv=true;premoves=[];flip=false;pend=pend.filter(c=>c.tid);renderToast();closeModal();vp=null;AN=null;if(!g.local)LG=null;animDone=g.last||"";prevN=g.mv?g.mv.split("|").length:0}
  const old=nw?null:G;
  if(g.h!==lastH){arrows=[];lastH=g.h}
  G=g;S=JSON.parse(g.s);buildH();L=g.res?[]:legal(S);sel=-1;
  const n=total();
  if(!nw&&!g.an){const mine=((n-1)%2?"b":"w")==myCol();
    if(n>prevN){const sn=(g.h||"").split("|").pop();sound(kindOf(sn),mine)}
    if(g.res&&!wasRes&&!g.mate)setTimeout(()=>sound(/draw|Stalemate/i.test(g.res)?"draw":"end"),n>prevN?350:0)}
  else if(nw&&!g.an&&!g.res&&n==0)sound("start",true);
  if(g.res&&!wasRes&&g.mv&&myCol()&&!g.an)saveGame(g);
  prevN=n;
  if(g.res)premoves=[];
  else if(premoves.length&&myCol()==S.t){const pm=premoves.shift(),ms=L.filter(x=>x.f==pm.f&&x.t==pm.t);
    if(ms.length){const m=ms.find(x=>x.pr==(pm.pr||"Q"))||ms[0];skip=pm.f+","+pm.t;setTimeout(()=>gtx({t:"move",g:g.id,f:m.f,to:m.t,pr:m.pr||""}),0)}else premoves=[]}
  view();
}
function saveGame(g){let a=[];try{a=JSON.parse(ls.get("vlg")||"[]")}catch(e){}if(a.some(x=>x.id==g.id))return;
  a.unshift({id:g.id,mv:g.mv,h:g.h,wn:g.wn,bn:g.bn,res:g.res,win:g.win,mate:g.mate,flip:myCol()=="b",d:Date.now()});ls.set("vlg",JSON.stringify(a.slice(0,15)))}
function play(m){sel=-1;gtx({t:"move",g:G.id,f:m.f,to:m.t,pr:m.pr||""});render()}
function askPromo(ms,mc){const row=el("div","pk-row");
  for(const q of["Q","R","B","N"]){const b=el("button","pk");b.type="button";b.innerHTML=pieceHtml(mc=="w"?q:q.toLowerCase());b.onclick=()=>{closeModal();play(ms.find(x=>x.pr==q))};row.appendChild(b)}
  modal(el("div","status","Promote the pawn to"),row)}
const live=()=>G&&!G.res&&!G.an&&myCol()&&cur()==total();
function attempt(f,t,drag){if(G.an)return anAttempt(f,t,drag);const mc=myCol();
  if(mc==S.t){const ms=L.filter(x=>x.f==f&&x.t==t);if(!ms.length)return false;if(drag)skip=f+","+t;if(ms[0].pr){askPromo(ms,mc);return true}play(ms[0]);return true}
  const vs=vState();if(!pmDests(vs,f,mc).includes(t))return false;if(drag)skip=f+","+t;
  const pc=vs.b[f];if(pc&&pc.toUpperCase()=="P"&&((t>>3)==0||(t>>3)==7)){askPromoPM(f,t,mc);sel=-1;return true}
  premoves.push({f,t});sel=-1;return true}
function askPromoPM(f,t,mc){const row=el("div","pk-row");
  for(const q of["Q","R","B","N"]){const b=el("button","pk");b.type="button";b.innerHTML=pieceHtml(mc=="w"?q:q.toLowerCase());
    b.onclick=()=>{closeModal();if(!G||G.res)return;if(myCol()==S.t){const ms=L.filter(x=>x.f==f&&x.t==t&&x.pr==q);if(ms.length)return play(ms[0])}else premoves.push({f,t,pr:q});render()};row.appendChild(b)}
  modal(el("div","status","Promote the pawn to"),row,btn("Cancel",()=>{closeModal();render()},true))}
let noClickUntil=0;
function click(i){
  if(Date.now()<noClickUntil)return;
  if(arrows.length){arrows=[];drawArrows()}
  if(G.an){anClick(i);return}
  if(!live())return;const mc=myCol();
  if(mc==S.t){premoves=[];if(sel>=0&&attempt(sel,i,false))return;const p=S.b[i];sel=(p&&isW(p)==(mc=="w")&&L.some(x=>x.f==i)&&i!=sel)?i:-1}
  else{const vs=vState(),p=vs.b[i],ownP=p&&isW(p)==(mc=="w"),recap=ownP&&attacked(vs.b,i,mc=="w"?"b":"w");if(sel>=0&&i!=sel&&(!ownP||recap)&&attempt(sel,i,false)){render();return}
    if(p&&isW(p)==(mc=="w"))sel=sel==i?-1:i;else{sel=-1;premoves=[]}}
  render()}
function pRow(c,ds){
  const u=online.find(x=>x.k==G[c])||{nick:G[c+"n"]},r=el("div","pl"+(S.t==c&&!G.res&&!G.an?" turn":""));
  r.appendChild(avatar(u,32));const t=el("div","pn");t.appendChild(el("div","nick",G[c+"n"]+(G[c]==me.k?" (you)":"")));
  const o=c=="w"?"b":"w",cp=el("div","caps");for(const u2 of capt(ds,o)){const i=el("i","cp");i.innerHTML=pieceHtml(o=="w"?u2:u2.toLowerCase());cp.appendChild(i)}
  const d=matV(ds,c)-matV(ds,o);if(d>0)cp.appendChild(el("span","adv","+"+d));t.appendChild(cp);r.appendChild(t);
  if(!G.local&&!G.an){const k=el("b","ck");k.dataset.ck=c;r.appendChild(k)}return r}
function slide(cell,f,t){const e=cell&&cell.querySelector("i");if(!e)return;const[fx,fy]=ctr(f),[tx_,ty]=ctr(t);
  e.style.transition="none";e.style.zIndex=6;e.style.transform=`translate(${(fx-tx_)*100}%,${(fy-ty)*100}%)`;e.getBoundingClientRect();
  e.style.transition="transform .17s ease-out";e.style.transform="";setTimeout(()=>{e.style.zIndex="";e.style.transition=""},230)}
let lastCells=[];
function dState(){const c=cur();if(G.an||c<total())return(G.an&&VAR&&VAR.base==c)?VAR.s:H[c];if(live()&&premoves.length&&myCol()!=S.t)return vState();return S}
function render(){
  if(VAR&&(!G||!G.an||anStage!="play"||VAR.base!==cur()))VAR=null;
  const mc=myCol(),fl=G.an?flip:((mc=="b")!==flip);curFl=fl;
  const c=cur(),atEnd=c==total(),ds=dState(),bd=$("#board"),lm=(VAR&&VAR.base==c)?VAR.m:(c>0?HM[c-1]:null),lastP=lm?[lm.f,lm.t]:[],ck=inCheck(ds)?kingOf(ds,ds.t):-1;
  const anC=(VAR&&VAR.base==c)?(VAR.k||""):((AN&&c>0&&AN.cls[c-1])||""),my=live()&&mc==S.t,tg=new Map();
  if(G.an&&anStage=="play"&&sel>=0&&!VAR)legal(ds).filter(m=>m.f==sel).forEach(m=>tg.set(m.t,1));else if(live()&&sel>=0){if(my)L.filter(m=>m.f==sel).forEach(m=>tg.set(m.t,1));else pmDests(ds,sel,mc).forEach(t=>tg.set(t,1))}
  const pm=live()?premoves.flatMap(p=>[p.f,p.t]):[],cells=[];
  bd.textContent="";
  for(let vr=0;vr<8;vr++)for(let vc=0;vc<8;vc++){
    const i=fl?(7-vr)*8+(7-vc):vr*8+vc,r=i>>3,cc=i&7,p=ds.b[i],d=document.createElement("div");
    d.className="sq "+((r+cc)%2?"d":"l")+(lastP.includes(i)&&!anC?" last":"")+(i==sel?" sel":"")+(i==ck?" chk":"")+(pm.includes(i)?" pm":"")+(tg.has(i)?" tg"+(p?" cap":""):"");
    d.classList.add(((r+cc)%2?"dt":"lt")+((r*5+cc*3)%12));
    d.setAttribute("role","gridcell");d.setAttribute("aria-label",sqn(i)+(p?" "+p:""));
    if(p){const e=document.createElement("i");e.innerHTML=pieceHtml(p);d.appendChild(e)}
    if(vc==0)d.appendChild(el("span","co r",8-r));if(vr==7)d.appendChild(el("span","co f","abcdefgh"[cc]));
    d.onclick=()=>click(i);cells[i]=d;bd.appendChild(d)}
  lastCells=cells;
  if(G.res&&atEnd&&!VAR){const bg=(k,h)=>{const s=el("span","bdg "+k);s.innerHTML=h;return s},kn=x=>'<span class="pc pc-'+x+'k"></span>',kw=kingOf(ds,"w"),kb=kingOf(ds,"b");
    if(!G.win){for(const k of[kw,kb])cells[k]&&cells[k].appendChild(bg("draw","="))}
    else{const lose=G.win=="w"?"b":"w",wk=kingOf(ds,G.win),lk=kingOf(ds,lose);
      if(cells[lk])cells[lk].appendChild(bg("lose",G.mate?kn(lose):ICON_LOSE));if(cells[wk])cells[wk].appendChild(bg("win",ICON_WIN))}}
  if(anC){for(const q of[lm.f,lm.t]){const h=el("span","hl");h.style.background=CL[anC].c;cells[q].prepend(h)}
    const s=el("span","bdg mk");s.innerHTML=badgeSvg(anC);cells[lm.t].appendChild(s)}
  if(lm&&!G.an&&atEnd&&G.last&&G.last!==animDone){animDone=G.last;if(skip!==G.last)slide(cells[lm.t],lm.f,lm.t);skip=""}
  drawArrows();renderPanel();return cells}
/* move ratings, best -> worst (icons follow the chess.com style) */
const CL={brilliant:{c:"#1baca6",n:"Brilliant",i:"!!"},great:{c:"#5c8bb0",n:"Great",i:"!"},best:{c:"#8cb33a",n:"Best",i:"star"},excellent:{c:"#76b531",n:"Excellent",i:"thumb"},good:{c:"#7fb02a",n:"Good",i:"check"},book:{c:"#c99a64",n:"Book",i:"book"},
  inaccuracy:{c:"#f2b81c",n:"Inaccuracy",i:"?!"},bad:{c:"#f0924d",n:"Bad move",i:"?"},mistake:{c:"#d9403f",n:"Mistake",i:"x"},blunder:{c:"#d63a3a",n:"Blunder",i:"??"}};
function badgeSvg(k){const o=CL[k],tx=(s,sz)=>`<text x="50" y="${s.length>1?65:68}" text-anchor="middle" font-family="Onest,Arial,sans-serif" font-weight="900" font-size="${sz}" fill="#fff">${s}</text>`;let g;
  switch(o.i){
    case"star":{const p=[];for(let q=0;q<10;q++){const R=q%2?12:30,an=-Math.PI/2+q*Math.PI/5;p.push((50+R*Math.cos(an)).toFixed(1)+","+(52+R*Math.sin(an)).toFixed(1))}g=`<polygon points="${p.join(" ")}" fill="#fff"/>`;break}
    case"thumb":g='<path d="M26 46h11v28H26z M41 74V47l9-19c4-1 8 2 7 7l-2 10h17c4 0 7 4 6 8l-4 19c-1 3-3 4-6 4z" fill="#fff"/>';break;
    case"check":g='<polyline points="27,52 43,68 74,32" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>';break;
    case"x":g='<path d="M31 31L69 69M69 31L31 69" stroke="#fff" stroke-width="13" stroke-linecap="round"/>';break;
    case"book":g='<path d="M48 36C40 31 31 30 22 33V69C31 66 40 67 48 72Z M52 36C60 31 69 30 78 33V69C69 66 60 67 52 72Z" fill="#fff"/>';break;
    default:g=tx(o.i,o.i.length>1?44:58)}
  return`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${o.c}" stroke="#454a45" stroke-width="7"/><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="2"/>${g}</svg>`}
const icn=k=>'<i class="ic">'+badgeSvg(k)+'</i>';
/* opening book (SAN lines): a move is "Book" while the game stays inside a known line */
const BOOK=["Italian Game: Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O", "Italian Game: Two Knights|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5 c6 dxc6 bxc6 Be2 h6 Nf3 e4", "Evans Gambit|e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O Nge7", "Scotch Game|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4 Ba6", "Scotch Game: Classical|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4 O-O", "Scotch Gambit|e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 e5 d5 Bb5 Ne4 Nxd4 Bd7", "Ruy Lopez: Morphy Defence|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7", "Ruy Lopez: Berlin Defence|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8 Kxd8", "Ruy Lopez: Exchange|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4 c5 Nb3 Qxd1 Rxd1 Bg4", "Petrov Defence|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7 c4 Nb4", "Four Knights Game|e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 Bxc3 bxc3 d6 Bg5 Qe7", "Vienna Game|e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d3 Nxc3 bxc3 O-O", "King's Gambit|e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6 Bc4 d5 exd5 Bd6", "King's Gambit Declined|e4 e5 f4 Bc5 Nf3 d6 c3 Nf6 d4 exd4 cxd4 Bb6", "Danish Gambit|e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2 d5 Bxd5 Nf6", "Latvian Gambit|e4 e5 Nf3 f5 Nxe5 Qf6 d4 d6 Nc4 fxe4 Nc3 Qg6", "Philidor Defence|e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O", "Bishop's Opening|e4 e5 Bc4 Nf6 d3 c6 Nf3 d5 Bb3 Bd6 Nc3 O-O", "Center Game|e4 e5 d4 exd4 Qxd4 Nc6 Qe3 Nf6 Nc3 Bb4 Bd2 O-O", "Ponziani Opening|e4 e5 Nf3 Nc6 c3 Nf6 d4 Nxe4 d5 Ne7 Nxe5 Ng6 Qd3 Nxe5 Qxe4 d6", "Sicilian Defence: Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O O-O-O Nbd7", "Sicilian Defence: Dragon|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8", "Sicilian Defence: Classical|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5 e6 Qd2 a6 O-O-O Bd7 f4 Be7", "Sicilian Defence: Sveshnikov|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5 Nd5 Be7", "Sicilian Defence: Scheveningen|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 Be2 Be7 O-O O-O f4 Nc6 Be3 Qc7", "Sicilian Defence: Taimanov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Qd2 Nf6 O-O-O Bb4", "Sicilian Defence: Alapin|e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7", "Sicilian Defence: Closed|e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 Be3 e6 Qd2 Nge7", "Sicilian Defence: Smith-Morra Gambit|e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6 Qe2 Be7", "French Defence: Advance|e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 Nh6 b4 cxd4 cxd4 Nf5", "French Defence: Winawer|e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3 bxc3 Ne7 Qg4 Qc7 Qxg7 Rg8 Qxh7 cxd4", "French Defence: Classical|e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3 c5", "French Defence: Tarrasch|e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2 cxd4 cxd4 f6", "French Defence: Exchange|e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O Bg5 Bg4", "Caro-Kann Defence: Classical|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6", "Caro-Kann Defence: Advance|e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Qb6 Nc3 Nc6 O-O cxd4", "Caro-Kann Defence: Panov Attack|e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 Bd3 Nc6", "Scandinavian Defence|e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6", "Pirc Defence|e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O c6 a4 Nbd7 Re1 e5", "Modern Defence|e4 g6 d4 Bg7 Nc3 d6 Be3 a6 Qd2 b5 f3 Nd7 Bd3 Bb7", "Alekhine's Defence|e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 e6 O-O Be7 h3 Bh5 c4 Nb6", "Queen's Gambit Declined|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3 dxc4 Bxc4 Nd5", "Queen's Gambit Accepted|d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 Qe2 b5 Bb3 Nc6 Rd1 Qc7", "Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O Nbd7 Qe2 Bg6", "Semi-Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 a6 e4 c5", "Albin Counter Gambit|d4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3 Be6 Nbd2 Qd7 Bg2 O-O-O", "King's Indian Defence|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7", "Nimzo-Indian Defence|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6 a3 Bxc3 bxc3 dxc4 Bxc4 Qc7", "Queen's Indian Defence|d4 Nf6 c4 e6 Nf3 b6 g3 Ba6 b3 Bb4 Bd2 Be7 Bg2 c6 Bc3 d5 Ne5 Nfd7", "Grünfeld Defence|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Be3 Qa5 Qd2 Bg4 Rb1 O-O", "Benoni Defence|d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3 Bg7 Be2 O-O O-O Re8", "Budapest Gambit|d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4 Nbd2 Qe7 a3 Ngxe5", "Dutch Defence|d4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O c4 d6 Nc3 Qe8", "London System|d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3 b6", "Colle System|d4 d5 Nf3 Nf6 e3 e6 Bd3 c5 b3 Nc6 O-O Bd6 Bb2 O-O Nbd2 b6", "Trompowsky Attack|d4 Nf6 Bg5 Ne4 Bf4 c5 f3 Qa5 c3 Nf6 Nd2 cxd4 cxd4 Qb6", "Catalan Opening|d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6 Qxc4 b5 Qc2 Bb7", "Zukertort Opening|d4 d5 Nf3 Nf6 c4 e6 Nc3 Be7 Bg5 h6 Bh4 O-O e3 Ne4", "English Opening|c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O Be7 d3 O-O", "English Opening: Symmetrical|c4 c5 Nf3 Nf6 Nc3 Nc6 g3 g6 Bg2 Bg7 O-O O-O d4 cxd4 Nxd4 Nxd4 Qxd4 d6", "Reti Opening|Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O b3 c5 Bb2 Nc6", "King's Indian Attack|Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3 Nbd7 Nbd2 e5 e4 Bd6", "Bird's Opening|f4 d5 Nf3 Nf6 e3 g6 Be2 Bg7 O-O O-O d3 c5"];
const BKM={};for(const ln of BOOK){const[n,l]=ln.split("|"),t=l.split(" ");for(let k=1;k<=t.length;k++){const key=t.slice(0,k).join(" ");if(!BKM[key])BKM[key]=n;else if(BKM[key]!=n)BKM[key]="~"}}
const sanKey=(hs,n)=>hs.slice(0,n).map(x=>x.replace(/[+#]/g,"")).join(" ");
function renderPanel(){
  const p=$("#panel");p.textContent="";const mc=myCol(),ds=dState(),c=cur(),t=total();
  if(G.an&&anStage=="sum"&&DESKTOP()&&total()){sumBranch(p,c);return}
  const st=G.an?"Game analysis":G.res||((mc?(mc==S.t?"Your move":"Opponent’s move"):(S.t=="w"?"White to move":"Black to move"))+(inCheck(S)?" — check!":""));
  p.appendChild(el("div","status"+(G.res&&!G.an?" over":""),st));
  if(G.an&&G.res)p.appendChild(el("p","hint",G.res));
  if(G.rd)p.appendChild(el("p","hint","Rating: White "+(G.rd.w>0?"+":"")+G.rd.w+" · Black "+(G.rd.b>0?"+":"")+G.rd.b));
  if(G.tid)p.appendChild(el("p","hint","Tournament game — no rating change."));
  if(!mc&&!G.an)p.appendChild(el("p","hint","You are watching this game."));
  const bot=curFl?"b":"w",top=bot=="w"?"b":"w";p.appendChild(pRow(top,ds));p.appendChild(pRow(bot,ds));
  const nv=el("div","row nav");if(G.an)nv.hidden=true;[["⏮",()=>nav(-999)],["◀",()=>nav(-1)],["▶",()=>nav(1)],["⏭",()=>nav(999)]].forEach(([l,f])=>{const b=btn(l,f,true);b.classList.add("nb");nv.appendChild(b)});p.appendChild(nv);
  const hs=G.h?G.h.split("|"):[];
  if(hs.length){const m=el("div","moves");let curEl=null;
    const mk=i=>{const s=el("span","mv"+(i+1==c?" cur":""),i<hs.length?hs[i]:"");s.onclick=()=>{vp=(G.an||i+1<t)?i+1:null;sel=-1;render()};
      if(AN&&AN.cls[i]){const b=el("span");b.innerHTML=icn(AN.cls[i]);s.appendChild(b.firstChild)}if(i+1==c)curEl=s;return s};
    for(let i=0;i<hs.length;i+=2){m.appendChild(el("span","",(i/2+1)+"."));m.appendChild(mk(i));if(i+1<hs.length)m.appendChild(mk(i+1));else m.appendChild(el("span",""))}
    p.appendChild(m);if(curEl)m.scrollTop=curEl.offsetTop-m.clientHeight/2;else m.scrollTop=m.scrollHeight}
  document.body.classList.toggle("an",!!G.an);document.body.classList.remove("ansum");
  {const an=$("#anav");an.hidden=!G.an;an.textContent="";if(G.an)[["⏮",-999],["◀",-1],["▶",1],["⏭",999]].forEach(([l,d])=>{const b=btn(l,()=>nav(d),true);b.classList.add("nb");an.appendChild(b)})}
  {const cb=$("#coachbar");cb.hidden=!G.an;if(G.an)anPanel(p,c);else cb.textContent=""}
  if(c<t&&!G.an)p.appendChild(el("p","hint","Viewing an earlier position — ▶▶ or ⏭ returns to the game."));
  const act=el("div","row");act.appendChild(btn("Flip board",()=>{flip=!flip;render()},true));
  act.appendChild(btn(snd.on?"Sound: on":"Sound: off",()=>{snd.on=!snd.on;ls.set("snd",snd.on?"1":"0");sound("move",true);renderPanel()},true));
  if(mc&&!G.res&&G.h&&!G.local){
    if(G.dr&&G.dr!=mc){p.appendChild(el("p","hint","Your opponent offers a draw."));act.appendChild(btn("Accept draw",()=>gtx({t:"draw",g:G.id})));act.appendChild(btn("Decline",()=>gtx({t:"drawno",g:G.id}),true))}
    else if(G.dr==mc)act.appendChild(el("span","hint","Draw offered…"));
    else act.appendChild(btn("Offer draw",()=>gtx({t:"draw",g:G.id}),true))}
  if(mc&&!G.res){
    if(askResign){act.appendChild(el("span","hint","Resign this game?"));act.appendChild(btn("Yes, resign",()=>{askResign=false;gtx({t:"resign",g:G.id})}));act.appendChild(btn("Cancel",()=>{askResign=false;renderPanel()},true))}
    else act.appendChild(btn("Resign",()=>{askResign=true;renderPanel();setTimeout(()=>{if(askResign){askResign=false;if(G)renderPanel()}},6000)},true))}
  if(G.an&&DESKTOP()&&total())act.appendChild(btn("Game summary",()=>{anStage="sum";VAR=null;render()},true));
  if(G.res&&G.mv&&!G.an)act.appendChild(btn("Analyze game",()=>openAnalysis({mv:G.mv,h:G.h,wn:G.wn,bn:G.bn,res:G.res,win:G.win,mate:G.mate,flip:mc=="b"})));
  if(G.res||!mc)act.appendChild(btn(G.res?"Back to lobby":"Stop watching",leave));
  p.appendChild(act);
  if(!G.an){p.appendChild(el("p","hint","Move: tap a piece and then its square, or drag it (on a phone: hold the piece for a moment, then drag — swiping the board scrolls the page). Premoves: while the opponent thinks, queue several moves — they turn burgundy; Esc cancels. ←/→ browse moves."));
    p.appendChild(el("p","hint","Arrows: right mouse button — green, Shift — red, Ctrl — blue, Ctrl+Shift — yellow; right-click a square to highlight it (phone: press and hold, then drag)."))}
  const mi=$("#mini");mi.textContent="";mi.appendChild(el("span","",st));
  if(!G.local&&!G.an){const sp=el("span");const k=c2=>{const b=el("b","ck");b.dataset.ck=c2;return b};sp.append("W ",k("w")," · B ",k("b"));mi.appendChild(sp)}
  document.title=(G&&!G.res&&!G.an&&mc==S.t?"● Your move — ":"")+"VanLeO.Chess";tick();
}
function leave(){document.body.classList.remove("an","ansum");VAR=null;if(G&&!G.an&&!G.local&&!myCol())tx({t:"unwatch"});if(G&&G===LG)LG=null;G=null;gv=false;premoves=[];vp=null;AN=null;H=[];hmv="";$("#evb").hidden=true;view()}
function tick(){
  if(!G||!S)return;
  document.querySelectorAll("[data-ck]").forEach(e=>{const c=e.dataset.ck;let ms=G[c+"t"];if(!G.res&&S.t==c)ms-=now()-G.ts;ms=Math.max(0,ms);
    const s=Math.ceil(ms/1000);e.textContent=ms<10000?(ms/1000).toFixed(1):Math.floor(s/60)+":"+String(s%60).padStart(2,"0");e.classList.toggle("low",ms<10000)});
}
setInterval(tick,100);
/* ---------- computer opponents (local, in a Web Worker) ---------- */
const BOTS=[null,{n:"Rookie",r:400},{n:"Casual",r:800},{n:"Club player",r:1200},{n:"Expert",r:1600},{n:"Master",r:2000}];
let W=null,wid=0,wcb={};
function worker(){if(!W){W=new Worker("bot.js?v=6");W.onmessage=e=>{const cb=wcb[e.data.id];if(cb)cb(e.data)}}return W}
function startBot(lv,col){
  const c=col=="r"?(Math.random()<.5?"w":"b"):col,bk="bot:"+lv,bn="Bot "+BOTS[lv].n;
  const g={id:"L"+Date.now(),local:1,bot:lv,s:JSON.stringify(initState()),h:"",mv:"",w:c=="w"?me.k:bk,b:c=="w"?bk:me.k,wn:c=="w"?me.nick:bn,bn:c=="w"?bn:me.nick,wt:0,bt:0,inc:0,ts:Date.now(),res:"",last:"",mate:"",win:"",dr:"",rd:null,hm:0};
  LG=g;LPK={[posKey(initState())]:1};setGame(g);botTurn()}
function lend(g,res,win,mate){g.res=res;g.win=win;g.mate=mate;setGame(g)}
function lsrv(o){const g=LG;if(!g||g.res||G!==g)return;
  if(o.t=="resign"){const c=g.w==me.k?"w":"b";return lend(g,(c=="w"?"White":"Black")+" resigned — "+(c=="w"?"Black":"White")+" wins",c=="w"?"b":"w","")}
  if(o.t!="move")return;
  const s0=JSON.parse(g.s),col=s0.t;if(!o.bot&&(col=="w"?g.w:g.b)!=me.k)return;
  const mv=legal(s0).find(x=>x.f==o.f&&x.t==o.to&&(x.pr||"")==(o.pr||""));if(!mv)return;
  const n=apply(s0,mv);g.h+=(g.h?"|":"")+san(s0,mv,n);g.s=JSON.stringify(n);g.last=mv.f+","+mv.t;g.mv+=(g.mv?"|":"")+mv.f+"-"+mv.t+"-"+(mv.pr||"");
  g.hm=(s0.b[mv.t]||mv.ep||s0.b[mv.f].toUpperCase()=="P")?0:g.hm+1;
  const end=gameEnd(n,LPK,g.hm,col);if(end)lend(g,end.res,end.win,end.mate);else{setGame(g);botTurn()}}
function botTurn(){const g=LG;if(!g||g.res)return;const s0=JSON.parse(g.s);if((s0.t=="w"?g.w:g.b)!="bot:"+g.bot)return;const key=g.mv,id=++wid;
  setTimeout(()=>{if(LG!==g||g.res||g.mv!==key)return;wcb[id]=d=>{delete wcb[id];if(LG!==g||g.res||g.mv!==key||G!==g||!d.m)return;lsrv({t:"move",f:d.m.f,to:d.m.t,pr:d.m.pr,bot:1})};
    worker().postMessage({t:"move",id,s:g.s,lv:g.bot})},200)}
function botModal(lv){if(G&&!G.res&&myCol())return flash("Finish your current game first");
  const cs=el("select");[["r","Random colour"],["w","I play White"],["b","I play Black"]].forEach(([v,t])=>{const o=el("option","",t);o.value=v;cs.appendChild(o)});
  modal(el("div","status","Bot "+BOTS[lv].n+" (≈"+BOTS[lv].r+")"),el("p","hint","A practice game: no clock, no rating change."),cs,btn("Start game",()=>{closeModal();startBot(lv,cs.value)}),btn("Cancel",closeModal,true))}
/* ---------- coaches ---------- */
let coachTm=0,coachKey="",anMine="w";
const PN={P:"pawn",N:"knight",B:"bishop",R:"rook",Q:"queen",K:"king"};
const CBAD=["inaccuracy","bad","mistake","blunder"],CGOOD=["best","excellent","good","book"];
/* Every coach has a pool of lines for each situation; one is picked at random and the same line is not repeated while others are left. */
const COACH={
 t:{name:"Coach Taszareński",img:"coach-taszarenski.png",wait:"Give me a second, bro. I am checking every move!",
  mood:k=>["brilliant","great","best","excellent","good","book","capture","promo","mate","trade","castle","check"].includes(k)?"happy":["bad","mistake","blunder","lost","oTakes","oMate"].includes(k)?"nod":"idle",
  L:{start:["Hey, bro! Let us look at your game together. No stress, only learning!","Welcome, bro! Every game makes you stronger. Ready?","Hi! I am Coach Taszareński. Let us see what we can learn today, bro!"],
   brilliant:["Wow, what a move! Brilliant, bro, I am so proud!","That sacrifice was beautiful! You are on fire, bro!","Brilliant! I knew you could do it, bro!","Amazing! That is the kind of move people remember!"],
   great:["Great move, bro! The only one, and you found it!","Yes! That was the only move. Nice eyes!","You spotted it! Great job, bro!","Awesome! That was tricky and you nailed it!"],
   best:["Best move! You are playing really well, bro!","Perfect! Nobody could do better!","That is it! Exactly the right move!","Wonderful, keep going like this, bro!"],
   excellent:["Excellent! Almost perfect, nice work!","Really good move, bro!","Great stuff, you are doing well!","Excellent choice! I like how you think!"],
   good:["Good move! Solid and sensible.","Nice, that works well, bro.","Good job, bro, keep it steady!","That is fine, you are doing great!"],
   book:["Book move! You know your openings, bro!","Great opening knowledge, nice!","Classic theory! That is a strong start, bro.","Right from the book, well played!"],
   inaccuracy:["A tiny inaccuracy, but no worries, bro!","Not the most precise, but you are still doing fine!","A small slip, nothing serious. Keep going!","There was something a bit better, but it is okay, bro!"],
   bad:["Hmm, that was not the best, bro, but we can fix it!","It happens! Let us stay calm and find a good plan.","Not ideal, but the game is not over. Believe in yourself!","Okay, a weaker move. Take a breath and keep fighting, bro!"],
   mistake:["That was a mistake, bro, but mistakes help us learn!","It is okay! Everyone makes those. Let us keep going!","Oops! No problem, we will fix it together, bro!","A mistake, yes. But I still believe in you!"],
   blunder:["Everything is good, let us try one more time, bro!","Blunders happen to everyone, bro. Shake it off!","No worries! Even the best players blunder. You can come back!","Hey, it is okay, bro! The next move will be better. I believe in you!"],
   lost:["You lost a {piece}, but it is okay, bro! We will get it back!","The {piece} is gone. No stress, there is still a lot of game left!","Losing a {piece} hurts, but you can still fight, bro!","It is just a {piece}. Keep your head up!"],
   mate:["Checkmate! You did it, bro! Fantastic game!","Mate! Amazing finish, I am so happy for you!","Checkmate! What a win, congratulations, bro!"],
   capture:["Nice capture, you won a {captured}!","You took the {captured}! Great vision, bro!","A free {captured}! Well spotted!","Capturing the {captured}, great job!"],
   trade:["Good trade, bro. Simplifying can be smart!","An exchange, fair and clean.","Trading pieces is sensible and safe, bro!"],
   castle:["Castling! Your king is safe now, nice!","Good idea, safety first, bro!","Castle done! Smart and calm."],
   promo:["A new queen! Congratulations, bro!","Promotion! All that work paid off!","Look at that, a brand-new queen!"],
   check:["Check! Nicely done, bro!","Check! Keep the pressure on!","A check, good. Stay active!"],
   oBrilliant:["Oh wow, that was a great move from them. Stay calm, bro!","Brilliant by them! Take a breath, you can handle it.","Impressive! But we can still fight, bro!"],
   oGood:["That is a good move from them. Stay focused, bro!","Solid move. Let us find a good answer.","They played well. You can answer that!","Careful, that is a strong move. You have got this!"],
   oBad:["They slipped a little. Maybe we can use it!","Look closely, there may be a chance here, bro!","That was not their best. Nice opportunity!"],
   oBlunder:["They blundered! Your chance, bro, go for it!","Big mistake from them! Take your time and find the best reply!","A gift! Stay calm and use it well!"],
   oTakes:["They took your {piece}. It is okay, bro, we will fight on!","Your {piece} is gone, but do not worry. Stay calm!","They captured a {piece}. Let us look for a way back!"],
   oCheck:["Check! Stay calm, bro, you know what to do.","They gave check. No panic, find the safe move!"],
   oMate:["That is checkmate... but you played bravely, bro! Let us try one more time!","Mate. It is okay, bro! You learn from every game!","We lost this one, but you did great. Let us go again!"],
   endWin:["You won, bro! I am proud of you!","A win! Great game, well done!"],
   endLoss:["Good fight, bro! Let us try one more time!","You lost, but you learned a lot. Next time will be better!"],
   endDraw:["A draw, good fight, bro! A solid result.","Draw! You did not give up, I like that!"]}},
 r:{name:"Coach Rarenta",img:"coach-rarenta.png",wait:"Hold on, I am counting how many of my pieces you lost...",
  mood:k=>["lost","bad","mistake","blunder","oTakes","trade","oMate","inaccuracy"].includes(k)?"mad":["capture","brilliant","mate","oBlunder","promo"].includes(k)?"happy":"idle",
  L:{start:["Welcome. I am Coach Rarenta. Every piece you lose is money out of my pocket, so watch yourself!","Let us see how many pieces you lost this time. Kidding! Mostly.","Every piece is money, man. Guard your wallet!"],
   brilliant:["Wait... you sacrificed on purpose?! Okay, fine, that was genius, man!","Giving away material AND winning? Do not tell my accountant, but that is brilliant!","That hurt to watch, but wow. Brilliant, man!"],
   great:["Only move, and you found it! Good, man!","Smart. That was the only move and you did not blink.","See? When you pay attention, you save money!"],
   best:["Best move. No waste, no loss. I like it!","That is exactly what I would play. Perfect!","Efficient and clean. Zero waste, man!"],
   excellent:["Excellent! Almost perfect, almost free.","Very good, man. Not a penny wasted!","Solid. I like solid. Solid does not lose pieces!"],
   good:["Fine. It is okay. I have seen better, but okay.","Good enough. Do not waste time, man!","Okay, okay. Safe move, safe money!"],
   book:["Book move. You know your theory, man!","Opening theory! Standard stuff. Good.","The classics never lose money. Good!"],
   inaccuracy:["Hmm. That was a little loose, man. Careful with my pieces!","Inaccuracy. A small leak, but small leaks sink ships!","Eh. I did not like that. Pay attention!"],
   bad:["What was that?! That is a bad move, man!","No, no, no. That cost us something!","Why would you do that? I am watching my money here!"],
   mistake:["That is a mistake, man! A real mistake!","Come on! You are throwing away our advantage!","This hurts, man. This really hurts!"],
   blunder:["That was my pawn! What are you doing, man!!!","What are you doing?! That is a blunder, man!!!","I cannot watch this! A BLUNDER, man!"],
   lost:["That was my {piece}! What are you doing, man!!!","You just gave away a {piece} for free?! Do you know how expensive that is?!","My {piece}!!! MY {piece}, man!"],
   mate:["Checkmate! And it was free, I love it!","Mate! Collect the money, man, game over!","Checkmate, man! That is how you finish a game!"],
   capture:["You took the {captured}! Now we are talking, free money!","Nice! A free {captured}. Keep collecting!","Capturing a {captured}! Beautiful, I love it!"],
   trade:["A trade? Every exchange costs me money, man!","Trading pieces... I do not like it, but fine.","You gave a piece and got one back. Break-even. Boring!"],
   castle:["Castling! Put the king in the vault, man!","King is safe, money is safe. Good!","Castle early, castle often. Smart!"],
   promo:["A new queen! Free upgrade, man!","Promotion! That is real profit!","A pawn becomes a queen! Best deal of the day!"],
   check:["Check! Make them sweat, man!","Check! Squeeze them!","Check, check, check! I like it!"],
   oBrilliant:["Whoa... they sacrificed something? Smart. I hate that.","That is brilliant, man. Annoying, but brilliant."],
   oGood:["They played well. Be careful, man!","Hmm, that is a good move. Do not let them get rich!","Solid move from them. Pay attention!"],
   oBad:["They slipped! Take advantage, man!","Free money! Their move was bad. Punish it!","They made a mistake. Go get it, man!"],
   oBlunder:["Ha! They blundered! Take everything!","Free piece! Take it, man, take it!","They just gave you a gift. Do not give it back!"],
   oTakes:["They took my {piece}! My {piece}, man!","Hey! That was my {piece}! Take it back!","Nooo, my {piece}! I want it back!"],
   oCheck:["Check! Careful with my king, man!","They give check. Do not panic!"],
   oMate:["Checkmate... they got us, man. I lost all my money.","Mate. Ouch. That one hurts the wallet.","We got mated. Let us never talk about it."],
   endWin:["You won! Not one wasted piece... almost. Good job, man!","A win! I will let you buy me a coffee!"],
   endLoss:["We lost?! Do you know how many pieces you gave away, man?!","Lost! This is a disaster for my wallet!"],
   endDraw:["A draw. Not a win, not a loss. Boring, man.","Draw... I wanted money, not peace!"]}},
 m:{name:"Coach Malinka",img:"coach-malinka.png",wait:"Hm? Oh, the analysis. Wait a bit. I am eating raspberries.",
  mood:()=>"idle",
  L:{start:["Oh, hi. Chess analysis, great. I brought a basket of raspberries, just in case.","So we are looking at a chess game. Sure. Let us do it quickly.","I am Coach Malinka. I like raspberries and I do not care much about chess. Let us start."],
   brilliant:["Oh. A brilliant move. Cool. Is it lunch time yet?","Brilliant, I guess. Whatever, nice. I smell raspberries somewhere.","Wow. A sacrifice and everything. Anyway, I am thinking about raspberry jam."],
   great:["Great move. Fine. Good for you.","The only move and you found it. Nice. I am a little hungry.","Great, yeah. Can we pick berries after this?"],
   best:["Best move. Cool. Whatever.","That is the best move, I think. I was not really looking.","Perfect move. Good. Did you see my basket?"],
   excellent:["Excellent. Sure.","Nice move. I am not really watching, but nice.","Excellent. That is the most chess thing I have seen today."],
   good:["Good move. Fine. Okay.","Yeah, that works. Moving on.","Good. I guess. Let us not talk about it for too long."],
   book:["Book move. Somebody wrote that down in a book. Weird hobby.","Opening theory. I prefer berry theory.","A standard opening move. Yes. Very standard."],
   inaccuracy:["Slightly inaccurate. Not a big deal. Nothing is.","Meh, a small slip. I have eaten worse.","An inaccuracy. Oh no. Anyway."],
   bad:["That was a bad move. Hmm. Whatever, it is only a game.","Not good. But the raspberries are still fresh, so we are fine.","Bad move. Sad. But really, who cares?"],
   mistake:["A mistake. Oh well. It happens, like rain.","Mistake. Do not stress. They are just wooden pieces.","That was a mistake, but the berries are still good, so okay."],
   blunder:["A blunder? Sure. The world is still spinning.","Wow, a blunder. Anyway, I found some nice raspberries today.","Blunder. It is fine. Nobody remembers this move... except the analysis."],
   lost:["You lost a {piece}. Hmm. I once lost a raspberry. Life goes on.","The {piece} is gone. Honestly, I do not mind.","Lost a {piece}? Sure. Do not cry about it."],
   mate:["Checkmate. Nice. The game is over, finally. Raspberries?","Mate! Great. Can we go now?","Checkmate. Good job. I will be outside collecting berries."],
   capture:["You took a {captured}. Cool, I guess.","A {captured}, captured. Nice. Moving on.","A free {captured}. Good. Is it snack time?"],
   trade:["A trade. Good. Pieces go in, pieces go out. Like berries in a basket.","An exchange. Fine. Whatever works.","You traded. The board is emptier now. Easier to look at."],
   castle:["Castling. The king goes to his little house. Cute.","Castle. Safe king, sleepy me.","Nice castling. Very cosy."],
   promo:["A new queen. Neat. I would rather have a new basket.","Promotion. Congratulations to the pawn, I guess.","The pawn became a queen. Good for the pawn."],
   check:["Check. Hey, wake up, king.","Check, I think. Is that good? I assume it is.","Check. Ooh. Okay."],
   oBrilliant:["That was brilliant by them. Fine. Not my problem.","They played a brilliant move. Okay. I still like berries more."],
   oGood:["They played well. Good for them.","A good move from your opponent. Meh.","A solid move. I did not really look."],
   oBad:["They made a small slip. Probably an accident, like dropping a raspberry.","Hmm, that was not great from them. Maybe you can use it. Or not.","Their move was a bit off. Whatever."],
   oBlunder:["Oh, they blundered. Take it, I guess. Or do not. Up to you.","A free piece for you. Nice. Please do not make it complicated.","They blundered. Good. Now it is easy."],
   oTakes:["They took your {piece}. Sad. But it is only a {piece}.","Your {piece} is gone. It happens.","Hmm, they captured a {piece}. That is sad, I think."],
   oCheck:["They gave check. Move the king, I guess.","Check. Do something. Or do not. I will watch."],
   oMate:["They checkmated you. That is the end. Let us go and get raspberries.","Mate. Oh well. It is not the end of the world.","You got mated. Do not worry, the berries do not mind."],
   endWin:["So, if the game has ended, I will go and collect some raspberries.","You won. Nice! Okay, I am going to collect raspberries now.","A win, great. I will be in the berry field if you need me."],
   endLoss:["So, if the game has ended, I will go and collect some raspberries. You lost, but they are still sweet.","You lost. Oh well. I will go and collect some raspberries."],
   endDraw:["A draw. Nobody won. So I will go and collect some raspberries.","Draw. Fine. Raspberries?"]}},
 p:{name:"Angry Coach from Praga",img:"coach-praga.png",wait:"What are you waiting for?! The analysis is not finished yet!",
  mood:()=>"mad",
  L:{start:["So, you want me to look at your game? Fine. Be ready to hear the truth!","I am the Angry Coach from Praga. Do not expect me to be nice.","Let us see how badly you played. I am already angry."],
   brilliant:["Brilliant? Hmm. Even a broken clock is right twice a day. Do not get proud.","Fine, that was brilliant. It does not make you any less of a cretin.","Oh, a brilliant move. By accident, surely. I do not believe it."],
   great:["Great move. Finally. It took you long enough!","The only move, and you found it. Do you want a medal? Keep playing!","Great. Do not smile. I am still angry!"],
   best:["Best move. And I am still angry. It is not hard, just do it every time!","Obviously that was the best move. Why did it take you so long?","The best move. Do not expect a compliment from me!"],
   excellent:["Excellent. Barely acceptable.","That is fine, but I would have crushed you anyway.","Excellent? It is just normal. Normal! Why am I the only one who understands?"],
   good:["God, what a boring move. It is good, but boring!","Good move. I still hate it.","It is okay. Okay is not good enough for me!"],
   book:["A book move. You memorised it, congratulations. Now think for yourself!","Theory. Even a parrot can repeat it.","Book move. Do not celebrate, you copied it."],
   inaccuracy:["What is this inaccuracy?! Is that all you can do?","Inaccurate! You are wasting my time!","Pathetic. That was inaccurate, and you know it!"],
   bad:["God, what a terrible move! I would have absolutely crushed you.","That is bad! Awful! Are you even looking at the board?","What was that?! A bad move! Look at the board!"],
   mistake:["A mistake! A real, giant mistake! You are driving me crazy!","How can you make this mistake?! A child would see it!","Mistake! Do you ever think before you move?!"],
   blunder:["You are a cretin! What a blunder!","A blunder! I cannot believe it! I want my money back!","That is the worst move I have seen all year! A blunder!","God, what a terrible move! I would have absolutely crushed you."],
   lost:["You lost a {piece}! A {piece}! For free! You are a cretin!","Where is your {piece}?! Gone! Because of you!","You gave away a {piece}! Do you hate your own pieces?!"],
   mate:["Checkmate. Finally. That took forever. I am still angry.","Mate! About time! Do not look so proud.","Checkmate. Acceptable. Barely."],
   capture:["You took a {captured}. Finally, something useful. Not enough!","Good, you captured a {captured}. Why only now?!","A {captured}. Hmm. Fine. But you should have done it sooner!"],
   trade:["A trade?! Why a trade?! Be more creative!","You traded again. Boring! I would have crushed him without trading.","Exchange, exchange, exchange... boring! Attack!"],
   castle:["Castle? Finally. You were leaving your king naked!","Castling. Late, but fine. Do not be proud.","Castle? At last. A normal move, hooray."],
   promo:["A queen. Congratulations. Do not waste her, you donkey!","Promotion. It only took you forever.","A new queen! Do not lose her too, please!"],
   check:["Check! Do not stop! Keep going!","Check? Fine. Now finish him!","Check! Why not earlier?!"],
   oBrilliant:["Brilliant? From him?! Impossible! He must have been lucky!","He played a brilliant move. I do not like him already!"],
   oGood:["Hmm, he played well. And you let him! Pay attention!","A good move from your opponent. Why did you allow this?!","He is playing well. Do something about it!"],
   oBad:["He made a mistake and you must punish it! Punish him!","Look, an easy chance! If you miss it, I will scream!","His move was bad. Take advantage!"],
   oBlunder:["He blundered! Take the piece! TAKE IT!","He is an idiot, and you must exploit it!","A blunder from him! Do not give it back, you cretin!"],
   oTakes:["He took your {piece}! And you just watched?!","Your {piece}! He took it! What are you doing?!","He captured a {piece}! Why was it undefended?!"],
   oCheck:["Check! Do not panic, you cretin!","He checks you. Move your king. Think!"],
   oMate:["Checkmate! You lost! I am not even surprised!","Mated! What a disaster! I am leaving!","He mated you. A disgrace. Look at the board next time!"],
   endWin:["You won. Barely. Still, I am angry. Play better!","A win. Do not be proud. You made mistakes!"],
   endLoss:["You lost. Obviously. I would have crushed him.","You lost! A disgrace! Again!"],
   endDraw:["A draw. Not a win. I am angry!","A draw. Boring. You are boring me!"]}},
 o:{name:"Coach Ostapov",img:"coach-ostapov.png",wait:"Actually, the analysis is not finished yet. Please wait a moment.",
  mood:k=>["bad","mistake","blunder","lost","oMate"].includes(k)?"nod":"idle",
  L:{start:["Actually, let us analyse this game properly, move by move. I will be precise.","Hello. I am Coach Ostapov. Actually, we will review every move and every mistake in detail.","Actually, the analysis is ready. Press the arrow to see the first move."],
   brilliant:["Actually, this is a brilliant sacrifice. The material is lost, but the initiative wins it back.","Actually, {san} is brilliant. You give up material for a decisive attack. Well done.","Actually, a rare sacrifice that is objectively good. Impressive."],
   great:["Actually, {san} is the only move that holds the position. Precisely found.","Actually, every other move loses ground. A great find.","Actually, this was the only accurate move. Well spotted."],
   best:["Actually, {san} is the engine's first choice. Precisely played.","Actually, there is no better move here. Accurate.","Actually, that matches the best line. Very precise."],
   excellent:["Actually, {san} is excellent, with a tiny difference from the best line.","Actually, a very strong move. The loss from the ideal is almost zero.","Actually, excellent. The evaluation barely changes."],
   good:["Actually, {san} is a good, sensible move, though not the most accurate.","Actually, a fine move. There were slightly stronger options.","Actually, it is good. The position stays under control."],
   book:["Actually, this is a known theoretical move: {opening}.","Actually, that is still opening theory. Standard and correct.","Actually, book. You are following established theory."],
   inaccuracy:["Actually, this is an inaccuracy. Not fatal, but it gives the opponent a small edge.","Actually, {san} is slightly imprecise. There was a better move available.","Actually, a small inaccuracy. Let us check the best line."],
   bad:["Actually, this is a weak move. It worsens your position noticeably.","Actually, {san} is a bad move. Consider the alternative shown on the board.","Actually, that loses a significant part of your advantage."],
   mistake:["Actually, this is a mistake. The evaluation changes significantly.","Actually, {san} is a serious mistake. Let us understand why.","Actually, this move hands the initiative to your opponent."],
   blunder:["Everything is fine, keep going :) I sometimes make BLUNDERS too.","Actually, this is a blunder. But everything is fine, keep going :) I sometimes make BLUNDERS too.","Actually, a blunder. It happens to everyone. Let us look at the correct line together."],
   lost:["Actually, you lost a {piece}. That is a material deficit that must be compensated.","Actually, the {piece} was left without protection. Check your pieces before each move.","Actually, losing a {piece} changes the balance. Be careful."],
   mate:["Actually, this is checkmate. Congratulations, a clean finish.","Actually, {san} ends the game. Precisely done.","Actually, checkmate. A well-calculated finish."],
   capture:["Actually, capturing the {captured} wins material precisely.","Actually, {san} takes a {captured}. A correct capture.","Actually, the {captured} was loose, and you took it. Precise."],
   trade:["Actually, the exchange is reasonable here. It simplifies the position.","Actually, {san} trades pieces. Equal material, but the structure changes.","Actually, a correct exchange. It reduces the opponent's activity."],
   castle:["Actually, castling is logical here. The king is safer and the rook enters the game.","Actually, correct. The king should be tucked away early.","Actually, castling at this moment is the standard decision."],
   promo:["Actually, promotion to a queen decides the game in most positions.","Actually, a new queen. The material advantage is now clear.","Actually, correct promotion. The extra queen is decisive."],
   check:["Actually, the check forces the reply. A useful tempo.","Actually, {san} gives check and limits the opponent's options.","Actually, a check gains time. Precise."],
   oBrilliant:["Actually, the opponent's move is brilliant. Remain calm and look for the refutation.","Actually, that sacrifice is objectively strong. Be careful."],
   oGood:["Actually, the opponent played accurately. Let us see how to respond.","Actually, a strong move from your opponent. Pay attention to the threats.","Actually, a normal, good move. Nothing to exploit yet."],
   oBad:["Actually, the opponent's move is inaccurate. There is a chance to improve your position.","Actually, a weak move from the opponent. Look for a tactic.","Actually, they weakened their position slightly. Take note."],
   oBlunder:["Actually, the opponent blundered. This is your chance. Calculate carefully.","Actually, that is a serious mistake by the opponent. Look for the strongest punishment.","Actually, a big error from them. Find the best reply, not just a good one."],
   oTakes:["Actually, the opponent captured your {piece}. Let us check whether you can recapture.","Actually, your {piece} was taken. The material balance has changed.","Actually, a capture on your {piece}. Consider the recapture."],
   oCheck:["Actually, you are in check. You must respond to the threat first.","Actually, a check. Block, capture or move the king."],
   oMate:["Everything is fine, keep going :) I sometimes make BLUNDERS too.","Actually, this is checkmate. Let us study how it could be avoided.","Actually, mate. Let us review how it happened."],
   endWin:["Actually, you won. Accuracy matters, so let us look at your errors anyway.","Actually, a deserved win. There is still room for improvement."],
   endLoss:["Actually, you lost. But every game contains lessons. Check the mistakes marked on the board.","Actually, the loss came from the errors we saw. Fix them and it will not happen again."],
   endDraw:["Actually, a draw. A fair result given the moves played.","Actually, drawn. Review the missed chances."]}}};
const COACH_IDS=["t","r","m","p","o"];
const curCoach=()=>{const id=(me&&me.coach)||ls.get("coach")||"t";return COACH[id]?id:"t"};
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const strHash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
/* what happened on move i (0-based) */
function mctx(i){const m=HM[i],pre=H[i],nxt=HM[i+1],hs=(G.h||"").split("|"),sn=hs[i]||"",col=i%2?"b":"w";
  const cap=pre.b[m.t]?pre.b[m.t].toUpperCase():(m.ep?"P":"");
  const lost=nxt&&H[i+1].b[nxt.t]?H[i+1].b[nxt.t].toUpperCase():"";
  return{san:sn,k:AN.cls[i],mine:col==anMine,cap,lost:lost=="K"?"":lost,traded:!!(cap&&nxt&&nxt.t==m.t&&H[i+1].b[nxt.t]),
    check:/\+/.test(sn),mate:/#/.test(sn),castle:sn.startsWith("O-O"),promo:sn.includes("="),opening:AN.bk[i]&&AN.bk[i]!="~"?AN.bk[i]:"a known opening"}}
function coachSay(id,c){
  const P=COACH[id];if(G.an&&VAR&&VAR.base==c)return coachVar(id);if(!AN)return[P.wait,"idle"];
  const key=id+":"+c;AN.say=AN.say||{};AN.used=AN.used||{};if(AN.say[key])return AN.say[key];
  const rnd=mulberry(strHash(G.id+key)),used=AN.used[id]||(AN.used[id]=new Set());
  const pick=k=>{const pool=P.L[k]||P.L.start,fresh=pool.filter(x=>!used.has(x)),p=fresh.length?fresh:pool,t=p[Math.floor(rnd()*p.length)];used.add(t);return t};
  let text,k="start";
  if(c==0)text=pick("start");
  else{const x=mctx(c-1);
    if(x.mine){const bad=CBAD.includes(x.k);
      if(x.mate)k="mate";else if(bad&&x.lost&&x.k!="inaccuracy")k="lost";else if(bad||x.k=="brilliant"||x.k=="great")k=x.k;
      else{const o=[];if(x.cap)o.push(x.traded?"trade":"capture");if(x.castle)o.push("castle");if(x.promo)o.push("promo");if(x.check)o.push("check");k=o.length&&rnd()<.6?o[Math.floor(rnd()*o.length)]:x.k}}
    else{if(x.mate)k="oMate";else if(x.cap&&!["mistake","blunder"].includes(x.k))k="oTakes";else if(x.check&&!["mistake","blunder"].includes(x.k))k="oCheck";
      else k=x.k=="brilliant"?"oBrilliant":x.k=="inaccuracy"||x.k=="bad"?"oBad":x.k=="mistake"||x.k=="blunder"?"oBlunder":"oGood"}
    text=pick(k).replace(/\{san\}/g,x.san).replace(/\{piece\}/g,PN[k=="oTakes"?x.cap:x.lost]||"piece").replace(/\{captured\}/g,PN[x.cap]||"piece").replace(/\{opening\}/g,x.opening)}
  if(c==total()&&G.res){const o=!G.win?"endDraw":G.win==anMine?"endWin":"endLoss",acc=(AN.acc[anMine]||0).toFixed(0);text+=" "+pick(o)+" (Accuracy: "+acc+"%)"}
  return AN.say[key]=[text,c==0?"idle":P.mood(k)]}
function coachCard(c){
  const id=curCoach(),P=COACH[id],d=el("div","coachcard"),sw=el("div","cswitch");
  COACH_IDS.forEach(k=>{const b=el("img","cthumb"+(k==id?" on":""));b.src=COACH[k].img;b.alt=COACH[k].name;b.title=COACH[k].name;b.draggable=false;
    b.onclick=()=>{if(k==id)return;tx({t:"coach",c:k});if(me)me.coach=k;ls.set("coach",k);coachKey="";render()};sw.appendChild(b)});
  const im=el("img","cimg"),side=el("div","cside"),bub=el("div","bubble"),nm=el("div","cname",P.name);
  im.src=P.img;im.alt=P.name;im.draggable=false;
  let[full,mood]=coachSay(id,c);const key=id+(AN?c:"w")+(VAR&&VAR.base==c?":v"+VAR.id+(VAR.ev==null?"p":""):""),same=key==coachKey;coachKey=key;clearInterval(coachTm);
  if(same){mood="idle";bub.textContent=full}else{let n=0;coachTm=setInterval(()=>{n+=3;bub.textContent=full.slice(0,n);if(n>=full.length)clearInterval(coachTm)},16)}
  im.classList.add(mood);side.append(nm,bub);d.append(im,side);
  const wrap=el("div","coachwrap");wrap.append(d,sw);return wrap}
const DESK=matchMedia("(min-width:900px),(orientation:landscape) and (max-height:620px)");
DESK.addEventListener&&DESK.addEventListener("change",()=>{if(G&&G.an)render()});
/* phone: the coach sits above the board; computer: at the top of the side panel */
function drawCoachBar(c,p){const cb=$("#coachbar");cb.textContent="";
  if(DESK.matches&&p){cb.hidden=true;p.insertBefore(coachCard(c),p.firstChild)}else{cb.hidden=false;cb.appendChild(coachCard(c))}}
/* ---------- game analysis ---------- */
let anId=0,anProg=0;
function openAnalysis(r){const rp=replay(r.mv),g={id:"AN"+Date.now(),an:1,local:1,mv:r.mv,h:r.h,w:"~w",b:"~b",wn:r.wn,bn:r.bn,wt:0,bt:0,inc:0,ts:0,res:r.res,win:r.win,mate:r.mate,last:"",dr:"",rd:null,s:JSON.stringify(rp.H[rp.H.length-1])};
  setGame(g);vp=0;flip=!!r.flip;anMine=r.flip?"b":"w";if(rp.M.length)startAn();VAR=null;anStage=(rp.M.length&&DESKTOP())?"sum":"play";render()}
function startAn(){const id=++wid;anId=id;AN=null;anProg=0;VAR=null;
  wcb[id]=d=>{if(!G||!G.an||anId!=id)return;if(d.t=="p"){anProg=d.i;renderPanel()}else if(d.t=="done"){delete wcb[id];finishAn(d);render()}};
  worker().postMessage({t:"an",id,mv:G.mv.split("|"),depth:6,ms:320})}
const wp=c=>50+50*(2/(1+Math.exp(-.00368208*c))-1);
/* biggest material that the side to move in n can win by a capture that really costs col (any piece of col left en prise) */
function hang(n,col){const w=col=="w",av=x=>PV[x.toUpperCase()]||100;let best=0;
  for(const m of legal(n)){const v=n.b[m.t];if(!v||isW(v)!=w||v.toUpperCase()=="P"||v.toUpperCase()=="K")continue;
    const b2=n.b.slice();b2[m.t]=w?"p":"P";const def=pseudo({b:b2,t:col,cas:"",ep:-1}).some(x=>x.t==m.t);
    best=Math.max(best,PV[v.toUpperCase()]-(def?av(n.b[m.f]):0))}
  return best}
/* a sacrifice: after the move the mover leaves material en prise (the moved piece or any other) that is not covered by an equal trade */
function isSac(s0,mv,n){if(!legal(n).length)return false;const cap=s0.b[mv.t]?PV[s0.b[mv.t].toUpperCase()]||0:0;return hang(n,s0.t)-cap>=2}
function finishAn(d){const n=HM.length,cls=[],ac={w:[],b:[]},cnt={w:{},b:{}},hs=G.h?G.h.split("|"):[];let inBook=true,open="";
  for(let i=0;i<n;i++){const col=i%2?"b":"w",sg=col=="w"?1:-1,wb=wp(d.ev[i]*sg),wa=wp(d.ev[i+1]*sg),loss=Math.max(0,wb-wa),m=HM[i],b=d.best[i];
    const ok=b&&b.f==m.f&&b.t==m.t&&(b.pr||"")==(m.pr||"");let k;
    const bn=inBook&&BKM[sanKey(hs,i+1)];if(bn){k="book";open=bn}else inBook=false;
    if(!k){const gap=d.v2[i]==null?0:wb-wp(d.v2[i]);
      if((ok||loss<=2)&&wa>=40&&matV(H[i],col)-matV(H[i],col=="w"?"b":"w")<=4&&isSac(H[i],m,H[i+1]))k="brilliant";
      else if(ok&&gap>=12&&wb>=20)k="great";
      else if(ok)k="best";
      else k=loss<=2?"excellent":loss<=5?"good":loss<=10?"inaccuracy":loss<=15?"bad":loss<=25?"mistake":"blunder"}
    cls.push(k);cnt[col][k]=(cnt[col][k]||0)+1;
    ac[col].push(k=="book"?100:Math.max(0,Math.min(100,103.1668*Math.exp(-.04354*loss)-3.1669)))}
  const av=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;AN={ev:d.ev,best:d.best,cls,cnt,acc:{w:av(ac.w),b:av(ac.b)},open,bk:cls.map((c,i)=>c=="book"?BKM[sanKey(hs,i+1)]:"")}}
const evTxt=v=>Math.abs(v)>90000?(v>0?"+M":"−M"):(v>0?"+":v<0?"−":"")+Math.abs(v/100).toFixed(1);
function anPanel(p,c){
  const eb=$("#evb");eb.hidden=!AN;
  if(!AN){drawCoachBar(0,p);p.appendChild(el("p","hint","Coach is analysing… "+anProg+"/"+(total()+1)));return}
  eb.textContent="";const f=el("div","evf");const ev0=(VAR&&VAR.base==c&&VAR.ev!=null)?VAR.ev:AN.ev[c];f.style.width=wp(ev0)+"%";eb.appendChild(f);eb.appendChild(el("span","evt",evTxt(ev0)));
  const box=el("div","coach"),PH={brilliant:"is brilliant — a sacrifice that pays off",great:"is the only good move here",best:"is the best move",excellent:"is an excellent move",good:"is a good move",book:"is a book move",inaccuracy:"is an inaccuracy",bad:"is a bad move",mistake:"is a mistake",blunder:"is a blunder"};
  if(VAR&&VAR.base==c){const h=el("div","cm"),ib=el("span","big");ib.innerHTML=VAR.k?badgeSvg(VAR.k):"";h.append(ib,el("span","",VAR.san+" "+(VAR.k?PH[VAR.k]:"…")+" (your alternative)"));box.appendChild(h);box.appendChild(btn("Take back",()=>{VAR=null;render()},true))}
  else if(c>0){const i=c-1,k=AN.cls[i],sn=G.h.split("|")[i],h=el("div","cm"),ib=el("span","big");ib.innerHTML=badgeSvg(k);h.append(ib,el("span","",sn+" "+PH[k]));box.appendChild(h);
    if(k=="book"&&AN.bk[i]&&AN.bk[i]!="~")box.appendChild(el("p","hint",AN.bk[i]));
    if(["inaccuracy","bad","mistake","blunder"].includes(k)&&AN.best[i]){const bm=legal(H[i]).find(x=>x.f==AN.best[i].f&&x.t==AN.best[i].t&&(x.pr||"")==(AN.best[i].pr||""));if(bm)box.appendChild(el("p","hint","Best was "+san(H[i],bm,apply(H[i],bm))))}}
  else box.appendChild(el("p","hint","Use ◀ ▶ to step through the game. The coach rates every move. Play a different move on the board to see how it compares."));
  drawCoachBar(c,p);p.appendChild(box);
  const sm=el("div","acc");for(const col of["w","b"]){const d=el("div","ac");d.appendChild(el("b","",G[col+"n"]));d.appendChild(el("span","big",AN.acc[col].toFixed(1)+"%"));
    const l=el("div");for(const k of Object.keys(CL))if(AN.cnt[col][k]){const x=el("span","cn");x.innerHTML=icn(k)+AN.cnt[col][k];l.appendChild(x)}d.appendChild(l);sm.appendChild(d)}p.appendChild(sm);
  const W_=300,Hh=60,n=AN.ev.length,pts=AN.ev.map((v,i)=>(i/(Math.max(1,n-1))*W_).toFixed(1)+","+(Hh-wp(v)/100*Hh).toFixed(1)).join(" ");
  const g=document.createElementNS("http://www.w3.org/2000/svg","svg");g.setAttribute("viewBox","0 0 "+W_+" "+Hh);g.setAttribute("class","graph");
  g.innerHTML=`<rect width="${W_}" height="${Hh}" fill="#2b2e33"/><polygon points="0,${Hh} ${pts} ${W_},${Hh}" fill="#e8e6df"/><line x1="0" x2="${W_}" y1="${Hh/2}" y2="${Hh/2}" stroke="#777" stroke-width=".5"/><line x1="${c/Math.max(1,n-1)*W_}" x2="${c/Math.max(1,n-1)*W_}" y1="0" y2="${Hh}" stroke="#e8c46a" stroke-width="1.5"/>`;
  g.onclick=e=>{const r=g.getBoundingClientRect();vp=Math.round((e.clientX-r.left)/r.width*(n-1));render()};p.appendChild(g)}
/* ---------- analysis v2: summary page, trying another move ---------- */
let anStage="play",VAR=null;
const DESKTOP=()=>matchMedia("(min-width:900px) and (min-height:621px)").matches;
try{matchMedia("(min-width:900px) and (min-height:621px)").addEventListener("change",()=>{if(G&&G.an)render()})}catch(e){}
const anLive=()=>G&&G.an&&AN&&anStage=="play"&&!VAR;
function evBar(c){const eb=$("#evb");eb.hidden=!AN;if(!AN)return;eb.textContent="";const f=el("div","evf");f.style.width=wp(AN.ev[c])+"%";eb.appendChild(f);eb.appendChild(el("span","evt",evTxt(AN.ev[c])))}
function movesList(c){const hs=G.h?G.h.split("|"):[],m=el("div","moves");let curEl=null;
  const mk=i=>{const s=el("span","mv"+(i+1==c?" cur":""),i<hs.length?hs[i]:"");s.onclick=()=>{vp=i+1;sel=-1;render()};
    if(AN&&AN.cls[i]){const b=el("span");b.innerHTML=icn(AN.cls[i]);s.appendChild(b.firstChild)}if(i+1==c)curEl=s;return s};
  for(let i=0;i<hs.length;i+=2){m.appendChild(el("span","",(i/2+1)+"."));m.appendChild(mk(i));if(i+1<hs.length)m.appendChild(mk(i+1));else m.appendChild(el("span",""))}
  m._cur=curEl;return m}
function evGraph(c,H_){const W_=480,n=AN.ev.length,X=i=>i/Math.max(1,n-1)*W_,Y=v=>H_-wp(v)/100*H_;
  const pts=AN.ev.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ");let dots="";
  AN.cls.forEach((k,i)=>{if(["brilliant","mistake","blunder"].includes(k))dots+=`<circle cx="${X(i+1).toFixed(1)}" cy="${Y(AN.ev[i+1]).toFixed(1)}" r="4.5" fill="${CL[k].c}" stroke="#222" stroke-width="1"/>`});
  const g=document.createElementNS("http://www.w3.org/2000/svg","svg");g.setAttribute("viewBox",`0 0 ${W_} ${H_}`);g.setAttribute("class","graph");
  g.innerHTML=`<rect width="${W_}" height="${H_}" fill="#2b2e33"/><polygon points="0,${H_} ${pts} ${W_},${H_}" fill="#e8e6df"/><line x1="0" x2="${W_}" y1="${H_/2}" y2="${H_/2}" stroke="#777" stroke-width="1"/><line x1="${X(c)}" x2="${X(c)}" y1="0" y2="${H_}" stroke="#e8c46a" stroke-width="2"/>${dots}`;
  g.onclick=e=>{const r=g.getBoundingClientRect();vp=Math.round((e.clientX-r.left)/r.width*(n-1));sel=-1;render()};return g}
/* first stage on a computer: result, accuracy, graph and the whole notation; the big board with the coach opens after "Start analysis" */
function sumBranch(p,c){
  document.body.classList.add("an","ansum");const cb=$("#coachbar");cb.hidden=true;cb.textContent="";
  const an=$("#anav");an.hidden=false;an.textContent="";[["⏮",-999],["◀",-1],["▶",1],["⏭",999]].forEach(([l,d])=>{const b=btn(l,()=>nav(d),true);b.classList.add("nb");an.appendChild(b)});
  evBar(c);$("#mini").textContent="";
  const w=el("div","sumwrap"),n=total();w.appendChild(el("div","status","Game review"));if(G.res)w.appendChild(el("p","hint",G.res));
  const pl=el("div","sumpl");
  for(const col of["w","b"]){const d=el("div","ac"),u=online.find(x=>x.nick==G[col+"n"])||{nick:G[col+"n"]},h=el("div","pl");
    h.appendChild(avatar(u,34));h.appendChild(el("b","",G[col+"n"]+(col=="w"?" · White":" · Black")));d.appendChild(h);
    d.appendChild(el("span","big",AN?AN.acc[col].toFixed(1)+"%":"…"));
    if(AN){const l=el("div");for(const k of Object.keys(CL))if(AN.cnt[col][k]){const x=el("span","cn");x.innerHTML=icn(k)+AN.cnt[col][k];l.appendChild(x)}d.appendChild(l)}
    pl.appendChild(d)}
  w.appendChild(pl);
  if(AN){w.appendChild(evGraph(c,110));if(AN.open)w.appendChild(el("p","hint","Opening: "+AN.open))}
  else{const pr=el("div","prog"),i=el("i");i.style.width=Math.round(anProg/(n+1)*100)+"%";pr.appendChild(i);w.append(el("p","hint","Analysing the game… "+anProg+"/"+(n+1)),pr)}
  const ml=movesList(c);w.appendChild(ml);
  const row=el("div","row"),go=btn(AN?"Start analysis":"Analysing… "+Math.round(anProg/(n+1)*100)+"%",()=>{anStage="play";vp=0;sel=-1;render()});go.classList.add("cta");go.disabled=!AN;
  row.append(go,btn("Flip board",()=>{flip=!flip;render()},true),btn("Back",leave,true));w.appendChild(row);
  p.appendChild(w);if(ml._cur)ml.scrollTop=ml._cur.offsetTop-ml.clientHeight/2}
/* trying a different move: one-off, never stored; any navigation, a new analysis or leaving removes it */
function anClick(i){if(VAR){VAR=null;sel=-1;render();return}if(!anLive())return;const ds=dState(),p=ds.b[i];
  if(sel>=0&&i!=sel&&anAttempt(sel,i,false))return;
  sel=(p&&isW(p)==(ds.t=="w")&&legal(ds).some(x=>x.f==i)&&i!=sel)?i:-1;render()}
function anAttempt(f,t,drag){if(!anLive())return false;const ds=dState(),ms=legal(ds).filter(x=>x.f==f&&x.t==t);if(!ms.length)return false;
  if(ms[0].pr){askPromoAn(ms,ds.t);return true}anTry(ms[0]);return true}
function askPromoAn(ms,col){const row=el("div","pk-row");
  for(const q of["Q","R","B","N"]){const b=el("button","pk");b.type="button";b.innerHTML=pieceHtml(col=="w"?q:q.toLowerCase());b.onclick=()=>{closeModal();anTry(ms.find(x=>x.pr==q))};row.appendChild(b)}
  modal(el("div","status","Promote the pawn to"),row,btn("Cancel",()=>{closeModal();render()},true))}
function classifyVar(c,v,mv){const sg=H[c].t=="w"?1:-1,b=AN.best[c];
  if(b&&b.f==mv.f&&b.t==mv.t&&(b.pr||"")==(mv.pr||""))return"best";
  const loss=Math.max(0,wp(AN.ev[c]*sg)-wp(v*sg));
  return loss<=2?"excellent":loss<=5?"good":loss<=10?"inaccuracy":loss<=15?"bad":loss<=25?"mistake":"blunder"}
function anTry(m){const c=cur(),ds=H[c];
  if(c<total()){const g=HM[c];if(g.f==m.f&&g.t==m.t&&(g.pr||"")==(m.pr||"")){sel=-1;nav(1);return}}
  const n=apply(ds,m),sn=san(ds,m,n),id=++wid;VAR={id,base:c,mv:m,m:{f:m.f,t:m.t},s:n,san:sn,k:"",ev:null,rep:null};sel=-1;render();sound(kindOf(sn),true);
  wcb[id]=d=>{delete wcb[id];if(!VAR||VAR.id!=id)return;VAR.ev=d.v;VAR.rep=d.m;VAR.k=classifyVar(c,d.v,m);render()};
  worker().postMessage({t:"ev",id,s:JSON.stringify(n),depth:8,ms:700})}
const VPH={brilliant:"is brilliant",great:"is a great move",best:"is the best move",excellent:"is an excellent move",good:"is a good move",inaccuracy:"is an inaccuracy",bad:"is a bad move",mistake:"is a mistake",blunder:"is a blunder"};
const VREL={t:{b:"Wow, bro, that is even better than the game move!",s:"Nice idea, bro! It is about as good as the game move.",w:"Good try, bro! The game move was a bit stronger."},
  r:{b:"Hmm, that keeps my pieces safer than the game move. Fine.",s:"The same result. At least my pieces survive.",w:"That is worse! Do you want to lose my pieces?!"},
  m:{b:"Oh, that’s better. Cool. Whatever.",s:"Pretty much the same. Want a raspberry?",w:"That’s worse, I guess. It doesn’t matter."},
  p:{b:"God, it is better than the game move? Pure luck, you cretin.",s:"The same garbage as before.",w:"God, what a terrible move. I would have absolutely crushed you."},
  o:{b:"Actually, this is stronger than the game move.",s:"Actually, the difference from the game move is minimal.",w:"Actually, this is weaker than the game move."}};
const VWAIT={t:"Interesting idea, bro! Let me check it…",r:"Hold on, I am checking what this does to my pieces…",m:"Oh. A different move. Let me look… I guess.",p:"What is this nonsense? Wait, I am checking it!",o:"Actually, let me calculate this carefully…"};
function coachVar(id){
  if(VAR.ev==null)return[VWAIT[id],"idle"];
  const c=VAR.base,sg=H[c].t=="w"?1:-1,hasG=c<total(),gsn=hasG?(G.h.split("|")[c]||""):"",mine=wp(VAR.ev*sg),game=hasG?wp(AN.ev[c+1]*sg):mine,d=mine-game,rel=d>3?"b":d<-3?"w":"s";
  let t=VREL[id][rel]+" "+VAR.san+" "+VPH[VAR.k]+".";
  if(hasG)t+=" Game move "+gsn+" ("+evTxt(AN.ev[c+1])+"), yours ("+evTxt(VAR.ev)+").";else t+=" Evaluation: "+evTxt(VAR.ev)+".";
  const b=AN.best[c],bm=b&&legal(H[c]).find(x=>x.f==b.f&&x.t==b.t&&(x.pr||"")==(b.pr||""));
  if(bm&&!["best","brilliant","great"].includes(VAR.k))t+=" Best: "+san(H[c],bm,apply(H[c],bm))+".";
  const r=VAR.rep,rm=DESKTOP()&&r&&legal(VAR.s).find(x=>x.f==r.f&&x.t==r.t&&(x.pr||"")==(r.pr||""));
  if(rm)t+=" Engine reply: "+san(VAR.s,rm,apply(VAR.s,rm))+".";
  return[t,rel=="b"?"happy":rel=="w"?(id=="r"||id=="p"?"mad":"nod"):"idle"]}
/* ---------- arrows & square highlights (semi-transparent, chess.com style) ---------- */
const AC={g:"#4fa86a",r:"#e04848",b:"#3b82d6",y:"#e8b020"};
function ctr(i){const vc=curFl?7-(i&7):i&7,vr=curFl?7-(i>>3):i>>3;return[vc+.5,vr+.5]}
function arrowSvg(a,op){const col=AC[a.c]||a.c,[x1,y1]=ctr(a.f),[x2,y2]=ctr(a.t),dx=x2-x1,dy=y2-y1;
  if(!dx&&!dy)return`<rect x="${x1-.5}" y="${y1-.5}" width="1" height="1" fill="${col}" opacity=".55"/>`;
  const kn=Math.abs(dx)*Math.abs(dy)==2,pts=[[x1,y1]];if(kn)pts.push(Math.abs(dx)==2?[x2,y1]:[x1,y2]);pts.push([x2,y2]);
  const L_=pts[pts.length-1],P_=pts[pts.length-2],l=Math.hypot(L_[0]-P_[0],L_[1]-P_[1]),ux=(L_[0]-P_[0])/l,uy=(L_[1]-P_[1])/l,hl=.42,hw=.3,bx=x2-ux*hl,by=y2-uy*hl;
  pts[pts.length-1]=[bx,by];const s0=pts[0],s1=pts[1],sl=Math.hypot(s1[0]-s0[0],s1[1]-s0[1])||1;pts[0]=[s0[0]+(s1[0]-s0[0])/sl*.2,s0[1]+(s1[1]-s0[1])/sl*.2];
  return`<g opacity="${op}"><path d="M${pts.map(p=>p[0].toFixed(3)+" "+p[1].toFixed(3)).join(" L")}" fill="none" stroke="${col}" stroke-width=".17" stroke-linejoin="round" stroke-linecap="round"/><polygon fill="${col}" points="${x2},${y2} ${bx-uy*hw},${by+ux*hw} ${bx+uy*hw},${by-ux*hw}"/></g>`}
function drawArrows(){
  const s=$("#ar");if(!s)return;let h="";const all=arrows.slice();
  if(G&&G.an&&AN&&cur()>0&&!VAR){const i=cur()-1;if(["inaccuracy","bad","mistake","blunder"].includes(AN.cls[i])&&AN.best[i])all.push({f:AN.best[i].f,t:AN.best[i].t,c:"g"})}
  lastCells.forEach(c=>{if(c)c.querySelectorAll(".uh").forEach(x=>x.remove())});
  for(const a of all.filter(a=>a.f==a.t)){const c=lastCells[a.f];if(c){const u=el("span","hl uh");u.style.background=AC[a.c]||a.c;c.prepend(u)}}
  for(const a of all.filter(a=>a.f!=a.t))h+=arrowSvg(a,.72);s.innerHTML=h}
function sqAt(e){const r=$("#board").getBoundingClientRect(),vc=Math.floor((e.clientX-r.left)/r.width*8),vr=Math.floor((e.clientY-r.top)/r.height*8);
  if(vc<0||vc>7||vr<0||vr>7)return -1;return curFl?(7-vr)*8+(7-vc):vr*8+vc}
let arrowMode=false,rdrag=-1,dg=null,ghost=null;
$("#board").addEventListener("contextmenu",e=>e.preventDefault());
$("#board").addEventListener("mousedown",e=>{if(e.button==2){rdrag=sqAt(e);e.preventDefault()}});
addEventListener("mouseup",e=>{if(e.button!=2||rdrag<0)return;const t=sqAt(e),f=rdrag;rdrag=-1;if(t<0)return;toggleArrow(f,t,e.ctrlKey&&e.shiftKey?"y":e.shiftKey?"r":e.ctrlKey?"b":"g")});
function toggleArrow(f,t,c){const k=arrows.findIndex(a=>a.f==f&&a.t==t);if(k>=0){const same=arrows[k].c==c;arrows.splice(k,1);if(!same)arrows.push({f,t,c})}else arrows.push({f,t,c});drawArrows()}
/* drag & drop pieces */
$("#board").addEventListener("pointerdown",e=>{
  if(e.button!==0||!e.isPrimary||arrowMode||!(live()||anLive()))return;const i=sqAt(e);if(i<0)return;let mc,vs,p;
  if(G.an){vs=dState();mc=vs.t;p=vs.b[i];if(!p||isW(p)!=(mc=="w")||!legal(vs).some(x=>x.f==i))return}
  else{mc=myCol();vs=mc==S.t?S:vState();p=vs.b[i];if(!p||isW(p)!=(mc=="w")||(mc==S.t&&!L.some(x=>x.f==i)))return}
  dg={i,x:e.clientX,y:e.clientY,on:false,p,touch:e.pointerType=="touch",armed:e.pointerType!="touch",tm:0};
  if(dg.touch){const d=dg;d.tm=setTimeout(()=>{if(dg===d){d.armed=true;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}}},380)}});
addEventListener("pointermove",e=>{if(!dg)return;
  const mv=Math.hypot(e.clientX-dg.x,e.clientY-dg.y);
  if(!dg.armed){if(mv>8){clearTimeout(dg.tm);dg=null}return}
  if(!dg.on){if(arrowMode||mv<(dg.touch?4:7))return;dg.on=true;sel=dg.i;const cells=render(),sz=$("#board").getBoundingClientRect().width/8;
    if(cells[dg.i])cells[dg.i].classList.add("ghosted");ghost=el("div","ghost");ghost.style.width=ghost.style.height=sz+"px";ghost.innerHTML=pieceHtml(dg.p);document.body.appendChild(ghost)}
  if(ghost){const sz=parseFloat(ghost.style.width);ghost.style.left=e.clientX-sz/2+"px";ghost.style.top=e.clientY-sz/2+"px"}});
function endDrag(e,cancel){if(!dg)return;const d=dg;clearTimeout(d.tm);dg=null;if(!d.on)return;if(ghost){ghost.remove();ghost=null}noClickUntil=Date.now()+80;
  const t=cancel?-1:sqAt(e);if(t>=0&&t!=d.i&&attempt(d.i,t,true)){sel=-1;render();return}sel=t==d.i?d.i:-1;render()}
addEventListener("pointerup",e=>endDrag(e,false));addEventListener("pointercancel",e=>endDrag(e,true));
/* phones: press and hold a square, then drag to another one to draw an arrow */
{let tm=0,from=-1,x0=0,y0=0;const bd=$("#board");
 bd.addEventListener("touchstart",e=>{if(e.touches.length!=1)return;const t=e.touches[0];arrowMode=false;x0=t.clientX;y0=t.clientY;from=sqAt(t);clearTimeout(tm);
   tm=setTimeout(()=>{if(dg&&dg.armed&&from>=0)return;dg=null;arrowMode=true;try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}},520)},{passive:true});
 bd.addEventListener("touchmove",e=>{const t=e.touches[0];if(arrowMode||(dg&&dg.armed&&e.cancelable)){e.preventDefault();return}if(Math.hypot(t.clientX-x0,t.clientY-y0)>10)clearTimeout(tm)},{passive:false});
 bd.addEventListener("touchend",e=>{clearTimeout(tm);if(!arrowMode)return;e.preventDefault();arrowMode=false;const to=sqAt(e.changedTouches[0]);if(from>=0&&to>=0)toggleArrow(from,to,"g")},{passive:false});
 bd.addEventListener("touchcancel",()=>{clearTimeout(tm);arrowMode=false})}
addEventListener("keydown",e=>{if(!G||!gv||!$("#modal").hidden||/INPUT|SELECT|TEXTAREA/.test((e.target||{}).tagName||""))return;
  const k=e.key;if(k=="ArrowLeft"||k=="ArrowRight"||k=="Home"||k=="End"){e.preventDefault();nav(k=="ArrowLeft"?-1:k=="ArrowRight"?1:k=="Home"?-999:999)}});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible")conn()});
addEventListener("online",conn);
addEventListener("pageshow",e=>{if(e.persisted)conn()});
conn();
