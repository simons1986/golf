// 기록 자랑하기: 누른 순간에만 그림 한 장을 만든다. 어디에도 저장하거나 보내지 않고, 휴대폰의 공유 창만 연다.
const load = f => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = f; });
// an address that other people can open: not this PC, not the home network
const publicLink = () => /^https:$/.test(location.protocol) && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname) ? location.origin + location.pathname.replace(/stick\/(index\.html)?$/, '?stick') : ''; // inside the big game the link opens its cards at this game
export async function card({ n, best, isBest, world, shot, pts }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), [bg, a, b] = await Promise.all([load(shot), load(isBest ? '../char/chacha_laugh.webp' : '../char/chacha_shrug.webp'), load(isBest ? '../char/kkae_jump.webp' : '../char/kkae_clap.webp')]); await document.fonts?.load('80px Jua').catch(() => {});
  g.fillStyle = world.sea[1]; g.fillRect(0, 0, W, H); if (bg) { const k = Math.max(W / bg.width, H / bg.height); g.drawImage(bg, (W - bg.width * k) / 2, (H - bg.height * k) / 2, bg.width * k, bg.height * k); }
  let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#062434d0'); q.addColorStop(.55, '#06243460'); q.addColorStop(1, '#062434e8'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const t = (s, y, z, col = '#fff', x = W / 2) => { g.font = z + 'px Jua,"Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = z * .12; g.strokeStyle = '#06243499'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  t('한 홀만 더!', 132, 92); t(world.icon + ' ' + world.name, 214, 46, '#ffe9a8'); t(String(n), 640, n > 99 ? 380 : 460, isBest ? '#ffd84b' : '#fff'); t('홀까지 갔어요!', 752, 84); t((isBest ? '🏆 내 최고 기록' : '내 최고 ' + best + '홀') + (pts ? ' · ' + pts.toLocaleString() + '점' : ''), 836, 48, '#ffe9a8');
  const man = (i, x, h) => { if (!i) return; const w = h * i.width / i.height; g.drawImage(i, x - w / 2, 1190 - h, w, h); }; man(a, 200, 420); man(b, 880, 420); t('몇 홀까지', 992, 62); t('갈 수 있나요?', 1072, 62);
  q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, '#ffe19a'); q.addColorStop(1, '#ffc04e'); g.fillStyle = q; g.fillRect(0, 1200, W, 150); g.fillStyle = '#4a2f1d'; g.font = '60px Jua,"Malgun Gothic",sans-serif'; g.fillText('⛳ 골프는 열정!', W / 2, 1297); return c;
}
// opens at once and can always be closed; the buttons wake up only when this record's card is finished
const BTN = ['.send', '.save', '.copy'];
export function ready(box) {
  if (box.className) return false; const $ = q => box.querySelector(q); box.className = 'on'; box.job = {}; $('img').removeAttribute('src'); $('p').textContent = '카드를 만드는 중…'; $('.send').hidden = false; for (const b of BTN) { $(b).disabled = true; $(b).onclick = null; }
  $('.close').onclick = () => { box.job = null; box.className = ''; $('img').removeAttribute('src'); for (const b of BTN) $(b).onclick = null; }; return true;
}
export async function share(r, box) {
  const job = box.job; if (!job) return; try { await make(r, box, () => box.job === job); } catch { if (box.job === job) box.querySelector('p').textContent = '카드를 만들지 못했어요. 닫고 다시 눌러 주세요.'; }
}
async function make(r, box, mine) {
  const link = publicLink(), text = `⛳ 한 홀만 더!\n저는 ${r.n}홀까지 갔어요!\n몇 홀까지 갈 수 있으세요? 😎` + (link ? '\n👉 ' + link : ''), $ = q => box.querySelector(q), say = s => { if (mine()) $('p').textContent = s; };
  const c = await card(r); if (!mine()) return; const url = c.toDataURL('image/jpeg', .92); $('img').src = url; const bin = atob(url.split(',')[1]), file = new File([Uint8Array.from(bin, x => x.charCodeAt(0))], '한홀만더_' + r.n + '홀.jpg', { type: 'image/jpeg' }), can = !!navigator.canShare?.({ files: [file] });
  $('.send').hidden = !can; say(can ? '보내기를 누르고 카카오톡을 고르세요.' : '그림을 길게 눌러 저장한 뒤 단톡방에 올리세요.');
  $('.send').onclick = async () => { try { await navigator.share({ files: [file], text }); } catch (e) { if (e?.name !== 'AbortError') say('공유 창을 열지 못했어요. 그림을 길게 눌러 저장하세요.'); } };
  $('.save').onclick = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); };
  $('.copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { const x = document.createElement('textarea'); x.value = text; x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); try { ok = document.execCommand('copy'); } catch {} x.remove(); } say(ok ? '문구를 복사했어요. 단톡방에 붙여 넣으세요.' : '이 휴대폰에서는 복사할 수 없어요.'); };
  for (const b of BTN) $(b).disabled = false;
}
