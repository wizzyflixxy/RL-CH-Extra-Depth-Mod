(function () {
  'use strict';
  if (window.__uxContractRenewalsUI || typeof C !== 'function' || typeof render !== 'function' ||
      typeof closeModal !== 'function' || typeof document === 'undefined') return;
  window.__uxContractRenewalsUI = true;

  const isNewRenewal = (message) => message && message.data &&
    message.data.contractKind === 'renew' && message.data.resolution === 'accepted';
<<<<<<< HEAD
  const career = typeof S !== 'undefined' && !S ? null : C();
  const seen = new Set((career?.inbox || []).filter(isNewRenewal).map((message) => message.id));
  const originalRender = render;

  render = function renderWithRenewalClose() {
    const current = typeof S !== 'undefined' && !S ? null : C();
    const root = document.getElementById('modal-root');
    for (const message of current?.inbox || []) {
=======
  const career = C();
  const seen = new Set((career.inbox || []).filter(isNewRenewal).map((message) => message.id));
  const originalRender = render;

  render = function renderWithRenewalClose() {
    const current = C();
    const root = document.getElementById('modal-root');
    for (const message of current.inbox || []) {
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
      if (!isNewRenewal(message) || seen.has(message.id)) continue;
      seen.add(message.id);
      const player = (current.players || []).find((item) => item.id === message.data.playerId);
      if (root && root.innerHTML.trim() && player && (root.textContent || '').includes(player.name)) {
        closeModal();
        break;
      }
    }
    return originalRender.apply(this, arguments);
  };
})();
