// Sharing a finished round: a picture card and a challenge link. It only reads the round; nothing here is stored or sent to the ranking.
// There is no KakaoTalk app key, so nothing is called a KakaoTalk button: the phone's own share sheet opens and the player picks KakaoTalk there.
const $ = i => document.getElementById(i), FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
const clock = ms => { const v = Math.max(0, Math.round(ms / 1000)), h = Math.floor(v / 3600), m = Math.floor(v / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(v % 60).padStart(2, '0'); };
const vsPar = d => d === 0 ? 'E' : d > 0 ? '+' + d : String(d), pics = {};
const picture = f => pics[f] ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = f; });
// an address other people can open: not this PC, not the home network
export const publicBase = (l = location) => /^https?:$/.test(l.protocol) && !/^(localhost|\[?::1\]?|0\.|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/.test(l.hostname) ? l.origin + l.pathname : '';
// same course, hole 1, a new round. The record of the sender travels only as something to beat
export function challengeLink(r, base = publicBase()) { if (!base) return ''; const u = new URL(base); u.searchParams.set('course', r.id); if (r.nick && r.done > 0) { u.searchParams.set('by', r.nick); u.searchParams.set('done', r.done); u.searchParams.set('score', r.score); } return u.href; }
export function shareText(r, link = '') {
  return '⛳ 골프는 열정! ' + r.course + '\n' + (r.nick || '골퍼') + '님 ' + r.done + '/' + r.total + '홀' + (r.done ? ' · ' + r.score + '타(' + vsPar(r.over) + ')' : '') + (r.aces ? ' · 홀인원 ' + r.aces + '회' : '') + ' · ' + clock(r.ms) + (r.rank ? ' · 전체 ' + r.rank + '위' : '') + (r.moment ? '\n🎬 ' + r.moment : '') + '\n' + dareLine(r) + (link ? '\n' + link : '');
}
const dareLine = r => r.done >= r.total ? '이 기록, 깰 수 있겠어?' : '몇 홀까지 갈 수 있겠어?';

export async function drawCard(r) {
  const S = 1080, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), gold = '#ffd76a', soft = '#a9cdd2';
  const [bg, man] = await Promise.all([picture('./char/clubhouse.webp'), picture(r.done >= r.total ? './char/kkae_jump.webp' : r.who === 'kkae' ? './char/kkae_thumb.webp' : './char/chacha_shrug.webp')]);
  const text = (s, x, y, size, col = '#fff', o = {}) => { c.font = (o.w || 800) + ' ' + size + 'px ' + FONT; c.textAlign = o.a || 'left'; c.fillStyle = col; if (o.max && c.measureText(s).width > o.max) { size *= o.max / c.measureText(s).width; c.font = (o.w || 800) + ' ' + size + 'px ' + FONT; } c.fillText(s, x, y); const w = c.measureText(s).width; return w; };
  c.fillStyle = '#0a2932'; c.fillRect(0, 0, S, S); if (bg) c.drawImage(bg, 256, 0, 1024, 1024, 0, -90, S, S);
  let g = c.createLinearGradient(0, 0, S, 0); g.addColorStop(0, '#07222bf5'); g.addColorStop(.55, '#07222bd9'); g.addColorStop(1, '#07222b66'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  g = c.createLinearGradient(0, 560, 0, 790); g.addColorStop(0, '#07222b00'); g.addColorStop(1, '#07222b'); c.fillStyle = g; c.fillRect(0, 560, S, 520);
  if (man) { const h = (r.done >= r.total ? 560 : 620) - (r.moment ? 46 : 0), w = h * man.width / man.height; c.drawImage(man, 838 - w / 2, (r.moment ? 710 : 770) - h, w, h); /* the best-moment line runs below the feet */ }
  g = c.createLinearGradient(0, 700, 0, 772); g.addColorStop(0, '#07222b00'); g.addColorStop(1, '#07222b'); c.fillStyle = g; c.fillRect(560, 700, 520, 80);
  const w0 = text('골프는 ', 64, 116, 54, '#fff', { w: 900 }); text('열정!', 64 + w0, 116, 54, gold, { w: 900 }); try { c.letterSpacing = '5px'; } catch { } text('SIMONS STUDIO', S - 64, 108, 24, '#d8e6e8', { w: 600, a: 'right' }); try { c.letterSpacing = '0px'; } catch { }
  text(r.course + ' · ' + r.total + '홀', 64, 214, 40, gold, { max: 560 }); text((r.nick || '골퍼') + '님', 64, 306, 70, '#fff', { w: 900, max: 560 });
  if (r.done) {
    const w = text(String(r.score), 54, 556, 246, '#fff', { w: 900, max: 420 }); text('타', 64 + w, 552, 76, '#fff', { w: 900 });
    c.font = '900 58px ' + FONT; const d = vsPar(r.over), dw = c.measureText(d).width + 56; c.fillStyle = gold; c.beginPath(); c.roundRect(64, 612, dw, 82, 41); c.fill(); text(d, 64 + dw / 2, 674, 58, '#17333a', { w: 900, a: 'center' }); text(r.done >= r.total ? '기준타 대비' : '완료한 ' + r.done + '홀의 기준타 대비', 84 + dw, 664, 30, '#e2eff1', { w: 700, max: 330 });
  } else text('아직 첫 홀 도전 중', 64, 500, 60, '#fff', { w: 900, max: 560 });
  if (r.moment) text('🎬 ' + r.moment, 64, 748, 34, '#ffe9b0', { max: S - 128 });
  const L = [['완료 홀', r.done + ' / ' + r.total], ['홀인원', r.aces + '회'], ['플레이 시간', clock(r.ms)]]; if (r.rank) L.push(['전체 순위', r.rank + '위']);
  c.fillStyle = '#ffffff24'; c.fillRect(64, 776, S - 128, 2); const cw = (S - 128) / L.length; L.forEach(([a, b], i) => { text(a, 64 + cw * i, 834, 28, soft, { w: 700 }); text(b, 64 + cw * i, 900, 54, '#fff', { w: 900, max: cw - 18 }); });
  g = c.createLinearGradient(0, 0, S, 0); g.addColorStop(0, '#ffe19a'); g.addColorStop(1, '#f0b84e'); c.fillStyle = g; c.fillRect(0, 950, S, 130); text(dareLine(r), 64, 1034, 54, '#17333a', { w: 900, max: S - 128 });
  return cv;
}
const toFile = cv => { const u = cv.toDataURL('image/jpeg', .93), b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return { url: u, file: new File([a], 'golf_score.jpg', { type: 'image/jpeg' }) }; };
async function copyText(t, box) { try { await navigator.clipboard.writeText(t); return true; } catch { } try { box.focus(); box.select(); box.setSelectionRange(0, t.length); return document.execCommand('copy'); } catch { return false; } }

let turn = 0;
// r: { nick, id, course, done, total, score, over, aces, ms, rank, who }
export async function openShare(r) {
  const my = ++turn, dlg = $('shareDialog'), msg = $('shareMsg'), pic = $('sharePic'), send = $('shareSend'), dare = $('shareDare'), link = challengeLink(r), text = shareText(r, link), box = $('shareWords'); let card = null, busy = false;
  msg.textContent = '기록 카드를 만드는 중…'; pic.removeAttribute('src'); box.value = text; dare.hidden = !link; send.disabled = $('shareSave').disabled = true; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
  const say = t => { msg.textContent = t; }, byHand = '여기서는 공유창을 열 수 없어요. 이미지를 저장하거나 문구를 복사해서 카톡에 붙여 넣으세요.';
  // the share sheet must be asked for inside the tap, so the card is ready beforehand. Closing the sheet is not an error
  const sheet = async data => { if (busy) return; if (!navigator.share || (data.files && !navigator.canShare?.(data))) return say(byHand); busy = true; try { await navigator.share(data); say('공유창에서 보냈어요.'); } catch (e) { say(e?.name === 'AbortError' ? '공유를 취소했어요.' : byHand); } busy = false; };
  $('shareClose').onclick = () => dlg.close(); $('shareCopy').onclick = async () => say(await copyText(text, box) ? '문구를 복사했어요. 카톡 대화창에 붙여 넣으세요.' : '아래 문구를 길게 눌러 복사하세요.');
  dare.onclick = () => sheet({ text }); send.onclick = () => card && sheet({ files: [card.file] });
  $('shareSave').onclick = () => { if (!card) return; const a = document.createElement('a'); a.href = card.url; a.download = card.file.name; document.body.append(a); a.click(); a.remove(); say('이미지를 저장했어요. 저장되지 않으면 위 그림을 길게 누르세요.'); };
  try { const k = toFile(await drawCard(r)); if (my !== turn) return; card = k; pic.src = k.url; pic.alt = text; send.disabled = $('shareSave').disabled = false; say(navigator.share ? '공유창에서 카카오톡을 고르면 됩니다.' : byHand); } catch { if (my === turn) say('카드를 만들지 못했어요. 문구 복사를 이용하세요.'); }
}
