'use strict';
// Legacy saves without the unified pool keep their original engine and screens.
(function () {
  // Startup and did-finish-load can both reach the same document.
  if (window.__circuitPlayerPicker || typeof preRegionNow !== 'function' ||
      typeof preClubHtml !== 'function' || typeof document === 'undefined') return;
  window.__circuitPlayerPicker=true;
  const game = window.__gameFns || {};
  const KEEP = ['standingsCardHtml','standWindowHtml','crest','logoSrc','artSrc',
    'postHtml', 'xProfileHtml', 'xSearchResults', 'xAccountRowHtml', 'xSideHtml', 'xExploreHtml', 'msgActionsHtml', 'xMidHtml', // Y
    'nextMatchBodyHtml', 'recentResultsRowsHtml', 'statsViewHtml', 'honoursViewHtml', // Matches
    'careerDarkButtonHtml', 'trainingTileHtml', // Fast sim and practice
    'inboxPaneHtml', 'inboxRowsHtml', // inbox
    'betSlipHtml', 'betOpenHtml', // the book's markets
    'groupsArtHtml', 'standGroupsTableHtml' // groups of eight drawn as brackets (double-groups-ui.js)
  ];
  const plain = () => {
    try { const c = S && S.career; return c ? !!S.player && !c.tierB && !c.u64 : false; } catch (e) { return false; }
  };
  Object.keys(game).forEach((name) => {
    const own = game[name], mod = window[name];
    if (mod !== own && KEEP.indexOf(name) < 0) window[name] = function () { return (plain() ? own : mod).apply(this, arguments); };
  });
  // Share the manager picker and always request its complete pool at startup.
  const send = () => window.hub.placeBet({kind:'uxc:{"a":"newmode","ext":1}'});
  let confirmed=null, pending=false;
  document.addEventListener('click', async (e) => {
    const el = e.target.closest?.('[data-action="pre-start"]');
    if (!el || el===confirmed || preMode!=='player') return;
    e.stopImmediatePropagation(); e.preventDefault();
    if(pending) return;
    // Acknowledge the selected pool before the native career handler reads the team.
    pending=true;
    try {
      if (!(await send())?.ok) throw Error('Mode unavailable');
      if(el.isConnected && preMode==='player') { confirmed=el; el.click(); }
    } catch(err) {
      if(typeof showToast==='function') showToast('Could not confirm the club list. Please try again.', 'error');
    } finally { confirmed=null; pending=false; }
  }, true);
})();
