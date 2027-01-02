(()=>{
 if(window.__circuit200ui)return;
 window.__circuit200ui=true;
 if(typeof preRatingRange==='function'){
  const old=preRatingRange;
  preRatingRange=function(){
   const range=old.apply(this,arguments);
   range.min=1;range.max=200;
   if(preRating!=null)range.now=Math.max(range.min,Math.min(200,Math.round(preRating)));
   return range;
  };
 }
 if(typeof effRating==='function'){
  const old=effRating;
  effRating=function(p){return p?.rating<40&&(p.custom||p.isUser||p.rating<20)?Math.max(1,p.rating+(p.form||0)):p?.rating>99?Math.min(200,Math.max(40,p.rating+(p.form||0))):old.apply(this,arguments)};
 }
 if(typeof wInput==='function'){
  const old=wInput;
  wInput=function(el){
   if((el?.id==='w-p-rating'||el?.id==='w-p-pot')&&el.value!==''&&wPlayer){
    const player=wMade(wPlayer);
    if(player){
     player[el.id==='w-p-pot'?'potential':'rating']=wNum(el.value,1,200);
     if(el.id==='w-p-rating')wRefresh();
     wSaveSoon();return;
    }
   }
   return old.apply(this,arguments);
  };
 }
 document.addEventListener('focusin',e=>{
  if(['w-p-rating','w-p-pot'].includes(e.target.id)){e.target.min='1';e.target.max='200';}
 },true);
})();
