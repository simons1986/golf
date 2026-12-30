// What a player keeps and reads after a round: the hole notebook, the best moment of the round and the next goal.
// All of it stays on this device. Nothing here is sent to the ranking and no score is calculated here.
const KEY = 'golfAdvHoles';
const NAMES = { [-3]: '알바트로스', [-2]: '이글', [-1]: '버디', 0: '파' }, nameOf = (s, par) => s === 1 ? '홀인원' : s - par <= -4 ? '콘도르' : NAMES[s - par] || '홀인';
export const holeLabel = g => g < 18 ? (g + 1) + '번 홀' : 'CITY ' + (g - 17) + '번 홀';

// ---- notebook: { hole number 0–35: [fewest strokes, times cleared] }. It starts with the holes finished from now on; older rounds were only kept as totals
export function readBook() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'), o = {}; if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) if (/^\d+$/.test(k) && +k < 36 && Array.isArray(v) && Number.isInteger(v[0]) && v[0] > 0) o[k] = [v[0], v[1] > 0 ? v[1] : 1]; return o; } catch { return {}; } }
// returns { was, now, better, firstPar }; was = null the first time
export function addHole(g, strokes, par) {
  const d = readBook(), was = d[g]?.[0] ?? null, now = was === null ? strokes : Math.min(was, strokes); d[g] = [now, (d[g]?.[1] || 0) + 1];
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } return { was, now, better: was === null || strokes < was, firstPar: strokes <= par && (was === null || was > par) };
}
// the line on the hole card: only when an earlier entry was beaten, so that a first round is not full of it
export const noteLine = (r, par) => r.was === null || !r.better ? '' : '📒 이 홀 내 최고 ' + r.was + '타 → ' + r.now + '타' + (r.firstPar ? ' · 첫 ' + nameOf(r.now, par) + ' 달성' : '');
export function bookHTML(holes, from, fresh = new Set()) {
  const d = readBook(); return holes.slice(from, from + 18).map((h, i) => { const g = from + i, b = d[g]?.[0], q = b ? b === 1 || b < h.par ? 'under' : b === h.par ? 'par' : 'over' : 'none'; return '<div class="bookRow ' + q + '"><i>' + (i + 1) + '</i><span>' + h.name + (fresh.has(g) ? '<em>NEW</em>' : '') + '</span><small>PAR ' + h.par + '</small><b>' + (b ? b + '타' : '–') + '</b><u>' + (b ? b === 1 || b <= h.par ? nameOf(b, h.par) : '+' + (b - h.par) : '') + '</u></div>'; }).join('');
}
export function bookSum(holes) { const d = readBook(), k = Object.keys(d); return { cleared: k.length, par: k.filter(g => d[g][0] <= holes[g].par).length, total: holes.length }; }

// ---- best moment: made only from what the game saw on the last stroke of a cleared hole. h = { g, name, par, shots, left, pens, shot: { cup0, hits, gadget, secret } }
export function momentOf(h) {
  const d = h.shots - h.par, s = h.shot || {}, hits = s.hits || 0, far = s.cup0 || 0, ace = h.shots === 1; let extra = 0, how = '';
  const add = (v, t) => { extra += v; how ||= t; };
  if (s.gadget) add(14, s.gadget + ' 도움으로'); if (s.secret) add(13, '비밀 지름길로'); if (h.pens && d <= 0) add(12, '벌타를 받고도');
  if (!ace && h.left < 3) add(12, h.left.toFixed(1) + '초를 남기고'); if (hits >= (ace ? 1 : 2)) add(Math.min(15, 4 + hits * 3), '장애물을 ' + hits + '번 맞고'); if (!ace && far >= 7) add(Math.min(20, far / 2), Math.round(far) + 'm를 한 번에 넣어');
  if (d > 0 && extra < 12) return null; const base = ace ? 100 : d <= -4 ? 95 : { [-3]: 85, [-2]: 70, [-1]: 45, 0: 15 }[d] ?? 0; if (d === 0 && !extra) return null;
  return { score: base + extra, text: holeLabel(h.g) + ' 「' + h.name + '」 ' + (how || (ace ? '단 한 번에' : h.shots + '타 만에')) + ' ' + nameOf(h.shots, h.par) + '!' };
}
export const bestMoment = list => list.reduce((a, b) => b && (!a || b.score > a.score) ? b : a, null)?.text || '';

// ---- next goal. e = { complete, holes (count), cleared, total, best: { cleared, total } after this round, isBest, next: { g, name } the hole that was not cleared }
export function nextGoal(e) {
  if (!e.complete) { const b = readBook()[e.next.g]?.[0]; return { goal: holeLabel(e.next.g) + ' 「' + e.next.name + '」 통과하기', why: b ? '전에 ' + b + '타로 통과한 적이 있는 홀이에요.' : e.best && e.best.cleared > e.cleared ? '내 최고 기록은 ' + e.best.cleared + '홀 통과예요.' : '통과하면 내 최고 기록이 됩니다.' }; }
  const t = e.best?.total ?? e.total; if (t <= e.holes) return { goal: '다른 코스도 완주해 보기', why: '이 코스에서는 더 줄일 타수가 없어요.' };
  return { goal: (t - 1) + '타로 완주하기', why: e.total > t ? '내 최고 기록 ' + t + '타까지 ' + (e.total - t) + '타 남았어요.' : e.isBest ? '방금 세운 ' + t + '타가 내 최고 기록이에요.' : '내 최고 기록 ' + t + '타와 같은 타수예요.' };
}
