import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gentilisBold from 'three/examples/fonts/gentilis_bold.typeface.json';
import {
  DEFAULT_AVATAR_PREFS,
  getOutfitOption,
  getSkinOption,
} from '../avatarPrefs.js';

function createFluentFloorTextures() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size / 2);
  grad.addColorStop(0, '#1f2546');
  grad.addColorStop(0.45, '#13172e');
  grad.addColorStop(0.82, '#0c0f1f');
  grad.addColorStop(1, '#080a16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#363636';
  rctx.fillRect(0, 0, size, size);

  // Subtle architectural grid texture inside the slate floor
  ctx.strokeStyle = 'rgba(123, 131, 235, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= size; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const drawGlowLine = (fn, color, width = 2.4) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    fn(ctx);
    ctx.stroke();
    ctx.restore();

    rctx.save();
    rctx.strokeStyle = '#121212';
    rctx.lineWidth = width + 2;
    fn(rctx);
    rctx.stroke();
    rctx.restore();
  };

  // Concentric Fluent acrylic rings
  [124, 178, 240, 312, 392, 468, 492].forEach((r, idx) => {
    const col =
      idx % 3 === 0
        ? 'rgba(76, 194, 255, 0.72)'
        : idx % 3 === 1
          ? 'rgba(127, 133, 245, 0.56)'
          : 'rgba(218, 228, 255, 0.36)';
    drawGlowLine((c) => {
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
    }, col, idx % 2 === 0 ? 3 : 1.7);
  });

  // 16 radial glass-atrium sector ribs
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const major = i % 2 === 0;
    drawGlowLine(
      (c) => {
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124);
        c.lineTo(cx + Math.cos(a) * (major ? 492 : 392), cy + Math.sin(a) * (major ? 492 : 392));
      },
      major ? 'rgba(123, 131, 235, 0.52)' : 'rgba(76, 194, 255, 0.25)',
      major ? 2.2 : 1.2
    );
  }

  // Hexagonal geometric inlay ring
  drawGlowLine(
    (c) => {
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 118 : 88;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    },
    'rgba(117, 224, 255, 0.65)',
    2.4
  );

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

function createTechSkylineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090d20';
  ctx.fillRect(0, 0, 128, 256);

  let s = 2027;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let y = 12; y < 248; y += 12) {
    for (let x = 8; x < 120; x += 14) {
      if (rand() > 0.6) {
        const roll = rand();
        ctx.fillStyle =
          roll > 0.55
            ? 'rgba(117, 224, 255, 0.85)'
            : roll > 0.25
              ? 'rgba(143, 149, 255, 0.8)'
              : 'rgba(235, 244, 255, 0.65)';
        ctx.fillRect(x, y, 7, 5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftGlowTexture(
  inner = 'rgba(218, 244, 255, 1)',
  mid = 'rgba(105, 122, 245, 0.45)'
) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.28, mid);
  g.addColorStop(0.7, 'rgba(76, 112, 230, 0.08)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFluentSkyDome() {
  const geo = new THREE.SphereGeometry(140, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#060814') },
      uMidColor: { value: new THREE.Color('#13193b') },
      uHorizonColor: { value: new THREE.Color('#282e6e') },
      uGlowColor: { value: new THREE.Color('#2e7bb8') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGlowColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, -0.25, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.08, 0.34, h));
        col = mix(col, uTopColor, smoothstep(0.26, 0.9, h));
        float band = exp(-pow((h - 0.02) * 8.5, 2.0));
        col += uGlowColor * band * 0.28;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function createVolumetricBeamMaterial(color = '#6e80ff', opacity = 0.14) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float verticalFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float edgeFade = pow(abs(dot(vNormal, vViewDir)), 1.3);
        float alpha = verticalFade * edgeFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

function createMicrosoftProductTexture(product) {
  const w = 512;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Sleek dark reflective mirror-glass gradient base
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, 'rgba(20, 26, 56, 0.92)');
  bg.addColorStop(0.5, 'rgba(13, 18, 40, 0.96)');
  bg.addColorStop(1, 'rgba(22, 20, 52, 0.94)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal subtle mirror sheen stripes
  ctx.save();
  ctx.globalAlpha = 0.09;
  ctx.fillStyle = '#d8e8ff';
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, 160);
  ctx.lineTo(0, 280);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Accent radial backlight halo behind product emblem
  const glow = ctx.createRadialGradient(w / 2, h * 0.42, 16, w / 2, h * 0.42, 230);
  glow.addColorStop(0, product.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Thin crisp mirror frame border
  ctx.strokeStyle = product.accent;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.72;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.globalAlpha = 1;

  // Draw crisp stylized geometric Microsoft product emblem
  ctx.save();
  ctx.translate(w / 2, h * 0.41);

  if (product.id === 'teams') {
    // Teams indigo badge with T & dual silhouettes
    ctx.fillStyle = '#4b53bc';
    ctx.beginPath();
    ctx.arc(72, -62, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(42, -26, 68, 96, 22);
    ctx.fill();

    ctx.fillStyle = '#7b83eb';
    ctx.beginPath();
    ctx.arc(10, -78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-42, -38, 102, 118, 28);
    ctx.fill();

    ctx.fillStyle = '#5059c9';
    ctx.beginPath();
    ctx.roundRect(-108, -56, 126, 126, 20);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 84px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T', -45, 10);
  } else if (product.id === 'azure') {
    // Sleek geometric Azure A chevron prism
    const g1 = ctx.createLinearGradient(-85, 85, 18, -95);
    g1.addColorStop(0, '#005ba1');
    g1.addColorStop(1, '#3bc5ff');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.moveTo(-18, -92);
    ctx.lineTo(38, -92);
    ctx.lineTo(-42, 88);
    ctx.lineTo(-104, 88);
    ctx.closePath();
    ctx.fill();

    const g2 = ctx.createLinearGradient(0, -40, 104, 88);
    g2.addColorStop(0, '#50e6ff');
    g2.addColorStop(1, '#0078d4');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(10, -28);
    ctx.lineTo(54, -28);
    ctx.lineTo(108, 88);
    ctx.lineTo(-26, 88);
    ctx.lineTo(38, 42);
    ctx.closePath();
    ctx.fill();
  } else if (product.id === 'copilot') {
    // Iridescent Copilot ribbon loop
    const cg1 = ctx.createLinearGradient(-105, -80, 105, 80);
    cg1.addColorStop(0, '#22d3ee');
    cg1.addColorStop(0.5, '#6366f1');
    cg1.addColorStop(1, '#ec4899');
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.strokeStyle = cg1;
    ctx.beginPath();
    ctx.ellipse(-28, -22, 66, 48, -0.45, 0, Math.PI * 2);
    ctx.stroke();

    const cg2 = ctx.createLinearGradient(100, -70, -100, 90);
    cg2.addColorStop(0, '#fbbf24');
    cg2.addColorStop(0.5, '#38bdf8');
    cg2.addColorStop(1, '#8b5cf6');
    ctx.strokeStyle = cg2;
    ctx.beginPath();
    ctx.ellipse(28, 22, 66, 48, -0.45, 0, Math.PI * 2);
    ctx.stroke();
  } else if (product.id === 'm365') {
    // Modern Microsoft 365 ribbon ring
    ctx.lineWidth = 46;
    ctx.lineCap = 'round';
    const m1 = ctx.createLinearGradient(-90, -80, 90, 90);
    m1.addColorStop(0, '#38bdf8');
    m1.addColorStop(0.5, '#6366f1');
    m1.addColorStop(1, '#a855f7');
    ctx.strokeStyle = m1;
    ctx.beginPath();
    ctx.arc(0, 0, 74, -Math.PI * 0.85, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#50e6ff';
    ctx.beginPath();
    ctx.arc(-52, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (product.id === 'powerbi') {
    // Golden ascending Power BI bars
    const bars = [
      { x: -82, y: 12, bw: 44, bh: 82, c: '#f2c811' },
      { x: -22, y: -32, bw: 44, bh: 126, c: '#e8a800' },
      { x: 38, y: -88, bw: 44, bh: 182, c: '#ffd942' },
    ];
    bars.forEach((b) => {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.bw, b.bh, 10);
      ctx.fill();
    });
  } else if (product.id === 'sharepoint') {
    // Teal interconnected SharePoint spheres
    ctx.fillStyle = '#036c70';
    ctx.beginPath();
    ctx.arc(38, -28, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a9ba1';
    ctx.beginPath();
    ctx.arc(28, 48, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#37c6d0';
    ctx.beginPath();
    ctx.arc(-44, 6, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#036c70';
    ctx.beginPath();
    ctx.roundRect(-110, -48, 102, 102, 18);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 66px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', -59, 6);
  } else if (product.id === 'dynamics') {
    // Overlapping royal-blue Dynamics 365 ribbons
    ctx.fillStyle = '#002050';
    ctx.beginPath();
    ctx.moveTo(-78, -88);
    ctx.lineTo(84, -22);
    ctx.lineTo(-10, 20);
    ctx.lineTo(-78, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0b53ce';
    ctx.beginPath();
    ctx.moveTo(84, -22);
    ctx.lineTo(84, 52);
    ctx.lineTo(-78, 96);
    ctx.lineTo(-78, 28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4f9eff';
    ctx.beginPath();
    ctx.moveTo(-78, -14);
    ctx.lineTo(14, 16);
    ctx.lineTo(-78, 66);
    ctx.closePath();
    ctx.fill();
  } else {
    // Power Automate double chevron arrows
    ctx.fillStyle = '#0066ff';
    ctx.beginPath();
    ctx.moveTo(-92, -62);
    ctx.lineTo(12, -62);
    ctx.lineTo(68, 0);
    ctx.lineTo(12, 62);
    ctx.lineTo(-92, 62);
    ctx.lineTo(-34, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#50c4ff';
    ctx.beginPath();
    ctx.moveTo(-18, -62);
    ctx.lineTo(42, -62);
    ctx.lineTo(98, 0);
    ctx.lineTo(42, 62);
    ctx.lineTo(-18, 62);
    ctx.lineTo(38, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Product title & mirrored inverted reflection beneath!
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f5f8ff';
  ctx.fillText(product.name, w / 2, h * 0.72);

  ctx.font = '500 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = product.accent;
  ctx.fillText(product.tag, w / 2, h * 0.785);

  // Subtle vertical mirrored floor echo
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.translate(w / 2, h * 0.89);
  ctx.scale(1, -0.52);
  ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = product.accent;
  ctx.fillText(product.name, 0, 0);
  ctx.restore();

  // Top & bottom subtle accent bars
  ctx.fillStyle = product.accent;
  ctx.fillRect(46, 46, w - 92, 5);
  ctx.fillRect(46, h - 51, w - 92, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createShimmerOverlayMaterial(phase = 0, tint = '#8ce9ff') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: phase },
      uTint: { value: new THREE.Color(tint) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        float wave = mod(uTime * 0.95 + uPhase, 1.9) - 0.35;
        float diag = (vUv.x * 0.72 + (1.0 - vUv.y) * 0.45);
        float band = exp(-pow((diag - wave) * 7.8, 2.0));
        float edge = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
        gl_FragColor = vec4(uTint, band * edge * 0.78);
      }
    `,
  });
}

function createNameplateTexture(name, role = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);

  const label = (name || 'Colleague').slice(0, 22);
  ctx.font = '600 36px "Segoe UI", system-ui, sans-serif';
  const textWidth = Math.min(430, ctx.measureText(label).width);
  const pillW = Math.max(190, textWidth + 72);
  const pillH = role ? 88 : 68;
  const x = (512 - pillW) * 0.5;
  const y = (128 - pillH) * 0.5;

  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 24);
  ctx.fillStyle = 'rgba(15, 19, 38, 0.86)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(117, 224, 255, 0.78)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2f6ff';
  ctx.fillText(label, 256, role ? 52 : 65, pillW - 40);

  if (role) {
    ctx.font = '500 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9aa8ff';
    ctx.fillText(role.slice(0, 24), 256, 86, pillW - 40);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapCanvasLines(ctx, text, maxWidth, maxLines = 10) {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  const splitLongWord = (word) => {
    const chunks = [];
    let part = '';
    for (const ch of word) {
      const next = part + ch;
      if (part && ctx.measureText(next).width > maxWidth) {
        chunks.push(part);
        part = ch;
      } else {
        part = next;
      }
    }
    if (part) chunks.push(part);
    return chunks;
  };

  for (let i = 0; i < words.length; i++) {
    const rawWord = words[i];
    const pieces = ctx.measureText(rawWord).width > maxWidth ? splitLongWord(rawWord) : [rawWord];
    for (const word of pieces) {
      const test = current ? `${current} ${word}` : word;
      if (!current || ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = word;
      }
    }
  }
  if (current) lines.push(current);

  if (maxLines && lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    let last = trimmed[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    trimmed[maxLines - 1] = `${last.trimEnd()}…`;
    return { lines: trimmed, truncated: true };
  }
  return { lines, truncated: false };
}

function createKudosPlaqueTexture(item) {
  // 2x resolution for crisp readability on long messages & full names/roles
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  const accent = item.isFeatured
    ? '#75e0ff'
    : item.isUserWish
      ? '#62e6b1'
      : '#8c94ff';

  const bg = ctx.createLinearGradient(0, 0, 512, 360);
  if (item.isFeatured) {
    bg.addColorStop(0, 'rgba(32, 38, 92, 0.95)');
    bg.addColorStop(1, 'rgba(13, 17, 36, 0.95)');
  } else if (item.isUserWish) {
    bg.addColorStop(0, 'rgba(14, 46, 50, 0.94)');
    bg.addColorStop(1, 'rgba(12, 16, 30, 0.94)');
  } else {
    bg.addColorStop(0, 'rgba(22, 26, 54, 0.93)');
    bg.addColorStop(1, 'rgba(11, 14, 28, 0.94)');
  }

  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 340, 26);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = item.isFeatured ? 5 : 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(24, 24, 464, 312, 16);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(218, 232, 255, 0.22)';
  ctx.stroke();

  ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const badge = item.isFeatured
    ? `◆ LEADERSHIP MESSAGE · ${(item.company || 'COMPANY').toUpperCase().slice(0, 24)}`
    : item.isUserWish
      ? '◆ PINNED TEAM KUDOS'
      : '◆ TEAM 2027 NOTE';
  ctx.fillText(badge, 256, 54, 446);

  // Auto-fit full message (supports 180-240+ chars without truncating)
  const quotedText = `"${item.text || ''}"`;
  const bodyMaxW = 442;
  const bodyMaxH = 184;
  const bodyCenterY = 172;
  const fontCandidates = [24, 22, 20, 18, 16, 15, 14];
  let chosen = null;

  for (const fontSize of fontCandidates) {
    const lineHeight = Math.round(fontSize * 1.32);
    const maxLines = Math.max(1, Math.floor(bodyMaxH / lineHeight));
    ctx.font = `500 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    const wrapped = wrapCanvasLines(ctx, quotedText, bodyMaxW, maxLines);
    if (!wrapped.truncated) {
      chosen = { fontSize, lineHeight, lines: wrapped.lines };
      break;
    }
    if (fontSize === fontCandidates[fontCandidates.length - 1]) {
      chosen = { fontSize, lineHeight, lines: wrapped.lines };
    }
  }

  ctx.font = `500 ${chosen.fontSize}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = '#f2f6ff';
  const startY = bodyCenterY - ((chosen.lines.length - 1) * chosen.lineHeight) * 0.5;
  chosen.lines.forEach((line, idx) => {
    ctx.fillText(line, 256, startY + idx * chosen.lineHeight);
  });

  // Full author & role footer (auto 1-line or stacked 2-line, never sliced!)
  const authorText = item.author || 'Colleague';
  const roleText = (item.role || '').trim();
  const singleLine = roleText ? `— ${authorText} · ${roleText}` : `— ${authorText}`;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  if (!roleText || ctx.measureText(singleLine).width <= 444) {
    ctx.fillStyle = accent;
    ctx.fillText(singleLine, 256, 298, 444);
  } else {
    ctx.fillStyle = accent;
    ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`— ${authorText}`, 256, 286, 444);
    ctx.fillStyle = 'rgba(218, 232, 255, 0.9)';
    ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(roleText, 256, 312, 444);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getFloorHeight(x, z) {
  // Back-row theater amphitheater riser
  if (Math.abs(x) < 6.0 && z > -28.0 && z < -24.8) return 0.12;
  // Theater circular deck or glass skybridge
  if (z <= -17.0) return -0.3;
  const r = Math.hypot(x, z);
  if (r < 6.85) return 0.21;
  if (r < 10.9) return -0.04;
  return -0.3;
}

function createAvatar(name, glowTex, initialPrefs = DEFAULT_AVATAR_PREFS, role = '') {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const aura = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: '#5b8cff',
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.03;
  group.add(aura);

  const plateMat = new THREE.SpriteMaterial({
    map: createNameplateTexture(name, role),
    transparent: true,
    depthTest: false,
  });
  const nameplate = new THREE.Sprite(plateMat);
  nameplate.position.set(0, 2.38, 0);
  nameplate.scale.set(2.3, 0.57, 1);
  nameplate.renderOrder = 20;
  group.add(nameplate);

  let haloMesh = null;
  let photoTex = null;
  let buildVersion = 0;
  const mats = [];
  const geos = [];
  const tg = (g) => {
    geos.push(g);
    return g;
  };
  const tm = (m) => {
    mats.push(m);
    return m;
  };

  function clearBody() {
    buildVersion += 1;
    while (bodyGroup.children.length > 0) bodyGroup.remove(bodyGroup.children[0]);
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    geos.length = 0;
    mats.length = 0;
    if (photoTex) {
      photoTex.dispose();
      photoTex = null;
    }
    haloMesh = null;
  }

  function applyPrefs(prefs = DEFAULT_AVATAR_PREFS) {
    clearBody();
    const outfit = getOutfitOption(prefs.outfit);
    const skin = getSkinOption(prefs.skin);
    const style = prefs.style || 'classic';

    const outfitMat = tm(
      new THREE.MeshStandardMaterial({
        color: outfit.hex,
        metalness: style === 'classic' ? 0.38 : 0.25,
        roughness: 0.32,
        emissive: outfit.emissive,
        emissiveIntensity: 0.32,
      })
    );
    const trimMat = tm(
      new THREE.MeshStandardMaterial({
        color: outfit.accent,
        metalness: 0.85,
        roughness: 0.2,
        emissive: '#1e3c78',
        emissiveIntensity: 0.5,
      })
    );
    const skinMat = tm(
      new THREE.MeshStandardMaterial({ color: skin.hex, metalness: 0.08, roughness: 0.48 })
    );
    const hairMat = tm(
      new THREE.MeshStandardMaterial({ color: '#1b1d2b', metalness: 0.2, roughness: 0.55 })
    );
    const shirtMat = tm(
      new THREE.MeshStandardMaterial({ color: '#eef3ff', metalness: 0.08, roughness: 0.45 })
    );
    const shoeMat = tm(
      new THREE.MeshStandardMaterial({ color: '#131624', metalness: 0.45, roughness: 0.3 })
    );

    let headY = 1.48;

    if (style === 'female') {
      const profile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.46, 0),
        new THREE.Vector2(0.4, 0.26),
        new THREE.Vector2(0.28, 0.58),
        new THREE.Vector2(0.18, 0.85),
        new THREE.Vector2(0.23, 1.07),
        new THREE.Vector2(0.15, 1.2),
        new THREE.Vector2(0, 1.22),
      ];
      const gown = new THREE.Mesh(tg(new THREE.LatheGeometry(profile, 26)), outfitMat);
      gown.position.y = 0.04;
      bodyGroup.add(gown);

      const belt = new THREE.Mesh(tg(new THREE.TorusGeometry(0.195, 0.03, 10, 26)), trimMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = 0.88;
      bodyGroup.add(belt);

      const neckCollar = new THREE.Mesh(tg(new THREE.TorusGeometry(0.15, 0.02, 8, 24)), trimMat);
      neckCollar.rotation.x = Math.PI / 2;
      neckCollar.position.y = 1.22;
      bodyGroup.add(neckCollar);

      const armGeo = tg(new THREE.CylinderGeometry(0.052, 0.042, 0.48, 10));
      [-0.25, 0.25].forEach((ax) => {
        const arm = new THREE.Mesh(armGeo, skinMat);
        arm.position.set(ax, 0.96, 0.02);
        arm.rotation.z = ax < 0 ? 0.28 : -0.28;
        bodyGroup.add(arm);
      });

      const neck = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.068, 0.08, 0.16, 12)), skinMat);
      neck.position.y = 1.28;
      bodyGroup.add(neck);

      const hair = new THREE.Mesh(
        tg(new THREE.SphereGeometry(0.225, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62)),
        hairMat
      );
      hair.position.set(0, 1.54, -0.02);
      bodyGroup.add(hair);

      const bun = new THREE.Mesh(tg(new THREE.SphereGeometry(0.105, 16, 14)), hairMat);
      bun.position.set(0, 1.62, -0.22);
      bodyGroup.add(bun);

      headY = 1.5;
    } else if (style === 'male') {
      const legGeo = tg(new THREE.CylinderGeometry(0.095, 0.082, 0.62, 12));
      const shoeGeo = tg(new THREE.BoxGeometry(0.14, 0.075, 0.24));
      [-0.125, 0.125].forEach((lx) => {
        const leg = new THREE.Mesh(legGeo, outfitMat);
        leg.position.set(lx, 0.34, 0);
        bodyGroup.add(leg);
        const shoe = new THREE.Mesh(shoeGeo, shoeMat);
        shoe.position.set(lx, 0.04, 0.04);
        bodyGroup.add(shoe);
      });

      const torso = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.285, 0.22, 0.62, 22)), outfitMat);
      torso.scale.set(1.06, 1, 0.78);
      torso.position.y = 0.92;
      bodyGroup.add(torso);

      const chestCap = new THREE.Mesh(
        tg(new THREE.SphereGeometry(0.285, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        outfitMat
      );
      chestCap.scale.set(1.06, 0.34, 0.78);
      chestCap.position.y = 1.22;
      bodyGroup.add(chestCap);

      const shGeo = tg(new THREE.SphereGeometry(0.105, 14, 12));
      [-0.275, 0.275].forEach((sx) => {
        const sh = new THREE.Mesh(shGeo, outfitMat);
        sh.scale.set(1, 0.88, 0.9);
        sh.position.set(sx, 1.2, 0);
        bodyGroup.add(sh);
      });

      const shirt = new THREE.Mesh(tg(new THREE.BoxGeometry(0.15, 0.34, 0.06)), shirtMat);
      shirt.position.set(0, 1.07, 0.2);
      bodyGroup.add(shirt);

      const tie = new THREE.Mesh(tg(new THREE.ConeGeometry(0.036, 0.24, 4)), trimMat);
      tie.rotation.z = Math.PI;
      tie.position.set(0, 1.08, 0.232);
      bodyGroup.add(tie);

      const belt = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.228, 0.228, 0.055, 20)), trimMat);
      belt.scale.set(1.06, 1, 0.78);
      belt.position.y = 0.64;
      bodyGroup.add(belt);

      const sleeveGeo = tg(new THREE.CylinderGeometry(0.072, 0.058, 0.54, 10));
      const handGeo = tg(new THREE.SphereGeometry(0.052, 10, 10));
      [-0.31, 0.31].forEach((ax) => {
        const arm = new THREE.Mesh(sleeveGeo, outfitMat);
        arm.position.set(ax, 0.94, 0.01);
        arm.rotation.z = ax < 0 ? 0.14 : -0.14;
        bodyGroup.add(arm);
        const hand = new THREE.Mesh(handGeo, skinMat);
        hand.position.set(ax * 1.12, 0.66, 0.02);
        bodyGroup.add(hand);
      });

      const neck = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.082, 0.092, 0.14, 12)), skinMat);
      neck.position.y = 1.3;
      bodyGroup.add(neck);

      const hair = new THREE.Mesh(
        tg(new THREE.SphereGeometry(0.228, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        hairMat
      );
      hair.position.set(0, 1.56, -0.015);
      bodyGroup.add(hair);

      headY = 1.52;
    } else {
      const profile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.31, 0.32),
        new THREE.Vector2(0.24, 0.72),
        new THREE.Vector2(0.28, 1.02),
        new THREE.Vector2(0.16, 1.18),
        new THREE.Vector2(0, 1.2),
      ];
      const robe = new THREE.Mesh(tg(new THREE.LatheGeometry(profile, 24)), outfitMat);
      robe.position.y = 0.08;
      bodyGroup.add(robe);

      const sash = new THREE.Mesh(tg(new THREE.TorusGeometry(0.26, 0.032, 10, 28)), trimMat);
      sash.rotation.x = Math.PI / 2;
      sash.position.y = 0.76;
      bodyGroup.add(sash);

      const collar = new THREE.Mesh(tg(new THREE.TorusGeometry(0.21, 0.036, 10, 28)), trimMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.22;
      bodyGroup.add(collar);
      headY = 1.48;
    }

    const head = new THREE.Mesh(
      tg(new THREE.SphereGeometry(0.215, 24, 20)),
      style === 'classic' && !prefs.photoDataUrl ? outfitMat : skinMat
    );
    head.position.y = headY;
    bodyGroup.add(head);

    if (prefs.photoDataUrl) {
      const bezel = new THREE.Mesh(tg(new THREE.TorusGeometry(0.245, 0.026, 12, 36)), trimMat);
      bezel.position.set(0, headY, 0.21);
      bodyGroup.add(bezel);

      const backDisc = new THREE.Mesh(tg(new THREE.CircleGeometry(0.242, 32)), trimMat);
      backDisc.position.set(0, headY, 0.198);
      backDisc.rotation.y = Math.PI;
      bodyGroup.add(backDisc);

      const myVer = buildVersion;
      const img = new Image();
      img.onload = () => {
        if (myVer !== buildVersion) return;
        if (photoTex) photoTex.dispose();
        photoTex = new THREE.Texture(img);
        photoTex.colorSpace = THREE.SRGBColorSpace;
        photoTex.needsUpdate = true;
        const disc = new THREE.Mesh(
          tg(new THREE.CircleGeometry(0.236, 36)),
          tm(new THREE.MeshBasicMaterial({ map: photoTex }))
        );
        disc.position.set(0, headY, 0.214);
        bodyGroup.add(disc);
      };
      img.src = prefs.photoDataUrl;
    } else if (style === 'classic') {
      const visor = new THREE.Mesh(
        tg(new THREE.SphereGeometry(0.18, 20, 12, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.36, Math.PI * 0.28)),
        tm(
          new THREE.MeshStandardMaterial({
            color: '#0e1430',
            metalness: 0.9,
            roughness: 0.08,
            emissive: '#4cc2ff',
            emissiveIntensity: 0.45,
          })
        )
      );
      visor.rotation.y = Math.PI / 2;
      visor.position.set(0, headY, 0.065);
      bodyGroup.add(visor);
    } else {
      const eyeMat = tm(new THREE.MeshBasicMaterial({ color: '#141726' }));
      const eyeGeo = tg(new THREE.SphereGeometry(0.024, 10, 10));
      [-0.072, 0.072].forEach((ex) => {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(ex, headY + 0.025, 0.195);
        bodyGroup.add(eye);
      });
      const smile = new THREE.Mesh(tg(new THREE.TorusGeometry(0.048, 0.008, 6, 16, Math.PI)), eyeMat);
      smile.rotation.z = Math.PI;
      smile.position.set(0, headY - 0.045, 0.198);
      bodyGroup.add(smile);
    }

    if (prefs.accessory === 'headset') {
      // Modern sleek Microsoft Teams conference headset!
      const band = new THREE.Mesh(
        tg(new THREE.TorusGeometry(0.242, 0.018, 8, 28, Math.PI)),
        tm(new THREE.MeshStandardMaterial({ color: '#1c2036', metalness: 0.7, roughness: 0.28 }))
      );
      band.position.set(0, headY + 0.02, 0);
      bodyGroup.add(band);

      const cupGeo = tg(new THREE.CylinderGeometry(0.068, 0.068, 0.045, 14));
      const cupMat = tm(new THREE.MeshStandardMaterial({ color: '#5b5fc7', metalness: 0.5, roughness: 0.3, emissive: '#22266b', emissiveIntensity: 0.4 }));
      [-0.24, 0.24].forEach((cx) => {
        const cup = new THREE.Mesh(cupGeo, cupMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(cx, headY + 0.01, 0);
        bodyGroup.add(cup);
      });

      const boom = new THREE.Mesh(
        tg(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 6)),
        tm(new THREE.MeshBasicMaterial({ color: '#75e0ff' }))
      );
      boom.rotation.x = Math.PI / 2;
      boom.rotation.z = -0.35;
      boom.position.set(0.2, headY - 0.055, 0.11);
      bodyGroup.add(boom);
    } else if (prefs.accessory === 'halo') {
      haloMesh = new THREE.Mesh(
        tg(new THREE.TorusGeometry(0.24, 0.022, 10, 32)),
        tm(new THREE.MeshBasicMaterial({ color: '#75e0ff' }))
      );
      haloMesh.rotation.x = Math.PI / 2;
      haloMesh.position.y = headY + 0.35;
      bodyGroup.add(haloMesh);
    }
  }

  applyPrefs(initialPrefs);

  return {
    group,
    bodyGroup,
    getHalo: () => haloMesh,
    aura,
    setName(nextName, nextRole = role) {
      const old = plateMat.map;
      plateMat.map = createNameplateTexture(nextName, nextRole);
      plateMat.needsUpdate = true;
      old?.dispose();
    },
    applyPrefs,
    dispose: clearBody,
  };
}

function buildSkyPod(silverMat, indigoGlassMat, cyanStripMat, glowTex) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 1.4, 1.4, 28), silverMat);
  base.position.y = 0.7;
  g.add(base);

  const rim1 = new THREE.Mesh(new THREE.TorusGeometry(5.15, 0.07, 8, 40), cyanStripMat);
  rim1.rotation.x = Math.PI / 2;
  rim1.position.y = 1.38;
  g.add(rim1);

  const glassWall = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 3.6, 28, 1, true), indigoGlassMat);
  glassWall.position.y = 3.2;
  g.add(glassWall);

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.2, 0.36, 28), silverMat);
  roof.position.y = 5.15;
  g.add(roof);

  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.075, 8, 40), cyanStripMat);
  rim2.rotation.x = Math.PI / 2;
  rim2.position.y = 5.05;
  g.add(rim2);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#5b8cff',
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(9.2, 5.2, 1);
  glow.position.y = 3.1;
  g.add(glow);
  return g;
}

export function createAtriumScene(container, options = {}) {
  const {
    avatarName = 'Colleague',
    avatarPrefs = DEFAULT_AVATAR_PREFS,
    kudosItems = [],
    releaseAtMs = new Date('2027-01-01T00:00:00+05:30').getTime(),
    releaseBadgeLabel = '1 Jan 2027',
    releaseSubtitle = 'Releasing automatically at midnight · 1 January 2027 (12:00 AM IST)',
    allowVideoPreview = false,
    onNearbyKudos = null,
    onSelectKudos = null,
    onFirework = null,
    onCelebrate = null,
    onColleagueGreet = null,
    onVideoLockedClick = null,
    onVideoReleased = null,
  } = options;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090c1c');
  scene.fog = new THREE.FogExp2('#121633', 0.0102);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 300);
  camera.position.set(0, 6.4, 23.0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.72;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 4.6;
  controls.maxDistance = 31;
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 2.2, 0);
  controls.autoRotate = !prefersReducedMotion;
  controls.autoRotateSpeed = 0.34;

  const glowTex = createSoftGlowTexture();
  const floorTextures = createFluentFloorTextures();
  const windowTex = createTechSkylineTexture();

  const platinumMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dbe4fa'),
    metalness: 0.9,
    roughness: 0.2,
    emissive: new THREE.Color('#222a5c'),
    emissiveIntensity: 0.35,
  });

  const slateMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c223d'),
    metalness: 0.7,
    roughness: 0.3,
  });

  const indigoGlassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5b5fc7'),
    metalness: 0.25,
    roughness: 0.14,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });

  const cyanStripMat = new THREE.MeshBasicMaterial({ color: '#75e0ff' });
  const violetStripMat = new THREE.MeshBasicMaterial({ color: '#8f96ff' });

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTextures.map,
    roughnessMap: floorTextures.roughnessMap,
    color: new THREE.Color('#dfe6fa'),
    metalness: 0.5,
    roughness: 0.26,
  });

  // Sky dome & stars
  scene.add(createFluentSkyDome());

  const starCount = 1350;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 68 + Math.random() * 56;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const tint = Math.random();
    const c = new THREE.Color(tint > 0.65 ? '#9ce9ff' : tint > 0.3 ? '#dce3ff' : '#b7b9ff');
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 0.46,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(stars);

  // 360° Tech City Skyline
  const towerCount = 96;
  const skyline = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({
      color: '#131730',
      map: windowTex,
      emissive: '#75aaff',
      emissiveMap: windowTex,
      emissiveIntensity: 0.42,
      roughness: 0.55,
      metalness: 0.35,
    }),
    towerCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < towerCount; i++) {
    const a = (i / towerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.03;
    const dist = 54 + Math.random() * 24;
    const h = 8 + Math.random() * 22;
    dummy.position.set(Math.cos(a) * dist, -12 + h * 0.5, Math.sin(a) * dist);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(2.6 + Math.random() * 4.5, h, 2.6 + Math.random() * 4.5);
    dummy.updateMatrix();
    skyline.setMatrixAt(i, dummy.matrix);
  }
  skyline.instanceMatrix.needsUpdate = true;
  scene.add(skyline);

  // Flanking Floating Glass Conference Pods
  const leftPod = buildSkyPod(slateMetalMat, indigoGlassMat, cyanStripMat, glowTex);
  leftPod.position.set(-22.5, -1.5, -18.5);
  scene.add(leftPod);
  const rightPod = buildSkyPod(slateMetalMat, indigoGlassMat, cyanStripMat, glowTex);
  rightPod.position.set(22.5, -1.5, -18.5);
  scene.add(rightPod);

  // Lighting (Cool Indigo + Cyan + Platinum)
  scene.add(new THREE.HemisphereLight('#bfd2ff', '#1b204d', 0.8));

  const keyLight = new THREE.DirectionalLight('#eef4ff', 2.4);
  keyLight.position.set(11, 16, 15);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#6b85ff', 1.85);
  rimLight.position.set(-14, 10, -14);
  scene.add(rimLight);

  const frontPoint = new THREE.PointLight('#75e0ff', 30, 34, 1.45);
  frontPoint.position.set(0, 4.4, 4.8);
  scene.add(frontPoint);

  const backPoint = new THREE.PointLight('#6f74ff', 28, 36, 1.35);
  backPoint.position.set(0, 4.0, -5.5);
  scene.add(backPoint);

  // Tiered Atrium Stage
  const atrium = new THREE.Group();
  scene.add(atrium);
  const walkableFloors = [];

  const outerFloor = new THREE.Mesh(new THREE.CylinderGeometry(20, 20.6, 0.52, 80), floorMat);
  outerFloor.position.y = -0.56;
  atrium.add(outerFloor);
  walkableFloors.push(outerFloor);

  const apron = new THREE.Mesh(new THREE.CylinderGeometry(20.6, 16.5, 1.25, 64), slateMetalMat);
  apron.position.y = -1.42;
  atrium.add(apron);

  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 11.2, 0.28, 72), floorMat);
  tier1.position.y = -0.18;
  atrium.add(tier1);
  walkableFloors.push(tier1);

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.0, 0.24, 72), floorMat);
  tier2.position.y = 0.08;
  atrium.add(tier2);
  walkableFloors.push(tier2);

  [
    { r: 6.95, y: 0.19, tube: 0.048, mat: cyanStripMat },
    { r: 10.95, y: -0.04, tube: 0.048, mat: violetStripMat },
    { r: 19.85, y: -0.29, tube: 0.055, mat: cyanStripMat },
  ].forEach((s) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.r, s.tube, 10, 96), s.mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = s.y;
    atrium.add(ring);
  });

  // Perimeter Glass Balustrade with Light Nodes — OPEN GATEWAY facing the Glass Skybridge (-Z)!
  const railR = 19.4;
  const gapCenter = -Math.PI / 2; // straight rear (-Z) toward skybridge
  const gapHalf = 0.18; // ~6.9m clear opening matching the 6.6m skybridge!
  const railArc = Math.PI * 2 - gapHalf * 2;
  const railGeo = new THREE.TorusGeometry(railR, 0.05, 8, 96, railArc);
  // Center the open gap at +X, spin to +Y, then tilt flat so the gap faces straight down -Z!
  railGeo.rotateZ(gapHalf + Math.PI / 2);
  railGeo.rotateX(-Math.PI / 2);
  const railTop = new THREE.Mesh(railGeo, platinumMat);
  railTop.position.y = 0.72;
  atrium.add(railTop);

  const postGeo = new THREE.CylinderGeometry(0.05, 0.07, 1.05, 8);
  const nodeGeo = new THREE.SphereGeometry(0.14, 12, 10);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    // Normalize shortest angular distance to gapCenter (-PI/2)
    let angDiff = a - gapCenter;
    while (angDiff > Math.PI) angDiff -= Math.PI * 2;
    while (angDiff < -Math.PI) angDiff += Math.PI * 2;
    if (Math.abs(angDiff) < gapHalf) continue;

    const px = Math.cos(a) * railR;
    const pz = Math.sin(a) * railR;
    const post = new THREE.Mesh(postGeo, slateMetalMat);
    post.position.set(px, 0.22, pz);
    atrium.add(post);
    if (i % 2 === 0) {
      const node = new THREE.Mesh(nodeGeo, i % 4 === 0 ? cyanStripMat : violetStripMat);
      node.position.set(px, 0.88, pz);
      atrium.add(node);
    }
  }

  // Glowing Skybridge Gateway Arch Pillars framing the open walkway to the Theater!
  [-3.25, 3.25].forEach((gx) => {
    const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), slateMetalMat);
    gatePillar.position.set(gx, 1.5, -18.5);
    atrium.add(gatePillar);
    const gateGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.4, 0.36), cyanStripMat);
    gateGlow.position.set(gx, 1.5, -18.5);
    atrium.add(gateGlow);
  });

  // Subtle glowing floor arrow sign inviting avatars straight onto the skybridge
  const arrowCanvas = document.createElement('canvas');
  arrowCanvas.width = 512;
  arrowCanvas.height = 192;
  const actx = arrowCanvas.getContext('2d');
  actx.fillStyle = 'rgba(15, 20, 44, 0.82)';
  actx.beginPath();
  actx.roundRect(14, 14, 484, 164, 24);
  actx.fill();
  actx.strokeStyle = '#75e0ff';
  actx.lineWidth = 4;
  actx.stroke();
  actx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  actx.fillStyle = '#75e0ff';
  actx.textAlign = 'center';
  actx.fillText('▲  2027 PREMIERE THEATER  ▲', 256, 86);
  actx.font = '500 22px "Segoe UI", system-ui, sans-serif';
  actx.fillStyle = '#f2f6ff';
  actx.fillText('Walk straight across the skybridge', 256, 134);
  const arrowTex = new THREE.CanvasTexture(arrowCanvas);
  arrowTex.colorSpace = THREE.SRGBColorSpace;
  const floorSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.65),
    new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true })
  );
  floorSign.rotation.x = -Math.PI / 2;
  floorSign.position.set(0, -0.27, -15.6);
  atrium.add(floorSign);

  // Curved Fluent Microsoft Products Mirror Wall Wings with Vertical Light Blades
  const msProducts = [
    { id: 'teams', name: 'Teams', tag: 'COLLABORATION', accent: '#8c94ff', glow: 'rgba(91, 95, 199, 0.45)' },
    { id: 'azure', name: 'Azure', tag: 'CLOUD & AI', accent: '#4cc2ff', glow: 'rgba(0, 148, 255, 0.42)' },
    { id: 'copilot', name: 'Copilot', tag: 'AI ASSISTANT', accent: '#ff7ae2', glow: 'rgba(139, 92, 246, 0.42)' },
    { id: 'm365', name: 'Microsoft 365', tag: 'PRODUCTIVITY', accent: '#75e0ff', glow: 'rgba(56, 189, 248, 0.42)' },
    { id: 'powerbi', name: 'Power BI', tag: 'ANALYTICS', accent: '#ffd942', glow: 'rgba(242, 200, 17, 0.34)' },
    { id: 'sharepoint', name: 'SharePoint', tag: 'INTRANET', accent: '#37d0d6', glow: 'rgba(26, 155, 161, 0.42)' },
    { id: 'dynamics', name: 'Dynamics 365', tag: 'BUSINESS APPS', accent: '#62a4ff', glow: 'rgba(11, 83, 206, 0.44)' },
    { id: 'automate', name: 'Power Automate', tag: 'WORKFLOWS', accent: '#50c4ff', glow: 'rgba(0, 102, 255, 0.42)' },
  ];

  const mirrorPanels = [];
  const mirrorShimmers = [];
  const mirrorBackMat = new THREE.MeshStandardMaterial({
    color: '#1b2248',
    metalness: 0.94,
    roughness: 0.08,
    emissive: '#101633',
    emissiveIntensity: 0.35,
  });

  let productIdx = 0;
  const wingR = 13.6;
  const beamVolMat = createVolumetricBeamMaterial('#5e8fff', 0.09);
  const buildWing = (startAngle, count, step) => {
    const wing = new THREE.Group();
    for (let i = 0; i <= count; i++) {
      const a = startAngle + i * step;
      const cx = Math.cos(a) * wingR;
      const cz = Math.sin(a) * wingR;

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 7.6, 0.56), slateMetalMat);
      pillar.position.set(cx, 3.55, cz);
      pillar.rotation.y = -a;
      wing.add(pillar);

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 7.1, 0.62),
        i % 2 === 0 ? cyanStripMat : violetStripMat
      );
      blade.position.set(cx, 3.55, cz);
      blade.rotation.y = -a;
      wing.add(blade);

      if (i < count) {
        const prod = msProducts[productIdx % msProducts.length];
        const pPhase = productIdx * 0.34;
        productIdx += 1;

        const midA = a + step * 0.5;
        const panel = new THREE.Group();
        panel.position.set(Math.cos(midA) * wingR, 3.6, Math.sin(midA) * wingR);
        panel.lookAt(0, 3.6, 0);

        // Reflective metallic mirror core
        const mirrorCore = new THREE.Mesh(new THREE.BoxGeometry(3.38, 6.0, 0.08), mirrorBackMat);
        panel.add(mirrorCore);

        // Animated Microsoft product emblem face (front + reverse!)
        const prodTex = createMicrosoftProductTexture(prod);
        const prodMat = new THREE.MeshBasicMaterial({
          map: prodTex,
          transparent: true,
        });
        const faceGeo = new THREE.PlaneGeometry(3.26, 5.75);
        const frontFace = new THREE.Mesh(faceGeo, prodMat);
        frontFace.position.z = 0.052;
        panel.add(frontFace);

        const backFace = new THREE.Mesh(faceGeo, prodMat);
        backFace.position.z = -0.052;
        backFace.rotation.y = Math.PI;
        panel.add(backFace);

        // Animated sweeping diagonal specular mirror shimmer overlay
        const shimMat = createShimmerOverlayMaterial(pPhase, prod.accent);
        const shimFront = new THREE.Mesh(faceGeo, shimMat);
        shimFront.position.z = 0.068;
        panel.add(shimFront);
        mirrorShimmers.push(shimMat);

        // Animated pulsing equalizer neon accent bar along top & bottom of each panel
        const eqMat = new THREE.MeshBasicMaterial({ color: prod.accent });
        const topEq = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.11, 0.14), eqMat);
        topEq.position.set(0, 2.94, 0.06);
        panel.add(topEq);
        const botEq = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.11, 0.14), eqMat);
        botEq.position.set(0, -2.94, 0.06);
        panel.add(botEq);

        // Floor colored reflection sheen underneath each mirror wall panel
        const floorRefl = new THREE.Mesh(
          new THREE.PlaneGeometry(3.3, 2.6),
          new THREE.MeshBasicMaterial({
            map: glowTex,
            color: prod.accent,
            transparent: true,
            opacity: 0.38,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        floorRefl.rotation.x = -Math.PI / 2;
        floorRefl.position.set(0, -3.52, 1.45);
        panel.add(floorRefl);

        mirrorPanels.push({
          frontFace,
          backFace,
          shimFront,
          topEq,
          botEq,
          eqMat,
          baseY: 0,
          phase: pPhase,
          reflMat: floorRefl.material,
          tex: prodTex,
        });

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.28, 0.55), slateMetalMat);
        topBar.position.y = 3.75;
        panel.add(topBar);

        const topGlow = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.065, 0.58), cyanStripMat);
        topGlow.position.y = 3.6;
        panel.add(topGlow);

        const downCone = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.8, 16, 1, true), beamVolMat);
        downCone.position.set(0, -0.5, 0.6);
        panel.add(downCone);

        wing.add(panel);
      }
    }
    return wing;
  };
  atrium.add(buildWing(Math.PI * 0.92, 4, 0.26));
  atrium.add(buildWing(Math.PI * 0.08 - 4 * 0.26, 4, 0.26));

  // Brushed Platinum "2027" Monument on Stepped Slate Stage
  const monumentGroup = new THREE.Group();
  monumentGroup.position.set(0, 0.21, 0);
  scene.add(monumentGroup);

  const pLow = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 2.35), slateMetalMat);
  pLow.position.y = 0.11;
  monumentGroup.add(pLow);

  const pStrip = new THREE.Mesh(new THREE.BoxGeometry(9.35, 0.055, 2.48), cyanStripMat);
  pStrip.position.y = 0.22;
  monumentGroup.add(pStrip);

  const pTop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 1.95), platinumMat);
  pTop.position.y = 0.3;
  monumentGroup.add(pTop);

  const font = new FontLoader().parse(gentilisBold);
  const textGeo = new TextGeometry('2027', {
    font,
    size: 3.15,
    depth: 0.78,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.095,
    bevelSegments: 5,
  });
  textGeo.computeBoundingBox();
  const bb = textGeo.boundingBox;
  textGeo.translate(-(bb.max.x + bb.min.x) * 0.5, -bb.min.y, -(bb.max.z + bb.min.z) * 0.5);
  // Pure Brushed Platinum faces + Sculpted 24K Gold beveled edges (zero wireframe lines!)
  const textFaceMat = new THREE.MeshStandardMaterial({
    color: '#e6ecf8',
    metalness: 0.92,
    roughness: 0.18,
    emissive: '#1e2545',
    emissiveIntensity: 0.18,
  });

  const textSideMat = new THREE.MeshStandardMaterial({
    color: '#e5b33d',
    emissive: '#784e08',
    emissiveIntensity: 0.34,
    metalness: 0.95,
    roughness: 0.18,
  });

  // TextGeometry slot 0 = pure brushed platinum front/back; slot 1 = sculpted 24K gold beveled sides
  const textMesh = new THREE.Mesh(textGeo, [textFaceMat, textSideMat]);
  textMesh.position.y = 0.42;
  monumentGroup.add(textMesh);

  // Subtle warm champagne backlight halo behind 2027
  const monumentBackGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ffdf88',
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  monumentBackGlow.scale.set(12.2, 5.4, 1);
  monumentBackGlow.position.set(0, 2.05, -0.75);
  monumentGroup.add(monumentBackGlow);

  // Matching sleek Champagne Gold plinth trim strip
  const pStripMat = new THREE.MeshBasicMaterial({ color: '#e8c060' });
  pStrip.material = pStripMat;

  // Floating Glass & Platinum Technofocus Logo Sign hovering above 2027 with VFX!
  const logoSignGroup = new THREE.Group();
  logoSignGroup.position.set(0, 4.95, 0);
  monumentGroup.add(logoSignGroup);

  const logoBack = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 1.18, 0.08),
    new THREE.MeshStandardMaterial({
      color: '#111630',
      metalness: 0.72,
      roughness: 0.16,
      transparent: true,
      opacity: 0.88,
    })
  );
  logoSignGroup.add(logoBack);

  const redTrimMat = new THREE.MeshBasicMaterial({ color: '#ff242e' });
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.055, 0.12), redTrimMat);
  topTrim.position.y = 0.61;
  logoSignGroup.add(topTrim);
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.055, 0.12), cyanStripMat);
  botTrim.position.y = -0.61;
  logoSignGroup.add(botTrim);

  // Glowing side corner nodes framing the Technofocus sign
  const cornerGeo = new THREE.SphereGeometry(0.085, 10, 10);
  [[-2.58, 0.6], [2.58, 0.6], [-2.58, -0.6], [2.58, -0.6]].forEach(([cx, cy], idx) => {
    const dot = new THREE.Mesh(cornerGeo, idx < 2 ? redTrimMat : cyanStripMat);
    dot.position.set(cx, cy, 0.05);
    logoSignGroup.add(dot);
  });

  const logoLoader = new THREE.TextureLoader();
  const tfLogoTex = logoLoader.load('./technofocus-logo-light.png', () => {
    tfLogoTex.colorSpace = THREE.SRGBColorSpace;
  });
  const logoPlaneGeo = new THREE.PlaneGeometry(4.2, 4.2 * (128 / 582));
  const logoPlaneMat = new THREE.MeshBasicMaterial({
    map: tfLogoTex,
    transparent: true,
  });
  const logoFront = new THREE.Mesh(logoPlaneGeo, logoPlaneMat);
  logoFront.position.z = 0.05;
  logoSignGroup.add(logoFront);
  const logoReverse = new THREE.Mesh(logoPlaneGeo, logoPlaneMat);
  logoReverse.position.z = -0.05;
  logoReverse.rotation.y = Math.PI;
  logoSignGroup.add(logoReverse);

  // TF Logo Shimmer Sweep VFX Overlay (front + back!)
  const tfShimmerMat = createShimmerOverlayMaterial(0.0, '#ff8e94');
  const tfShimFront = new THREE.Mesh(new THREE.PlaneGeometry(5.05, 1.15), tfShimmerMat);
  tfShimFront.position.z = 0.068;
  logoSignGroup.add(tfShimFront);
  const tfShimBack = new THREE.Mesh(new THREE.PlaneGeometry(5.05, 1.15), tfShimmerMat);
  tfShimBack.position.z = -0.068;
  tfShimBack.rotation.y = Math.PI;
  logoSignGroup.add(tfShimBack);

  // Red T Holographic Glow Aura behind the signature red mark
  const tfRedAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ff2832',
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tfRedAura.scale.set(3.2, 2.2, 1);
  tfRedAura.position.set(-1.55, 0, -0.14);
  logoSignGroup.add(tfRedAura);

  // Cyan Wordmark Backlight Glow
  const tfCyanAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#5ccfff',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tfCyanAura.scale.set(4.5, 1.9, 1);
  tfCyanAura.position.set(0.65, 0, -0.16);
  logoSignGroup.add(tfCyanAura);

  // Vertical holographic projection beam linking 2027 monument up to the TF sign
  const tfHoloBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 2.8, 2.2, 24, 1, true),
    createVolumetricBeamMaterial('#5ee0ff', 0.22)
  );
  tfHoloBeam.position.set(0, -1.35, 0);
  logoSignGroup.add(tfHoloBeam);

  // Dual bright racing light orbs orbiting the Technofocus bezel perimeter
  const runnerRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#ff3b45' })
  );
  const runnerRedGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ff242e',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  runnerRedGlow.scale.set(1.25, 1.25, 1);
  runnerRed.add(runnerRedGlow);
  logoSignGroup.add(runnerRed);

  const runnerCyan = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#8beeff' })
  );
  const runnerCyanGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#4cc2ff',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  runnerCyanGlow.scale.set(1.25, 1.25, 1);
  runnerCyan.add(runnerCyanGlow);
  logoSignGroup.add(runnerCyan);

  // Dual TF Orbiting Red & Cyan Energy Halo Rings (kept tucked behind logo so leader portraits stay unobstructed!)
  const tfRingRed = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.04, 10, 96),
    new THREE.MeshBasicMaterial({ color: '#ff333e', transparent: true, opacity: 0.85 })
  );
  tfRingRed.position.z = -0.26;
  tfRingRed.rotation.set(Math.PI * 0.44, 0.16, 0);
  logoSignGroup.add(tfRingRed);

  const tfRingCyan = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.032, 10, 96),
    new THREE.MeshBasicMaterial({ color: '#75e0ff', transparent: true, opacity: 0.78 })
  );
  tfRingCyan.position.z = -0.32;
  tfRingCyan.rotation.set(Math.PI * 0.56, -0.18, 0.06);
  logoSignGroup.add(tfRingCyan);

  // Spiraling TF Logo VFX Spark Vortex (110 vivid red & electric cyan sparks!)
  const tfSparkCount = 110;
  const tfSparkPos = new Float32Array(tfSparkCount * 3);
  const tfSparkCol = new Float32Array(tfSparkCount * 3);
  const tfSparkMeta = [];
  const colRed = new THREE.Color('#ff2e38');
  const colCyan = new THREE.Color('#75e0ff');
  for (let i = 0; i < tfSparkCount; i++) {
    const isRed = i % 2 === 0;
    const c = isRed ? colRed : colCyan;
    tfSparkCol[i * 3] = c.r;
    tfSparkCol[i * 3 + 1] = c.g;
    tfSparkCol[i * 3 + 2] = c.b;
    tfSparkMeta.push({
      angle: Math.random() * Math.PI * 2,
      radiusX: 2.25 + Math.random() * 1.65,
      radiusY: 0.58 + Math.random() * 0.9,
      speed: (isRed ? 1 : -1) * (1.1 + Math.random() * 1.25),
      zOffset: (Math.random() - 0.5) * 1.1,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const tfSparkGeo = new THREE.BufferGeometry();
  tfSparkGeo.setAttribute('position', new THREE.BufferAttribute(tfSparkPos, 3));
  tfSparkGeo.setAttribute('color', new THREE.BufferAttribute(tfSparkCol, 3));
  const tfSparks = new THREE.Points(
    tfSparkGeo,
    new THREE.PointsMaterial({
      size: 0.42,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  logoSignGroup.add(tfSparks);

  // Invisible click hitbox so tapping the Technofocus sign triggers a signature TF VFX burst!
  const tfHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.35, 0.35),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  logoSignGroup.add(tfHitBox);

  // Leadership Portraits Flanking the Technofocus Logo:
  // Left: Ranjana Jain (Founder of Technofocus) | Right: Akash Jain (Director, Technofocus)
  const leaderGroup = new THREE.Group();
  monumentGroup.add(leaderGroup);

  const makeLeaderPlaque = (imgPath, xPos, accentColor) => {
    const g = new THREE.Group();
    g.position.set(xPos, 5.05, 0.08);
    // Angle slightly inward toward the viewer for an executive stage triptych!
    g.rotation.y = xPos < 0 ? 0.14 : -0.14;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 3.04, 0.08),
      new THREE.MeshStandardMaterial({
        color: '#111630',
        metalness: 0.72,
        roughness: 0.18,
      })
    );
    g.add(frame);

    const tex = logoLoader.load(imgPath, () => {
      tex.colorSpace = THREE.SRGBColorSpace;
    });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const geo = new THREE.PlaneGeometry(2.38, 2.98);
    const front = new THREE.Mesh(geo, mat);
    front.position.z = 0.048;
    g.add(front);
    const back = new THREE.Mesh(geo, mat);
    back.position.z = -0.048;
    back.rotation.y = Math.PI;
    g.add(back);

    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: accentColor,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.scale.set(3.6, 4.2, 1);
    aura.position.z = -0.14;
    g.add(aura);

    // Subtle slim pedestal rod anchoring each portrait gracefully toward the 2027 plinth
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.044, 4.4, 10),
      slateMetalMat
    );
    rod.position.set(0, -3.72, -0.04);
    g.add(rod);

    leaderGroup.add(g);
    return { g, tex, aura };
  };

  const ranjanaPlaque = makeLeaderPlaque('./leader-ranjana-card.png', -4.35, '#75e0ff');
  const akashPlaque = makeLeaderPlaque('./leader-akash-card.png', 4.35, '#ff333e');

  // Connected TF 2027 Video Screening Amphitheater (Skybridge + Giant Screen + Seated Team!)
  const theaterGroup = new THREE.Group();
  scene.add(theaterGroup);

  // Illuminated Glass Skybridge linking main pavilion (z=-18) to theater deck (z=-23)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.36, 9.5), floorMat);
  bridge.position.set(0, -0.48, -22.2);
  theaterGroup.add(bridge);
  walkableFloors.push(bridge);
  [-3.25, 3.25].forEach((bx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 9.5), slateMetalMat);
    rail.position.set(bx, 0.14, -22.2);
    theaterGroup.add(rail);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 9.5), cyanStripMat);
    glow.position.set(bx, 0.62, -22.2);
    theaterGroup.add(glow);
  });

  // Elevated Circular Screening Deck centered at (0, -0.3, -31.0)
  const theaterCenterZ = -31.0;
  const theaterDeck = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 11.8, 0.52, 64), floorMat);
  theaterDeck.position.set(0, -0.56, theaterCenterZ);
  theaterGroup.add(theaterDeck);
  walkableFloors.push(theaterDeck);

  const theaterRim = new THREE.Mesh(new THREE.TorusGeometry(11.35, 0.055, 10, 80), cyanStripMat);
  theaterRim.rotation.x = Math.PI / 2;
  theaterRim.position.set(0, -0.29, theaterCenterZ);
  theaterGroup.add(theaterRim);

  // Back row raised riser step so every seated colleague has a clear sightline!
  const riser = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.42, 3.2), slateMetalMat);
  riser.position.set(0, -0.09, -26.4);
  theaterGroup.add(riser);
  walkableFloors.push(riser);
  const riserTrim = new THREE.Mesh(new THREE.BoxGeometry(12.28, 0.05, 0.08), violetStripMat);
  riserTrim.position.set(0, 0.12, -28.0);
  theaterGroup.add(riserTrim);

  // Giant 16:9 Cinema LED Screen — Locked behind live "Releasing 1 Jan 2027" Countdown Poster
  // until midnight IST Jan 1, 2027 (unless ?preview=1 executive preview mode is active!)
  let isVideoReleased = allowVideoPreview || Date.now() >= releaseAtMs;

  const videoEl = document.createElement('video');
  videoEl.loop = true;
  videoEl.muted = true;
  videoEl.playsInline = true;
  videoEl.crossOrigin = 'anonymous';
  videoEl.preload = isVideoReleased ? 'metadata' : 'none';
  if (isVideoReleased) {
    videoEl.src = './tf-2027.mp4';
  }

  const videoTex = new THREE.VideoTexture(videoEl);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  videoTex.minFilter = THREE.LinearFilter;
  videoTex.magFilter = THREE.LinearFilter;

  // Dynamic 1280x720 Live Countdown Poster Canvas on the giant 3D screen
  const posterCanvas = document.createElement('canvas');
  posterCanvas.width = 1280;
  posterCanvas.height = 720;
  const pCtx = posterCanvas.getContext('2d');
  const posterTex = new THREE.CanvasTexture(posterCanvas);
  posterTex.colorSpace = THREE.SRGBColorSpace;
  const posterLogoImg = new Image();
  posterLogoImg.src = './technofocus-logo-light.png';
  let lastPosterSec = -1;

  function drawPremierePoster() {
    const diff = Math.max(0, releaseAtMs - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad2 = (n) => String(n).padStart(2, '0');

    const grad = pCtx.createLinearGradient(0, 0, 1280, 720);
    grad.addColorStop(0, '#0a0e22');
    grad.addColorStop(0.5, '#171e4b');
    grad.addColorStop(1, '#0c1026');
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 1280, 720);

    // Glowing radial spotlight center
    const rg = pCtx.createRadialGradient(640, 340, 40, 640, 340, 520);
    rg.addColorStop(0, 'rgba(91, 95, 199, 0.45)');
    rg.addColorStop(0.5, 'rgba(255, 36, 46, 0.14)');
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pCtx.fillStyle = rg;
    pCtx.fillRect(0, 0, 1280, 720);

    // Sleek neon border frame
    pCtx.strokeStyle = 'rgba(117, 224, 255, 0.65)';
    pCtx.lineWidth = 6;
    pCtx.strokeRect(24, 24, 1232, 672);
    pCtx.fillStyle = '#ff242e';
    pCtx.fillRect(280, 24, 720, 8);

    // Technofocus logo at top
    if (posterLogoImg.complete && posterLogoImg.naturalWidth > 0) {
      const lw = 340;
      const lh = lw * (posterLogoImg.naturalHeight / posterLogoImg.naturalWidth);
      pCtx.drawImage(posterLogoImg, (1280 - lw) / 2, 74, lw, lh);
    }

    pCtx.textAlign = 'center';
    pCtx.textBaseline = 'middle';

    // Releasing pill
    pCtx.fillStyle = 'rgba(255, 36, 46, 0.25)';
    pCtx.strokeStyle = '#ff454f';
    pCtx.lineWidth = 3;
    pCtx.beginPath();
    pCtx.roundRect(370, 184, 540, 52, 26);
    pCtx.fill();
    pCtx.stroke();
    pCtx.font = '700 24px "Segoe UI", system-ui, sans-serif';
    pCtx.fillStyle = '#ff8b91';
    pCtx.fillText(`● PREMIERE LOCKED · ${releaseBadgeLabel.toUpperCase()}`, 640, 211, 500);

    // Headline
    pCtx.font = '700 84px "Segoe UI", system-ui, sans-serif';
    pCtx.fillStyle = '#ffffff';
    pCtx.fillText('2027 PREMIERE FILM', 640, 312);

    // Live ticking countdown digits
    const boxes = [
      { v: pad2(d), l: 'DAYS' },
      { v: pad2(h), l: 'HOURS' },
      { v: pad2(m), l: 'MINS' },
      { v: pad2(s), l: 'SECS' },
    ];
    boxes.forEach((b, idx) => {
      const bx = 250 + idx * 204;
      const by = 398;
      pCtx.fillStyle = 'rgba(13, 18, 42, 0.9)';
      pCtx.strokeStyle = idx % 2 === 0 ? '#75e0ff' : '#8f96ff';
      pCtx.lineWidth = 4;
      pCtx.beginPath();
      pCtx.roundRect(bx, by, 168, 138, 22);
      pCtx.fill();
      pCtx.stroke();

      pCtx.font = '700 68px "Segoe UI", system-ui, sans-serif';
      pCtx.fillStyle = '#ffffff';
      pCtx.fillText(b.v, bx + 84, by + 58);
      pCtx.font = '700 20px "Segoe UI", system-ui, sans-serif';
      pCtx.fillStyle = '#75e0ff';
      pCtx.fillText(b.l, bx + 84, by + 110);
    });

    pCtx.font = '500 28px "Segoe UI", system-ui, sans-serif';
    pCtx.fillStyle = 'rgba(220, 232, 255, 0.9)';
    pCtx.fillText(releaseSubtitle, 640, 608, 1140);

    posterTex.needsUpdate = true;
  }

  if (!isVideoReleased) {
    drawPremierePoster();
  }

  const screenHolder = new THREE.Group();
  screenHolder.position.set(0, 4.35, -38.4);
  theaterGroup.add(screenHolder);

  const screenW = 13.0;
  const screenH = 7.31;
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.55, screenH + 0.55, 0.34),
    slateMetalMat
  );
  housing.position.z = -0.2;
  screenHolder.add(housing);

  const sTopTrim = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.65, 0.09, 0.4), redTrimMat);
  sTopTrim.position.set(0, screenH * 0.5 + 0.28, -0.15);
  screenHolder.add(sTopTrim);
  const sBotTrim = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.65, 0.09, 0.4), cyanStripMat);
  sBotTrim.position.set(0, -screenH * 0.5 - 0.28, -0.15);
  screenHolder.add(sBotTrim);

  // Support pillars anchoring the cinema screen to the deck
  [-5.2, 5.2].forEach((px) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.42), slateMetalMat);
    leg.position.set(px, -screenH * 0.5 - 0.85, -0.2);
    screenHolder.add(leg);
  });

  const screenMat = new THREE.MeshBasicMaterial({
    map: isVideoReleased ? videoTex : posterTex,
    color: '#ffffff',
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
  screenHolder.add(screenMesh);

  function unlockPremiereVideo() {
    if (isVideoReleased) return;
    isVideoReleased = true;
    videoEl.preload = 'auto';
    videoEl.src = './tf-2027.mp4';
    screenMat.map = videoTex;
    screenMat.needsUpdate = true;
    videoEl.play().catch(() => {});
    triggerTheaterCheer();
    onVideoReleased?.();
  }

  // Match exact video aspect ratio once metadata loads (no stretching!)
  videoEl.addEventListener('loadedmetadata', () => {
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      const targetAspect = videoEl.videoWidth / videoEl.videoHeight;
      const boxAspect = screenW / screenH;
      if (targetAspect > boxAspect) {
        screenMesh.scale.set(1, boxAspect / targetAspect, 1);
      } else {
        screenMesh.scale.set(targetAspect / boxAspect, 1, 1);
      }
    }
  });

  // Theater Header Label above cinema screen
  const theaterLabelCanvas = document.createElement('canvas');
  theaterLabelCanvas.width = 920;
  theaterLabelCanvas.height = 112;
  const tctx = theaterLabelCanvas.getContext('2d');
  tctx.fillStyle = 'rgba(13, 17, 38, 0.92)';
  tctx.beginPath();
  tctx.roundRect(14, 10, 892, 92, 24);
  tctx.fill();
  tctx.strokeStyle = '#75e0ff';
  tctx.lineWidth = 4;
  tctx.stroke();
  tctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  tctx.fillStyle = '#ffffff';
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';
  tctx.fillText('TECHNOFOCUS 2027 · SCREENING THEATER', 460, 57);
  const tLabelTex = new THREE.CanvasTexture(theaterLabelCanvas);
  tLabelTex.colorSpace = THREE.SRGBColorSpace;
  const theaterBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(7.9, 0.96),
    new THREE.MeshBasicMaterial({ map: tLabelTex, transparent: true })
  );
  theaterBanner.position.set(0, screenH * 0.5 + 1.0, 0.02);
  screenHolder.add(theaterBanner);

  // Soft cyan/indigo cinema ambient light illuminating the seated team
  const screenGlowLight = new THREE.PointLight('#8ab8ff', 28, 22, 1.4);
  screenGlowLight.position.set(0, 4.2, -33.8);
  theaterGroup.add(screenGlowLight);

  // Sleek Modern Lounge Chairs + 7 Animated Seated Technofocus Team Members Watching the Video!
  const seatedMembers = [];
  const seatedHitMeshes = [];
  const reactionSprites = [];
  const reactionEmojis = ['🎉', '👏', '🔥', '🚀', '❤️', '✨'];
  const reactionTexCache = reactionEmojis.map((emoji) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.font = '88px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });

  function spawnReactionBurst(origin, count = 1) {
    for (let k = 0; k < count; k++) {
      const tex = reactionTexCache[Math.floor(Math.random() * reactionTexCache.length)];
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 1,
          depthWrite: false,
        })
      );
      spr.position.set(
        origin.x + (Math.random() - 0.5) * 0.7,
        origin.y + 1.85 + Math.random() * 0.3,
        origin.z + (Math.random() - 0.5) * 0.5
      );
      const baseScale = 0.65 + Math.random() * 0.35;
      spr.scale.set(baseScale, baseScale, 1);
      theaterGroup.add(spr);
      reactionSprites.push({
        spr,
        life: 0,
        maxLife: 2.1 + Math.random() * 0.8,
        speedY: 1.45 + Math.random() * 0.75,
        swayPhase: Math.random() * Math.PI * 2,
        baseX: spr.position.x,
        baseScale,
      });
    }
  }

  let autoReactionTimer = 1.4;
  let globalCheerTimer = 0;

  const createLoungeChairAndMember = ({ x, floorY, z, rotY, name, role, outfitHex, skinHex, style, quote }) => {
    const unit = new THREE.Group();
    unit.position.set(x, floorY, z);
    unit.rotation.y = rotY;

    // Modern dark-slate fluent lounge chair
    const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.09, 16), platinumMat);
    chairBase.position.y = 0.045;
    unit.add(chairBase);
    const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.36, 10), slateMetalMat);
    chairStem.position.y = 0.25;
    unit.add(chairStem);
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.8), slateMetalMat);
    seatCushion.position.set(0, 0.46, 0);
    unit.add(seatCushion);
    const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.14), slateMetalMat);
    backRest.position.set(0, 0.84, -0.34);
    backRest.rotation.x = -0.14;
    unit.add(backRest);
    const chairTrim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.16), cyanStripMat);
    chairTrim.position.set(0, 1.2, -0.39);
    unit.add(chairTrim);

    [-0.42, 0.42].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.62), slateMetalMat);
      arm.position.set(ax, 0.62, -0.04);
      unit.add(arm);
    });

    const person = new THREE.Group();
    const oMat = new THREE.MeshStandardMaterial({ color: outfitHex, roughness: 0.38, metalness: 0.18 });
    const sMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.5, metalness: 0.06 });
    const hMat = new THREE.MeshStandardMaterial({ color: '#1b1d2b', roughness: 0.55 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#1d2236', roughness: 0.45 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.56, 16), oMat);
    torso.scale.set(1.05, 1, 0.78);
    torso.position.set(0, 0.82, -0.08);
    torso.rotation.x = -0.08;
    person.add(torso);

    // Sculpted Left & Right Animated Arms (so teammates clap, wave & cheer!)
    const mkArm = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.25, 1.04, -0.06);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.4, 8), oMat);
      upper.position.set(0, -0.18, 0.08);
      upper.rotation.x = -0.42;
      pivot.add(upper);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), sMat);
      hand.position.set(0, -0.34, 0.18);
      pivot.add(hand);
      person.add(pivot);
      return pivot;
    };
    const leftArm = mkArm(-1);
    const rightArm = mkArm(1);

    [-0.11, 0.11].forEach((lx) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.07, 0.44, 10), style === 'female' ? oMat : legMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(lx, 0.56, 0.14);
      person.add(thigh);

      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.056, 0.46, 10), legMat);
      shin.position.set(lx, 0.32, 0.34);
      person.add(shin);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.18), hMat);
      shoe.position.set(lx, 0.07, 0.4);
      person.add(shoe);
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 16), sMat);
    head.position.set(0, 1.28, -0.1);
    head.rotation.x = -0.14;
    person.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hMat
    );
    hair.position.set(0, 1.33, -0.12);
    person.add(hair);
    if (style === 'female') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), hMat);
      bun.name = 'bun';
      bun.position.set(0, 1.36, -0.29);
      person.add(bun);
    }

    const plate = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createNameplateTexture(name, role),
        transparent: true,
        depthTest: false,
      })
    );
    plate.position.set(0, 1.72, -0.1);
    plate.scale.set(1.72, 0.43, 1);
    unit.add(plate);

    // Click hitbox so clicking any seated colleague makes them cheer & react!
    const seatIdx = seatedMembers.length;
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.85, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(0, 0.95, 0);
    hit.userData.seatIndex = seatIdx;
    unit.add(hit);
    seatedHitMeshes.push(hit);

    unit.add(person);
    theaterGroup.add(unit);
    seatedMembers.push({
      name,
      role,
      quote,
      unit,
      plate,
      skinMat: sMat,
      bun: person.getObjectByName('bun'),
      head,
      person,
      leftArm,
      rightArm,
      phase: seatIdx * 1.15,
      cheerTimer: 0,
      autoMode: seatIdx % 3, // 0=clap, 1=wave/cheer, 2=bop
    });
  };

  // Row 1 (front row closer to screen at z = -29.8, facing screen at z = -38.4 -> rotY = Math.PI)
  [
    { x: -3.8, z: -29.8, rotY: Math.PI + 0.18, name: 'Rohan', role: 'Engineering', outfitHex: '#5b5fc7', skinHex: '#c99368', style: 'male', quote: 'This 2027 Premiere looks incredible!!' },
    { x: 0.0, z: -30.2, rotY: Math.PI, name: 'Meera', role: 'Design', outfitHex: '#147a94', skinHex: '#e8c29e', style: 'female', quote: 'Love the visuals and energy! Go Technofocus!' },
    { x: 3.8, z: -29.8, rotY: Math.PI - 0.18, name: 'Vikram', role: 'Azure Cloud', outfitHex: '#272c40', skinHex: '#9c6842', style: 'male', quote: 'Big year ahead for Azure & AI in 2027!' },
  ].forEach((m) => createLoungeChairAndMember({ ...m, floorY: -0.3 }));

  // Row 2 (raised amphitheater riser at z = -26.4!)
  [
    { x: -4.9, z: -26.2, rotY: Math.PI + 0.22, name: 'Neha', role: 'Copilot & AI', outfitHex: '#6f42b8', skinHex: '#f6dfcb', style: 'female', quote: 'Huge applause to everyone who built 2026!' },
    { x: -1.7, z: -26.5, rotY: Math.PI + 0.06, name: 'Arjun', role: 'M365', outfitHex: '#182b57', skinHex: '#c99368', style: 'male', quote: 'Happy New Year 2027 Team Technofocus!' },
    { x: 1.7, z: -26.5, rotY: Math.PI - 0.06, name: 'Kavya', role: 'Power BI', outfitHex: '#5b5fc7', skinHex: '#e8c29e', style: 'female', quote: 'Best company celebration ever!' },
    { x: 4.9, z: -26.2, rotY: Math.PI - 0.22, name: 'Dev', role: 'SharePoint', outfitHex: '#147a94', skinHex: '#9c6842', style: 'male', quote: 'Raising a cheer for our whole team!' },
  ].forEach((m) => createLoungeChairAndMember({ ...m, floorY: 0.12 }));

  function triggerTheaterCheer() {
    globalCheerTimer = 3.2;
    seatedMembers.forEach((sm) => {
      if (!sm.unit.visible) return;
      sm.cheerTimer = 2.6 + Math.random() * 0.9;
      spawnReactionBurst(sm.unit.position, 2);
    });
    launchFirework(new THREE.Vector3(-5.2, 8.8, -37.2));
    launchFirework(new THREE.Vector3(5.2, 9.2, -37.2));
    onCelebrate?.();
  }

  // Sweeping Indigo/Cyan Volumetric Sky Beams
  const skyBeams = [];
  const beamA = createVolumetricBeamMaterial('#5b5fc7', 0.14);
  const beamB = createVolumetricBeamMaterial('#4cc2ff', 0.12);
  [-7.2, -3.6, 0, 3.6, 7.2].forEach((bx, idx) => {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 18, 1, true), idx % 2 === 0 ? beamA : beamB);
    beam.position.set(bx, 10.6, -4.8);
    beam.rotation.x = -0.14;
    beam.rotation.z = Math.PI + (idx - 2) * 0.16;
    scene.add(beam);
    skyBeams.push({ mesh: beam, baseRotZ: beam.rotation.z, phase: idx * 1.15 });
  });

  // Dual Orbiting Holographic Rings around 2027
  const orbitRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(6.25, 0.032, 8, 128),
    new THREE.MeshBasicMaterial({ color: '#75e0ff', transparent: true, opacity: 0.62 })
  );
  orbitRing1.position.y = 2.3;
  orbitRing1.rotation.set(Math.PI * 0.42, 0.2, 0.15);
  monumentGroup.add(orbitRing1);

  const orbitRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.022, 8, 128),
    new THREE.MeshBasicMaterial({ color: '#8f96ff', transparent: true, opacity: 0.52 })
  );
  orbitRing2.position.y = 2.3;
  orbitRing2.rotation.set(Math.PI * 0.58, -0.35, -0.2);
  monumentGroup.add(orbitRing2);

  // 4 Cyan/Silver Sparkler Fountains flanking plinth
  const fOrigins = [
    new THREE.Vector3(-4.8, 0.35, 0.8),
    new THREE.Vector3(4.8, 0.35, 0.8),
    new THREE.Vector3(-4.8, 0.35, -0.8),
    new THREE.Vector3(4.8, 0.35, -0.8),
  ];
  const fCount = 110;
  const fPos = new Float32Array(fCount * 3);
  const fVel = [];
  const fAge = new Float32Array(fCount);
  const fMaxAge = new Float32Array(fCount);
  const resetSpark = (i, rnd = false) => {
    const o = fOrigins[i % fOrigins.length];
    fPos[i * 3] = o.x + (Math.random() - 0.5) * 0.12;
    fPos[i * 3 + 1] = o.y;
    fPos[i * 3 + 2] = o.z + (Math.random() - 0.5) * 0.12;
    fVel[i] = new THREE.Vector3((Math.random() - 0.5) * 1.15, 2.6 + Math.random() * 2.1, (Math.random() - 0.5) * 1.15);
    fMaxAge[i] = 0.75 + Math.random() * 0.55;
    fAge[i] = rnd ? Math.random() * fMaxAge[i] : 0;
  };
  for (let i = 0; i < fCount; i++) resetSpark(i, true);
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  scene.add(
    new THREE.Points(
      fGeo,
      new THREE.PointsMaterial({
        size: 0.24,
        map: glowTex,
        color: '#a8efff',
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );

  // Floating Crystalline Light Orbs (replacing paper lanterns!)
  const orbNodes = [];
  const orbGeo = new THREE.IcosahedronGeometry(0.24, 1);
  const orbCyanMat = new THREE.MeshStandardMaterial({ color: '#9eeeff', emissive: '#4cc2ff', emissiveIntensity: 1.5, transparent: true, opacity: 0.86 });
  const orbVioletMat = new THREE.MeshStandardMaterial({ color: '#c4c7ff', emissive: '#5b5fc7', emissiveIntensity: 1.5, transparent: true, opacity: 0.86 });
  const orbsGroup = new THREE.Group();
  scene.add(orbsGroup);

  function spawnOrb({ isWish = false, origin = null } = {}) {
    const isCyan = Math.random() > 0.45;
    const mesh = new THREE.Mesh(orbGeo, isCyan ? orbCyanMat : orbVioletMat);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: isCyan ? '#75e0ff' : '#8f96ff',
        transparent: true,
        opacity: isWish ? 0.88 : 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(isWish ? 2.2 : 1.3, isWish ? 2.2 : 1.3, 1);
    mesh.add(halo);
    if (isWish) {
      mesh.position.set(origin ? origin.x : avatar.group.position.x, (origin ? origin.y : avatar.group.position.y) + 2.4, origin ? origin.z : avatar.group.position.z);
      mesh.scale.setScalar(1.25);
    } else {
      const r = 8.5 + Math.random() * 28;
      const a = Math.random() * Math.PI * 2;
      mesh.position.set(Math.cos(a) * r, 2.0 + Math.random() * 25, Math.sin(a) * r);
      mesh.scale.setScalar(0.5 + Math.random() * 0.6);
    }
    orbsGroup.add(mesh);
    orbNodes.push({
      mesh,
      halo,
      speedY: isWish ? 1.55 : 0.28 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      baseX: mesh.position.x,
      baseZ: mesh.position.z,
      isWish,
    });
  }
  for (let i = 0; i < 58; i++) spawnOrb();

  // Controllable Employee Avatar
  const avatar = createAvatar(avatarName, glowTex, avatarPrefs);
  avatar.group.position.set(0, getFloorHeight(0, 11.4), 11.4);
  avatar.group.rotation.y = Math.PI;
  scene.add(avatar.group);

  // Double-sided Glass Kudos & Leadership Wall
  const kudosGroup = new THREE.Group();
  scene.add(kudosGroup);
  const kudosNodes = [];
  const kudosHitMeshes = [];
  let activeKudosId = null;
  let lastNearbyId = null;
  let dismissedId = null;

  const plaqueAngles = [1.12, 1.98, 2.55, 0.52, -0.12, 3.22, -0.68, -2.46, -1.15, -1.98, 1.48, -1.57];
  const plaqueGeo = new THREE.PlaneGeometry(2.35, 1.65);
  const frameGeo = new THREE.BoxGeometry(2.42, 1.72, 0.05);
  const stemGeo = new THREE.CylinderGeometry(0.036, 0.056, 1.45, 10);
  const baseGeo = new THREE.CylinderGeometry(0.36, 0.44, 0.1, 16);

  function clearKudos() {
    kudosNodes.forEach((n) => {
      kudosGroup.remove(n.group);
      n.frontMat.map?.dispose();
      n.frontMat.dispose();
      n.frameMat.dispose();
    });
    kudosNodes.length = 0;
    kudosHitMeshes.length = 0;
  }

  function setKudosItems(items = [], { focusId = null } = {}) {
    clearKudos();
    items.forEach((item, idx) => {
      const a = plaqueAngles[idx % plaqueAngles.length];
      const r = idx === 0 ? 8.9 : idx >= 10 ? 12.2 : 9.45 + (idx % 2) * 0.55;
      const wx = Math.cos(a) * r;
      const wz = Math.sin(a) * r;
      const fy = getFloorHeight(wx, wz);

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(wx, fy, wz);
      nodeGroup.lookAt(0, fy, 4.5);

      const stem = new THREE.Mesh(stemGeo, slateMetalMat);
      stem.position.y = 0.72;
      nodeGroup.add(stem);
      const base = new THREE.Mesh(baseGeo, platinumMat);
      base.position.y = 0.05;
      nodeGroup.add(base);

      const holder = new THREE.Group();
      holder.position.y = 1.94;
      nodeGroup.add(holder);

      const frameMat = new THREE.MeshStandardMaterial({
        color: item.isFeatured ? '#75e0ff' : item.isUserWish ? '#62e6b1' : '#5b5fc7',
        metalness: 0.7,
        roughness: 0.25,
        emissive: item.isFeatured ? '#1b4f85' : item.isUserWish ? '#114d3d' : '#242766',
        emissiveIntensity: 0.55,
      });
      const backFrame = new THREE.Mesh(frameGeo, frameMat);
      backFrame.position.z = -0.032;
      holder.add(backFrame);

      const frontMat = new THREE.MeshBasicMaterial({
        map: createKudosPlaqueTexture(item),
        transparent: true,
        side: THREE.FrontSide,
      });

      const front = new THREE.Mesh(plaqueGeo, frontMat);
      front.userData.kudosId = item.id;
      holder.add(front);
      kudosHitMeshes.push(front);

      const reverse = new THREE.Mesh(plaqueGeo, frontMat);
      reverse.position.z = -0.064;
      reverse.rotation.y = Math.PI;
      reverse.userData.kudosId = item.id;
      holder.add(reverse);
      kudosHitMeshes.push(reverse);

      kudosGroup.add(nodeGroup);
      kudosNodes.push({ item, group: nodeGroup, holder, frontMat, frameMat, phase: idx * 0.9 });
    });

    if (focusId) {
      const target = kudosNodes.find((n) => n.item.id === focusId);
      if (target) {
        activeKudosId = focusId;
        spawnOrb({ isWish: true, origin: target.group.position });
        launchFirework(new THREE.Vector3(target.group.position.x, 8.8, target.group.position.z - 2));
      }
    }
  }
  setKudosItems(kudosItems);

  // Multi-zone walkable bounds: Main Atrium + Skybridge + Screening Theater Deck!
  function clampAvatarPos(x, z, { allowTheater = true } = {}) {
    let nx = x;
    let nz = z;

    if (allowTheater && nz <= -17.0) {
      if (nz >= -22.2) {
        // Glass Skybridge corridor
        const bridgeHalfX = 2.75;
        if (Math.abs(nx) > bridgeHalfX) nx = Math.sign(nx) * bridgeHalfX;
      } else {
        // Screening Theater Circular Deck centered at (0, -31.0)
        const dz = nz - theaterCenterZ;
        const maxTR = 10.6;
        const tr = Math.hypot(nx, dz);
        if (tr > maxTR) {
          nx = (nx / tr) * maxTR;
          nz = theaterCenterZ + (dz / tr) * maxTR;
        }
        // Keep cleanly in front of the cinema LED screen
        if (nz < -36.8) nz = -36.8;
      }
      return { x: nx, z: nz };
    }

    // Main Atrium circular boundary (with open exit lane at -Z straight onto the skybridge!)
    const maxR = 18.6;
    const r = Math.hypot(nx, nz);
    const inBridgeLane = allowTheater && nz < -15.5 && Math.abs(nx) < 2.75;
    if (r > maxR && !inBridgeLane) {
      nx = (nx / r) * maxR;
      nz = (nz / r) * maxR;
    }

    // Keep smoothly outside the central 2027 monument plinth
    const bx = 5.1;
    const bz = 1.55;
    if (Math.abs(nx) < bx && Math.abs(nz) < bz) {
      if (bz - Math.abs(nz) < bx - Math.abs(nx)) nz = nz >= 0 ? bz : -bz;
      else nx = nx >= 0 ? bx : -bx;
    }
    return { x: nx, z: nz };
  }

  const colleagueConfigs = [
    {
      name: 'Priya Sharma',
      role: 'Engineering',
      prefs: { style: 'female', outfit: 'indigo', skin: 'warm', accessory: 'headset', photoDataUrl: '' },
      start: [-6.8, 6.2],
      msg: 'Happy 2027! Here is to reliable launches and great teamwork!',
    },
    {
      name: 'Marcus Lee',
      role: 'Design',
      prefs: { style: 'male', outfit: 'slate', skin: 'honey', accessory: 'halo', photoDataUrl: '' },
      start: [7.2, 5.4],
      msg: 'Wishing the whole team a bold, creative 2027!',
    },
    {
      name: 'Sora Takahashi',
      role: 'Product',
      prefs: { style: 'female', outfit: 'cyan', skin: 'porcelain', accessory: 'headset', photoDataUrl: '' },
      start: [-8.2, -3.4],
      msg: 'Check out the Leadership Message plaque near the stage!',
    },
    {
      name: 'Elena Morales',
      role: 'People & Ops',
      prefs: { style: 'female', outfit: 'violet', skin: 'warm', accessory: 'halo', photoDataUrl: '' },
      start: [8.4, -3.6],
      msg: 'Pin a kudos note on the wall to celebrate a teammate!',
    },
  ];

  const colHitMeshes = [];
  const colleagues = colleagueConfigs.map((cfg, idx) => {
    const a = createAvatar(cfg.name, glowTex, cfg.prefs, cfg.role);
    a.group.position.set(cfg.start[0], getFloorHeight(cfg.start[0], cfg.start[1]), cfg.start[1]);
    a.group.rotation.y = Math.atan2(-cfg.start[0], -cfg.start[1]);
    scene.add(a.group);
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 2.0, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.0;
    hit.userData.colIndex = idx;
    a.group.add(hit);
    colHitMeshes.push(hit);
    return {
      cfg,
      avatar: a,
      target: null,
      waitTimer: 0.7 + idx * 0.6,
      walkCycle: idx * 1.4,
      hopVelY: 0,
      hopOffset: 0,
      faceTarget: null,
      stuckTimer: 0,
      lastCheckPos: new THREE.Vector2(cfg.start[0], cfg.start[1]),
    };
  });

  // Replaces the sample colleagues with real Teams members. Real people get one neutral look and
  // no quote, so the app never guesses anyone's appearance or puts words in their mouth.
  let liveMembersApplied = false;
  const slotKeys = [];
  function setTeamMembers(members = []) {
    if (disposed) return;
    const total = colleagues.length + seatedMembers.length;
    for (let i = 0; i < total; i++) {
      const m = members[i];
      const col = colleagues[i];
      const seat = col ? null : seatedMembers[i - colleagues.length];
      (col ? col.avatar.group : seat.unit).visible = Boolean(m);
      if (!liveMembersApplied) {
        if (col) col.avatar.applyPrefs({ ...col.cfg.prefs, style: 'classic', accessory: 'headset' });
        else {
          seat.skinMat.color.set('#b9c4f5');
          if (seat.bun) seat.bun.visible = false;
        }
      }
      if (!m) continue;
      const key = `${m.id}|${m.name}|${m.status}`;
      if (slotKeys[i] === key) continue;
      slotKeys[i] = key;
      if (col) {
        col.cfg = { ...col.cfg, name: m.name, role: m.status, msg: '' };
        col.avatar.setName(m.name, m.status);
      } else {
        Object.assign(seat, { name: m.name, role: m.status, quote: '' });
        seat.plate.material.map.dispose();
        seat.plate.material.map = createNameplateTexture(m.name, m.status);
      }
    }
    liveMembersApplied = true;
  }

  function pickColleagueWaypoint(col) {
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 6.3 + Math.random() * 8.2;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;
      if (Math.hypot(tx, tz) < 16.5 && !(Math.abs(tx) < 5.9 && Math.abs(tz) < 2.45)) {
        col.target = new THREE.Vector2(tx, tz);
        col.faceTarget = new THREE.Vector2(0, 0);
        col.stuckTimer = 0;
        col.lastCheckPos.set(col.avatar.group.position.x, col.avatar.group.position.z);
        return;
      }
    }
    col.target = new THREE.Vector2(0, 8.2);
    col.stuckTimer = 0;
  }

  // Celebration Pulse Rings
  const pulseRings = [];
  function spawnPulse(pos) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.045, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#75e0ff', transparent: true, opacity: 0.95 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(pos.x, pos.y + 0.14, pos.z);
    scene.add(ring);
    pulseRings.push({ mesh: ring, life: 0, maxLife: 0.85 });
  }

  // Target Walk Beacon
  const targetBeacon = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.032, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#75e0ff', transparent: true, opacity: 0 })
  );
  targetBeacon.rotation.x = Math.PI / 2;
  scene.add(targetBeacon);
  let targetBeaconLife = 0;

  // Fireworks (Teams Cyan, Periwinkle, Violet, Platinum)
  const fireworks = [];
  const fwPalette = [
    new THREE.Color('#75e0ff'),
    new THREE.Color('#8f96ff'),
    new THREE.Color('#ff454f'),
    new THREE.Color('#f0f6ff'),
    new THREE.Color('#5b5fc7'),
  ];

  function launchFirework(origin) {
    const pos = origin
      ? origin.clone()
      : new THREE.Vector3((Math.random() - 0.5) * 28, 9.0 + Math.random() * 8.0, -11 - Math.random() * 14);
    const count = 92;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = [];
    const c1 = fwPalette[Math.floor(Math.random() * fwPalette.length)];
    const c2 = fwPalette[Math.floor(Math.random() * fwPalette.length)];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const speed = (i % 4 === 0 ? 0.58 : 1) * (3.8 + Math.random() * 4.0);
      velocities.push(new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * speed, Math.cos(phi) * speed, Math.sin(phi) * Math.sin(theta) * speed));
      const mix = c1.clone().lerp(c2, Math.random() * 0.45);
      colors[i * 3] = mix.r;
      colors[i * 3 + 1] = mix.g;
      colors[i * 3 + 2] = mix.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.48,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    fireworks.push({ points, geo, mat, velocities, life: 0, maxLife: 2.15 });
  }

  function launchFireworkShow(count = 4) {
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => {
        if (!disposed) launchFirework();
      }, i * 240);
    }
  }

  // Input Controls
  let cameraMode = 'orbit';
  let walkingEnabled = false;
  const keys = new Set();
  const joystick = { x: 0, y: 0 };
  let walkTarget = null;
  let hopVelY = 0;
  let hopOffset = 0;
  let walkCycle = 0;
  let camTransition = null;

  const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

  function celebrate() {
    if (hopOffset <= 0.02) hopVelY = 4.5;
    spawnPulse(avatar.group.position);
    spawnOrb({ isWish: true });
    onCelebrate?.();
    launchFirework(new THREE.Vector3(avatar.group.position.x + (Math.random() - 0.5) * 4, 9.0, avatar.group.position.z - 8));
  }

  const onKeyDown = (e) => {
    if (!walkingEnabled || isTyping(e.target)) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) celebrate();
  };
  const onKeyUp = (e) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const raycaster = new THREE.Raycaster();
  const down = { x: 0, y: 0, t: 0 };
  const onPointerDown = (e) => {
    down.x = e.clientX;
    down.y = e.clientY;
    down.t = performance.now();
  };
  const onPointerUp = (e) => {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 360) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);

    // Did user click any seated theater team member to make them cheer & react?
    if (seatedHitMeshes.length) {
      const hit = raycaster.intersectObjects(seatedHitMeshes, false);
      if (hit.length) {
        const sm = seatedMembers[hit[0].object.userData.seatIndex];
        if (sm?.unit.visible) {
          sm.cheerTimer = 2.8;
          spawnReactionBurst(sm.unit.position, 3);
          spawnPulse(sm.unit.position);
          onColleagueGreet?.(sm.name, sm.role, sm.quote);
          return;
        }
      }
    }

    // Did user click the giant 3D Cinema Screen to toggle Play/Pause?
    if (raycaster.intersectObject(screenMesh, false).length > 0) {
      if (!isVideoReleased) {
        onVideoLockedClick?.();
        return;
      }
      toggleVideoPlay();
      return;
    }

    // Did user click the hovering Technofocus logo sign for a signature TF VFX burst?
    if (raycaster.intersectObject(tfHitBox, false).length > 0) {
      launchFirework(new THREE.Vector3(-2.4, 5.4, -0.4));
      launchFirework(new THREE.Vector3(2.4, 5.4, -0.4));
      launchFirework(new THREE.Vector3(0, 8.6, -2.5));
      spawnPulse(new THREE.Vector3(0, 0.35, 0));
      onCelebrate?.();
      return;
    }

    if (kudosHitMeshes.length) {
      const hit = raycaster.intersectObjects(kudosHitMeshes, false);
      if (hit.length) {
        const found = kudosNodes.find((n) => n.item.id === hit[0].object.userData.kudosId);
        if (found) {
          activeKudosId = found.item.id;
          onSelectKudos?.(found.item);
          return;
        }
      }
    }

    if (colHitMeshes.length) {
      const hit = raycaster.intersectObjects(colHitMeshes, false);
      if (hit.length) {
        const col = colleagues[hit[0].object.userData.colIndex];
        if (col?.avatar.group.visible) {
          col.target = null;
          col.waitTimer = 3.6;
          col.faceTarget = new THREE.Vector2(avatar.group.position.x, avatar.group.position.z);
          if (col.hopOffset <= 0.02) col.hopVelY = 3.8;
          spawnPulse(col.avatar.group.position);
          onColleagueGreet?.(col.cfg.name, col.cfg.role, col.cfg.msg);
          return;
        }
      }
    }

    if (walkingEnabled && cameraMode === 'walk') {
      const hit = raycaster.intersectObjects(walkableFloors, false);
      if (hit.length) {
        const c = clampAvatarPos(hit[0].point.x, hit[0].point.z);
        walkTarget = new THREE.Vector2(c.x, c.z);
        targetBeacon.position.set(c.x, getFloorHeight(c.x, c.z) + 0.06, c.z);
        targetBeaconLife = 1.0;
        return;
      }
    }

    const pt = raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(22));
    pt.y = Math.max(4.8, Math.min(18, pt.y));
    launchFirework(pt);
    onFirework?.();
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  function setCameraMode(mode) {
    videoAudioAttemptId++;
    cameraMode = mode === 'orbit' ? 'orbit' : 'walk';
    if (cameraMode === 'walk') {
      controls.autoRotate = false;
      controls.minDistance = 4.6;
      controls.maxDistance = 17;
      const target = new THREE.Vector3(avatar.group.position.x, avatar.group.position.y + 1.65, avatar.group.position.z - 1.2);
      const back = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), avatar.group.rotation.y + Math.PI);
      camTransition = {
        start: performance.now(),
        duration: prefersReducedMotion ? 10 : 1200,
        fromPos: camera.position.clone(),
        toPos: target.clone().addScaledVector(back, 8.2).add(new THREE.Vector3(0, 2.55, 0)),
        fromTarget: controls.target.clone(),
        toTarget: target,
      };
    } else {
      controls.autoRotate = !prefersReducedMotion;
      controls.minDistance = 8.5;
      controls.maxDistance = 31;
      camTransition = {
        start: performance.now(),
        duration: prefersReducedMotion ? 10 : 1200,
        fromPos: camera.position.clone(),
        toPos: new THREE.Vector3(0, 5.6, 24.4),
        fromTarget: controls.target.clone(),
        toTarget: new THREE.Vector3(0, 2.2, 0),
      };
    }
  }

  function focusAvatarFront({ sideLayout = true } = {}) {
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), avatar.group.rotation.y);
    const camRight = new THREE.Vector3().crossVectors(fwd.clone().negate(), THREE.Object3D.DEFAULT_UP).normalize();
    const dist = sideLayout ? 5.65 : 5.2;
    const target = new THREE.Vector3(avatar.group.position.x, avatar.group.position.y + (sideLayout ? 1.12 : 0.65), avatar.group.position.z);
    if (sideLayout) {
      const halfW = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.aspect;
      target.addScaledVector(camRight, halfW * 0.66);
    }
    controls.autoRotate = false;
    camTransition = {
      start: performance.now(),
      duration: prefersReducedMotion ? 10 : 950,
      fromPos: camera.position.clone(),
      toPos: target.clone().addScaledVector(fwd, dist).add(new THREE.Vector3(0, 0.36, 0)),
      fromTarget: controls.target.clone(),
      toTarget: target,
    };
  }

  let videoAudioAttemptId = 0;

  function enterTheaterMode({ preferUnmuted = false, onAudioState } = {}) {
    cameraMode = 'theater';
    controls.autoRotate = false;
    controls.minDistance = 4.0;
    controls.maxDistance = 30;
    camTransition = {
      start: performance.now(),
      duration: prefersReducedMotion ? 10 : 1500,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(0, 4.45, -17.6),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(0, 3.1, -36.8),
    };
    const attemptId = ++videoAudioAttemptId;
    if (isVideoReleased) {
      videoEl.muted = !preferUnmuted;
      videoEl
        .play()
        .then(() => {
          if (disposed || cameraMode !== 'theater' || attemptId !== videoAudioAttemptId) return;
          onAudioState?.(videoEl.muted, false);
        })
        .catch(() => {
          if (disposed || cameraMode !== 'theater' || attemptId !== videoAudioAttemptId) return;
          if (!videoEl.muted) {
            videoEl.muted = true;
            videoEl.play().catch(() => {});
            onAudioState?.(true, true);
          }
        });
    }
  }

  function toggleVideoPlay() {
    if (!isVideoReleased) {
      onVideoLockedClick?.();
      return false;
    }
    if (videoEl.paused) {
      videoEl.play().catch(() => {});
    } else {
      videoEl.pause();
    }
    return !videoEl.paused;
  }

  function toggleVideoMute() {
    if (!isVideoReleased) {
      onVideoLockedClick?.();
      return true;
    }
    videoAudioAttemptId++;
    videoEl.muted = !videoEl.muted;
    return videoEl.muted;
  }

  function pauseVideoAudio() {
    videoAudioAttemptId++;
    videoEl.muted = true;
  }

  function playEntrance() {
    walkingEnabled = true;
    cameraMode = 'walk';
    controls.autoRotate = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 17;
    camTransition = {
      start: performance.now(),
      duration: prefersReducedMotion ? 10 : 1650,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(avatar.group.position.x, avatar.group.position.y + 3.8, avatar.group.position.z + 8.6),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(avatar.group.position.x, avatar.group.position.y + 1.85, avatar.group.position.z - 3.6),
    };
    launchFireworkShow(5);
  }

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  let disposed = false;
  let rafId = 0;
  let lastTime = performance.now();
  let fwTimer = 1.6;
  const fwdVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const moveVec = new THREE.Vector3();
  const prevPos = new THREE.Vector3();

  launchFirework(new THREE.Vector3(-8, 10.8, -13));
  launchFirework(new THREE.Vector3(8.5, 11.4, -14));

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const t = now * 0.001;

    if (camTransition) {
      const p = Math.min(1, (now - camTransition.start) / camTransition.duration);
      const ease = 1 - Math.pow(1 - p, 3);
      camera.position.lerpVectors(camTransition.fromPos, camTransition.toPos, ease);
      controls.target.lerpVectors(camTransition.fromTarget, camTransition.toTarget, ease);
      if (p >= 1) camTransition = null;
    }

    let speedNorm = 0;
    if (walkingEnabled) {
      let ix = joystick.x;
      let iy = joystick.y;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1;

      prevPos.copy(avatar.group.position);
      moveVec.set(0, 0, 0);

      if (Math.hypot(ix, iy) > 0.08) {
        walkTarget = null;
        camera.getWorldDirection(fwdVec);
        fwdVec.y = 0;
        if (fwdVec.lengthSq() < 0.0001) fwdVec.set(0, 0, -1);
        fwdVec.normalize();
        rightVec.crossVectors(fwdVec, THREE.Object3D.DEFAULT_UP).normalize();
        moveVec.addScaledVector(rightVec, ix).addScaledVector(fwdVec, iy);
        const mag = Math.min(1, moveVec.length());
        moveVec.normalize().multiplyScalar((keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.8 : 4.4) * mag * dt);
        speedNorm = mag;
      } else if (walkTarget) {
        const dx = walkTarget.x - avatar.group.position.x;
        const dz = walkTarget.y - avatar.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.22) walkTarget = null;
        else {
          const sp = Math.min(4.4, d * 4.5);
          moveVec.set((dx / d) * sp * dt, 0, (dz / d) * sp * dt);
          speedNorm = Math.min(1, sp / 4.4);
        }
      }

      if (moveVec.lengthSq() > 0) {
        const next = clampAvatarPos(avatar.group.position.x + moveVec.x, avatar.group.position.z + moveVec.z);
        avatar.group.position.x = next.x;
        avatar.group.position.z = next.z;
        const targetA = Math.atan2(moveVec.x, moveVec.z);
        let diff = targetA - avatar.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        avatar.group.rotation.y += diff * Math.min(1, dt * 11);

        if (cameraMode === 'walk' && !camTransition) {
          const dx = avatar.group.position.x - prevPos.x;
          const dz = avatar.group.position.z - prevPos.z;
          camera.position.x += dx;
          camera.position.z += dz;
          controls.target.x += dx;
          controls.target.z += dz;
        }
      }

      const fy = getFloorHeight(avatar.group.position.x, avatar.group.position.z);
      if (hopVelY !== 0 || hopOffset > 0) {
        hopOffset += hopVelY * dt;
        hopVelY -= 13.5 * dt;
        if (hopOffset <= 0) {
          hopOffset = 0;
          hopVelY = 0;
        }
      }
      avatar.group.position.y += (fy + hopOffset - avatar.group.position.y) * Math.min(1, dt * 12);
      walkCycle += dt * (speedNorm > 0.05 ? 9.5 : 2.1);
      avatar.bodyGroup.position.y = speedNorm > 0.05 ? Math.abs(Math.sin(walkCycle)) * 0.08 : Math.sin(walkCycle) * 0.035;
      avatar.bodyGroup.rotation.x = speedNorm * 0.09;
      const h = avatar.getHalo();
      if (h) h.rotation.z = t * 1.4;

      let closest = null;
      let minD = 2.85;
      for (const n of kudosNodes) {
        const d = Math.hypot(avatar.group.position.x - n.group.position.x, avatar.group.position.z - n.group.position.z);
        if (d < minD) {
          minD = d;
          closest = n;
        }
      }
      if (closest) {
        if (closest.item.id !== lastNearbyId && closest.item.id !== dismissedId) {
          lastNearbyId = closest.item.id;
          activeKudosId = closest.item.id;
          onNearbyKudos?.(closest.item);
        }
      } else if (lastNearbyId !== null) {
        lastNearbyId = null;
        dismissedId = null;
        activeKudosId = null;
        onNearbyKudos?.(null);
      }
    }

    // Colleagues strolling with plinth avoidance & stuck recovery
    for (let i = 0; i < colleagues.length; i++) {
      const col = colleagues[i];
      const gp = col.avatar.group.position;
      let sn = 0;

      if (col.target) {
        let dx = col.target.x - gp.x;
        let dz = col.target.y - gp.z;
        const d = Math.hypot(dx, dz);
        const dp = Math.hypot(gp.x - avatar.group.position.x, gp.z - avatar.group.position.z);
        if (d < 0.42 || dp < 1.35) {
          col.target = null;
          col.waitTimer = 2.2 + Math.random() * 2.8;
          if (dp < 1.35) col.faceTarget = new THREE.Vector2(avatar.group.position.x, avatar.group.position.z);
        } else {
          dx /= d;
          dz /= d;
          const crossing = (gp.z > 1.2 && col.target.y < -1.2) || (gp.z < -1.2 && col.target.y > 1.2);
          if (Math.abs(gp.x) < 6.1 && Math.abs(gp.z) < 2.8 && (crossing || Math.abs(gp.z) < 1.9)) {
            const detourX = (gp.x >= 0 ? 6.5 : -6.5) - gp.x;
            const detourZ = -gp.z;
            const dl = Math.hypot(detourX, detourZ) || 1;
            dx = dx * 0.25 + (detourX / dl) * 0.95;
            dz = dz * 0.25 + (detourZ / dl) * 0.95;
          }
          for (let j = 0; j < colleagues.length; j++) {
            if (j === i || !colleagues[j].avatar.group.visible) continue;
            const op = colleagues[j].avatar.group.position;
            const sx = gp.x - op.x;
            const sz = gp.z - op.z;
            const sd = Math.hypot(sx, sz);
            if (sd > 0.001 && sd < 1.55) {
              dx += (sx / sd) * (1.55 - sd) * 0.9;
              dz += (sz / sd) * (1.55 - sd) * 0.9;
            }
          }
          const fl = Math.hypot(dx, dz) || 1;
          dx /= fl;
          dz /= fl;
          const next = clampAvatarPos(gp.x + dx * 1.7 * dt, gp.z + dz * 1.7 * dt, { allowTheater: false });
          gp.x = next.x;
          gp.z = next.z;
          sn = 1;

          const ang = Math.atan2(dx, dz);
          let diff = ang - col.avatar.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          col.avatar.group.rotation.y += diff * Math.min(1, dt * 6);

          col.stuckTimer += dt;
          if (col.stuckTimer >= 1.0) {
            if (Math.hypot(gp.x - col.lastCheckPos.x, gp.z - col.lastCheckPos.y) < 0.22) pickColleagueWaypoint(col);
            else {
              col.stuckTimer = 0;
              col.lastCheckPos.set(gp.x, gp.z);
            }
          }
        }
      } else {
        col.waitTimer -= dt;
        if (col.faceTarget) {
          const ang = Math.atan2(col.faceTarget.x - gp.x, col.faceTarget.y - gp.z);
          let diff = ang - col.avatar.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          col.avatar.group.rotation.y += diff * Math.min(1, dt * 4);
        }
        if (col.waitTimer <= 0) pickColleagueWaypoint(col);
      }

      if (col.hopVelY !== 0 || col.hopOffset > 0) {
        col.hopOffset += col.hopVelY * dt;
        col.hopVelY -= 12 * dt;
        if (col.hopOffset <= 0) {
          col.hopOffset = 0;
          col.hopVelY = 0;
        }
      }
      gp.y += (getFloorHeight(gp.x, gp.z) + col.hopOffset - gp.y) * Math.min(1, dt * 10);
      col.walkCycle += dt * (sn > 0.1 ? 6.8 : 2.0);
      col.avatar.bodyGroup.position.y = sn > 0.1 ? Math.abs(Math.sin(col.walkCycle)) * 0.065 : Math.sin(col.walkCycle) * 0.03;
      const gh = col.avatar.getHalo();
      if (gh) gh.rotation.z = t * 1.15 + i;
    }

    // Always run hero celebration animations (mirror wall, TF logo VFX, spotlights & beat pulse)
    // synced to a lively 120 BPM celebration groove (2 beats/sec)!
    const beatPulse = Math.pow(Math.abs(Math.sin(t * Math.PI * 2.0)), 4); // crisp 120 BPM thump!

    skyBeams.forEach((b) => {
      b.mesh.rotation.z = b.baseRotZ + Math.sin(t * 0.68 + b.phase) * 0.2;
    });
    textMesh.position.y = 0.42 + Math.sin(t * 1.1) * 0.08 + beatPulse * 0.025;
    // Gentle luxury breathing shimmer on the sculpted 24K gold bevels
    textSideMat.emissiveIntensity = 0.28 + beatPulse * 0.18 + Math.sin(t * 1.6) * 0.08;
    monumentBackGlow.material.opacity = 0.14 + beatPulse * 0.08;

    logoSignGroup.position.y = 4.95 + Math.sin(t * 1.35 + 0.6) * 0.14;
    orbitRing1.rotation.z = t * 0.28;
    orbitRing2.rotation.z = -t * 0.34;
    stars.rotation.y = t * 0.012;

    // 1. Animate Microsoft Products Mirror Wall (bright sweeping waves + equalizer bars + levitation!)
    for (let i = 0; i < mirrorShimmers.length; i++) {
      mirrorShimmers[i].uniforms.uTime.value = t * 1.4;
    }
    for (let i = 0; i < mirrorPanels.length; i++) {
      const mp = mirrorPanels[i];
      const bob = Math.sin(t * 2.2 + mp.phase * 2.4) * 0.18;
      mp.frontFace.position.y = bob;
      mp.backFace.position.y = bob;
      mp.shimFront.position.y = bob;

      const eqScale = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 6.283 + i * 0.75));
      mp.topEq.scale.x = eqScale;
      mp.botEq.scale.x = eqScale;
      mp.reflMat.opacity = 0.26 + eqScale * 0.34;
    }

    // 2. Animate Technofocus (TF) Logo VFX (racing orbs + bold halo rings + shimmer + vortex + beam!)
    tfShimmerMat.uniforms.uTime.value = t * 1.65;
    ranjanaPlaque.g.position.y = 5.05 + Math.sin(t * 1.25 + 0.4) * 0.1;
    akashPlaque.g.position.y = 5.05 + Math.sin(t * 1.25 + 2.0) * 0.1;
    ranjanaPlaque.aura.material.opacity = 0.28 + beatPulse * 0.18;
    akashPlaque.aura.material.opacity = 0.28 + beatPulse * 0.18;

    // Lively animated seated audience: clapping, cheering, waving, nodding & floating live reactions!
    if (globalCheerTimer > 0) globalCheerTimer = Math.max(0, globalCheerTimer - dt);
    autoReactionTimer -= dt;
    if (autoReactionTimer <= 0 && seatedMembers.length > 0) {
      const randMember = seatedMembers[Math.floor(Math.random() * seatedMembers.length)];
      if (randMember.unit.visible) spawnReactionBurst(randMember.unit.position, 1);
      autoReactionTimer = cameraMode === 'theater' ? 0.95 + Math.random() * 0.9 : 2.2 + Math.random() * 1.4;
    }

    for (let i = 0; i < seatedMembers.length; i++) {
      const sm = seatedMembers[i];
      if (sm.cheerTimer > 0) sm.cheerTimer = Math.max(0, sm.cheerTimer - dt);
      const cheering = sm.cheerTimer > 0 || globalCheerTimer > 0;

      if (cheering) {
        // Excited cheer: both arms high waving + rhythmic bounce!
        const wave = Math.sin(t * 14 + sm.phase);
        sm.leftArm.rotation.x = -2.45 + wave * 0.35;
        sm.leftArm.rotation.z = -0.35 + wave * 0.25;
        sm.rightArm.rotation.x = -2.45 - wave * 0.35;
        sm.rightArm.rotation.z = 0.35 - wave * 0.25;
        sm.person.position.y = Math.abs(Math.sin(t * 10 + sm.phase)) * 0.14;
        sm.head.rotation.x = -0.22 + Math.sin(t * 9 + sm.phase) * 0.08;
      } else if (sm.autoMode === 0) {
        // Rhythmic applause clapping!
        const clap = Math.abs(Math.sin(t * 8.5 + sm.phase));
        sm.leftArm.rotation.x = -1.05;
        sm.leftArm.rotation.z = -0.45 + clap * 0.42;
        sm.rightArm.rotation.x = -1.05;
        sm.rightArm.rotation.z = 0.45 - clap * 0.42;
        sm.person.position.y = Math.sin(t * 6.283 + sm.phase) * 0.035;
        sm.head.rotation.x = -0.14 + Math.sin(t * 4.2 + sm.phase) * 0.06;
      } else if (sm.autoMode === 1) {
        // Enthusiastic one-hand wave!
        const wave = Math.sin(t * 7.5 + sm.phase);
        sm.leftArm.rotation.x = -0.25;
        sm.leftArm.rotation.z = -0.05;
        sm.rightArm.rotation.x = -2.2;
        sm.rightArm.rotation.z = 0.35 + wave * 0.38;
        sm.person.position.y = Math.abs(Math.sin(t * 3.14 + sm.phase)) * 0.055;
        sm.head.rotation.x = -0.15 + Math.sin(t * 3.2 + sm.phase) * 0.065;
      } else {
        // Energetic beat-bopping & leaning forward engaged with the video!
        sm.leftArm.rotation.x = -0.35 + Math.sin(t * 6.28 + sm.phase) * 0.14;
        sm.leftArm.rotation.z = -0.08;
        sm.rightArm.rotation.x = -0.35 + Math.sin(t * 6.28 + sm.phase + 1.0) * 0.14;
        sm.rightArm.rotation.z = 0.08;
        sm.person.position.y = beatPulse * 0.075;
        sm.head.rotation.x = -0.14 + beatPulse * 0.11;
      }
      sm.head.rotation.y = Math.sin(t * 1.15 + sm.phase * 1.5) * 0.14;
    }

    // Update floating live emoji reactions above the theater audience
    for (let i = reactionSprites.length - 1; i >= 0; i--) {
      const r = reactionSprites[i];
      r.life += dt;
      const p = r.life / r.maxLife;
      r.spr.position.y += r.speedY * dt;
      r.spr.position.x = r.baseX + Math.sin(t * 3.2 + r.swayPhase) * 0.28;
      const sc = r.baseScale * (p < 0.2 ? 0.6 + p * 2.2 : 1.04 - (p - 0.2) * 0.35);
      r.spr.scale.set(sc, sc, 1);
      r.spr.material.opacity = Math.max(0, 1 - Math.pow(p, 1.8));
      if (r.life >= r.maxLife) {
        theaterGroup.remove(r.spr);
        r.spr.material.dispose();
        reactionSprites.splice(i, 1);
      }
    }

    // Live 3D Countdown Poster tick & automatic midnight Jan 1 2027 video unlock!
    if (!isVideoReleased) {
      if (Date.now() >= releaseAtMs) {
        unlockPremiereVideo();
      } else {
        const curSec = Math.floor(Date.now() / 1000);
        if (curSec !== lastPosterSec) {
          lastPosterSec = curSec;
          drawPremierePoster();
        }
      }
    }

    // Subtle cinema screen illumination pulse across the theater
    screenGlowLight.intensity = 26 + beatPulse * 12;
    tfRedAura.material.opacity = 0.5 + beatPulse * 0.42;
    tfRedAura.scale.set(3.2 + beatPulse * 0.85, 2.2 + beatPulse * 0.55, 1);
    tfCyanAura.material.opacity = 0.34 + beatPulse * 0.26;
    tfRingRed.rotation.z = t * 1.45;
    tfRingRed.rotation.x = Math.PI * 0.44 + Math.sin(t * 0.9) * 0.16;
    tfRingCyan.rotation.z = -t * 1.15;
    tfRingCyan.rotation.y = -0.18 + Math.cos(t * 0.85) * 0.16;

    // Chase 2 glowing orbs smoothly around the rectangular Technofocus sign border
    const placeOnSignBorder = (mesh, progress) => {
      const p = ((progress % 1) + 1) % 1;
      const hw = 2.6;
      const hh = 0.62;
      if (p < 0.35) {
        mesh.position.set(-hw + (p / 0.35) * hw * 2, hh, 0.1);
      } else if (p < 0.5) {
        mesh.position.set(hw, hh - ((p - 0.35) / 0.15) * hh * 2, 0.1);
      } else if (p < 0.85) {
        mesh.position.set(hw - ((p - 0.5) / 0.35) * hw * 2, -hh, 0.1);
      } else {
        mesh.position.set(-hw, -hh + ((p - 0.85) / 0.15) * hh * 2, 0.1);
      }
    };
    placeOnSignBorder(runnerRed, t * 0.42);
    placeOnSignBorder(runnerCyan, t * 0.42 + 0.5);

    const spArr = tfSparkGeo.attributes.position.array;
    for (let i = 0; i < tfSparkCount; i++) {
      const m = tfSparkMeta[i];
      const ang = m.angle + t * m.speed;
      const pulse = 1 + beatPulse * 0.12;
      spArr[i * 3] = Math.cos(ang) * m.radiusX * pulse;
      spArr[i * 3 + 1] = Math.sin(ang) * m.radiusY * pulse + Math.sin(t * 2.4 + m.phase) * 0.18;
      spArr[i * 3 + 2] = Math.sin(ang) * 0.55 + m.zOffset;
    }
    tfSparkGeo.attributes.position.needsUpdate = true;

    const fArr = fGeo.attributes.position.array;
    for (let i = 0; i < fCount; i++) {
      fAge[i] += dt;
      if (fAge[i] >= fMaxAge[i]) resetSpark(i, false);
      else {
        fVel[i].y -= 4.2 * dt;
        fArr[i * 3] += fVel[i].x * dt;
        fArr[i * 3 + 1] += fVel[i].y * dt;
        fArr[i * 3 + 2] += fVel[i].z * dt;
      }
    }
    fGeo.attributes.position.needsUpdate = true;

    for (const n of kudosNodes) {
      const active = n.item.id === activeKudosId;
      n.holder.position.y = 1.94 + Math.sin(t * 1.35 + n.phase) * 0.07;
      n.frameMat.emissiveIntensity = active ? 1.1 : 0.45;
      const sc = active ? 1.08 : 1.0;
      n.holder.scale.lerp(new THREE.Vector3(sc, sc, sc), Math.min(1, dt * 8));
    }

    if (targetBeaconLife > 0) {
      targetBeaconLife = Math.max(0, targetBeaconLife - dt * 1.35);
      targetBeacon.scale.set(0.7 + (1 - targetBeaconLife) * 1.1, 0.7 + (1 - targetBeaconLife) * 1.1, 1);
      targetBeacon.material.opacity = targetBeaconLife * 0.85;
    }

    for (let i = pulseRings.length - 1; i >= 0; i--) {
      const pr = pulseRings[i];
      pr.life += dt;
      const p = pr.life / pr.maxLife;
      pr.mesh.scale.setScalar(1 + p * 6.5);
      pr.mesh.material.opacity = Math.max(0, 1 - p) * 0.9;
      if (pr.life >= pr.maxLife) {
        scene.remove(pr.mesh);
        pr.mesh.geometry.dispose();
        pr.mesh.material.dispose();
        pulseRings.splice(i, 1);
      }
    }

    for (let i = orbNodes.length - 1; i >= 0; i--) {
      const o = orbNodes[i];
      o.mesh.position.y += o.speedY * dt;
      o.mesh.position.x = o.baseX + Math.sin(t * 0.5 + o.phase) * 0.25;
      o.mesh.rotation.y += dt * 0.6;
      if (o.isWish && o.mesh.position.y > 38) {
        orbsGroup.remove(o.mesh);
        o.halo.material.dispose();
        orbNodes.splice(i, 1);
      } else if (!o.isWish && o.mesh.position.y > 30) {
        o.mesh.position.y = 1.6 + Math.random() * 2.5;
      }
    }

    if (!prefersReducedMotion) {
      fwTimer -= dt;
      if (fwTimer <= 0) {
        launchFirework();
        fwTimer = 2.5 + Math.random() * 2.5;
      }
    }

    for (let i = fireworks.length - 1; i >= 0; i--) {
      const fw = fireworks[i];
      fw.life += dt;
      const p = fw.life / fw.maxLife;
      const arr = fw.geo.attributes.position.array;
      for (let j = 0; j < fw.velocities.length; j++) {
        const v = fw.velocities[j];
        v.multiplyScalar(Math.pow(0.28, dt));
        v.y -= 1.85 * dt;
        arr[j * 3] += v.x * dt;
        arr[j * 3 + 1] += v.y * dt;
        arr[j * 3 + 2] += v.z * dt;
      }
      fw.geo.attributes.position.needsUpdate = true;
      fw.mat.opacity = Math.max(0, 1 - Math.pow(p, 1.5));
      if (fw.life >= fw.maxLife) {
        scene.remove(fw.points);
        fw.geo.dispose();
        fw.mat.dispose();
        fireworks.splice(i, 1);
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    playEntrance,
    setCameraMode,
    setJoystickVector(x, y) {
      joystick.x = Math.max(-1, Math.min(1, x));
      joystick.y = Math.max(-1, Math.min(1, y));
    },
    memberSlots: colleagues.length + seatedMembers.length,
    setTeamMembers,
    setAvatarName: (name) => avatar.setName(name),
    setAvatarPrefs: (prefs) => avatar.applyPrefs(prefs),
    focusAvatarFront,
    setKudosItems,
    clearActiveKudos() {
      dismissedId = lastNearbyId;
      activeKudosId = null;
    },
    launchFireworkShow,
    celebrate,
    enterTheaterMode,
    triggerTheaterCheer,
    toggleVideoPlay,
    toggleVideoMute,
    pauseVideoAudio,
    getVideoState: () => ({ playing: isVideoReleased && !videoEl.paused, muted: videoEl.muted, released: isVideoReleased }),
    captureSnapshotDataUrl() {
      // Force a synchronous crisp frame render before exporting PNG!
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      clearKudos();
      mirrorPanels.forEach((mp) => {
        mp.tex.dispose();
        mp.reflMat.dispose();
      });
      mirrorShimmers.forEach((sm) => sm.dispose());
      tfShimmerMat.dispose();
      tfLogoTex.dispose();
      ranjanaPlaque.tex.dispose();
      akashPlaque.tex.dispose();
      tLabelTex.dispose();
      arrowTex.dispose();
      reactionTexCache.forEach((tx) => tx.dispose());
      videoEl.pause();
      videoEl.src = '';
      videoTex.dispose();
      posterTex.dispose();
      tfSparkGeo.dispose();
      textFaceMat.dispose();
      textSideMat.dispose();
      monumentBackGlow.material.dispose();
      pStripMat.dispose();
      colleagues.forEach((c) => c.avatar.dispose());
      avatar.dispose();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      floorTextures.map.dispose();
      floorTextures.roughnessMap.dispose();
      windowTex.dispose();
      glowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    },
  };
}
