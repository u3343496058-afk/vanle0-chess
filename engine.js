"use strict";
/* ---------- engine ---------- */
const isW=p=>p>='A'&&p<='Z';
const NN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],KK=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],DD=[[-1,-1],[-1,1],[1,-1],[1,1]],OO=[[-1,0],[1,0],[0,-1],[0,1]];
const initState=()=>({b:("rnbqkbnr"+"pppppppp"+" ".repeat(32)+"PPPPPPPP"+"RNBQKBNR").split("").map(c=>c==" "?"":c),t:"w",cas:"KQkq",ep:-1});
function attacked(b,sq,by){
  const r=sq>>3,c=sq&7,w=by=="w",at=(rr,cc)=>rr>=0&&rr<8&&cc>=0&&cc<8?b[rr*8+cc]:null;
  const pr=w?r+1:r-1;
  for(const dc of[-1,1])if(at(pr,c+dc)===(w?"P":"p"))return true;
  for(const[dr,dc]of NN)if(at(r+dr,c+dc)===(w?"N":"n"))return true;
  for(const[dr,dc]of KK)if(at(r+dr,c+dc)===(w?"K":"k"))return true;
  for(const[set,ty]of[[DD,"BQ"],[OO,"RQ"]])for(const[dr,dc]of set){
    let rr=r+dr,cc=c+dc;
    for(;;){const p=at(rr,cc);if(p===null)break;if(p){if(isW(p)===w&&ty.includes(p.toUpperCase()))return true;break}rr+=dr;cc+=dc}
  }
  return false;
}
function pseudo(s){
  const b=s.b,w=s.t=="w",out=[];
  for(let i=0;i<64;i++){
    const p=b[i];if(!p||isW(p)!==w)continue;
    const r=i>>3,c=i&7,u=p.toUpperCase();
    const add=(rr,cc)=>{if(rr<0||rr>7||cc<0||cc>7)return false;const t=rr*8+cc,q=b[t];if(q&&(isW(q)===w||q=="K"||q=="k"))return false;out.push({f:i,t});return !q};
    if(u=="P"){
      const d=w?-1:1,st=w?6:1,t1=(r+d)*8+c;
      const push=(t,x)=>{if((t>>3)==(w?0:7))for(const q of"QRBN")out.push(Object.assign({f:i,t,pr:q},x));else out.push(Object.assign({f:i,t},x))};
      if(r+d>=0&&r+d<8&&!b[t1]){push(t1,{});if(r==st&&!b[t1+d*8])push(t1+d*8,{dbl:1})}
      for(const dc of[-1,1]){const cc=c+dc;if(cc<0||cc>7||r+d<0||r+d>7)continue;const t=(r+d)*8+cc;
        if(b[t]&&isW(b[t])!==w&&b[t].toUpperCase()!="K")push(t,{});else if(!b[t]&&t==s.ep)push(t,{ep:1})}
    }else if(u=="N"||u=="K"){for(const[dr,dc]of(u=="N"?NN:KK))add(r+dr,c+dc)}
    else for(const set of(u=="B"?[DD]:u=="R"?[OO]:[DD,OO]))for(const[dr,dc]of set){let rr=r+dr,cc=c+dc;while(add(rr,cc)){rr+=dr;cc+=dc}}
  }
  const by=w?"b":"w",ks=(w?7:0)*8+4,K=w?"K":"k",R=w?"R":"r";
  if(b[ks]===K&&!attacked(b,ks,by)){
    if(s.cas.includes(K)&&!b[ks+1]&&!b[ks+2]&&b[ks+3]===R&&!attacked(b,ks+1,by)&&!attacked(b,ks+2,by))out.push({f:ks,t:ks+2,ca:1});
    if(s.cas.includes(w?"Q":"q")&&!b[ks-1]&&!b[ks-2]&&!b[ks-3]&&b[ks-4]===R&&!attacked(b,ks-1,by)&&!attacked(b,ks-2,by))out.push({f:ks,t:ks-2,ca:1});
  }
  return out;
}
const CR={60:"KQ",4:"kq",63:"K",56:"Q",7:"k",0:"q"};
function apply(s,m){
  const b=s.b.slice(),p=b[m.f],w=isW(p);let cas=s.cas,ep=-1;
  b[m.t]=m.pr?(w?m.pr:m.pr.toLowerCase()):p;b[m.f]="";
  if(m.ep)b[m.t+(w?8:-8)]="";
  if(m.dbl)ep=(m.f+m.t)/2;
  if(m.ca){const row=m.f&~7;if(m.t>m.f){b[row+5]=b[row+7];b[row+7]=""}else{b[row+3]=b[row];b[row]=""}}
  for(const q of[m.f,m.t])if(CR[q])for(const ch of CR[q])cas=cas.replace(ch,"");
  return{b,t:s.t=="w"?"b":"w",cas,ep};
}
const kingOf=(s,c)=>s.b.indexOf(c=="w"?"K":"k");
const inCheck=s=>attacked(s.b,kingOf(s,s.t),s.t=="w"?"b":"w");
/* a move is legal only if, on the NEW board, the mover's own king is not attacked */
const legal=s=>pseudo(s).filter(m=>{const n=apply(s,m);const k=kingOf(n,s.t);return k>=0&&!attacked(n.b,k,n.t)});
const sqn=i=>"abcdefgh"[i&7]+(8-(i>>3));
function san(s,m,n){
  let t;
  if(m.ca)t=m.t>m.f?"O-O":"O-O-O";
  else{const p=s.b[m.f].toUpperCase(),cap=s.b[m.t]||m.ep;let dis="";
    if(p!="P"&&p!="K"){const o=legal(s).filter(x=>x.t==m.t&&x.f!=m.f&&s.b[x.f]==s.b[m.f]);
      if(o.length){const f=sqn(m.f);dis=!o.some(x=>(x.f&7)==(m.f&7))?f[0]:!o.some(x=>(x.f>>3)==(m.f>>3))?f[1]:f}}
    t=(p=="P"?(cap?sqn(m.f)[0]:""):p+dis)+(cap?"x":"")+sqn(m.t)+(m.pr?"="+m.pr:"")}
  if(inCheck(n))t+=legal(n).length?"+":"#";
  return t;
}

