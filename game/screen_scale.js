/* One scale for the whole interface, set from the screen's shorter side (user, 2026-12-29).
   Phones 360 to 480 across: 1, and nothing here touches the page. Smaller phones shrink a little; tablets and computers grow.
   Two ways to do it:
   - 'meta' (touch screens): the page asks for a narrower or wider viewport and the browser scales everything, taps included.
   - 'zoom' (computers, or a touch browser that ignores the first): CSS zoom on <html>. The browser goes on measuring in real
     pixels there, so the size, rect and pointer readings are divided by the scale and the game sees one set of numbers.
   Loaded first, before anything measures the page. Lengths in vh or vw must be written calc(var(--vh,1vh)*N): zoom would grow them. */
(function () {
  const root = document.documentElement, meta = document.querySelector('meta[name=viewport]'), PLAIN = meta ? meta.content : '';
  const raw = k => { const d = Object.getOwnPropertyDescriptor(window, k); return d && d.get ? () => d.get.call(window) : () => window[k]; };
  const rawW = raw('innerWidth'), rawH = raw('innerHeight');
  const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const SS = window.GAME_SCALE = { s: 1, mode: touch && meta ? 'meta' : 'zoom', of };
  function of(short) {   // the scale for a screen this many pixels across its shorter side
    const s = short < 360 ? Math.max(.85, short / 360) : short <= 480 ? 1 : Math.min(1.6, 1 + (short - 480) / 900);
    return Math.round(s * 100) / 100;
  }
  let patched = false, rectK = 1, checkT = 0;
  function patch() {   // once, and only when zoom is really used
    if (patched) return; patched = true;
    const div = (o, k, by) => { const d = o && Object.getOwnPropertyDescriptor(o, k); if (d && d.get && d.configurable) Object.defineProperty(o, k, { configurable: true, enumerable: d.enumerable, set: d.set, get() { return d.get.call(this) / by(); } }); };
    const z = () => SS.mode === 'zoom' ? SS.s : 1;
    div(window, 'innerWidth', z); div(window, 'innerHeight', z);
    for (const C of ['MouseEvent', 'PointerEvent', 'Touch']) for (const k of ['clientX', 'clientY']) if (window[C]) div(window[C].prototype, k, z);
    const gb = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () { const r = gb.call(this); return rectK === 1 ? r : new DOMRect(r.x / rectK, r.y / rectK, r.width / rectK, r.height / rectK); };
    SS.rawRect = el => gb.call(el);
  }
  function zoom(s) {
    if (s === 1 && !patched) return;
    patch(); root.style.zoom = s === 1 ? '' : s;
    root.style.setProperty('--vw', rawW() / s / 100 + 'px'); root.style.setProperty('--vh', rawH() / s / 100 + 'px');
    const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;width:100px;height:1px';   // older browsers already give rects in the page's own pixels
    root.appendChild(p); rectK = Math.abs(SS.rawRect(p).width - 100) < 1 ? 1 : s; p.remove();
  }
  function fit() {
    if (SS.mode === 'meta') {   // the window's own size: innerWidth follows what we ask for, and shrinks under a keyboard
      const up = rawH() >= rawW(), a = window.outerWidth || screen.width, b = window.outerHeight || screen.height;
      const w = up ? Math.min(a, b) : Math.max(a, b), s = of(Math.min(a, b)), want = Math.round(w / s);
      SS.s = s; const c = s === 1 ? PLAIN : 'width=' + want + ',initial-scale=' + s + ',viewport-fit=cover';
      if (meta.content !== c) meta.content = c;
      clearTimeout(checkT);
      if (s !== 1) checkT = setTimeout(() => { if (Math.abs(rawW() - w) < 2 && Math.abs(want - w) > 4) { SS.mode = 'zoom'; meta.content = PLAIN; fit(); dispatchEvent(new Event('resize')); } }, 600);   // ignored: zoom instead
    } else { SS.s = of(Math.min(rawW(), rawH())); zoom(SS.s); }
  }
  fit(); addEventListener('resize', fit);   // before the game's own resize listeners
})();
