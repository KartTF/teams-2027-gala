import * as THREE from 'three';

// Procedural people: no downloads, no real person's likeness. Units are roughly metres.
const DEPTH = 0.62;
const TORSO = {
  person: [[0.8, 0.184], [0.93, 0.172], [1.08, 0.17], [1.22, 0.198], [1.32, 0.218], [1.385, 0.208], [1.425, 0.15], [1.45, 0.09], [1.47, 0.06]],
  female: [[0.8, 0.186], [0.92, 0.17], [1.06, 0.145], [1.2, 0.18], [1.3, 0.194], [1.375, 0.182], [1.42, 0.128], [1.45, 0.078], [1.47, 0.055]],
};
TORSO.male = TORSO.person;

function radiusAt(profile, y) {
  for (let i = 1; i < profile.length; i++) {
    const [y0, r0] = profile[i - 1];
    const [y1, r1] = profile[i];
    if (y <= y1) return r0 + (r1 - r0) * ((y - y0) / (y1 - y0));
  }
  return profile[profile.length - 1][1];
}

/** A strip of cloth lying on the chest, between angles from(k) and to(k), k = 0 (bottom) to 1 (top). */
function chestStrip(profile, y0, y1, from, to, lift) {
  const rows = 12;
  const cols = 6;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= rows; i++) {
    const k = i / rows;
    const y = y0 + (y1 - y0) * k;
    const r = radiusAt(profile, y) + lift;
    for (let j = 0; j <= cols; j++) {
      const a = from(k) + (to(k) - from(k)) * (j / cols);
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r * DEPTH + lift);
      if (i < rows && j < cols) {
        const p = i * (cols + 1) + j;
        idx.push(p, p + 1, p + cols + 1, p + 1, p + cols + 2, p + cols + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const same = (x) => x;

/** Head centred on the origin and facing +z. */
export function buildHumanHead({ skinMat, hairMat, longHair = false, tg = same, tm = same }) {
  const head = new THREE.Group();
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = head) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  };
  const ball = tg(new THREE.SphereGeometry(1, 28, 22));
  const small = tg(new THREE.SphereGeometry(1, 12, 10));
  const white = tm(new THREE.MeshStandardMaterial({ color: '#f4f5f8', roughness: 0.3 }));
  const iris = tm(new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.15 }));
  const lip = tm(new THREE.MeshStandardMaterial({ color: '#9a4f46', roughness: 0.55 }));

  // One continuous skull that narrows towards the chin
  const skull = tg(new THREE.SphereGeometry(1, 36, 30));
  const v = skull.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const y = v.getY(i);
    const k = Math.max(0, -y);
    const taper = 1 - 0.3 * k * k;
    v.setXYZ(i, v.getX(i) * 0.123 * taper, 0.012 + y * (y > 0 ? 0.15 : 0.152), v.getZ(i) * 0.138 * (1 - 0.16 * k * k) + 0.02 * k - 0.004);
  }
  skull.computeVertexNormals();
  add(skull, skinMat, 0, 0, 0);
  add(small, skinMat, 0, -0.012, 0.137, 0.014, 0.03, 0.016);
  add(small, skinMat, 0, -0.03, 0.142, 0.02, 0.014, 0.018);
  [-1, 1].forEach((s) => {
    add(small, skinMat, s * 0.122, -0.005, -0.008, 0.013, 0.032, 0.022);
    add(small, white, s * 0.046, 0.022, 0.117, 0.021, 0.0125, 0.012);
    add(small, iris, s * 0.046, 0.022, 0.127, 0.0095, 0.0105, 0.005);
    const brow = add(small, hairMat, s * 0.047, 0.053, 0.122, 0.026, 0.0052, 0.008);
    brow.rotation.z = s * -0.1;
  });
  const mouth = add(tg(new THREE.TorusGeometry(0.03, 0.0048, 6, 18, Math.PI * 0.74)), lip, 0, -0.056, 0.119);
  mouth.rotation.z = Math.PI + Math.PI * 0.13;

  // Hair: a crown tilted back so the forehead shows, plus the back of the head
  const crown = add(tg(new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5)), hairMat, 0, 0.04, -0.012, 0.133, 0.137, 0.15);
  crown.rotation.x = -0.34;
  add(ball, hairMat, 0, 0.012, -0.038, 0.128, 0.118, 0.12);
  const fringe = add(ball, hairMat, 0.022, 0.128, 0.07, 0.088, 0.032, 0.055);
  fringe.rotation.set(0.42, 0, -0.14);

  const long = new THREE.Group();
  long.name = 'longHair';
  long.visible = longHair;
  add(ball, hairMat, 0, -0.085, -0.078, 0.128, 0.19, 0.068, long);
  [-1, 1].forEach((s) => add(ball, hairMat, s * 0.114, -0.06, -0.012, 0.03, 0.15, 0.058, long));
  head.add(long);
  return head;
}

