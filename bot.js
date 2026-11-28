"use strict";
/* Web Worker: computer opponent + game analysis (alpha-beta search on top of engine.js) */
importScripts("engine.js");
const VAL={P:100,N:320,B:330,R:500,Q:900,K:0},MATE=100000;
let nodes=0,stop=0;
function ev(s){ // centipawns from White's point of view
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
function order(s,ms){for(const m of ms){const t=s.b[m.t];m.o=(t?10*VAL[t.toUpperCase()]-VAL[s.b[m.f].toUpperCase()]/10+1000:0)+(m.pr?800:0)+(m.ep?1000:0)}return ms.sort((a,b)=>b.o-a.o)}
function q(s,a,b,d){
  nodes++;const st=ev(s)*sgn(s);if(d<=0||st>=b)return st;
  if(st>a)a=st;
  for(const m of order(s,pseudo(s))){if(!(s.b[m.t]||m.ep||m.pr))continue;
    const n=apply(s,m),k=kingOf(n,s.t);if(k<0||attacked(n.b,k,n.t))continue;
    const x=-q(n,-b,-a,d-1);if(x>=b)return x;if(x>a)a=x}
  return a}
function search(s,d,a,b,ply){
  if(d<=0){if(ply<14&&inCheck(s))d=1;else return q(s,a,b,4)}
  nodes++;if(!(nodes&2047)&&stop&&Date.now()>stop)throw 0;
  let any=false;const chk=inCheck(s);
  for(const m of order(s,pseudo(s))){
    const n=apply(s,m),k=kingOf(n,s.t);if(k<0||attacked(n.b,k,n.t))continue;any=true;
    const x=-search(n,d-1+(chk&&d==1?1:0),-b,-a,ply+1);if(x>=b)return x;if(x>a)a=x}
  return any?a:(chk?-MATE+ply:0)}
function rootMoves(s){const out=[];for(const m of order(s,pseudo(s))){const n=apply(s,m),k=kingOf(n,s.t);if(k<0||attacked(n.b,k,n.t))continue;out.push([m,n])}return out}
/* returns {m, v} — v in centipawns for the side to move */
function best(s,depth,noise,ms){
  const rm=rootMoves(s);if(!rm.length)return{m:null,v:inCheck(s)?-MATE:0};
  stop=ms?Date.now()+ms:0;let res=null;
  for(let d=1;d<=depth;d++){
    try{let a=-1e9,bm=null,bv=-1e9;const sc=[];
      for(const[m,n]of rm){const x=-search(n,d-1,noise?-1e9:-1e9,noise?1e9:-a,1);sc.push([m,x]);if(x>bv){bv=x;bm=m}if(x>a)a=x}
      if(noise){let bs=-1e9;for(const[m,x]of sc){const y=x+Math.random()*noise;if(y>bs){bs=y;bm=m;bv=x}}}
      else{rm.sort((p,q)=>{const f=z=>sc.find(t=>t[0]==z[0])[1];return f(q)-f(p)})}
      let v2=null;for(const[m,x]of sc)if(m!==bm&&(v2===null||x>v2))v2=x;
      res={m:bm,v:bv,v2}}catch(e){break}}
  return res||{m:rm[0][0],v:0}}
const LV=[null,{d:1,n:300,t:0},{d:1,n:90,t:0},{d:2,n:45,t:0},{d:3,n:18,t:0},{d:4,n:0,t:2500}];
function pos(list){let s=initState();const out=[s];for(const x of list){const[f,t,pr]=x.split("-");const m=legal(s).find(z=>z.f==+f&&z.t==+t&&(z.pr||"")==pr);if(!m)break;s=apply(s,m);out.push(s)}return out}
onmessage=e=>{const d=e.data;
  if(d.t=="move"){const l=LV[d.lv]||LV[3],r=best(JSON.parse(d.s),l.d,l.n,l.t);postMessage({t:"move",id:d.id,m:r.m&&{f:r.m.f,t:r.m.t,pr:r.m.pr||""}})}
  else if(d.t=="an"){const ps=pos(d.mv),ev_=[],bm=[],v2=[];
    for(let i=0;i<ps.length;i++){const s=ps[i],r=best(s,d.depth||4,0,900);const w=s.t=="w"?1:-1;
      ev_.push(Math.max(-MATE,Math.min(MATE,r.v*w)));v2.push(r.v2==null?null:Math.max(-MATE,Math.min(MATE,r.v2)));bm.push(r.m&&{f:r.m.f,t:r.m.t,pr:r.m.pr||""});postMessage({t:"p",id:d.id,i:i+1,n:ps.length})}
    postMessage({t:"done",id:d.id,ev:ev_,best:bm,v2})}
};
