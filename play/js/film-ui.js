// Picture-book screen for the film look: a hole card, a round clock and two buttons on the course; the rest sits in the settings window.
const $ = id => document.getElementById(id); let el = null; export const filmUi = () => !!el;
export function startFilmUi() {
  if (el || (innerHeight < 521 && innerWidth > innerHeight)) return; document.documentElement.classList.add('film');
  const h = document.createElement('div'); h.className = 'fhud'; h.innerHTML = '<div class="fleft"><div class="fcard"><i></i><div><b></b><span></span></div></div><div class="fpills"><span><b></b>타</span><span>홀까지 <b></b></span></div></div><div class="fclock" role="timer"><b></b></div>'; $('stage').append(h);
  const p = h.querySelectorAll('.fpills b'); el = { no: h.querySelector('i'), name: h.querySelector('.fcard b'), sub: h.querySelector('.fcard span'), clock: h.querySelector('.fclock'), sec: h.querySelector('.fclock b'), shots: p[0], dist: p[1] };
  const tiles = document.createElement('div'); tiles.className = 'ftiles'; document.querySelector('.settingsTop').after(tiles); for (const [id, n] of [['rankButton', '순위'], ['sound', '소리'], ['mixBtn', '음량'], ['help', '도움말']]) { const b = $(id); if (b) { b.dataset.n = n; tiles.append(b); } }
}
export function filmHud(o) { if (!el) return; el.no.textContent = o.no; el.name.textContent = o.name; el.sub.textContent = 'PAR ' + o.par + ' · ' + o.len + 'm'; el.sec.textContent = o.sec; el.clock.style.setProperty('--fk', o.k); el.clock.classList.toggle('held', o.held); el.clock.classList.toggle('urgent', o.urgent && !o.held); el.shots.textContent = o.shots; el.dist.textContent = o.dist; }