/** Adds a standing person to `parent`. Returns the head group and a walk animation. */
export function buildHumanBody({ kind, parent, outfitMat, trimMat, skinMat, hairMat, shirtMat, shoeMat, tg, tm }) {
  const female = kind === 'female';
  const profile = TORSO[kind] || TORSO.person;
  const trouserMat = tm(new THREE.MeshStandardMaterial({ color: '#23283c', roughness: 0.62, metalness: 0.05 }));
  const lapelMat = tm(outfitMat.clone());
  lapelMat.color.multiplyScalar(0.72);
  lapelMat.side = THREE.DoubleSide;
  const mesh = (geo, mat, x, y, z, into) => {
    const m = new THREE.Mesh(tg(geo), mat);
    m.position.set(x, y, z);
    into.add(m);
    return m;
  };

  const jacket = mesh(new THREE.LatheGeometry(profile.map(([y, r]) => new THREE.Vector2(r, y)), 32), outfitMat, 0, 0, 0, parent);
  jacket.scale.z = DEPTH;
  const hips = mesh(new THREE.SphereGeometry(0.15, 22, 16), trouserMat, 0, 0.83, 0, parent);
  hips.scale.set(1, 0.62, DEPTH - 0.02);

  // Shirt opening, lapels, and a tie for the "male" outfit
  const open = (k) => 0.02 + k * 0.4;
  mesh(chestStrip(profile, 1.12, 1.435, (k) => -open(k), open, 0.003), shirtMat, 0, 0, 0, parent);
  mesh(chestStrip(profile, 1.1, 1.425, open, (k) => open(k) + 0.06 + 0.2 * Math.sin(k * Math.PI * 0.8), 0.007), lapelMat, 0, 0, 0, parent);
  mesh(chestStrip(profile, 1.1, 1.425, (k) => -open(k) - 0.06 - 0.2 * Math.sin(k * Math.PI * 0.8), (k) => -open(k), 0.007), lapelMat, 0, 0, 0, parent);
  if (kind === 'male') mesh(chestStrip(profile, 1.13, 1.42, (k) => -0.1 + k * 0.03, (k) => 0.1 - k * 0.03, 0.008), trimMat, 0, 0, 0, parent);
  const button = mesh(new THREE.SphereGeometry(0.009, 8, 8), trimMat, 0, 1.05, radiusAt(profile, 1.05) * DEPTH + 0.004, parent);
  button.scale.z = 0.5;

  mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.14, 16), skinMat, 0, 1.485, -0.004, parent);

  const shoulder = female ? 0.168 : 0.194;
  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group();
    upper.position.set(s * shoulder, 1.35, 0);
    upper.rotation.z = s * 0.15;
    parent.add(upper);
    mesh(new THREE.SphereGeometry(female ? 0.05 : 0.058, 16, 14), outfitMat, 0, 0, 0, upper);
    mesh(new THREE.CylinderGeometry(female ? 0.05 : 0.058, 0.043, 0.27, 14), outfitMat, 0, -0.135, 0, upper);
    const fore = new THREE.Group();
    fore.position.y = -0.27;
    upper.add(fore);
    mesh(new THREE.SphereGeometry(0.043, 12, 10), outfitMat, 0, 0, 0, fore);
    mesh(new THREE.CylinderGeometry(0.043, 0.034, 0.22, 14), outfitMat, 0, -0.11, 0, fore);
    mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.022, 14), shirtMat, 0, -0.228, 0, fore);
    const hand = mesh(new THREE.SphereGeometry(0.036, 14, 12), skinMat, 0, -0.278, 0.004, fore);
    hand.scale.set(0.62, 1.35, 0.95);
    const thumb = mesh(new THREE.SphereGeometry(0.013, 8, 8), skinMat, -s * 0.012, -0.262, 0.034, fore);
    thumb.scale.y = 2;
    return { upper, fore };
  });

  const legs = [-1, 1].map((s) => {
    const thigh = new THREE.Group();
    thigh.position.set(s * 0.08, 0.86, 0);
    parent.add(thigh);
    mesh(new THREE.CylinderGeometry(0.078, 0.06, 0.4, 16), trouserMat, 0, -0.2, 0, thigh);
    const shin = new THREE.Group();
    shin.position.y = -0.4;
    thigh.add(shin);
    mesh(new THREE.SphereGeometry(0.06, 14, 12), trouserMat, 0, 0, 0, shin);
    mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.38, 16), trouserMat, 0, -0.19, 0, shin);
    const shoe = mesh(new THREE.SphereGeometry(0.06, 16, 12), shoeMat, 0, -0.422, 0.042, shin);
    shoe.scale.set(0.82, 0.62, 1.95);
    return { thigh, shin };
  });

  const head = buildHumanHead({ skinMat, hairMat, longHair: female, tg, tm });
  head.position.y = 1.655;
  parent.add(head);

  return {
    head,
    animate(phase, speed) {
      const stride = Math.min(1, speed);
      const swing = Math.sin(phase) * 0.52 * stride;
      [swing, -swing].forEach((a, i) => {
        legs[i].thigh.rotation.x = -a;
        legs[i].shin.rotation.x = stride * (0.12 + Math.max(0, Math.cos(phase + (i ? Math.PI : 0))) * 0.62);
        arms[i].upper.rotation.x = a * 0.85 + Math.sin(phase * 0.5) * 0.025 * (1 - stride);
        arms[i].fore.rotation.x = -0.16 - stride * 0.4;
      });
      head.rotation.y = Math.sin(phase * 0.3) * 0.16 * (1 - stride);
    },
  };
}
