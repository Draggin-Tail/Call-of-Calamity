/* Mouse controls (user, 2026-12-29): drag to pan, wheel to zoom, right-click for what a long press shows on a touch screen.
   Touch is untouched: every handler here looks at the pointer's type first. Used by the battle board (index.html) and the world map (shell.js). */
(function () {
  const M = window.GAME_MOUSE = {
    on: !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches),   // a mouse is the main pointer: for the wording of hints only
    is: e => e.pointerType === 'mouse', mouseLast: false, drag, wheel
  };
  M.hold = M.on ? 'Right-click' : 'Hold';
  document.addEventListener('pointerdown', e => { M.mouseLast = M.is(e); }, true);   // a contextmenu event does not say everywhere what made it
  const css = document.createElement('style'); css.textContent = '.panning,.panning *{cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important}'; document.head.appendChild(css);

  // Hold the left button and move: the scroll box follows the hand. o.ok(e): may a drag start here; o.start(): it has begun.
  let eat = 0;   // the click that ends a drag is not a click
  document.addEventListener('click', e => { if (Date.now() < eat) { eat = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  function drag(box, o) {
    o = o || {};
    box.addEventListener('dragstart', e => e.preventDefault());
    box.addEventListener('pointerdown', e => {
      if (!M.is(e) || e.button !== 0 || e.ctrlKey || (o.ok && !o.ok(e))) return;
      const x = e.clientX, y = e.clientY, l = box.scrollLeft, t = box.scrollTop; let going = false;
      const move = v => {
        if (!(v.buttons & 1)) return end();   // let go outside the window
        if (!going) { if (Math.hypot(v.clientX - x, v.clientY - y) < 6) return; going = true; document.documentElement.classList.add('panning'); if (o.start) o.start(); }
        box.scrollLeft = l + x - v.clientX; box.scrollTop = t + y - v.clientY;
      };
      const end = () => { ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => document.removeEventListener(n, i ? end : move, true)); document.documentElement.classList.remove('panning'); if (going) eat = Date.now() + 60; };
      document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
    });
  }
  // How much one wheel event zooms by: about 1.15 for a notch, gentle for a trackpad, quicker for a trackpad pinch (which comes with ctrlKey).
  function wheel(e) { const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); return Math.exp(-Math.max(-200, Math.min(200, px)) * (e.ctrlKey && Math.abs(px) < 50 ? .01 : .0014)); }
})();
