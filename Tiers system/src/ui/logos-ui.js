// Tier B club logos: the game has no logo for these clubs, so crests are drawn from src/teams_logos/output_logos
// (svg per club, matched by club NAME, so a replacement club keeps working). window.__btierLogos = {club name: svg text}.
(function () {
  'use strict';
  const L = window.__btierLogos||{};
  if (window.__logosUI || !L || typeof logoSrc !== 'function' || typeof crest !== 'function') return;
  window.__logosUI = true;
  const K=window.__kickoffLogos||{};
  const get=n=>Object.prototype.hasOwnProperty.call(K,n)?K[n]:null;
  const src=s=>s.startsWith('data:image/')?s:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
  const urls=new Map();
  for(const [name,item] of Object.entries(K)){
    for(const ref of item.refs||[]){
      urls.set(ref,name);
      if(/^[a-f0-9]{20}$/i.test(ref))urls.set(ref.toLowerCase(),name);
      if(/\.png$/i.test(ref))urls.set(ref.toLowerCase(),name);
    }
    if(item.previous&&item.previous.startsWith('https://'))urls.set(item.previous,name);
  }
  // The host recreates markup on navigation. Keep large image payloads out of HTML.
  const handles=new Map();
  function lookup(n){
    const value=get(n)?.image;
    if(!value)return window.__koMissing;
    const hit=handles.get(n);
    if(hit?.value===value)return hit.url;
    if(hit){URL.revokeObjectURL(hit.url);handles.delete(n)}
    if(value.length>1024&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'&&typeof atob==='function'){
      try{
<<<<<<< HEAD
        const type=/^data:(image\/(?:png|jpeg|webp|gif|svg\+xml));base64,/i.exec(value);
=======
        const type=/^data:(image\/(?:png|jpeg|webp|gif));base64,/i.exec(value);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
        if(type){
          const raw=atob(value.slice(type[0].length)),bytes=new Uint8Array(raw.length);
          for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
          const url=URL.createObjectURL(new Blob([bytes],{type:type[1]}));
          handles.set(n,{value,url});return url;
        }
      }catch{}
    }
    return src(value);
  }
  window.__crBadge=lookup;
  if(typeof document!=='undefined')document.addEventListener?.('error',ev=>{
    const img=ev.target;if(!img?.src?.startsWith('blob:'))return;
    for(const entry of handles.values())if(entry.url===img.src){img.src=entry.value;break}
  },true);
  const origSrc = logoSrc, origCrest = crest;
  const resolve=l=>{
    if(typeof l!=='string')return;
    if(urls.has(l))return urls.get(l);
    const id=/^(?:custom:|art:)?([a-f0-9]{20})$/i.exec(l);
    if(id)return urls.get(id[1].toLowerCase());
    const file=l.split(/[?#]/)[0].replaceAll('\\','/').split('/').pop();
    if(/\.png$/i.test(file)&&!/^https?:/i.test(l))return urls.get(file.toLowerCase());
  };
  if(typeof artSrc==='function'){
    const originalArt=artSrc;
    artSrc=function(id){const n=resolve(id);return get(n)?.packed?lookup(n):originalArt.apply(this,arguments)};
  }
  window.__activeCrests=Object.values(K).filter(v=>v.packed&&v.image).length;
  // eslint-disable-next-line no-global-assign
  logoSrc = function (l) {
    if(typeof l==='string'){
      if(l==='TeamHeretics.png'&&get('Team Heretics')?.image)return lookup('Team Heretics');
      if(/(?:^|[\\/])NRG\.png(?:[?#].*)?$/i.test(l)&&get('NRG')?.image)return lookup('NRG');
      if(l.startsWith('ko:'))return lookup(l.slice(3));
      if(l.startsWith('btier:')&&get(l.slice(6)))return lookup(l.slice(6));
      const name=resolve(l);if(name)return lookup(name);
    }
    if (typeof l === 'string' && l.startsWith('btier:')) { const s = L[l.slice(6)]; return s ? 'data:image/svg+xml;utf8,' + encodeURIComponent(s) : ''; }
    return origSrc.apply(this, arguments);
  };
  // eslint-disable-next-line no-global-assign
  crest = function (t, cls) {
    const item=t&&!t.national&&get(t.name);
    if(item&&(item.custom||!t.logo||String(t.logo).includes('247a5573ba3da56aac2c')||String(t.logo).startsWith('btier:')||t.logo===item.previous))
      t={...t,logo:'ko:'+t.name};
    if (t && !t.logo && !t.national && L[t.name]) // by name, not tier: a promoted club keeps its crest
      t = Object.assign({}, t, { logo: 'btier:' + t.name });
    return origCrest.call(this, t, cls);
  };
<<<<<<< HEAD
  // Shadow trees do not inherit the host crest CSS or document image error listeners.
  const xml=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const onFailure=ev=>{
    const el=ev.target;
    if(!el?.matches?.('img[data-cr-mark]'))return;
    if(el.dataset.crRaw){
      const backup=get(el.dataset.crRaw)?.image;
      delete el.dataset.crRaw;
      if(backup&&backup!==el.src){el.src=backup;return}
    }
    const next=el.dataset.crNext;
    delete el.dataset.crNext;
    if(next&&next!==el.getAttribute('src')){el.src=next;return}
    const label=document.createElement('span');
    label.textContent=el.dataset.crMark;
    label.style.cssText='font:700 10px sans-serif;color:#d4deec;text-align:center';
    el.replaceWith(label);
  };
  window.__crBadgeRoot=root=>root?.addEventListener?.('error',onFailure,true);
  if(typeof document!=='undefined')window.__crBadgeRoot(document);
  window.__crTeamMark=t=>{
    if(!t||t.national)return '';
    const name=[t.name,t.origName,t.baseName,typeof t.logo==='string'&&/^(ko|btier):/.test(t.logo)&&t.logo.split(':').slice(1).join(':'),resolve(t.logo)].find(n=>n&&get(n)?.image);
    const cached=name&&lookup(name);
    let native='';
    const ref=t.logo;
    try{
      if(typeof ref==='string'&&ref&&!/^ko:/.test(ref)){
        if(/^(?:blob:|data:image\/|rlcart:)/.test(ref))native=ref;
        else if(/^(?:art:|custom:)?[a-f0-9]{20}$/i.test(ref)&&typeof artSrc==='function')native=artSrc(ref.split(':').pop());
        else native=logoSrc(ref);
      }
    }catch{}
    const url=cached||native;
    if(!url)return '';
    const other=cached&&native&&cached!==native?native:'';
    return '<img class="cr-team-mark" alt="" data-cr-mark="'+xml(String(t.abbrev||t.name||'?').slice(0,3))+'"'+
      (cached?.startsWith('blob:')?' data-cr-raw="'+xml(name)+'"':'')+(other?' data-cr-next="'+xml(other)+'"':'')+
      ' style="display:block;width:100%;height:100%;object-fit:contain;object-position:center" src="'+xml(url)+'">';
  };
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  try { if(!window.__crBoot)render(); } catch (e) { /* no career open yet */ }
})();
