// The words of "Blueprint of Grace", scrolling in time with the song.
// Each entry: [first second it is sung, last second, words]
const LINES = [
  [11.5, 14.6, 'Technofocus'],
  [16.2, 19.6, 'Light fills the atrium, the teams now arrive'],
  [19.9, 23.3, 'Technofocus spirit, coming alive'],
  [23.7, 27.3, 'A foundation steady, a vision so wide'],
  [27.7, 30.6, 'Building the future, stride by side'],
  [31.0, 34.5, 'Technofocus, shining clear'],
  [34.9, 38.6, 'Moving forward, year to year'],
  [39.0, 42.4, 'Technofocus, we rise as one'],
  [42.8, 46.6, 'The best is yet to be begun'],
  [62.6, 66.1, 'Ranjana’s guidance, a blueprint of grace'],
  [66.4, 69.3, 'Akash leads us, setting the pace'],
  [69.6, 73.3, 'Every connection, a story we write'],
  [73.7, 76.6, 'Illuminated in virtual light'],
  [77.0, 80.5, 'Technofocus, shining clear'],
  [80.9, 84.3, 'Moving forward, year to year'],
  [84.7, 88.2, 'Technofocus, we rise as one'],
  [88.6, 92.6, 'The best is yet to be begun'],
  [93.0, 96.5, 'Beyond the glass, the horizon is new'],
  [96.8, 100.5, 'Powered by us and the work that we do'],
  [100.9, 104.4, 'Together we stand in the glow of the day'],
  [104.8, 108.4, 'Ready to lead, ready to stay'],
  [108.8, 112.5, 'Technofocus, shining clear'],
  [112.9, 116.5, 'Moving forward, year to year'],
  [116.9, 120.4, 'Technofocus, we rise as one'],
  [120.8, 124.8, 'The best is yet to be begun'],
  [132.8, 135.2, 'Technofocus'],
  [138.3, 142.4, 'The journey starts now'],
];
const LEAD = 0.3; // a line arrives just before it is sung
const LONG_BREAK = 5; // hide the strip when nobody sings for this many seconds

const CSS = `
.lyrics { position: fixed; left: 50%; bottom: 92px; z-index: 12; width: min(720px, calc(100vw - 280px)); height: 70px;
  transform: translateX(-50%); overflow: hidden; pointer-events: none; text-align: center; opacity: 0; transition: opacity .5s;
  background: radial-gradient(closest-side, rgba(6, 9, 28, .82), rgba(6, 9, 28, .55) 60%, transparent); }
.lyrics.on { opacity: 1; }
.lyrics-roll { transition: transform .55s cubic-bezier(.3, .8, .3, 1); }
.lyrics-roll p { height: 35px; margin: 0; font: 650 23px/35px var(--font-ui); white-space: nowrap; color: #aeb9e6; opacity: 0;
  transform: scale(.68); transition: transform .55s, opacity .55s; }
.lyrics-roll p.next { opacity: .85; }
.lyrics-roll p.now { opacity: 1; transform: none; }
.lyrics-roll span { background: linear-gradient(90deg, #ffd977 calc(var(--sung, 0) * 1%), #fff calc(var(--sung, 0) * 1% + 6%));
  -webkit-background-clip: text; background-clip: text; color: transparent; }
.lyrics-roll p:not(.now) span { background: none; color: inherit; }
@media (max-width: 760px) {
  .lyrics { bottom: auto; top: 96px; width: 100vw; height: 56px; }
  .lyrics-roll p { height: 28px; line-height: 28px; font-size: clamp(14px, 4.3vw, 21px); }
}
@media (prefers-reduced-motion: reduce) { .lyrics-roll, .lyrics-roll p { transition: none; } }
`;

/** getTime returns the song position in seconds, or null while the words should stay hidden. */
export function startLyrics(getTime) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const box = document.createElement('div');
  box.className = 'lyrics';
  box.setAttribute('aria-hidden', 'true');
  const roll = document.createElement('div');
  roll.className = 'lyrics-roll';
  const rows = LINES.map(([, , words]) => {
    const p = document.createElement('p');
    const span = document.createElement('span');
    span.textContent = words;
    p.append(span);
    roll.append(p);
    return p;
  });
  box.append(roll);
  document.body.append(box);

  let shown = -2;
  window.setInterval(() => {
    const t = getTime();
    let i = -1;
    if (t !== null) while (i + 1 < LINES.length && t >= LINES[i + 1][0] - LEAD) i += 1;
    const next = LINES[i + 1];
    const resting = i < 0 || (t > LINES[i][1] + 0.8 && (!next || next[0] - LINES[i][1] > LONG_BREAK));
    box.classList.toggle('on', t !== null && !resting);
    if (i < 0) return;
    if (i !== shown) {
      shown = i;
      const nextIsSoon = next && next[0] - LINES[i][1] <= LONG_BREAK;
      rows.forEach((p, n) => {
        p.classList.toggle('now', n === i);
        p.classList.toggle('next', n === i + 1 && Boolean(nextIsSoon));
      });
      roll.style.transform = `translateY(${(-100 * i) / LINES.length}%)`;
    }
    const [from, to] = LINES[i];
    rows[i].style.setProperty('--sung', String(Math.max(0, Math.min(1, (t - from) / (to - from))) * 106 - 6));
  }, 80);
}
