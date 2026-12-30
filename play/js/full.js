// The full screen button in the corner: the opening of the big game and the two one-finger games. A game opened inside the big one fills the screen with the whole page, so leaving it keeps the full screen.
// Where the browser cannot do it (an iPhone, for example) there is no button.
(() => {
  let w = window; try { if (parent !== window && parent.GolfEntry) w = parent; } catch { }
  const d = w.document, root = d.documentElement, on = () => !!(d.fullscreenElement || d.webkitFullscreenElement), ask = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!ask || (d.fullscreenEnabled ?? d.webkitFullscreenEnabled) === false) return;
  const b = document.createElement('button'), home = document.getElementById('opening'), icon = p => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" aria-hidden="true" style="display:block;margin:auto"><path d="' + p + '"/></svg>';
  b.id = 'full'; b.type = 'button';
  b.style.cssText = 'position:fixed;right:12px;top:calc(env(safe-area-inset-top) + ' + (home ? 12 : 68) + 'px);width:48px;height:48px;padding:0;margin:0;border:0;border-radius:50%;background:#0b3a4a88;color:#fff;z-index:4;cursor:pointer;touch-action:manipulation';
  const show = () => { b.innerHTML = icon(on() ? 'M3 9h6V3M21 9h-6V3M21 15h-6v6M3 15h6v6' : 'M9 3H3v6M15 3h6v6M21 15v6h-6M9 21H3v-6'); b.ariaLabel = b.title = on() ? '전체화면 끝내기' : '전체화면으로 보기'; };
  const sorry = () => { const s = document.createElement('div'); s.setAttribute('role', 'status'); s.textContent = '이 창에서는 전체화면을 열 수 없어요'; s.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:9;padding:12px 20px;border-radius:18px;background:#0b3a4aee;color:#fff;font-size:19px;white-space:nowrap;pointer-events:none'; document.body.append(s); setTimeout(() => s.remove(), 2200); b.hidden = true; b.style.display = 'none'; };
  b.onclick = async e => { e.stopPropagation(); b.blur(); /* the space bar belongs to the game */
    try { if (on()) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else await ask.call(root, { navigationUI: 'hide' }); } catch { if (!on()) sorry(); } };
  const stop = new AbortController(); for (const k of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(k, show, { signal: stop.signal });
  if (w !== window) addEventListener('pagehide', () => stop.abort());
  show(); (home || document.body).append(b);
})();
