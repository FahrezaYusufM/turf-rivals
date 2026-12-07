// The static backdrop, painted once into an offscreen canvas: concrete, stand tiers, advertising boards, the mown
// grass with its stripes, and every pitch marking (halfway line, centre circle, boxes, spots, corner arcs).

import { VIEW, PITCH } from './config.js';

const { ox, oy } = VIEW;
const APRON_Y = 24;
const APRON_X = 46;

export const STAND_BOUNDS = {
  top: { x0: 22, x1: 1258, y0: 10, y1: oy - APRON_Y - 18 },
  bottom: { x0: 22, x1: 1258, y0: oy + PITCH.h + APRON_Y + 18, y1: 712 },
  left: { x0: 8, x1: ox - APRON_X - 8, y0: 70, y1: 650 },
  right: { x0: ox + PITCH.w + APRON_X + 8, x1: 1272, y0: 70, y1: 650 },
};

function paintConcrete(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#171b2b');
  g.addColorStop(1, '#0d1020');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Terrace steps: faint horizontal bands behind the supporters.
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (const s of Object.values(STAND_BOUNDS)) {
    const rows = Math.round((s.y1 - s.y0) / 14);
    for (let i = 0; i < rows; i += 2) ctx.fillRect(s.x0 - 4, s.y0 + i * 14 - 5, s.x1 - s.x0 + 8, 14);
  }
}

function paintGrass(ctx) {
  const x0 = ox - APRON_X;
  const y0 = oy - APRON_Y;
  const w = PITCH.w + APRON_X * 2;
  const h = PITCH.h + APRON_Y * 2;
  ctx.fillStyle = '#2f8a3e';
  ctx.fillRect(x0, y0, w, h);
  const stripes = 14;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(10,60,20,0.17)' : 'rgba(190,255,150,0.06)';
    ctx.fillRect(x0 + i * sw, y0, sw, h);
  }
  // Fine mowing noise from a fixed pattern, so the grass is not flat.
  let seed = 11;
  for (let i = 0; i < 900; i++) {
    seed = (seed * 16807) % 2147483647;
    const px = x0 + (seed % 10000) / 10000 * w;
    seed = (seed * 16807) % 2147483647;
    const py = y0 + (seed % 10000) / 10000 * h;
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.025)' : 'rgba(0,30,0,0.05)';
    ctx.fillRect(px, py, 2, 6);
  }
  const vg = ctx.createRadialGradient(ox + PITCH.w / 2, oy + PITCH.h / 2, 120, ox + PITCH.w / 2, oy + PITCH.h / 2, 640);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = vg;
  ctx.fillRect(x0, y0, w, h);
}

function paintMarkings(ctx) {
  const { w, h, cy } = PITCH;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeRect(0, 0, w, h);
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, cy, PITCH.circleR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const sx = side ? w : 0;
    const dir = side ? -1 : 1;
    ctx.strokeRect(side ? w - PITCH.boxW : 0, cy - PITCH.boxH / 2, PITCH.boxW, PITCH.boxH);
    ctx.strokeRect(side ? w - PITCH.sixW : 0, cy - PITCH.sixH / 2, PITCH.sixW, PITCH.sixH);
    ctx.beginPath();
    ctx.arc(sx + dir * PITCH.spotX, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // The "D": the part of the penalty arc outside the box.
    ctx.beginPath();
    const a = Math.acos((PITCH.boxW - PITCH.spotX) / 64);
    if (side) ctx.arc(sx - PITCH.spotX, cy, 64, Math.PI - a, Math.PI + a, false);
    else ctx.arc(sx + PITCH.spotX, cy, 64, -a, a, false);
    ctx.stroke();
  }
  for (const [cx, cyy, a0] of [[0, 0, 0], [w, 0, Math.PI / 2], [w, h, Math.PI], [0, h, -Math.PI / 2]]) {
    ctx.beginPath();
    ctx.arc(cx, cyy, PITCH.cornerR, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  ctx.restore();
}

const SPONSORS = ['NIMBUS TEA', 'KITE & CO', 'HARBOR BREW', 'PIXEL PETROL', 'VALE BANK', 'OTTER LABS'];

function paintBoards(ctx) {
  const boards = [
    { x: ox - APRON_X + 6, y: oy - APRON_Y - 14, w: PITCH.w + APRON_X * 2 - 12, h: 14 },
    { x: ox - APRON_X + 6, y: oy + PITCH.h + APRON_Y, w: PITCH.w + APRON_X * 2 - 12, h: 14 },
  ];
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of boards) {
    ctx.fillStyle = '#0a0c16';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    const cell = b.w / SPONSORS.length;
    SPONSORS.forEach((name, i) => {
      ctx.fillStyle = ['#e8a317', '#4aa3ff', '#e5536b', '#5fd08d', '#c58bff', '#ff8a3d'][i];
      ctx.fillRect(b.x + i * cell + 2, b.y + 2, cell - 4, b.h - 4);
      ctx.fillStyle = '#0a0c16';
      ctx.fillText(name, b.x + i * cell + cell / 2, b.y + b.h / 2 + 0.5);
    });
  }
  for (const side of [0, 1]) {
    const x = side ? ox + PITCH.w + APRON_X - 12 : ox - APRON_X - 2;
    ctx.fillStyle = '#0a0c16';
    ctx.fillRect(x, oy - APRON_Y, 14, PITCH.h + APRON_Y * 2);
    ctx.fillStyle = side ? '#4aa3ff' : '#e8a317';
    ctx.fillRect(x + 2, oy - APRON_Y + 2, 10, PITCH.h + APRON_Y * 2 - 4);
  }
}

export function buildStadium() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;
  const ctx = canvas.getContext('2d');
  paintConcrete(ctx);
  paintGrass(ctx);
  paintMarkings(ctx);
  paintBoards(ctx);
  return canvas;
}
