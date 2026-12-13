import type { EmblemState, MockupAspectRatio, MockupImageSize } from '../types/emblem';
import { buildPrintExactEmblemSvgString, renderSvgToPngDataUrl } from './emblemSvg';

export type MockupSceneId =
  | 'blazer-patch'
  | 'diploma-foil'
  | 'brass-plaque'
  | 'stationery-suite'
  | 'rubber-stamp';

export interface LocalMockupOptions {
  scene: MockupSceneId;
  imageSize: MockupImageSize;
  aspectRatio: MockupAspectRatio;
  customHeadline?: string;
}

function getCanvasDimensions(
  imageSize: MockupImageSize,
  aspectRatio: MockupAspectRatio
): { width: number; height: number } {
  const longEdge = imageSize === '4K' ? 3840 : imageSize === '2K' ? 2048 : 1024;
  switch (aspectRatio) {
    case '4:3':
      return { width: longEdge, height: Math.round((longEdge * 3) / 4) };
    case '16:9':
      return { width: longEdge, height: Math.round((longEdge * 9) / 16) };
    case '3:4':
      return { width: Math.round((longEdge * 3) / 4), height: longEdge };
    default:
      return { width: longEdge, height: longEdge };
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load crest raster for mockup rendering.'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawBlazerPatchScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  crest: HTMLImageElement,
  scale: number
) {
  // Tailored deep navy wool twill blazer fabric gradient
  const bg = ctx.createRadialGradient(w * 0.35, h * 0.25, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
  bg.addColorStop(0, '#1D3354');
  bg.addColorStop(0.5, '#11223D');
  bg.addColorStop(1, '#081224');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal wool twill micro-weave texture
  const tile = document.createElement('canvas');
  const tileSize = Math.max(8, Math.round(10 * scale));
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext('2d');
  if (tctx) {
    tctx.strokeStyle = 'rgba(255,255,255,0.032)';
    tctx.lineWidth = Math.max(1, 1.2 * scale);
    tctx.beginPath();
    tctx.moveTo(0, tileSize);
    tctx.lineTo(tileSize, 0);
    tctx.moveTo(-tileSize / 2, tileSize / 2);
    tctx.lineTo(tileSize / 2, -tileSize / 2);
    tctx.moveTo(tileSize / 2, tileSize * 1.5);
    tctx.lineTo(tileSize * 1.5, tileSize / 2);
    tctx.stroke();

    tctx.strokeStyle = 'rgba(0,0,0,0.09)';
    tctx.beginPath();
    tctx.moveTo(0, tileSize * 0.65);
    tctx.lineTo(tileSize * 0.65, 0);
    tctx.stroke();

    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // Breast pocket geometry centered in frame
  const minDim = Math.min(w, h);
  const pocketW = minDim * 0.66;
  const pocketH = minDim * 0.72;
  const pocketX = (w - pocketW) / 2;
  const pocketY = (h - pocketH) / 2 + minDim * 0.04;

  // Pocket shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 32 * scale;
  ctx.shadowOffsetY = 14 * scale;
  const pocketGrad = ctx.createLinearGradient(pocketX, pocketY, pocketX + pocketW, pocketY + pocketH);
  pocketGrad.addColorStop(0, '#192E4E');
  pocketGrad.addColorStop(1, '#0F1F38');
  ctx.fillStyle = pocketGrad;
  ctx.beginPath();
  ctx.moveTo(pocketX, pocketY);
  ctx.lineTo(pocketX + pocketW, pocketY);
  ctx.lineTo(pocketX + pocketW, pocketY + pocketH * 0.78);
  ctx.quadraticCurveTo(pocketX + pocketW * 0.5, pocketY + pocketH * 1.06, pocketX, pocketY + pocketH * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Top welt band
  const weltH = minDim * 0.055;
  const weltGrad = ctx.createLinearGradient(0, pocketY - weltH, 0, pocketY + 4 * scale);
  weltGrad.addColorStop(0, '#223B61');
  weltGrad.addColorStop(1, '#10203A');
  ctx.fillStyle = weltGrad;
  drawRoundedRect(ctx, pocketX - 6 * scale, pocketY - weltH, pocketW + 12 * scale, weltH, 4 * scale);
  ctx.fill();

  // Subtle saddle-stitching around pocket perimeter
  ctx.save();
  ctx.strokeStyle = 'rgba(210, 224, 245, 0.22)';
  ctx.lineWidth = Math.max(1.2, 1.8 * scale);
  ctx.setLineDash([6 * scale, 5 * scale]);
  const inset = 10 * scale;
  ctx.beginPath();
  ctx.moveTo(pocketX + inset, pocketY + inset);
  ctx.lineTo(pocketX + pocketW - inset, pocketY + inset);
  ctx.lineTo(pocketX + pocketW - inset, pocketY + pocketH * 0.76);
  ctx.quadraticCurveTo(
    pocketX + pocketW * 0.5,
    pocketY + pocketH * 1.01,
    pocketX + inset,
    pocketY + pocketH * 0.76
  );
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Embroidered circular crest patch centered on pocket
  const crestSize = minDim * 0.48;
  const crestX = (w - crestSize) / 2;
  const crestY = pocketY + (pocketH * 0.88 - crestSize) / 2 + minDim * 0.01;

  // Raised embroidered patch edge shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 22 * scale;
  ctx.shadowOffsetX = 4 * scale;
  ctx.shadowOffsetY = 9 * scale;
  ctx.drawImage(crest, crestX, crestY, crestSize, crestSize);
  ctx.restore();

  // Subtle directional embroidery thread sheen over the badge
  ctx.save();
  ctx.beginPath();
  ctx.arc(crestX + crestSize / 2, crestY + crestSize / 2, crestSize * 0.49, 0, Math.PI * 2);
  ctx.clip();
  const sheen = ctx.createLinearGradient(crestX, crestY, crestX + crestSize, crestY + crestSize);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(crestX, crestY, crestSize, crestSize);
  ctx.restore();

  // Soft studio spotlight vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, minDim * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawDiplomaScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  crest: HTMLImageElement,
  state: EmblemState,
  scale: number,
  headline?: string
) {
  // Warm walnut wood desk backdrop
  const desk = ctx.createLinearGradient(0, 0, w, h);
  desk.addColorStop(0, '#3D2B1F');
  desk.addColorStop(0.5, '#2A1C13');
  desk.addColorStop(1, '#1D120C');
  ctx.fillStyle = desk;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal wood grain streaks
  ctx.save();
  for (let i = 0; i < 48; i++) {
    const gy = (h / 48) * i;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,220,180,0.025)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = (2 + (i % 5)) * scale;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.bezierCurveTo(w * 0.33, gy + 8 * scale, w * 0.66, gy - 8 * scale, w, gy);
    ctx.stroke();
  }
  ctx.restore();

  const minDim = Math.min(w, h);
  const sheetW = Math.min(w * 0.84, minDim * 0.92);
  const sheetH = Math.min(h * 0.86, sheetW * 0.76);
  const sx = (w - sheetW) / 2;
  const sy = (h - sheetH) / 2;

  // Ivory cotton-rag paper sheet with soft studio elevation shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = 42 * scale;
  ctx.shadowOffsetY = 18 * scale;
  const paperGrad = ctx.createLinearGradient(sx, sy, sx + sheetW, sy + sheetH);
  paperGrad.addColorStop(0, '#FDFBF5');
  paperGrad.addColorStop(0.5, '#F8F4E8');
  paperGrad.addColorStop(1, '#F1EAD8');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(sx, sy, sheetW, sheetH);
  ctx.restore();

  const accentHex =
    state.layers['green-ring-band'].fill === '#FFFFFF'
      ? '#111827'
      : state.layers['green-ring-band'].fill;
  const goldHex =
    state.colorMode === 'black-stamp' ? '#1F2937' : state.layers['outer-gold-border'].fill;

  // Ornate double certificate border
  const pad1 = sheetW * 0.038;
  const pad2 = sheetW * 0.052;
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = Math.max(2, 4.2 * scale);
  ctx.strokeRect(sx + pad1, sy + pad1, sheetW - pad1 * 2, sheetH - pad1 * 2);

  ctx.strokeStyle = goldHex;
  ctx.lineWidth = Math.max(1.2, 2.0 * scale);
  ctx.strokeRect(sx + pad2, sy + pad2, sheetW - pad2 * 2, sheetH - pad2 * 2);

  // Corner gold medallions
  const corners: Array<[number, number]> = [
    [sx + pad1, sy + pad1],
    [sx + sheetW - pad1, sy + pad1],
    [sx + pad1, sy + sheetH - pad1],
    [sx + sheetW - pad1, sy + sheetH - pad1],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = goldHex;
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crest at top center
  const crestSize = sheetH * 0.31;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.14)';
  ctx.shadowBlur = 8 * scale;
  ctx.shadowOffsetY = 3 * scale;
  ctx.drawImage(crest, w / 2 - crestSize / 2, sy + sheetH * 0.095, crestSize, crestSize);
  ctx.restore();

  // Institutional typography
  ctx.textAlign = 'center';
  ctx.fillStyle = accentHex;
  ctx.font = `700 ${Math.round(sheetH * 0.044)}px 'Oswald', sans-serif`;
  ctx.fillText(state.typography.topText, w / 2, sy + sheetH * 0.475);

  ctx.fillStyle = '#64748B';
  ctx.font = `500 ${Math.round(sheetH * 0.022)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText(
    `${state.typography.bottomText}  •  ${state.typography.estText}`,
    w / 2,
    sy + sheetH * 0.515
  );

  // Gold horizontal rule
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = Math.max(1, 1.8 * scale);
  ctx.beginPath();
  ctx.moveTo(w / 2 - sheetW * 0.22, sy + sheetH * 0.545);
  ctx.lineTo(w / 2 + sheetW * 0.22, sy + sheetH * 0.545);
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.font = `700 ${Math.round(sheetH * 0.056)}px 'Cinzel', Georgia, serif`;
  ctx.fillText(headline?.trim() || 'CERTIFICATE OF EXCELLENCE', w / 2, sy + sheetH * 0.635);

  ctx.fillStyle = '#475569';
  ctx.font = `400 ${Math.round(sheetH * 0.023)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText(
    'This official institutional honor is awarded in recognition of outstanding academic merit and cadet discipline.',
    w / 2,
    sy + sheetH * 0.70
  );

  // Signature lines at bottom
  const sigY = sy + sheetH * 0.855;
  const sigW = sheetW * 0.22;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = Math.max(1, 1.4 * scale);

  ctx.beginPath();
  ctx.moveTo(sx + sheetW * 0.14, sigY);
  ctx.lineTo(sx + sheetW * 0.14 + sigW, sigY);
  ctx.moveTo(sx + sheetW * 0.86 - sigW, sigY);
  ctx.lineTo(sx + sheetW * 0.86, sigY);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = `600 ${Math.round(sheetH * 0.021)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText('Class Coordinator', sx + sheetW * 0.14 + sigW / 2, sigY + sheetH * 0.032);
  ctx.fillText('Principal & Director', sx + sheetW * 0.86 - sigW / 2, sigY + sheetH * 0.032);
}

function drawBrassPlaqueScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  crest: HTMLImageElement,
  state: EmblemState,
  scale: number,
  headline?: string
) {
  // Dark architectural granite stone wall
  const stone = ctx.createLinearGradient(0, 0, w, h);
  stone.addColorStop(0, '#333942');
  stone.addColorStop(0.5, '#232830');
  stone.addColorStop(1, '#161A20');
  ctx.fillStyle = stone;
  ctx.fillRect(0, 0, w, h);

  // Deterministic architectural granite speckle pattern
  ctx.save();
  for (let i = 0; i < 650; i++) {
    const px = ((i * 7919) % 1000) / 1000 * w;
    const py = ((i * 6271) % 1000) / 1000 * h;
    const r = (0.8 + (i % 3) * 0.7) * scale;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(px, py, r * 2, r * 2);
  }
  ctx.restore();

  const minDim = Math.min(w, h);
  const plaqueW = Math.min(w * 0.78, minDim * 0.86);
  const plaqueH = Math.min(h * 0.82, plaqueW * 0.88);
  const px = (w - plaqueW) / 2;
  const py = (h - plaqueH) / 2;

  // Brushed antique brass outer bevelled frame
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 44 * scale;
  ctx.shadowOffsetY = 20 * scale;
  const brass = ctx.createLinearGradient(px, py, px + plaqueW, py + plaqueH);
  brass.addColorStop(0, '#E8C66B');
  brass.addColorStop(0.35, '#C4942E');
  brass.addColorStop(0.68, '#F2D583');
  brass.addColorStop(1, '#9A6F18');
  ctx.fillStyle = brass;
  drawRoundedRect(ctx, px, py, plaqueW, plaqueH, 14 * scale);
  ctx.fill();
  ctx.restore();

  // Recessed satin charcoal/navy enamel interior plate
  const bevel = Math.max(8, 16 * scale);
  const innerGrad = ctx.createLinearGradient(px, py, px, py + plaqueH);
  innerGrad.addColorStop(0, '#1B2432');
  innerGrad.addColorStop(1, '#0F151F');
  ctx.fillStyle = innerGrad;
  drawRoundedRect(ctx, px + bevel, py + bevel, plaqueW - bevel * 2, plaqueH - bevel * 2, 8 * scale);
  ctx.fill();

  // Inner fine engraved gold border
  const trimInset = bevel + 12 * scale;
  ctx.strokeStyle = '#DCA42B';
  ctx.lineWidth = Math.max(1.2, 2 * scale);
  drawRoundedRect(
    ctx,
    px + trimInset,
    py + trimInset,
    plaqueW - trimInset * 2,
    plaqueH - trimInset * 2,
    5 * scale
  );
  ctx.stroke();

  // 4 brushed brass corner bolts
  const boltOffset = bevel + 26 * scale;
  const bolts: Array<[number, number]> = [
    [px + boltOffset, py + boltOffset],
    [px + plaqueW - boltOffset, py + boltOffset],
    [px + boltOffset, py + plaqueH - boltOffset],
    [px + plaqueW - boltOffset, py + plaqueH - boltOffset],
  ];
  for (const [bx, by] of bolts) {
    const bg = ctx.createRadialGradient(bx - 2 * scale, by - 2 * scale, 1, bx, by, 7 * scale);
    bg.addColorStop(0, '#FFF1BD');
    bg.addColorStop(1, '#8D6514');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, 6.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crest mounted centered in upper plaque
  const crestSize = plaqueH * 0.48;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18 * scale;
  ctx.shadowOffsetY = 8 * scale;
  ctx.drawImage(crest, w / 2 - crestSize / 2, py + plaqueH * 0.13, crestSize, crestSize);
  ctx.restore();

  // Engraved metallic brass plaque text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F2CE6D';
  ctx.font = `700 ${Math.round(plaqueH * 0.056)}px 'Oswald', sans-serif`;
  ctx.fillText(state.typography.topText, w / 2, py + plaqueH * 0.72);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 ${Math.round(plaqueH * 0.026)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText(headline?.trim() || state.typography.bottomText, w / 2, py + plaqueH * 0.79);

  ctx.fillStyle = '#DCA42B';
  ctx.font = `600 ${Math.round(plaqueH * 0.032)}px 'Cinzel', Georgia, serif`;
  ctx.fillText(state.typography.estText, w / 2, py + plaqueH * 0.87);

  // Warm sunlight slash from top-left
  const sun = ctx.createLinearGradient(0, 0, w * 0.8, h * 0.8);
  sun.addColorStop(0, 'rgba(255, 245, 214, 0.14)');
  sun.addColorStop(0.5, 'rgba(255, 245, 214, 0)');
  sun.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);
}

function drawStationerySuiteScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  crest: HTMLImageElement,
  state: EmblemState,
  scale: number
) {
  // Architectural light studio slate surface
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#E8EDF3');
  bg.addColorStop(1, '#CFD8E3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const accentHex =
    state.layers['green-ring-band'].fill === '#FFFFFF'
      ? '#111827'
      : state.layers['green-ring-band'].fill;
  const goldHex =
    state.colorMode === 'black-stamp' ? '#334155' : state.layers['outer-gold-border'].fill;

  const minDim = Math.min(w, h);

  // 1. Official A4 Letterhead (left-center)
  const lhW = minDim * 0.52;
  const lhH = lhW * 1.36;
  const lhX = w * 0.10;
  const lhY = (h - lhH) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 32 * scale;
  ctx.shadowOffsetY = 14 * scale;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(lhX, lhY, lhW, lhH);
  ctx.restore();

  // Top brand stripe on letterhead
  ctx.fillStyle = accentHex;
  ctx.fillRect(lhX, lhY, lhW, lhH * 0.016);
  ctx.fillStyle = goldHex;
  ctx.fillRect(lhX, lhY + lhH * 0.016, lhW, lhH * 0.005);

  const lhCrestSize = lhW * 0.22;
  ctx.drawImage(crest, lhX + (lhW - lhCrestSize) / 2, lhY + lhH * 0.055, lhCrestSize, lhCrestSize);

  ctx.textAlign = 'center';
  ctx.fillStyle = accentHex;
  ctx.font = `700 ${Math.round(lhW * 0.04)}px 'Oswald', sans-serif`;
  ctx.fillText(state.typography.topText, lhX + lhW / 2, lhY + lhH * 0.255);

  ctx.fillStyle = '#64748B';
  ctx.font = `500 ${Math.round(lhW * 0.02)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText(state.typography.bottomText, lhX + lhW / 2, lhY + lhH * 0.282);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  ctx.beginPath();
  ctx.moveTo(lhX + lhW * 0.09, lhY + lhH * 0.305);
  ctx.lineTo(lhX + lhW * 0.91, lhY + lhH * 0.305);
  ctx.stroke();

  // Simulated correspondence body lines
  ctx.fillStyle = '#E2E8F0';
  const lineWidths = [0.35, 0.82, 0.80, 0.76, 0.52, 0.82, 0.78, 0.81, 0.60];
  lineWidths.forEach((ratio, idx) => {
    const ly = lhY + lhH * (0.37 + idx * 0.042 + (idx >= 5 ? 0.035 : 0));
    ctx.fillRect(lhX + lhW * 0.09, ly, lhW * 0.82 * ratio, Math.max(2, 4.5 * scale));
  });

  // Subtle letterhead watermark
  ctx.save();
  ctx.globalAlpha = 0.06;
  const wmSize = lhW * 0.44;
  ctx.drawImage(crest, lhX + (lhW - wmSize) / 2, lhY + lhH * 0.44, wmSize, wmSize);
  ctx.restore();

  // Letterhead footer bar
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(lhX, lhY + lhH * 0.92, lhW, lhH * 0.08);
  ctx.fillStyle = '#64748B';
  ctx.font = `500 ${Math.round(lhW * 0.02)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText(
    `Office of the Principal  •  ${state.typography.estText}`,
    lhX + lhW / 2,
    lhY + lhH * 0.968
  );

  // 2. Official DL Envelope (top right)
  const envW = minDim * 0.42;
  const envH = envW * 0.54;
  const envX = w * 0.52;
  const envY = lhY + lhH * 0.08;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
  ctx.shadowBlur = 26 * scale;
  ctx.shadowOffsetY = 12 * scale;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(envX, envY, envW, envH);
  ctx.restore();

  ctx.fillStyle = accentHex;
  ctx.fillRect(envX, envY + envH - envH * 0.07, envW, envH * 0.07);

  const envCrest = envH * 0.34;
  ctx.drawImage(crest, envX + envW * 0.06, envY + envH * 0.12, envCrest, envCrest);

  ctx.textAlign = 'left';
  ctx.fillStyle = accentHex;
  ctx.font = `700 ${Math.round(envW * 0.036)}px 'Oswald', sans-serif`;
  ctx.fillText(state.typography.topText, envX + envW * 0.06 + envCrest + 10 * scale, envY + envH * 0.28);
  ctx.fillStyle = '#64748B';
  ctx.font = `500 ${Math.round(envW * 0.022)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText(
    state.typography.estText,
    envX + envW * 0.06 + envCrest + 10 * scale,
    envY + envH * 0.38
  );

  // 3. Official Cadet Student ID Card (bottom right)
  const cardW = minDim * 0.28;
  const cardH = cardW * 1.54;
  const cardX = w * 0.61;
  const cardY = envY + envH + minDim * 0.06;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 28 * scale;
  ctx.shadowOffsetY = 14 * scale;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 14 * scale);
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 14 * scale);
  ctx.clip();

  ctx.fillStyle = accentHex;
  ctx.fillRect(cardX, cardY, cardW, cardH * 0.34);
  ctx.fillStyle = goldHex;
  ctx.fillRect(cardX, cardY + cardH * 0.34, cardW, cardH * 0.018);

  const idCrest = cardW * 0.36;
  ctx.drawImage(crest, cardX + (cardW - idCrest) / 2, cardY + cardH * 0.055, idCrest, idCrest);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(cardW * 0.055)}px 'Oswald', sans-serif`;
  ctx.fillText('OFFICIAL CADET ID', cardX + cardW / 2, cardY + cardH * 0.305);

  // Photo box
  const photoW = cardW * 0.42;
  const photoH = photoW * 1.15;
  ctx.fillStyle = '#F1F5F9';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  drawRoundedRect(ctx, cardX + (cardW - photoW) / 2, cardY + cardH * 0.41, photoW, photoH, 8 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.font = `700 ${Math.round(cardW * 0.065)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText('CADET STUDENT', cardX + cardW / 2, cardY + cardH * 0.78);

  ctx.fillStyle = '#64748B';
  ctx.font = `500 ${Math.round(cardW * 0.044)}px 'JetBrains Mono', monospace`;
  ctx.fillText('SESSION · 2027', cardX + cardW / 2, cardY + cardH * 0.84);

  // Footer barcode bars
  ctx.fillStyle = '#0F172A';
  for (let b = 0; b < 24; b++) {
    const bw = ((b % 3) + 1) * 1.8 * scale;
    const bx = cardX + cardW * 0.16 + b * (cardW * 0.68) / 24;
    ctx.fillRect(bx, cardY + cardH * 0.89, bw, cardH * 0.065);
  }
  ctx.restore();
}

function drawRubberStampScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  crest: HTMLImageElement,
  state: EmblemState,
  scale: number
) {
  // Crisp textured official bond paper sheet
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(1, '#ECEEF2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal ruled document lines behind stamp
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  const step = Math.round(h / 16);
  for (let y = step * 2; y < h - step; y += step) {
    ctx.beginPath();
    ctx.moveTo(w * 0.12, y);
    ctx.lineTo(w * 0.88, y);
    ctx.stroke();
  }

  // Ink stamp impression with authentic slight rotation
  const minDim = Math.min(w, h);
  const stampSize = minDim * 0.62;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.globalAlpha = 0.88;
  ctx.drawImage(crest, -stampSize / 2, -stampSize / 2, stampSize, stampSize);
  ctx.restore();

  // Official verification caption
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = `600 ${Math.round(minDim * 0.024)}px 'JetBrains Mono', monospace`;
  ctx.fillText(
    `OFFICIAL SEAL PROOF  •  ${state.typography.topText}`,
    w / 2,
    h - minDim * 0.06
  );
}

/**
 * Renders a 100% free, instant, spelling-exact high-resolution (1K / 2K / 4K) physical mockup PNG
 * locally on HTML5 Canvas using the exact TrueType vector-outlined official emblem.
 */
export async function renderLocalPhysicalMockup(
  state: EmblemState,
  options: LocalMockupOptions
): Promise<string> {
  const { width, height } = getCanvasDimensions(options.imageSize, options.aspectRatio);
  const scale = Math.min(width, height) / 1024;

  // Rasterize the exact TrueType-outlined vector crest at full crispness
  const crestResolution = Math.min(2400, Math.max(1200, Math.round(Math.min(width, height) * 0.7)));
  const outlinedSvg = await buildPrintExactEmblemSvgString(state, { includePrintMarks: false });
  const crestPngUrl = await renderSvgToPngDataUrl(outlinedSvg, crestResolution);
  const crestImg = await loadImage(crestPngUrl);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize mockup canvas.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  switch (options.scene) {
    case 'blazer-patch':
      drawBlazerPatchScene(ctx, width, height, crestImg, scale);
      break;
    case 'diploma-foil':
      drawDiplomaScene(ctx, width, height, crestImg, state, scale, options.customHeadline);
      break;
    case 'brass-plaque':
      drawBrassPlaqueScene(ctx, width, height, crestImg, state, scale, options.customHeadline);
      break;
    case 'stationery-suite':
      drawStationerySuiteScene(ctx, width, height, crestImg, state, scale);
      break;
    case 'rubber-stamp':
      drawRubberStampScene(ctx, width, height, crestImg, state, scale);
      break;
  }

  return canvas.toDataURL('image/png');
}
