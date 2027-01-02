'use strict';
// Background playlists only. Preserve seeded draw order and the full game count.
// Sort once by the 32-bit LCG tie value, then stably group by games and by MMR.
const dev=require('./ux-development');
function bucket(src,dst,n,key,shift,mask,counts){
 counts.fill(0,0,mask+1);
 for(let i=0;i<n;i++)counts[(key[src[i]]>>>shift)&mask]++;
 let total=0;
 for(let j=0;j<=mask;j++){const v=counts[j];counts[j]=total;total+=v}
 for(let i=0;i<n;i++){const x=src[i];dst[counts[(key[x]>>>shift)&mask]++]=x}
}
// Compile the original masks in the same order so equal gaps break identically.
const pairs=[[1,2],[1,3],[2,3],[1,4],[2,4],[3,4],[1,5],[2,5],[3,5],[4,5]];
function play(state,region,players,rand,formats,initial,K,bonus,light){
 const N=players.length,day=state.currentDate,pool=state.uxRanked.players;
 const targets=new Uint8Array(N),played=new Uint8Array(N),limit=new Uint8Array(N);
 const exact=new Float64Array(N),rating=new Float64Array(N),tie=new Uint32Array(N);
 const arr=()=>new Int32Array(N),a=arr(),b=arr(),byGames=arr(),bySkill=arr(),prev=arr(),next=arr(),active=arr();
 const counts=new Int32Array(4096),group=new Int32Array(6),errors=[];
 for(let i=0;i<N;i++)targets[i]=5+Math.floor(rand()*(light?6:96));
 for(const format of formats){
  const size=+format[0],need=size*2;
  if(N<need){errors.push(region+': not enough active non-club players for '+format+'.');continue}
  const masks=size===3?[3,5,6,9,10,12,17,18,20,24]:size===2?[1,2,4]:[0];
  const k=K[format],extra=bonus[format];
  played.fill(0);
  for(let i=0;i<N;i++){
   active[i]=i;limit[i]=size===3?Math.round(targets[i]*.4):targets[i];
   exact[i]=pool[players[i].id]?.[format]??initial(format);
  }
  let n=N;
  for(let round=0;round<100;round++){
   let len=0;
   for(let j=0;j<n;j++){const i=active[j];if(played[i]<limit[i])active[len++]=i}
   if((n=len)<need)break;
   let normal=true;
   for(let j=0;j<n;j++){
    const i=a[j]=active[j];tie[i]=rand()*4294967296;
    const r=rating[i]=Math.round(exact[i]);
    if(!(r>=0&&r<4096))normal=false;
   }
   for(let bit=0;bit<32;bit+=16){
    bucket(a,b,n,tie,bit,255,counts);bucket(b,a,n,tie,bit+8,255,counts);
   }
   bucket(a,byGames,n,played,0,127,counts);
   if(normal&&n>250)bucket(a,bySkill,n,rating,0,4095,counts);
   else{bySkill.set(a.subarray(0,n));bySkill.subarray(0,n).sort((x,y)=>rating[x]-rating[y])}
   for(let j=0;j<n;j++){
    const x=bySkill[j];prev[x]=j?bySkill[j-1]:-1;next[x]=j+1<n?bySkill[j+1]:-1;
   }
   let left=n;
   for(let j=0;left>=need;j++){
    const anchor=byGames[j];
    if(prev[anchor]===-2)continue;
    let lo=prev[anchor],hi=next[anchor];
    group[0]=anchor;prev[anchor]=-2;
    for(let i=1;i<need;i++){
     const dl=lo<0?Infinity:rating[anchor]-rating[lo],dr=hi<0?Infinity:rating[hi]-rating[anchor];
     const takeLeft=dl<dr||(dl===dr&&tie[lo]<tie[hi]);
     const x=group[i]=takeLeft?lo:hi;
     if(takeLeft)lo=prev[x];else hi=next[x];
     prev[x]=-2;
    }
    if(lo>=0)next[lo]=hi;if(hi>=0)prev[hi]=lo;
    left-=need;
    let total=0;
    for(let i=0;i<need;i++)total+=rating[group[i]];
    let best=0,gap=Infinity;
    if(size===2){
     for(let i=1;i<=3;i++){
      const diff=Math.abs(total-2*(rating[anchor]+rating[group[i]]));
      if(diff<gap){best=1<<(i-1);gap=diff;if(!gap)break}
     }
    }else if(size===3){
     for(let i=0;i<10;i++){
      const pair=pairs[i];
      const diff=Math.abs(total-2*(rating[anchor]+rating[group[pair[0]]]+rating[group[pair[1]]]));
      if(diff<gap){best=masks[i];gap=diff;if(!gap)break}
     }
    }
    const home=1|(best<<1);
    let ra=0,rb=0,sa=0,sb=0;
    for(let i=0;i<need;i++){
     const x=group[i],p=players[x],penalty=Math.floor(dev.fatigue(p,day)/20);
     if(home&(1<<i)){ra+=exact[x];sa=sa+p.rating-penalty}
     else{rb+=exact[x];sb=sb+p.rating-penalty}
    }
    const won=rand()<Math.max(.1,Math.min(.9,1/(1+Math.pow(10,(sb/size-sa/size)/30))));
    const delta=k*((won?1:0)-1/(1+Math.pow(10,(rb/size-ra/size)/400)));
    const da=won?delta+extra:Math.min(0,delta+extra),db=won?Math.min(0,-delta+extra):-delta+extra;
    for(let i=0;i<need;i++){
     const x=group[i],p=players[x];
     exact[x]=Math.max(0,exact[x]+((home&(1<<i))?da:db));
     dev.work(p,day,'ranked');played[x]++;
    }
   }
  }
  for(let i=0;i<N;i++)if(played[i])(pool[players[i].id]||={})[format]=exact[i];
 }
 return {stats:[],errors};
}
module.exports=play;
