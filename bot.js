"use strict";
/* Web Worker: computer opponent + game analysis.
   Alpha-beta search with transposition table, killer/history move ordering, null-move pruning,
   quiescence search and a small budget of check extensions (so forced mates are still seen). */
importScripts("engine.js");
const VAL={P:100,N:320,B:330,R:500,Q:900,K:0},MATE=100000;
let nodes=0,stop=0,tick=0;
/* ---------- evaluation (centipawns, White's point of view) ---------- */
function ev(s){
  let v=0,np=0,bw=0,bb=0;
  for(let i=0;i<64;i++){const p=s.b[i];if(p){const u=p.toUpperCase();if(u!="P"&&u!="K")np+=VAL[u]}}
  const eg=np<2600;
  for(let i=0;i<64;i++){const p=s.b[i];if(!p)continue;const u=p.toUpperCase(),w=isW(p),r=w?7-(i>>3):i>>3,c=i&7,cd=Math.abs(c-3.5)+Math.abs((i>>3)-3.5);
    let x=VAL[u];
    if(u=="P")x+=r*r*2+(c>=2&&c<=5?r*3:0)+(eg?r*r:0);
    else if(u=="N")x+=(7-cd)*8;
    else if(u=="B"){x+=(7-cd)*5;if(w)bw++;else bb++}
    else if(u=="R")x+=r==6?15:0;
    else if(u=="Q")x+=(7-cd)*2;
    else x+=eg?(7-cd)*8:(r==0?18:-r*12)+((c<=2||c>=6)&&r==0?14:0);
    v+=w?x:-x}
  if(bw>1)v+=30;if(bb>1)v-=30;
  return v}
const sgn=s=>s.t=="w"?1:-1;
/* ---------- hashing / transposition table ---------- */
const PI={P:0,N:1,B:2,R:3,Q:4,K:5,p:6,n:7,b:8,r:9,q:10,k:11};
let seed=0x2545F491;const rnd32=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed|0};
const Z1=new Int32Array(768),Z2=new Int32Array(768);for(let i=0;i<768;i++){Z1[i]=rnd32();Z2[i]=rnd32()}
const ZT1=rnd32(),ZT2=rnd32(),ZC1=[0,1,2,3].map(rnd32),ZC2=[0,1,2,3].map(rnd32),ZE1=[0,1,2,3,4,5,6,7].map(rnd32),ZE2=[0,1,2,3,4,5,6,7].map(rnd32);
function hash(s){let a=0,b=0;for(let i=0;i<64;i++){const p=s.b[i];if(p){const j=i*12+PI[p];a^=Z1[j];b^=Z2[j]}}
  if(s.t=="b"){a^=ZT1;b^=ZT2}for(let k=0;k<s.cas.length;k++){const j="KQkq".indexOf(s.cas[k]);if(j>=0){a^=ZC1[j];b^=ZC2[j]}}
  if(s.ep>=0){a^=ZE1[s.ep&7];b^=ZE2[s.ep&7]}return(a>>>0)*1048576+((b>>>0)&1048575)}
let TT=new Map();const killers=[];const hist=new Int32Array(4096);
const mkey=m=>m.f*64+m.t;
function order(s,ms,ttm,ply){const kl=killers[ply]||[];
  for(const m of ms){const t=s.b[m.t];let o;
    if(mkey(m)===ttm)o=1e7;
    else if(t||m.ep||m.pr)o=1e6+(t?10*VAL[t.toUpperCase()]-VAL[s.b[m.f].toUpperCase()]/10:0)+(m.pr?800:0)+(m.ep?1000:0);
    else if(kl[0]===mkey(m))o=9e5;else if(kl[1]===mkey(m))o=8e5;else o=hist[mkey(m)];
    m.o=o}
  return ms.sort((a,b)=>b.o-a.o)}
function q(s,a,b,d){
  nodes++;const st=ev(s)*sgn(s);if(d<=0||st>=b)return st;
  if(st>a)a=st;
  for(const m of order(s,pseudo(s),-1,0)){if(!(s.b[m.t]||m.ep||m.pr))continue;
    const n=apply(s,m),k=kingOf(n,s.t);if(k<0||attacked(n.b,k,n.t))continue;
    const x=-q(n,-b,-a,d-1);if(x>=b)return x;if(x>a)a=x}
  return a}
