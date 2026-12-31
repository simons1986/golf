// Internet edition: the rankings live in the tournament site's own Supabase project (golf_미니게임순위_저장소_설정.sql, then golf_CITY·36홀순위_저장소_설정.sql, then golf_한홀만더_, golf_톡톡장타왕_ and golf_늦었다티오프_순위_저장소_설정.sql for the arcade).
// golfApi answers like fetch('/api/leaderboard') does on the local server. Without the second file ADVENTURE still works through its old functions; CITY and 36 holes say that the board is being prepared.
window.golfApi = async (path, o = {}) => {
  const c = window.BK_CFG, wait = '이 코스의 순위표를 준비하고 있습니다. 조금 뒤에 다시 해 주세요.'; if (!c?.url) throw new Error(wait);
  const post = o.method === 'POST', b = post ? JSON.parse(o.body) : null, course = (post ? b.course : new URLSearchParams(String(path).split('?')[1] || '').get('course')) || 'adventure';
  const old = post ? { p_nickname: b.nickname, p_device: b.deviceId, p_holes: b.holes, p_failed: b.failedShots } : {}, call = async (fn, a) => { try { return await fetch(c.url + '/rest/v1/rpc/' + fn, { method: 'POST', cache: 'no-store', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify(a) }); } catch { throw new Error('인터넷 연결을 확인하고 다시 눌러 주세요.'); } };
  const arcade = ['stick', 'long', 'tee'].includes(course);
  let r = arcade ? await call(`golf_${course === 'stick' ? 'stick2' : course}_${post ? 'submit' : 'board'}`, post ? { p_nickname: b.nickname, p_device: b.deviceId, p_best: b.best, ...(course === 'stick' ? { p_pts: b.pts } : course === 'tee' ? { p_friends: b.friends, p_tips: b.tips, p_car: b.car } : {}), p_ms: b.playMs } : {}) : await call(post ? 'golf_course_submit' : 'golf_course_board', { p_course: course, ...old, ...(post ? { p_ms: b.playMs || 0 } : {}) });
  if (r.status === 404 && course === 'adventure') r = await call(post ? 'golf_game_submit' : 'golf_game_board', old);
  const d = await r.json().catch(() => ({})); if (r.ok) return { ok: true, status: 200, json: async () => d };
  const m = d.message || ''; return { ok: false, status: r.status === 400 && arcade && !/^bad /.test(m) ? 503 : r.status /* 400 = this record can never be taken; anything else is worth another try */, json: async () => ({ error: r.status === 404 ? wait : /nickname/.test(m) ? '이 닉네임은 쓸 수 없어요. 한글, 영문, 숫자로 적어 주세요.' : /full/.test(m) ? '순위표가 가득 찼습니다. 운영자에게 알려 주세요.' : '기록을 저장하지 못했습니다. 다시 눌러 주세요.' }) };
};
// Counts per day only (golf_통계_저장소_설정.sql): page views, one visitor per device and day, rounds started and finished. No name or device number is sent, and nothing is sent outside the two public addresses.
window.golfStat = (...k) => {
  const c = window.BK_CFG, at = { 'golf-passion.netlify.app': '', 'simons1986.github.io': '_gh' }[location.hostname]; if (at === undefined || !c?.url) return;
  try { const d = new Date(Date.now() + 324e5).toISOString().slice(0, 10); if (localStorage.getItem('golf_uv') !== d) { localStorage.setItem('golf_uv', d); k.push('uv' + at); } } catch { }
  fetch(c.url + '/rest/v1/rpc/golf_stat_hit', { method: 'POST', keepalive: true, headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_keys: k.map(x => x === 'view_game' || x === 'view_play' ? x + at : x) }) }).catch(() => { });
};
golfStat(/\/play\//.test(location.pathname) ? 'view_play' : 'view_game');