/* ---------- draws & end of game ---------- */
function posKey(s){let k=s.b.map(c=>c||"-").join("")+s.t+s.cas;if(s.ep>=0&&legal(s).some(m=>m.ep))k+=s.ep;return k}
/* no pawns/rooks/queens and no way to mate: bare kings, one minor piece, or only same-coloured bishops */
function insufficient(b){const ps=[];for(let i=0;i<64;i++){const p=b[i];if(p&&p.toUpperCase()!="K")ps.push([p.toUpperCase(),i])}
  if(!ps.length)return true;if(ps.some(x=>"PRQ".includes(x[0])))return false;if(ps.length==1)return true;
  if(ps.every(x=>x[0]=="B")){const cl=x=>((x[1]>>3)+(x[1]&7))&1;return ps.every(x=>cl(x)==cl(ps[0]))}return false}
/* can this colour alone never deliver mate? (king only, or king + one minor piece) */
function lacks(b,col){const w=col=="w",ps=[];for(let i=0;i<64;i++){const p=b[i];if(p&&isW(p)==w&&p.toUpperCase()!="K")ps.push(p.toUpperCase())}
  return !ps.length||(ps.length==1&&(ps[0]=="N"||ps[0]=="B"))}
/* n = position after the move; cnt = repetition counters (mutated); hm = half-move clock; by = colour that just moved */
function gameEnd(n,cnt,hm,by){const lg=legal(n),nm=by=="w"?"White":"Black";
  const k=posKey(n);cnt[k]=(cnt[k]||0)+1;
  if(!lg.length)return inCheck(n)?{res:"Checkmate — "+nm+" wins",win:by,mate:"1"}:{res:"Stalemate — draw",win:"",mate:""};
  if(insufficient(n.b))return{res:"Draw — insufficient material",win:"",mate:""};
  if(cnt[k]>=3)return{res:"Draw by threefold repetition",win:"",mate:""};
  if(hm>=100)return{res:"Draw by the 50-move rule",win:"",mate:""};
  return null}

if(typeof module!=="undefined")module.exports={initState,legal,apply,san,inCheck,kingOf,sqn,isW,pseudo,posKey,insufficient,lacks,gameEnd};
