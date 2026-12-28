// The first screen on a phone: full screen or this window. After the choice the maker's opening (studio.js) runs, then the menu. PCs, and a game that already fills the screen, go straight to the opening.
// It also reads a challenge link (?course=city&by=name&done=18&score=70) before anything else, so the course survives every way of starting. Loaded before studio.js.
(() => {
  const d = document, root = d.documentElement, UA = navigator.userAgent, box = d.getElementById('gate'), $ = i => d.getElementById(i), mm = q => matchMedia(q).matches;
  // ---- the challenge in the address. Anything that does not fit is dropped; a good course stays even when the rest is broken
  const TOTAL = { adventure: 18, city: 18, full: 36 }, KEEP = ['course', 'by', 'done', 'score'];
  function readDare(search) {
    const q = new URLSearchParams(search), course = q.get('course'); if (!Object.hasOwn(TOTAL, course || '')) return null; const int = k => /^\d{1,4}$/.test(q.get(k) || '') ? +q.get(k) : -1;
    const by = String(q.get('by') || '').normalize('NFKC').trim().replace(/ +/g, ' '), done = int('done'), score = int('score');
    return /^[\p{L}\p{N}\p{M} _.-]{1,20}$/u.test(by) && done > 0 && done <= TOTAL[course] && score >= done && score <= done * 60 ? { course, by, done, score } : { course };
  }
  let dare = readDare(location.search);
  // the address to hand to another browser: the path, what the challenge needs and a plain #anchor. Nothing else goes along (a sign-in token, for example)
  function url() { const u = new URL(location.pathname, location.origin), q = new URLSearchParams(location.search); for (const k of KEEP) if (q.has(k)) u.searchParams.set(k, q.get(k)); if (/^#[\w-]{1,40}$/.test(location.hash)) u.hash = location.hash; return u.href; }
  function clearDare() { dare = null; try { const u = new URL(location.href); KEEP.forEach(k => u.searchParams.delete(k)); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { } }

  // ---- full screen
  const fs = { get on() { return !!(d.fullscreenElement || d.webkitFullscreenElement); }, get can() { return !!(root.requestFullscreen || root.webkitRequestFullscreen) && (d.fullscreenEnabled ?? d.webkitFullscreenEnabled) !== false; },
    ask() { const p = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen(); return Promise.resolve(p); }, leave() { try { return Promise.resolve((d.exitFullscreen || d.webkitExitFullscreen).call(d)).catch(() => { }); } catch { return Promise.resolve(); } } };
  // resolves true once the page really fills the screen; false when refused, or when nothing happens (some in-app browsers never answer)
  function goFull() {
    return new Promise(ok => { let p; const end = v => { clearTimeout(t); d.removeEventListener('fullscreenchange', on); d.removeEventListener('webkitfullscreenchange', on); ok(v); }, on = () => { if (fs.on) end(true); }, t = setTimeout(() => end(fs.on), 1600);
      d.addEventListener('fullscreenchange', on); d.addEventListener('webkitfullscreenchange', on); try { p = fs.ask(); } catch { return end(false); } p.then(() => setTimeout(() => end(fs.on), 120), () => end(false)); });
  }

  // ---- the first screen
  const kakao = /KAKAOTALK/i.test(UA), inApp = kakao || /NAVER\(inapp|DaumApps|Instagram|FBAN|FBAV|\bLine\/|everytimeApp|; wv\)/i.test(UA), android = /Android/i.test(UA);
  const alone = navigator.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)');
  let open = !!box && mm('(pointer:coarse)') && !fs.on && !alone, busy = false, done; const gate = open ? new Promise(ok => { done = ok; }) : null;
  window.GolfEntry = { gate, get waiting() { return open; }, get dare() { return dare; }, how: '', readDare, clearDare, url, fs, goFull, inApp };
  if (!open) return;
  const info = $('gateInfo'), main = $('gateGo'), stay = $('gateStay'), COURSE = { adventure: 'ADVENTURE 18홀', city: 'CITY GOLF 18홀', full: '36홀 연속' };
  if (dare) { const e = $('gateDare'); for (const t of dare.by ? [dare.by + '님의 도전장', ' · ', COURSE[dare.course]] : [COURSE[dare.course] + ' 바로 시작']) { const q = document.createElement('span'); q.style.whiteSpace = 'pre'; q.textContent = t; e.append(q); } e.hidden = false; }
  const label = (t, icon) => { main.innerHTML = icon ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M9 3H3v6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></svg>' : ''; main.append(t); };
  function start() { label('전체화면으로 시작', true); main.onclick = full; }
  // both sounds are opened inside the tap itself, before anything is waited for (they keep quiet when the game is muted)
  const wake = () => { try { window.StudioIntro?.unlock?.(); } catch { } try { window.GolfUnlock?.(); } catch { } };
  function enter(how) { if (!open) return; open = false; clearTimeout(tried); d.removeEventListener('fullscreenchange', late); window.GolfEntry.how = how; box.hidden = true; root.classList.remove('gate'); done(how); }
  async function full() { if (busy || !open) return; if (fs.on) { wake(); enter('full'); return; } busy = true; const p = goFull(); wake(); const ok = await p; busy = false; if (!open) return; if (ok) enter('full'); else refused(); }
  const late = () => { if (open && !busy && fs.on) enter('full'); }; d.addEventListener('fullscreenchange', late);
  // full screen is not possible here: the internet app, or play on in this window
  function refused() {
    info.textContent = inApp ? '이 창에서는 전체화면을 열 수 없어요.' : '이 창에서는 전체화면을 열 수 없어요. 그대로 시작해도 모두 할 수 있어요.';
    if (inApp) { label('인터넷 앱으로 열기'); main.onclick = outside; } else { main.hidden = true; stay.classList.add('gold'); }
  }
  let tried = 0;
  function outside() { // one try for one tap. When the page is still here afterwards, the way by hand is shown
    const u = url(); clearTimeout(tried);
    if (kakao) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u); else if (android && /^https?:/.test(u)) location.href = 'intent://' + u.replace(/^https?:\/\//, '').replace(/#.*/, '') + '#Intent;scheme=' + location.protocol.slice(0, -1) + ';action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'; else return byHand();
    tried = setTimeout(() => { if (open && !d.hidden) byHand(); }, 1500);
  }
  function byHand() { info.textContent = (kakao ? '카톡 메뉴(⋮ 또는 ⋯)에서 ‘다른 브라우저로 열기’를 누르거나, ' : '이 앱의 메뉴(⋮ 또는 ⋯)에서 다른 브라우저로 열거나, ') + '링크를 복사해 크롬이나 사파리에서 열어 주세요.'; label('링크 복사'); main.onclick = async () => { info.textContent = await copy(url()) ? '링크를 복사했어요. 크롬이나 사파리 주소창에 붙여 넣으세요.' : url(); }; }
  async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { } try { const a = d.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; d.body.append(a); a.select(); a.setSelectionRange(0, t.length); const r = d.execCommand('copy'); a.remove(); return r; } catch { return false; } }
  stay.onclick = () => { if (!open || busy) return; wake(); enter('stay'); };
  root.classList.add('gate'); box.hidden = false; if (fs.can) start(); else refused();
})();
