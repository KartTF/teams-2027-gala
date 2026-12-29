import './guide.css';

// The map uses the same coordinates as the 3D atrium, so what guests practise here matches inside.
// Both ways round the centre lead to the theater, so step 3 has a pin on each side.
const PINS = [[1, 0, 15.6], [2, 0, 10.8], [3, 11.2, -2.2], [3, -11.2, -2.2], [4, 0, -24.6], [5, 0, 5.2]];
const START = { x: 0, z: 15.6 };
const routeOn = (s) =>
  `M0 15.6 L0 10.8 C${6 * s} 10.6 ${12.6 * s} 5 ${11.2 * s} -2.2 C${9.8 * s} -8 ${3 * s} -10.5 0 -14.6 L0 -24.6`;
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function canStand(x, z) {
  if (Math.abs(x) < 6.4 && Math.abs(z) < 2.5) return false; // the 2027 numerals
  if (Math.hypot(x, z) < 17.6) return true;
  if (Math.abs(x) < 1.9 && z < -16 && z > -23) return true; // bridge
  return Math.hypot(x, z + 31) < 9.6 && z > -37;
}

export function initGuide({ onContinue, team = [], getFilm }) {
  const root = document.getElementById('guide');
  const svg = root.querySelector('svg');
  const walker = document.getElementById('guide-walker');
  const routes = [1, -1].map((s) => {
    const el = document.getElementById(s > 0 ? 'guide-route-right' : 'guide-route-left');
    el.setAttribute('d', routeOn(s));
    return el;
  });
  let route = routes[1];
  const keyEls = Object.fromEntries([...root.querySelectorAll('[data-key]')].map((el) => [el.dataset.key, el]));
  const held = new Set();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pos = { ...START };
  let target = null;
  let tour = 0;
  let touring = false;
  let raf = 0;
  let last = 0;
  let ready = false; // true once the 3D atrium behind this page has loaded
  let waiting = false;
  const button = document.getElementById('guide-continue');
  const buttonText = button.textContent;

  const routeLength = route.getTotalLength();

  const names = team.slice(0, 3).map((m) => m.name.split(' ')[0]);
  if (names.length === 3) {
    document.getElementById('guide-team').textContent = `Look for ${names[0]}, ${names[1]}, ${names[2]} and the rest of the team. `;
  }

  function markHere() {
    const near = new Set(PINS.filter(([, x, z]) => Math.hypot(pos.x - x, pos.z - z) < 2.6).map(([n]) => n));
    [1, 2, 3, 4, 5].forEach((n) => {
      root.querySelectorAll(`[data-step="${n}"]`).forEach((el) => el.classList.toggle('here', near.has(n)));
    });
  }
  function draw() {
    walker.setAttribute('transform', `translate(${pos.x.toFixed(2)} ${pos.z.toFixed(2)})`);
    markHere();
  }
  function moveBy(dx, dz) {
    if (canStand(pos.x + dx, pos.z + dz)) pos = { x: pos.x + dx, z: pos.z + dz };
    else if (canStand(pos.x + dx, pos.z)) pos.x += dx;
    else if (canStand(pos.x, pos.z + dz)) pos.z += dz;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (held.size) {
      let dx = 0;
      let dz = 0;
      held.forEach((k) => { dx += STEP[k][0]; dz += STEP[k][1]; });
      const l = Math.hypot(dx, dz) || 1;
      moveBy((dx / l) * 11 * dt, (dz / l) * 11 * dt);
    } else if (target) {
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const d = Math.hypot(dx, dz);
      const before = { ...pos };
      if (d < 0.25) target = null;
      else moveBy((dx / d) * Math.min(d, 13 * dt), (dz / d) * Math.min(d, 13 * dt));
      if (target && dt && Math.hypot(pos.x - before.x, pos.z - before.z) < 0.01) target = null;
    } else if (touring) {
      tour = Math.min(routeLength, tour + 6.5 * dt);
      const p = route.getPointAtLength(tour);
      pos = { x: p.x, z: p.y };
      if (tour >= routeLength) touring = false;
    }
    draw();
    raf = requestAnimationFrame(frame);
  }

  function onKey(e) {
    const k = KEYS[e.code];
    if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
    // Practice only: keep the real avatar behind this page still
    e.preventDefault();
    e.stopPropagation();
    const down = e.type === 'keydown';
    if (down) { held.add(k); touring = false; target = null; } else held.delete(k);
    keyEls[k].classList.toggle('down', down);
  }
  function onBlur() {
    held.clear();
    Object.values(keyEls).forEach((el) => el.classList.remove('down'));
  }
  svg.addEventListener('click', (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    touring = false;
    target = { x: p.x, z: p.y };
  });

  function showFilm() {
    if (!ready) return;
    const film = getFilm();
    document.getElementById('guide-film').textContent = film.open ? 'Now showing.' : `Starts ${film.when}.`;
  }
  let filmTimer = 0;

  function open() {
    root.classList.remove('hidden', 'leaving');
    root.scrollTop = 0;
    pos = { ...START };
    route = routes[routes.indexOf(route) ? 0 : 1]; // show the other side next time
    tour = 0;
    target = null;
    touring = ready && !calm;
    last = performance.now();
    showFilm();
    window.clearInterval(filmTimer);
    filmTimer = window.setInterval(showFilm, 5000);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    window.addEventListener('blur', onBlur);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    root.focus({ preventScroll: true });
  }
  function close({ instant = false } = {}) {
    onBlur();
    cancelAnimationFrame(raf);
    window.clearInterval(filmTimer);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keyup', onKey, true);
    window.removeEventListener('blur', onBlur);
    root.classList.add('leaving');
    window.setTimeout(() => root.classList.add('hidden'), instant || calm ? 0 : 450);
  }

  function goOn() {
    close();
    onContinue();
  }
  button.addEventListener('click', () => {
    if (ready) return goOn();
    waiting = true;
    button.textContent = 'Opening the atrium…';
  });

  function setReady() {
    ready = true;
    button.textContent = buttonText;
    showFilm();
    if (waiting) return goOn();
    last = performance.now();
    touring = !calm && !held.size && !target && pos.x === START.x && pos.z === START.z;
  }
  return { open, close, setReady };
}
