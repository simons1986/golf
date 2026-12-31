// «한 홀만 더!» (first called «붙이면 계속»; ids and folders keep the old word «stick»): the one-finger game, opened over the course selection. It is a page of its own (public/stick) with its own record and its own board; it never touches the 36 holes, their records or their boards.
const TEXT = { stick: n => n + '홀', long: n => n.toLocaleString() + 'm', tee: n => n.toLocaleString() + '점' };
const mine = (id = 'stick') => { try { const s = JSON.parse(localStorage.getItem(id === 'stick' ? 'stick.v2' : id + '.v1') || '{}'); return { best: +s.best || 0, plays: +s.plays || 0 }; } catch { return { best: 0, plays: 0 }; } };
export function stickCard() {
  const m = mine();
  return '<article class="pick stick"><div class="pickImg"><img src="./course/stick.webp" alt="" width="960" height="540"><em>NEW</em></div><div class="pickBody"><h3>한 홀만 더!</h3><p>끝없는 골프, 놓치면 끝!</p><ul><li><b>6</b>개 월드</li><li><b>1</b>손가락</li></ul><dl><div><dt>내 최고</dt><dd>' + (m.best ? m.best + '홀' : '아직 없음') + '</dd></div><div><dt>현재 1위</dt><dd id="top-stick">…</dd></div></dl><div class="pickBtns"><button class="primary" data-go="stick">시작하기</button><button class="secondary" data-rank="stick">🏆 순위</button></div></div></article>';
}
// «톡톡 장타왕»: the second game of the arcade. A page of its own too (public/long), with its own record and its own board
export function longCard() {
  const m = mine('long');
  return '<article class="pick stick long"><div class="pickImg"><img src="./course/long.webp" alt="" width="960" height="540"><em>NEW</em></div><div class="pickBody"><h3>톡톡 장타왕</h3><p>땅에 닿을 때마다 톡! 하늘도 가고 바닷속도 가요</p><ul><li><b>8</b>곳 여행</li><li><b>1</b>손가락</li></ul><dl><div><dt>내 최고</dt><dd>' + (m.best ? TEXT.long(m.best) : '아직 없음') + '</dd></div><div><dt>현재 1위</dt><dd id="top-long">…</dd></div></dl><div class="pickBtns"><button class="primary" data-go="long">시작하기</button><button class="secondary" data-rank="long">🏆 순위</button></div></div></article>';
}
// «늦었다! 티오프»: the third game of the arcade, a drive to the golf club. A page of its own (public/tee) with its own record and its own board
const teeBest = () => { try { return +localStorage.getItem('tee_best_3') || 0; } catch { return 0; } };
export function teeCard() {
  const best = teeBest();
  return '<article class="pick stick tee"><div class="pickImg"><img src="./course/tee.webp" alt="" width="960" height="540"><em>NEW</em></div><div class="pickBody"><h3>늦었다! 티오프</h3><p>90초 안에 골프장까지! 친구들을 태우고 달려요</p><ul><li><b>4</b>명 드라이버</li><li><b>8</b>가지 탈것</li></ul><dl><div><dt>내 최고</dt><dd>' + (best ? TEXT.tee(best) : '아직 없음') + '</dd></div><div><dt>현재 1위</dt><dd id="top-tee">…</dd></div></dl><div class="pickBtns"><button class="primary" data-go="tee">시작하기</button><button class="secondary" data-rank="tee">🏆 순위</button></div></div></article>';
}
// back on the internet: what could not be sent goes up at once
addEventListener('online', () => { if (Object.values(WAITS).some(k => Object.keys(read(k)).length)) stickTop(); });
export function stickTop() { for (const id of ['stick', 'long', 'tee']) top(id); }
// whatever could not be sent before goes up first, each run under the name it was played with
function top(id) { Promise.allSettled(Object.keys(read(WAITS[id])).map(who => send(id, who, 0, 0))).then(() => window.WinterExtras.board(id)).then(d => { const el = document.getElementById('top-' + id), t = d.entries[0]; if (!el) return; if (!t) { el.textContent = '첫 1위에 도전!'; return; } const b = document.createElement('b'); b.textContent = t.nickname; el.replaceChildren(b, ' ' + TEXT[id](t.best)); }).catch(() => { const el = document.getElementById('top-' + id); if (el) el.textContent = '불러오지 못함'; }); }
export function stickMine(id = 'stick') { const m = mine(id), c = (l, v) => '<div><small>' + l + '</small><b>' + v + '</b></div>'; if (id === 'tee') return teeBest() ? '<h3>내 기록 <span>이 기기</span></h3><div class="mineGrid">' + c('최고 기록', TEXT.tee(teeBest())) + '</div>' : ''; return m.plays ? '<h3>내 기록 <span>이 기기</span></h3><div class="mineGrid">' + c('최고 기록', TEXT[id](m.best)) + c('도전', m.plays + '판') + '</div>' : ''; }
// the longest run already on the board, and one that could not be sent yet, for every nickname on this device
const read = k => { const o = Object.create(null); try { return Object.assign(o, JSON.parse(localStorage.getItem(k) || '{}')); } catch { return o; } }, put = (k, who, v) => { try { const o = read(k); if (v) o[who] = v; else delete o[who]; localStorage.setItem(k, JSON.stringify(o)); } catch { } }, /* «한 홀만 더!» began a new board with the rules of 2026-12-31, so its lists are new ones */ SENT = { stick: 'stick.sent.v2', long: 'long.sent.v1', tee: 'tee.sent.v1' }, WAITS = { stick: 'stick.wait.v2', long: 'long.wait.v1', tee: 'tee.wait.v1' };
// how good a run is, as one number: holes first and then points
const worth = (id, n, p = 0) => id === 'stick' ? n * 1e8 + p : n;
// kept until the server has answered, so a lost connection does not lose the record: it goes up with the next run or the next look at the cards
// x: what else belongs to the run («늦었다! 티오프»: friends, tips and the car, so that the points can be added up again)
async function send(id, who, n, ms, p = 0, x = null) {
  const val = worth(id, n, p), kept = w => w ? worth(id, w.n, w.p) : 0, KEPT = SENT[id], WAIT = WAITS[id];
  if (!who) return null; let w = read(WAIT)[who]; if (n && val > (read(KEPT)[who] || 0) && val > kept(w)) put(WAIT, who, w = { n, ms: Math.round(ms), ...(id === 'stick' ? { p } : {}), ...(x ? { x } : {}) }); if (!w) return null;
  let d; try { d = await window.WinterExtras.sendStick(who, w.n, w.ms, id, w.p, w.x); } catch (e) { if (e.status !== 400) throw e; }
  if (d && !d.best) throw new Error('no answer'); /* an answer that did not come through whole: the run stays here and goes up later */
  if (kept(read(WAIT)[who]) <= kept(w)) put(WAIT, who, null); if (!d) return x ? { refused: true } : null; put(KEPT, who, Math.max(worth(id, d.best.best, d.best.pts), read(KEPT)[who] || 0)); return d;
}
let box = null, timer = 0;
export const stickOpen = () => !!box;
// the back key of a phone closes this game first, instead of leaving the whole page
addEventListener('popstate', () => { if (box) shut(true); });
let after = null; function shut(byKey, failed = false) { if (!box) return; clearTimeout(timer); box.remove(); box = null; delete window.GolfStick; delete window.GolfLong; delete window.GolfTee; if (!byKey) history.back(); after(failed); }
export function openStick(quiet, back, kind = 'stick') {
  if (kind === 'long') return openLong(quiet, back); if (kind === 'tee') return openTee(quiet, back);
  if (box) return; after = back; const who = window.WinterExtras?.getNickname(); box = document.createElement('iframe'); box.className = 'stickFrame'; box.title = '한 홀만 더!'; box.allow = 'web-share; clipboard-write; autoplay; fullscreen';
  window.GolfStick = { quiet, close: () => shut(false), send: (n, ms, p) => send('stick', who, n, ms, p), ranking: () => window.WinterExtras?.openRanking('stick') }; history.pushState({ stick: 1 }, '');
  // it did not come up (no connection, no 3D): go back to the cards instead of standing still
  const check = () => { let up = false; try { up = !!box.contentWindow.STICK; } catch { } if (up) box.contentWindow.focus(); else shut(false, true); };
  box.onload = () => { clearTimeout(timer); check(); }; timer = setTimeout(() => { if (box) check(); }, 15000); box.src = 'stick/index.html'; document.body.append(box);
}
// it shows its own loading text and its way out from the first moment, so only a page that does not come at all is sent back
// the player's own place on a board: only when the best run of this name is on it
function placeOf(d, who, best) { const E = d.entries, me = best && E.find(e => e.nickname === who && e.best === best); if (!me) return null; const up = E.filter(e => e.best > best).pop(); return { rank: me.rank, count: d.count, best: { nickname: who, best }, next: up ? { nickname: up.nickname, best: up.best } : null }; }
function openLong(quiet, back) {
  if (box) return; after = back; box = document.createElement('iframe'); box.className = 'stickFrame'; box.title = '톡톡 장타왕'; box.allow = 'autoplay; fullscreen'; const who = window.WinterExtras?.getNickname();
  // rivals: the names of the board with their metres, for the flags beside the fairway; the player's own record has a flag already
  window.GolfLong = { quiet, close: () => shut(false), send: (n, ms) => send('long', who, n, ms), ranking: () => window.WinterExtras?.openRanking('long'), rivals: () => window.WinterExtras.board('long').then(d => { const seen = new Set([who]); return { place: placeOf(d, who, read(SENT.long)[who]), list: d.entries.filter(e => !seen.has(e.nickname) && seen.add(e.nickname)).map(e => ({ name: e.nickname, m: e.best })) }; }) }; history.pushState({ stick: 1 }, '');
  const check = () => { let up = false; try { up = !!box.contentDocument.getElementById('load'); } catch { } if (up) box.contentWindow.focus(); else shut(false, true); };
  box.onload = () => { clearTimeout(timer); check(); }; timer = setTimeout(() => { if (box) check(); }, 15000); box.src = 'long/index.html'; document.body.append(box);
}
function openTee(quiet, back) {
  if (box) return; after = back; box = document.createElement('iframe'); box.className = 'stickFrame'; box.title = '늦었다! 티오프'; box.allow = 'autoplay; fullscreen'; const who = window.WinterExtras?.getNickname();
  window.GolfTee = { quiet, close: () => shut(false), ranking: () => window.WinterExtras?.openRanking('tee'), send: (n, ms, x) => send('tee', who, n, ms, 0, x), place: () => window.WinterExtras.board('tee').then(d => placeOf(d, who, read(SENT.tee)[who])) }; history.pushState({ stick: 1 }, '');
  const check = () => { let up = false; try { up = !!box.contentDocument.getElementById('load'); } catch { } if (up) box.contentWindow.focus(); else shut(false, true); };
  box.onload = () => { clearTimeout(timer); check(); }; timer = setTimeout(() => { if (box) check(); }, 15000); box.src = 'tee/index.html'; document.body.append(box);
}
