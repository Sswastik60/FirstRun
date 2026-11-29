import * as THREE from 'three';

const SF_FONT = '"SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWorkflowPanelCanvas(canvas, mod) {
  canvas.width = 1280;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1280, 760);

  // Deep obsidian backing
  const bg = ctx.createLinearGradient(0, 0, 1280, 760);
  bg.addColorStop(0, '#0a0c10');
  bg.addColorStop(0.55, '#12151e');
  bg.addColorStop(1, '#07080b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 760);

  // Subtle ambient glow per module palette
  const [c1, c2] = mod.palette;
  const rad1 = ctx.createRadialGradient(930, 260, 40, 930, 260, 620);
  rad1.addColorStop(0, `${c1}66`);
  rad1.addColorStop(0.45, `${c2}33`);
  rad1.addColorStop(1, 'transparent');
  ctx.fillStyle = rad1;
  ctx.fillRect(0, 0, 1280, 760);

  const rad2 = ctx.createRadialGradient(220, 620, 20, 220, 620, 440);
  rad2.addColorStop(0, `${c2}44`);
  rad2.addColorStop(1, 'transparent');
  ctx.fillStyle = rad2;
  ctx.fillRect(0, 0, 1280, 760);

  // Subtle luminous outer border on curved glass plate
  ctx.strokeStyle = `${c1}66`;
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 1276, 756);

  // Technical blueprint grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1280; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 760);
    ctx.stroke();
  }
  for (let y = 0; y <= 760; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y);
    ctx.stroke();
  }

  // Framing crosshair ticks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.5;
  for (const [cx, cy] of [
    [40, 40],
    [1240, 40],
    [40, 720],
    [1240, 720],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy);
    ctx.lineTo(cx + 10, cy);
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx, cy + 10);
    ctx.stroke();
  }

  // Stylized schematic preview UI window on right side
  ctx.save();
  roundRect(ctx, 560, 110, 630, 510, 14);
  ctx.fillStyle = 'rgba(13, 16, 23, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top chrome dots
  ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.arc(592, 142, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(612, 142, 5, 0, Math.PI * 2);
  ctx.arc(632, 142, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(560, 174);
  ctx.lineTo(1190, 174);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  // Module-specific schematic visual blocks
  if (mod.id === 'proxy') {
    roundRect(ctx, 594, 206, 560, 58, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.fillStyle = c1;
    ctx.font = `600 20px ${SF_FONT}`;
    ctx.fillText('GET https://target-site.com  →  STRIP CSP / XFO', 618, 242);

    for (let i = 0; i < 3; i++) {
      roundRect(ctx, 594, 294 + i * 96, 560, 74, 8);
      ctx.fillStyle = i === 1 ? 'rgba(199, 245, 93, 0.12)' : 'rgba(255, 255, 255, 0.035)';
      ctx.fill();
      ctx.strokeStyle = i === 1 ? c1 : 'rgba(255, 255, 255, 0.1)';
      ctx.stroke();
      ctx.fillStyle = '#e8edf5';
      ctx.font = `600 22px ${SF_FONT}`;
      ctx.fillText(['<base> Asset Rewrite', 'SSRF IP Guard Verified', 'Inject Bridge & Picker'][i], 624, 338 + i * 96);
    }
  } else if (mod.id === 'variants') {
    const names = ['CONTROL', 'VARIANT B', 'VARIANT C'];
    const heights = [220, 320, 270];
    names.forEach((n, idx) => {
      const bx = 594 + idx * 192;
      roundRect(ctx, bx, 210, 174, 370, 10);
      ctx.fillStyle = idx === 1 ? 'rgba(114, 233, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.strokeStyle = idx === 1 ? c1 : 'rgba(255, 255, 255, 0.12)';
      ctx.stroke();
      ctx.fillStyle = idx === 1 ? c1 : '#9ca7b8';
      ctx.font = `700 18px ${SF_FONT}`;
      ctx.fillText(n, bx + 20, 248);

      roundRect(ctx, bx + 20, 540 - heights[idx] * 0.65, 134, heights[idx] * 0.65, 6);
      ctx.fillStyle = idx === 1 ? c1 : 'rgba(255, 255, 255, 0.16)';
      ctx.fill();
    });
  } else if (mod.id === 'inspector') {
    roundRect(ctx, 594, 212, 340, 360, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fill();
    ctx.strokeStyle = c1;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, 620, 260, 288, 120, 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 26px ${SF_FONT}`;
    ctx.fillText('h1.hero-title', 642, 324);

    roundRect(ctx, 956, 212, 200, 360, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.fillStyle = c1;
    ctx.font = `600 18px ${SF_FONT}`;
    ctx.fillText('F12 STYLES', 976, 252);
    ctx.fillStyle = '#cbd4e2';
    ctx.fillText('scale: 1.12', 976, 304);
    ctx.fillText('bg: #c7f55d', 976, 344);
    ctx.fillText('gap: 24px', 976, 384);
  } else if (mod.id === 'flagsmith') {
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(875, 395, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = c1;
    ctx.beginPath();
    ctx.arc(875, 395, 105, -0.6, Math.PI * 1.15);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 32px ${SF_FONT}`;
    ctx.fillText('50 / 50', 810, 395);
    ctx.fillStyle = c2;
    ctx.font = `600 18px ${SF_FONT}`;
    ctx.fillText('FLAGSMITH IDENTITY SYNC', 748, 434);
  } else {
    // Bayesian curve
    ctx.strokeStyle = c1;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(594, 520);
    ctx.bezierCurveTo(720, 510, 770, 220, 880, 220);
    ctx.bezierCurveTo(990, 220, 1030, 505, 1150, 520);
    ctx.stroke();

    ctx.fillStyle = 'rgba(199, 245, 93, 0.16)';
    ctx.lineTo(594, 520);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 44px ${SF_FONT}`;
    ctx.fillText('+21.4% LIFT', 748, 435);
    ctx.fillStyle = c1;
    ctx.font = `600 20px ${SF_FONT}`;
    ctx.fillText('95% CREDIBLE INTERVAL', 748, 472);
  }
  ctx.restore();

  // Left typographic overlay (just like Alche curved showcase panels)
  ctx.fillStyle = c1;
  ctx.font = `600 20px ${SF_FONT}`;
  ctx.fillText(`${mod.date}   ·   ${mod.kicker}`, 68, 455);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 46px ${SF_FONT}`;
  const words = mod.title.split(' ');
  const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
  const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');
  ctx.fillText(line1, 68, 522);
  ctx.fillText(line2, 68, 578);

  // Pills along bottom left
  let px = 68;
  ctx.font = `600 18px ${SF_FONT}`;
  mod.tags.forEach((tag) => {
    const tw = ctx.measureText(tag).width + 32;
    roundRect(ctx, px, 622, tw, 40, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.stroke();
    ctx.fillStyle = '#e5ebf3';
    ctx.fillText(tag, px + 16, 648);
    px += tw + 12;
  });
}

/**
 * Generates crisp high-DPI procedural CanvasTextures representing each FirstRun Studio module
 * so curved 3D showcase panels stay crisp without external network dependencies.
 */
export function createWorkflowPanelTexture(mod) {
  const canvas = document.createElement('canvas');
  drawWorkflowPanelCanvas(canvas, mod);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function redrawWorkflowPanelTexture(tex, mod) {
  if (!tex?.image) return;
  drawWorkflowPanelCanvas(tex.image, mod);
  tex.needsUpdate = true;
}

function drawBackdropWordCanvas(canvas, label, isLight = false) {
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 2048, 512);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 320px ${SF_FONT}`;

  if (isLight) {
    ctx.fillStyle = 'rgba(11, 13, 18, 0.9)';
  } else {
    const grad = ctx.createLinearGradient(0, 80, 0, 440);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#a9b5c4');
    ctx.fillStyle = grad;
  }
  ctx.fillText(label, 1024, 266);
}

/**
 * Generates high-contrast display backdrop texture for the word refracted behind the 3D glass prism.
 */
export function createBackdropWordTexture(label, isLight = false) {
  const canvas = document.createElement('canvas');
  drawBackdropWordCanvas(canvas, label, isLight);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function redrawBackdropWordTexture(tex, label, isLight = false) {
  if (!tex?.image) return;
  drawBackdropWordCanvas(tex.image, label, isLight);
  tex.needsUpdate = true;
}