function hasPieces(s){const w=s.t=="w";for(let i=0;i<64;i++){const p=s.b[i];if(p&&isW(p)==w){const u=p.toUpperCase();if(u!="P"&&u!="K")return true}}return false}
const toTT=(v,ply)=>v>MATE-2000?v+ply:v<-MATE+2000?v-ply:v,fromTT=(v,ply)=>v>MATE-2000?v-ply:v<-MATE+2000?v+ply:v;
function search(s,d,a,b,ply,ext,nullOk){
  if(d<=0){if(ext>0&&inCheck(s)){d=1;ext--}else return q(s,a,b,4)}
  nodes++;if(stop&&!(++tick&255)&&Date.now()>stop)throw 0;
  const key=hash(s),e=TT.get(key),a0=a;let ttm=-1;
  if(e){ttm=e.m;if(e.d>=d){const v=fromTT(e.s,ply);if(e.f===0)return v;if(e.f===1&&v>=b)return v;if(e.f===2&&v<=a)return v}}
  const chk=inCheck(s);
  if(nullOk&&!chk&&d>=3&&hasPieces(s)){const v=-search({b:s.b,t:s.t=="w"?"b":"w",cas:s.cas,ep:-1},d-3,-b,-b+1,ply+1,ext,false);if(v>=b)return b}
  let any=false,best=-1e9,bm=-1;
  for(const m of order(s,pseudo(s),ttm,ply)){
    const n=apply(s,m),k=kingOf(n,s.t);if(k<0||attacked(n.b,k,n.t))continue;any=true;
    const x=-search(n,d-1,-b,-a,ply+1,ext,true);
    if(x>best){best=x;bm=mkey(m)}
    if(x>a)a=x;
    if(a>=b){if(!(s.b[m.t]||m.ep||m.pr)){const kl=killers[ply]||(killers[ply]=[]);if(kl[0]!==mkey(m)){kl[1]=kl[0];kl[0]=mkey(m)}hist[mkey(m)]+=d*d}break}}
  if(!any)return chk?-MATE+ply:0;
  if(!e||e.d<=d||TT.size<400000)TT.set(key,{d,s:toTT(best,ply),f:best<=a0?2:best>=b?1:0,m:bm});
  return best}
function rootMoves(s,ttm){const out=[];for(const m of order(s,pseudo(s),ttm,0)){const n=apply(s,m),k=kingOf(n,s.t);if(k<0||attacked(n.b,k,n.t))continue;out.push([m,n])}return out}
/* returns {m, v, v2}: v in centipawns for the side to move, v2 = value of the best alternative (null if forced) */
function best(s,depth,noise,ms,exact){
  const rm=rootMoves(s,-1);if(!rm.length)return{m:null,v:inCheck(s)?-MATE:0};
  if(rm.length==1&&!exact)return{m:rm[0][0],v:0,v2:null};
  if(TT.size>400000)TT=new Map();killers.length=0;hist.fill(0);
  stop=ms?Date.now()+ms:0;let res=null;
  for(let d=1;d<=depth;d++){
    try{let a=-1e9,bm=null,bv=-1e9;const sc=[];
      for(const[m,n]of rm){const x=-search(n,d-1,-1e9,noise?1e9:-a,1,3,true);sc.push([m,x]);if(x>bv){bv=x;bm=m}if(x>a)a=x}
      if(noise){let bs=-1e9;for(const[m,x]of sc){const y=x+Math.random()*noise;if(y>bs){bs=y;bm=m;bv=x}}}
      else rm.sort((p,q)=>{const f=z=>sc.find(t=>t[0]==z[0])[1];return f(q)-f(p)});
      let v2=null;for(const[m,x]of sc)if(m!==bm&&(v2===null||x>v2))v2=x;
      res={m:bm,v:bv,v2}}catch(e){break}}
  return res||{m:rm[0][0],v:0,v2:null}}
/* bot strength: depth, randomness, time limit (ms) */
const LV=[null,{d:1,n:300,t:0},{d:1,n:90,t:0},{d:2,n:45,t:0},{d:3,n:18,t:0},{d:6,n:0,t:1000}];
function pos(list){let s=initState();const out=[s];for(const x of list){const[f,t,pr]=x.split("-");const m=legal(s).find(z=>z.f==+f&&z.t==+t&&(z.pr||"")==pr);if(!m)break;s=apply(s,m);out.push(s)}return out}
onmessage=e=>{const d=e.data;
  if(d.t=="move"){const l=LV[d.lv]||LV[3],r=best(JSON.parse(d.s),l.d,l.n,l.t);postMessage({t:"move",id:d.id,m:r.m&&{f:r.m.f,t:r.m.t,pr:r.m.pr||""}})}
  else if(d.t=="an"){const ps=pos(d.mv),ev_=[],bm=[],v2=[];
    for(let i=0;i<ps.length;i++){const s=ps[i],r=best(s,d.depth||6,0,d.ms||320,true);const w=s.t=="w"?1:-1;
      ev_.push(Math.max(-MATE,Math.min(MATE,r.v*w)));bm.push(r.m&&{f:r.m.f,t:r.m.t,pr:r.m.pr||""});
      v2.push(r.v2==null?null:Math.max(-MATE,Math.min(MATE,r.v2)));postMessage({t:"p",id:d.id,i:i+1,n:ps.length})}
    postMessage({t:"done",id:d.id,ev:ev_,best:bm,v2})}
  else if(d.t=="ev"){const s=JSON.parse(d.s),r=best(s,d.depth||8,0,d.ms||700,true);postMessage({t:"ev",id:d.id,v:Math.max(-MATE,Math.min(MATE,r.v*(s.t=="w"?1:-1))),m:r.m&&{f:r.m.f,t:r.m.t,pr:r.m.pr||""}})}
};
