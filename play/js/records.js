// Personal records of this device, one set per course. ADVENTURE's old best ('adventurePuttBest') stays where it was and is still read and written.
const KEY = 'golfAdvRecords', OLD = 'adventurePuttBest', read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const all = () => { const d = read(KEY); return d && typeof d === 'object' ? d : {}; };
// holes first, then strokes; the new courses go on to the play time, ADVENTURE keeps its rule
export const better = (id, a, b) => !b || a.cleared > b.cleared || (a.cleared === b.cleared && (a.total < b.total || (id !== 'adventure' && a.total === b.total && (a.ms ?? 9e12) < (b.ms ?? 9e12))));
export function bestOf(id) { const b = all()[id]?.best || null; if (id !== 'adventure') return b; const o = read(OLD); return o && Number.isFinite(o.cleared) && (!b || better(id, o, b)) ? o : b; }
export const statsOf = id => ({ plays: 0, clears: 0, aces: 0, eagles: 0, strokes: 0, holes: 0, rank: null, recent: [], ...all()[id], best: bestOf(id) });
// r = { cleared, total, over, ms, done, aces, eagles, strokes }. Returns true when it is a new personal best
export function addRound(id, r) {
  const d = all(), s = { plays: 0, clears: 0, aces: 0, eagles: 0, strokes: 0, holes: 0, rank: null, recent: [], ...d[id] }, was = bestOf(id), rec = { cleared: r.cleared, total: r.total, over: r.over, ms: Math.round(r.ms), at: Date.now() }, isBest = better(id, rec, was);
  s.plays++; if (r.done) s.clears++; s.aces += r.aces; s.eagles += r.eagles; s.strokes += r.strokes; s.holes += r.cleared; if (isBest) s.best = rec; s.recent = [rec, ...s.recent].slice(0, 5); d[id] = s; write(KEY, d);
  if (id === 'adventure' && isBest) write(OLD, { cleared: rec.cleared, total: rec.total }); return isBest;
}
export function setRank(id, rank) { const d = all(); if (!d[id]) return; d[id].rank = d[id].rank ? Math.min(d[id].rank, rank) : rank; write(KEY, d); }
