// «한 홀만 더!» (first called «붙이면 계속»; ids and folders keep the old word «stick»): the one-finger game, opened over the course selection. It is a page of its own (public/stick) with its own record and its own board; it never touches the 36 holes, their records or their boards.
const mine = () => { try { const s = JSON.parse(localStorage.getItem('stick.v1') || '{}'); return { best: +s.best || 0, plays: +s.plays || 0 }; } catch { return { best: 0, plays: 0 }; } };
export function stickCard() {
  const m = mine();
  return '<article class="pick stick"><div class="pickImg"><img src="./course/stick.webp" alt="" width="960" height="540"><em>NEW</em></div><div class="pickBody"><h3>한 홀만 더!</h3><p>끝없는 골프, 놓치면 끝!</p><ul><li><b>6</b>개 월드</li><li><b>1</b>손가락</li></ul><dl><div><dt>내 최고</dt><dd>' + (m.best ? m.best + '홀' : '아직 없음') + '</dd></div><div><dt>현재 1위</dt><dd id="top-stick">…</dd></div></dl><div class="pickBtns"><button class="primary" data-go="stick">시작하기</button><button class="secondary" data-rank="stick">🏆 순위</button></div></div></article>';
}
// «톡톡 장타왕»: the second game of the arcade. A page of its own too (public/long); its record stays on this device, it has no board yet
export function longCard() {
  let best = 0; try { best = +JSON.parse(localStorage.getItem('long.v1') || '{}').best || 0; } catch { }
  return '<article class="pick stick long"><div class="pickImg"><img src="./course/long.webp" alt="" width="960" height="540"><em>NEW</em></div><div class="pickBody"><h3>톡톡 장타왕</h3><p>땅에 닿을 때마다 톡! 하늘도 가고 바닷속도 가요</p><ul><li><b>8</b>곳 여행</li><li><b>1</b>손가락</li></ul><dl><div><dt>내 최고</dt><dd>' + (best ? best.toLocaleString() + 'm' : '아직 없음') + '</dd></div><div><dt>순위</dt><dd>준비 중</dd></div></dl><div class="pickBtns"><button class="primary" data-go="long">시작하기</button></div></div></article>';
}
export function stickTop() { send(window.WinterExtras?.getNickname(), 0, 0).catch(() => {}).then(() => window.WinterExtras.board('stick')).then(d => { const el = document.getElementById('top-stick'), t = d.entries[0]; if (!el) return; if (!t) { el.textContent = '첫 1위에 도전!'; return; } const b = document.createElement('b'); b.textContent = t.nickname; el.replaceChildren(b, ' ' + t.best + '홀'); }).catch(() => { const el = document.getElementById('top-stick'); if (el) el.textContent = '불러오지 못함'; }); }
export function stickMine() { const m = mine(), c = (l, v) => '<div><small>' + l + '</small><b>' + v + '</b></div>'; return m.plays ? '<h3>내 기록 <span>이 기기</span></h3><div class="mineGrid">' + c('최고 기록', m.best + '홀') + c('도전', m.plays + '판') + '</div>' : ''; }
// the longest run already on the board, and one that could not be sent yet, for every nickname on this device
const read = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } }, put = (k, who, v) => { try { const o = read(k); if (v) o[who] = v; else delete o[who]; localStorage.setItem(k, JSON.stringify(o)); } catch { } }, SENT = 'stick.sent.v1', WAIT = 'stick.wait.v1';
// kept until the server has answered, so a lost connection does not lose the record: it goes up with the next run or the next look at the cards
async function send(who, n, ms) {
  if (!who) return null; let w = read(WAIT)[who]; if (n > (read(SENT)[who] || 0) && n > (w?.n || 0)) put(WAIT, who, w = { n, ms: Math.round(ms) }); if (!w) return null;
  let d; try { d = await window.WinterExtras.sendStick(who, w.n, w.ms); } catch (e) { if (e.status !== 400) throw e; }
  if ((read(WAIT)[who]?.n || 0) <= w.n) put(WAIT, who, null); if (!d) return null; put(SENT, who, Math.max(d.best.best, read(SENT)[who] || 0)); return d;
}
let box = null, timer = 0;
export const stickOpen = () => !!box;
// the back key of a phone closes this game first, instead of leaving the whole page
addEventListener('popstate', () => { if (box) shut(true); });
let after = null; function shut(byKey, failed = false) { if (!box) return; clearTimeout(timer); box.remove(); box = null; delete window.GolfStick; delete window.GolfLong; if (!byKey) history.back(); after(failed); }
export function openStick(quiet, back, kind = 'stick') {
  if (kind === 'long') return openLong(quiet, back);
  if (box) return; after = back; const who = window.WinterExtras?.getNickname(); box = document.createElement('iframe'); box.className = 'stickFrame'; box.title = '한 홀만 더!'; box.allow = 'web-share; clipboard-write; autoplay; fullscreen';
  window.GolfStick = { quiet, close: () => shut(false), send: (n, ms) => send(who, n, ms), ranking: () => window.WinterExtras?.openRanking('stick') }; history.pushState({ stick: 1 }, '');
  // it did not come up (no connection, no 3D): go back to the cards instead of standing still
  const check = () => { let up = false; try { up = !!box.contentWindow.STICK; } catch { } if (up) box.contentWindow.focus(); else shut(false, true); };
  box.onload = () => { clearTimeout(timer); check(); }; timer = setTimeout(() => { if (box) check(); }, 15000); box.src = 'stick/index.html'; document.body.append(box);
}
// it shows its own loading text and its way out from the first moment, so only a page that does not come at all is sent back
function openLong(quiet, back) {
  if (box) return; after = back; box = document.createElement('iframe'); box.className = 'stickFrame'; box.title = '톡톡 장타왕'; box.allow = 'autoplay; fullscreen'; window.GolfLong = { quiet, close: () => shut(false) }; history.pushState({ stick: 1 }, '');
  const check = () => { let up = false; try { up = !!box.contentDocument.getElementById('load'); } catch { } if (up) box.contentWindow.focus(); else shut(false, true); };
  box.onload = () => { clearTimeout(timer); check(); }; timer = setTimeout(() => { if (box) check(); }, 15000); box.src = 'long/index.html'; document.body.append(box);
}
