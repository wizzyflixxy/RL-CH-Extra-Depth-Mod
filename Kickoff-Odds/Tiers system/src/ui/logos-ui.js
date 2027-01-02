// Tier B club logos: the game has no logo for these clubs, so crests are drawn from src/teams_logos/output_logos
// (svg per club, matched by club NAME, so a replacement club keeps working). window.__btierLogos = {club name: svg text}.
(function () {
  'use strict';
  const L = window.__btierLogos;
  if (window.__logosUI || !L || typeof logoSrc !== 'function' || typeof crest !== 'function') return;
  window.__logosUI = true;
  const K=window.__kickoffLogos||{};
  const get=n=>Object.prototype.hasOwnProperty.call(K,n)?K[n]:null;
  const src=s=>s.startsWith('data:image/')?s:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
  const urls=new Map();
  for(const [name,item] of Object.entries(K)){
    if(item.previous&&item.previous.startsWith('https://'))urls.set(item.previous,name);
  }
  const lookup=n=>get(n)?.image?src(get(n).image):window.__koMissing;
  const origSrc = logoSrc, origCrest = crest;
  // eslint-disable-next-line no-global-assign
  logoSrc = function (l) {
    if(typeof l==='string'){
      if(l.startsWith('ko:'))return lookup(l.slice(3));
      if(l.startsWith('btier:')&&get(l.slice(6)))return lookup(l.slice(6));
      if(urls.has(l))return lookup(urls.get(l));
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
  try { render(); } catch (e) { /* no career open yet */ }
})();
