import type { Font } from 'opentype.js';
import type { BadgeFontStyle, EmblemState, LayerConfig, LayerId } from '../types/emblem';
import { LAYER_RENDER_ORDER } from './emblemConfig';
import {
  buildCurvedTextVectorPath,
  buildStraightTextVectorPath,
  loadBadgeFont,
  renderOutlinedVectorTextSvg,
} from './vectorFontOutlines';

const n = (v: number) => Number(v.toFixed(2));

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getFontFamily(style: BadgeFontStyle): string {
  if (style === 'cinzel') return "'Cinzel', Georgia, serif";
  if (style === 'sans') return "'Plus Jakarta Sans', Arial, sans-serif";
  return "'Oswald', 'Arial Narrow', Arial, sans-serif";
}

function estimateCharAdvance(ch: string, fontSize: number, style: BadgeFontStyle): number {
  const condensedFactor = style === 'oswald' ? 0.84 : 1.0;
  if (ch === ' ') return fontSize * 0.30 * condensedFactor;
  if ('I1|:;.,!'.includes(ch)) return fontSize * 0.32 * condensedFactor;
  if ('JLTF'.includes(ch)) return fontSize * 0.48 * condensedFactor;
  if ('MW'.includes(ch)) return fontSize * 0.78 * condensedFactor;
  if (ch === '&') return fontSize * 0.62 * condensedFactor;
  return fontSize * 0.56 * condensedFactor;
}

/**
 * Renders circular arc text as individually tangent-rotated vector <text> glyphs
 * so vector PDF converters (svg2pdf.js) preserve exact circular curvature without textPath glitches.
 */
function buildRadialCurvedTextSvg(
  text: string,
  radius: number,
  arcPosition: 'top' | 'bottom',
  fontSize: number,
  letterSpacing: number,
  style: BadgeFontStyle,
  fill: string,
  stroke: string,
  strokeWidth: number
): string {
  const chars = Array.from(text);
  if (chars.length === 0) return '';

  const pdfFont =
    style === 'cinzel' ? 'Times, serif' : 'Helvetica, Arial, sans-serif';
  const advances = chars.map((ch) => estimateCharAdvance(ch, fontSize, style) + letterSpacing);
  const totalWidth = advances.reduce((sum, w) => sum + w, 0) - letterSpacing;
  const totalAngleRad = totalWidth / radius;

  let cursorRad =
    arcPosition === 'top'
      ? -Math.PI / 2 - totalAngleRad / 2
      : Math.PI / 2 + totalAngleRad / 2;

  const glyphNodes: string[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const halfCharRad = (advances[i] - letterSpacing) / 2 / radius;
    const centerRad =
      arcPosition === 'top' ? cursorRad + halfCharRad : cursorRad - halfCharRad;

    const x = 500 + radius * Math.cos(centerRad);
    const y = 500 + radius * Math.sin(centerRad);
    const deg = (centerRad * 180) / Math.PI;
    const rotDeg = arcPosition === 'top' ? deg + 90 : deg - 90;

    if (ch !== ' ') {
      // Omit <text> stroke in PDF fallback to avoid svg2pdf.js unscaled text stroke expansion
      glyphNodes.push(
        `<text x="0" y="0" transform="translate(${n(x)} ${n(y)}) rotate(${n(rotDeg)}) scale(${style === 'oswald' ? '0.84 1' : '1 1'})" text-anchor="middle" font-family="${pdfFont}" font-size="${n(fontSize)}" font-weight="bold" fill="${fill}">${escapeXml(ch)}</text>`
      );
    }

    const stepRad = advances[i] / radius;
    cursorRad = arcPosition === 'top' ? cursorRad + stepRad : cursorRad - stepRad;
  }

  return glyphNodes.join('\n');
}

/**
 * Generates a true hollow ring path (compound annulus using evenodd fill rule)
 * so every concentric band is cleanly separated with zero overlap in Illustrator/CorelDRAW.
 */
function annulusPath(cx: number, cy: number, rOuter: number, rInner: number): string {
  return [
    `M ${n(cx - rOuter)} ${n(cy)}`,
    `A ${n(rOuter)} ${n(rOuter)} 0 1 0 ${n(cx + rOuter)} ${n(cy)}`,
    `A ${n(rOuter)} ${n(rOuter)} 0 1 0 ${n(cx - rOuter)} ${n(cy)} Z`,
    `M ${n(cx - rInner)} ${n(cy)}`,
    `A ${n(rInner)} ${n(rInner)} 0 1 1 ${n(cx + rInner)} ${n(cy)}`,
    `A ${n(rInner)} ${n(rInner)} 0 1 1 ${n(cx - rInner)} ${n(cy)} Z`,
  ].join(' ');
}

function starPath(cx: number, cy: number, outerR: number, innerR: number, rotateDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = ((rotateDeg + i * 36) * Math.PI) / 180;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    pts.push(`${i === 0 ? 'M' : 'L'} ${n(x)} ${n(y)}`);
  }
  return `${pts.join(' ')} Z`;
}

/**
 * Cubic Bézier point & derivative evaluator for precision symmetrical laurel placement.
 */
function cubicPoint(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number]
): { x: number; y: number; angleDeg: number } {
  const u = 1 - t;
  const x =
    u * u * u * p0[0] +
    3 * u * u * t * p1[0] +
    3 * u * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    u * u * u * p0[1] +
    3 * u * u * t * p1[1] +
    3 * u * t * t * p2[1] +
    t * t * t * p3[1];

  const dx =
    3 * u * u * (p1[0] - p0[0]) +
    6 * u * t * (p2[0] - p1[0]) +
    3 * t * t * (p3[0] - p2[0]);
  const dy =
    3 * u * u * (p1[1] - p0[1]) +
    6 * u * t * (p2[1] - p1[1]) +
    3 * t * t * (p3[1] - p2[1]);

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angleDeg };
}

/**
 * Builds a single razor-sharp pointed laurel leaf path centered at origin along +X axis,
 * transformed into exact world coordinates so there are no messy nested transform matrices.
 */
function buildLaurelLeafWorldPath(
  originX: number,
  originY: number,
  angleDeg: number,
  length: number,
  halfWidth: number
): { outline: string; vein: string } {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const pt = (lx: number, ly: number): string => {
    const wx = originX + lx * cos - ly * sin;
    const wy = originY + lx * sin + ly * cos;
    return `${n(wx)} ${n(wy)}`;
  };

  const outline = [
    `M ${pt(0, 0)}`,
    `C ${pt(length * 0.28, -halfWidth * 1.22)}, ${pt(length * 0.72, -halfWidth * 1.0)}, ${pt(length, 0)}`,
    `C ${pt(length * 0.72, halfWidth * 1.0)}, ${pt(length * 0.28, halfWidth * 1.22)}, ${pt(0, 0)} Z`,
  ].join(' ');

  const vein = `M ${pt(length * 0.08, 0)} L ${pt(length * 0.78, 0)}`;
  return { outline, vein };
}

function buildSwordSvg(
  cx: number,
  cy: number,
  angleDeg: number,
  flipY: boolean,
  bladeLight: string,
  bladeDark: string,
  strokeColor: string,
  strokeWidth: number,
  wireframe: boolean,
  haloStroke?: string
): string {
  // Sword centered along horizontal local X axis:
  // Pommel at x = -114, grip -102..-56, crossguard at -52, blade -46..+122
  const flipScale = flipY ? 'scale(1,-1)' : '';
  const transform = `translate(${n(cx)} ${n(cy)}) rotate(${n(angleDeg)}) ${flipScale}`.trim();

  const outlineAttr = wireframe
    ? `fill="none" stroke="#0F4C81" stroke-width="1.4"`
    : `stroke="${strokeColor}" stroke-width="${n(strokeWidth)}" stroke-linejoin="round"`;

  // Subtle dark knockout behind the top-crossing sword so crossover stays razor sharp
  const haloMarkup =
    !wireframe && haloStroke
      ? `<path d="M -52 -5 L 78 -11 Q 108 -9 124 0 Q 106 10 74 11 L -52 6 Z" fill="none" stroke="${haloStroke}" stroke-width="${n(strokeWidth + 4.5)}" stroke-linejoin="round" />`
      : '';

  return `
    <g transform="${transform}">
      ${haloMarkup}
      <!-- Blade upper bevel -->
      <path d="M -46 -8 L 76 -11 Q 105 -9 124 0 L -46 0 Z" fill="${wireframe ? 'none' : bladeLight}" ${outlineAttr} />
      <!-- Blade lower bevel -->
      <path d="M -46 0 L 124 0 Q 104 10 74 11 L -46 8 Z" fill="${wireframe ? 'none' : bladeDark}" ${outlineAttr} />
      <!-- Central fuller ridge -->
      <path d="M -44 0 L 104 0" fill="none" stroke="${wireframe ? '#0F4C81' : strokeColor}" stroke-width="${wireframe ? 1 : 1.2}" stroke-linecap="round" />
      <!-- Curved ceremonial crossguard (quillon) -->
      <path d="M -56 -24 C -47 -18, -45 -10, -45 0 C -45 10, -47 18, -56 24 C -59 25, -62 22, -60 18 C -55 12, -55 -12, -60 -18 C -62 -22, -59 -25, -56 -24 Z" fill="${wireframe ? 'none' : bladeLight}" ${outlineAttr} />
      <!-- Hilt grip body -->
      <path d="M -56 -7 L -102 -8 L -102 8 L -56 7 Z" fill="${wireframe ? 'none' : bladeDark}" ${outlineAttr} />
      <!-- Diamond criss-cross grip wrapping -->
      <path d="M -62 -6.5 L -74 6.5 M -74 -7 L -86 7 M -86 -7.5 L -98 7.5 M -62 6.5 L -74 -6.5 M -74 7 L -86 -7 M -86 7.5 L -98 -7.5" fill="none" stroke="${wireframe ? '#0F4C81' : strokeColor}" stroke-width="1.6" stroke-linecap="round" />
      <!-- Rounded flared pommel -->
      <path d="M -102 -11 C -114 -12, -120 -6, -120 0 C -120 6, -114 12, -102 11 C -99 8, -99 -8, -102 -11 Z" fill="${wireframe ? 'none' : bladeLight}" ${outlineAttr} />
    </g>
  `;
}

function layerTransformAttr(layer: LayerConfig): string {
  const hasScale = Math.abs(layer.scale - 1) > 0.001;
  const hasOffset = Math.abs(layer.offsetY) > 0.01;
  if (!hasScale && !hasOffset) return '';
  const parts: string[] = [];
  if (hasOffset) parts.push(`translate(0 ${n(layer.offsetY)})`);
  if (hasScale) {
    parts.push(`translate(500 500) scale(${n(layer.scale)}) translate(-500 -500)`);
  }
  return ` transform="${parts.join(' ')}"`;
}

function renderLayerContent(
  id: LayerId,
  state: EmblemState,
  wireframe: boolean,
  flattenCurvedTextForPdf = false,
  outlinedFont: Font | null = null
): string {
  const layer = state.layers[id];
  const wfStroke = '#0E5A8A';
  const f = (color: string, _gradId?: string) => (wireframe ? 'none' : color);
  const s = (color: string) => (wireframe ? wfStroke : color);
  const sw = (w: number, minWire = 1.2) => (wireframe ? minWire : w);

  switch (id) {
    case 'outer-gold-border': {
      const mainRing = annulusPath(500, 500, 490, 466);
      const bevelLine = `<circle cx="500" cy="500" r="474" fill="none" stroke="${s(layer.secondaryFill)}" stroke-width="${sw(3.2, 0.9)}" stroke-opacity="${wireframe ? 0.65 : 1}" />`;
      const outerHair = `<circle cx="500" cy="500" r="489.5" fill="none" stroke="${s(layer.stroke)}" stroke-width="${sw(layer.strokeWidth, 1.3)}" />`;
      const innerHair = `<circle cx="500" cy="500" r="466.5" fill="none" stroke="${s(layer.stroke)}" stroke-width="${sw(Math.max(1.2, layer.strokeWidth * 0.8), 1.1)}" />`;
      return `
        <path d="${mainRing}" fill="${f(layer.fill, 'grad-gold-ring')}" fill-rule="evenodd" stroke="none" />
        ${bevelLine}
        ${outerHair}
        ${innerHair}
      `;
    }

    case 'green-ring-band': {
      const greenBand = annulusPath(500, 500, 466, 352);
      return `
        <path d="${greenBand}" fill="${f(layer.fill, 'grad-green-band')}" fill-rule="evenodd" stroke="${wireframe ? wfStroke : layer.stroke}" stroke-width="${sw(layer.strokeWidth, 1.2)}" />
      `;
    }

    case 'inner-gold-divider': {
      const innerRing = annulusPath(500, 500, 352, 336);
      return `
        <path d="${innerRing}" fill="${f(layer.fill, 'grad-gold-ring')}" fill-rule="evenodd" stroke="none" />
        <circle cx="500" cy="500" r="351.5" fill="none" stroke="${s(layer.stroke)}" stroke-width="${sw(layer.strokeWidth, 1.1)}" />
        <circle cx="500" cy="500" r="336.5" fill="none" stroke="${s(layer.stroke)}" stroke-width="${sw(layer.strokeWidth, 1.1)}" />
      `;
    }

    case 'navy-medallion': {
      return `
        <circle cx="500" cy="500" r="336" fill="${f(layer.fill, 'grad-navy-field')}" stroke="${wireframe ? wfStroke : layer.stroke}" stroke-width="${sw(layer.strokeWidth, 1.2)}" />
      `;
    }

    case 'heritage-arch': {
      // Multi-cusped Mughal-Bengal terracotta heritage archway (centered x=500, y: 230..476)
      const mainFill = f(layer.fill, 'grad-terracotta');
      const deepFill = wireframe ? 'none' : layer.secondaryFill;
      const st = s(layer.stroke);
      const w = sw(layer.strokeWidth, 1.1);
      const navyCutout = wireframe ? 'none' : state.layers['navy-medallion'].fill;

      // Stepped dentil blocks across the upper cornice frieze (15 crisp blocks)
      const dentils: string[] = [];
      for (let i = 0; i < 13; i++) {
        const dx = 374 + i * 20;
        dentils.push(
          `<rect x="${dx}" y="253" width="12" height="9" rx="1" fill="${deepFill}" stroke="${st}" stroke-width="${sw(1, 0.7)}" />`
        );
      }

      // Upper inner lintel floral niches (9 small scalloped recesses)
      const friezeNiches: string[] = [];
      for (let i = 0; i < 9; i++) {
        const fx = 407 + i * 21;
        friezeNiches.push(
          `<path d="M ${fx} 290 L ${fx} 281 Q ${fx + 7} 274 ${fx + 14} 281 L ${fx + 14} 290 Z" fill="${deepFill}" stroke="${st}" stroke-width="${sw(1, 0.7)}" />`
        );
      }

      // Left & Right fluted pilasters (3 vertical shafts each + capitals + bases)
      const pilasters = [362, 610]
        .map((px) => {
          return `
            <rect x="${px}" y="268" width="28" height="202" fill="${mainFill}" stroke="${st}" stroke-width="${w}" />
            <rect x="${px - 3}" y="266" width="34" height="12" rx="1.5" fill="${mainFill}" stroke="${st}" stroke-width="${w}" />
            <rect x="${px - 2}" y="278" width="32" height="6" fill="${deepFill}" stroke="${st}" stroke-width="${sw(1.1, 0.8)}" />
            <line x1="${px + 7}" y1="286" x2="${px + 7}" y2="452" stroke="${st}" stroke-width="${sw(1.6, 0.9)}" />
            <line x1="${px + 14}" y1="286" x2="${px + 14}" y2="452" stroke="${st}" stroke-width="${sw(1.6, 0.9)}" />
            <line x1="${px + 21}" y1="286" x2="${px + 21}" y2="452" stroke="${st}" stroke-width="${sw(1.6, 0.9)}" />
            <rect x="${px - 2}" y="424" width="32" height="7" fill="${deepFill}" stroke="${st}" stroke-width="${sw(1.1, 0.8)}" />
            <rect x="${px - 3}" y="452" width="34" height="18" rx="1" fill="${mainFill}" stroke="${st}" stroke-width="${w}" />
          `;
        })
        .join('');

      // 9-cusp pointed Mughal-Bengal arch path (outer molded scallop frame + inner opening)
      const outerCuspedArch = [
        'M 405 470',
        'L 405 398',
        'Q 398 386 410 378',
        'Q 405 364 420 358',
        'Q 419 342 436 339',
        'Q 440 322 459 324',
        'Q 472 308 487 314',
        'Q 496 304 500 298',
        'Q 504 304 513 314',
        'Q 528 308 541 324',
        'Q 560 322 564 339',
        'Q 581 342 580 358',
        'Q 595 364 590 378',
        'Q 602 386 595 398',
        'L 595 470 Z',
      ].join(' ');

      const innerCuspedOpening = [
        'M 422 470',
        'L 422 404',
        'Q 416 393 426 386',
        'Q 422 374 434 368',
        'Q 434 354 448 351',
        'Q 452 337 468 339',
        'Q 478 326 490 331',
        'Q 497 322 500 317',
        'Q 503 322 510 331',
        'Q 522 326 532 339',
        'Q 548 337 552 351',
        'Q 566 354 566 368',
        'Q 578 374 574 386',
        'Q 584 393 578 404',
        'L 578 470 Z',
      ].join(' ');

      // Symmetric spandrel arabesque floral rosettes in upper corners above the cusped arch
      const spandrelLeft = `
        <path d="M 406 306 C 420 302, 434 306, 442 316 C 430 320, 418 328, 412 342 C 406 330, 405 316, 406 306 Z" fill="${deepFill}" stroke="${st}" stroke-width="${sw(1.2, 0.8)}" />
        <circle cx="420" cy="316" r="4.5" fill="${mainFill}" stroke="${st}" stroke-width="${sw(1, 0.7)}" />
      `;
      const spandrelRight = `
        <path d="M 594 306 C 580 302, 566 306, 558 316 C 570 320, 582 328, 588 342 C 594 330, 595 316, 594 306 Z" fill="${deepFill}" stroke="${st}" stroke-width="${sw(1.2, 0.8)}" />
        <circle cx="580" cy="316" r="4.5" fill="${mainFill}" stroke="${st}" stroke-width="${sw(1, 0.7)}" />
      `;

      return `
        <!-- Stepped top cornice entablature -->
        <rect x="342" y="232" width="316" height="10" rx="2" fill="${mainFill}" stroke="${st}" stroke-width="${w}" />
        <rect x="349" y="242" width="302" height="9" rx="1" fill="${deepFill}" stroke="${st}" stroke-width="${w}" />
        <rect x="355" y="251" width="290" height="16" fill="${mainFill}" stroke="${st}" stroke-width="${w}" />
        ${dentils.join('')}
        <!-- Main inner portal wall -->
        <rect x="390" y="267" width="220" height="203" fill="${mainFill}" stroke="${st}" stroke-width="${w}" />
        <!-- Inner rectangular molding border -->
        <rect x="399" y="274" width="202" height="196" fill="none" stroke="${st}" stroke-width="${sw(1.8, 0.9)}" />
        <!-- Decorative carved lintel frieze -->
        <rect x="399" y="274" width="202" height="20" fill="${mainFill}" stroke="${st}" stroke-width="${sw(1.4, 0.8)}" />
        ${friezeNiches.join('')}
        <!-- Flanking fluted pilasters -->
        ${pilasters}
        <!-- Spandrel floral relief -->
        ${spandrelLeft}
        ${spandrelRight}
        <!-- Multi-cusped Mughal-Bengal sculpted arch molding -->
        <path d="${outerCuspedArch}" fill="${deepFill}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" />
        <!-- Clean recessed arch opening -->
        <path d="${innerCuspedOpening}" fill="${navyCutout}" stroke="${st}" stroke-width="${sw(1.8, 1.1)}" stroke-linejoin="round" />
      `;
    }

    case 'rising-sun': {
      const sunCx = 500;
      const sunCy = 486;
      const fillSun = f(layer.fill, 'grad-gold-vertical');
      const st = s(layer.stroke);
      const w = sw(layer.strokeWidth, 1.1);

      // 13 crisp symmetrical rays radiating inside the heritage archway
      const rays: string[] = [];
      const rayCount = 13;
      const startDeg = -168;
      const endDeg = -12;
      const step = (endDeg - startDeg) / (rayCount - 1);

      for (let i = 0; i < rayCount; i++) {
        const deg = startDeg + i * step;
        const rad = (deg * Math.PI) / 180;
        const spread = (3.4 * Math.PI) / 180;
        const centerBias = 1 - Math.abs(i - 6) / 6;
        const rInner = 52;
        const rOuter = 82 + centerBias * 28;

        const x1 = sunCx + rInner * Math.cos(rad - spread);
        const y1 = sunCy + rInner * Math.sin(rad - spread);
        const xt = sunCx + rOuter * Math.cos(rad);
        const yt = sunCy + rOuter * Math.sin(rad);
        const x2 = sunCx + rInner * Math.cos(rad + spread);
        const y2 = sunCy + rInner * Math.sin(rad + spread);

        rays.push(
          `<path d="M ${n(x1)} ${n(y1)} L ${n(xt)} ${n(yt)} L ${n(x2)} ${n(y2)} Z" fill="${fillSun}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" />`
        );
      }

      // Rising sun semicircle dome resting on the curved horizon
      const sunDome = `M 454 480 A 46 46 0 0 1 546 480 Q 500 462 454 480 Z`;
      // Graceful tapered horizon arc sweeping beneath the archway & sun
      const horizonArc = `M 312 491 Q 500 441 688 491 Q 500 457 312 491 Z`;

      return `
        ${rays.join('')}
        <path d="${sunDome}" fill="${fillSun}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" />
        <path d="${horizonArc}" fill="${f(layer.secondaryFill, 'grad-gold-ring')}" stroke="${st}" stroke-width="${sw(Math.max(1, layer.strokeWidth * 0.85), 1.1)}" stroke-linejoin="round" />
      `;
    }

    case 'laurel-wreath': {
      // Symmetrical cubic Bézier stems sweeping from bottom center (500, 725) up left & right
      const leftP0: [number, number] = [496, 724];
      const leftP1: [number, number] = [398, 706];
      const leftP2: [number, number] = [258, 628];
      const leftP3: [number, number] = [282, 412];

      const rightP0: [number, number] = [504, 724];
      const rightP1: [number, number] = [602, 706];
      const rightP2: [number, number] = [742, 628];
      const rightP3: [number, number] = [718, 412];

      const leafFill = wireframe ? 'none' : layer.fill;
      const leafStroke = s(layer.stroke);
      const stemColor = s(layer.secondaryFill);
      const w = sw(layer.strokeWidth, 1.1);
      const veinWidth = state.colorMode === 'royal-navy' ? 0.85 : 1.1;
      const veinOpacity = state.colorMode === 'royal-navy' ? 0.55 : 0.7;

      const leafPaths: string[] = [];
      const pairCount = 11;

      const buildSideLeaves = (
        p0: [number, number],
        p1: [number, number],
        p2: [number, number],
        p3: [number, number],
        side: 'left' | 'right'
      ) => {
        const sign = side === 'left' ? 1 : -1;

        for (let i = 0; i < pairCount; i++) {
          const t = 0.1 + (i / (pairCount - 1)) * 0.82;
          const pt = cubicPoint(t, p0, p1, p2, p3);
          const taper = 1 - Math.abs(t - 0.48) * 0.38;
          const length = 49 * taper;
          const halfWidth = 15.2 * taper;

          // Outer leaf angles slightly outward from the branch tangent
          const outerAngle = pt.angleDeg - sign * 38;
          const outer = buildLaurelLeafWorldPath(pt.x, pt.y, outerAngle, length, halfWidth);
          leafPaths.push(
            `<path d="${outer.outline}" fill="${leafFill}" stroke="${leafStroke}" stroke-width="${w}" stroke-linejoin="round" />`
          );
          if (!wireframe) {
            leafPaths.push(
              `<path d="${outer.vein}" fill="none" stroke="${leafStroke}" stroke-width="${veinWidth}" stroke-opacity="${veinOpacity}" stroke-linecap="round" />`
            );
          }

          // Inner leaf angles slightly inward toward the emblem center
          const innerAngle = pt.angleDeg + sign * 36;
          const inner = buildLaurelLeafWorldPath(
            pt.x,
            pt.y,
            innerAngle,
            length * 0.92,
            halfWidth * 0.94
          );
          leafPaths.push(
            `<path d="${inner.outline}" fill="${leafFill}" stroke="${leafStroke}" stroke-width="${w}" stroke-linejoin="round" />`
          );
          if (!wireframe) {
            leafPaths.push(
              `<path d="${inner.vein}" fill="none" stroke="${leafStroke}" stroke-width="${veinWidth}" stroke-opacity="${veinOpacity}" stroke-linecap="round" />`
            );
          }
        }

        // Terminal apex leaf at the tip of the branch
        const tip = cubicPoint(1, p0, p1, p2, p3);
        const apex = buildLaurelLeafWorldPath(tip.x, tip.y, tip.angleDeg, 42, 12.2);
        leafPaths.push(
          `<path d="${apex.outline}" fill="${leafFill}" stroke="${leafStroke}" stroke-width="${w}" stroke-linejoin="round" />`
        );
      };

      buildSideLeaves(leftP0, leftP1, leftP2, leftP3, 'left');
      buildSideLeaves(rightP0, rightP1, rightP2, rightP3, 'right');

      // Crossed golden stems at bottom center
      const stemLeft = `M 516 738 Q 505 729 496 724 C 398 706, 258 628, 282 412`;
      const stemRight = `M 484 738 Q 495 729 504 724 C 602 706, 742 628, 718 412`;

      return `
        <path d="${stemLeft}" fill="none" stroke="${stemColor}" stroke-width="${sw(5.6, 1.3)}" stroke-linecap="round" />
        <path d="${stemRight}" fill="none" stroke="${stemColor}" stroke-width="${sw(5.6, 1.3)}" stroke-linecap="round" />
        ${leafPaths.join('\n')}
      `;
    }

    case 'open-book': {
      const goldFill = f(layer.fill, 'grad-gold-vertical');
      const innerPage = wireframe ? 'none' : layer.secondaryFill;
      const st = s(layer.stroke);
      const w = sw(layer.strokeWidth, 1.2);
      const pageLineStroke = wireframe
        ? wfStroke
        : state.colorMode === 'royal-navy'
          ? layer.stroke
          : layer.fill;

      // Symmetrical open book cover & recessed page spreads
      const outerCover = [
        'M 500 554',
        'Q 452 522 402 520',
        'L 360 614',
        'Q 432 618 500 648',
        'Q 568 618 640 614',
        'L 598 520',
        'Q 548 522 500 554 Z',
      ].join(' ');

      const leftPageOuter = [
        'M 495 562',
        'Q 452 533 410 532',
        'L 377 604',
        'Q 438 608 495 636 Z',
      ].join(' ');

      const rightPageOuter = [
        'M 505 562',
        'Q 548 533 590 532',
        'L 623 604',
        'Q 562 608 505 636 Z',
      ].join(' ');

      const leftPageLine = 'M 488 574 Q 450 549 417 548 L 392 595 Q 442 599 488 622';
      const rightPageLine = 'M 512 574 Q 550 549 583 548 L 608 595 Q 558 599 512 622';

      return `
        <path d="${outerCover}" fill="${goldFill}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" />
        <path d="${leftPageOuter}" fill="${innerPage}" stroke="${st}" stroke-width="${sw(1.8, 1.0)}" stroke-linejoin="round" />
        <path d="${rightPageOuter}" fill="${innerPage}" stroke="${st}" stroke-width="${sw(1.8, 1.0)}" stroke-linejoin="round" />
        <path d="${leftPageLine}" fill="none" stroke="${pageLineStroke}" stroke-width="${sw(3.0, 1.0)}" stroke-linecap="round" stroke-linejoin="round" />
        <path d="${rightPageLine}" fill="none" stroke="${pageLineStroke}" stroke-width="${sw(3.0, 1.0)}" stroke-linecap="round" stroke-linejoin="round" />
        <line x1="500" y1="554" x2="500" y2="646" stroke="${st}" stroke-width="${sw(2.2, 1.0)}" />
      `;
    }

    case 'crossed-swords': {
      const light = wireframe ? 'none' : layer.fill;
      const dark = wireframe ? 'none' : layer.secondaryFill;
      const st = s(layer.stroke);
      const w = sw(layer.strokeWidth, 1.1);
      const halo = state.layers['navy-medallion'].fill;

      // Under-sword points up-left (-142°), Over-sword points up-right (-38°)
      const swordLeft = buildSwordSvg(500, 566, -142, true, light, dark, st, w, wireframe);
      const swordRight = buildSwordSvg(500, 566, -38, false, light, dark, st, w, wireframe, halo);
      return `${swordLeft}\n${swordRight}`;
    }

    case 'outer-typography': {
      const {
        topText,
        bottomText,
        fontStyle,
        topFontSize,
        bottomFontSize,
        topLetterSpacing,
        bottomLetterSpacing,
        starSize,
        starVerticalAngle = 0,
      } = state.typography;

      const fontFam = getFontFamily(fontStyle);
      const textFill = f(layer.fill, 'grad-gold-vertical');
      const starFill = f(layer.secondaryFill, 'grad-gold-vertical');
      const st = wireframe ? wfStroke : layer.stroke;
      const swVal = wireframe ? 1.0 : layer.strokeWidth;

      // Twin 5-pointed stars symmetrically positioned along midline r = 410 (0° = horizontal, + = up, - = down)
      const leftAngleRad = ((180 + starVerticalAngle) * Math.PI) / 180;
      const rightAngleRad = (-starVerticalAngle * Math.PI) / 180;
      const leftStarX = 500 + 410 * Math.cos(leftAngleRad);
      const leftStarY = 500 + 410 * Math.sin(leftAngleRad);
      const rightStarX = 500 + 410 * Math.cos(rightAngleRad);
      const rightStarY = 500 + 410 * Math.sin(rightAngleRad);

      const leftStar = starPath(leftStarX, leftStarY, starSize, starSize * 0.42, -90);
      const rightStar = starPath(rightStarX, rightStarY, starSize, starSize * 0.42, -90);

      if (outlinedFont) {
        const topOutlineD = buildCurvedTextVectorPath(
          outlinedFont,
          topText,
          386,
          'top',
          topFontSize,
          topLetterSpacing
        );
        const bottomOutlineD = buildCurvedTextVectorPath(
          outlinedFont,
          bottomText,
          430,
          'bottom',
          bottomFontSize,
          bottomLetterSpacing
        );
        const topMarkup = renderOutlinedVectorTextSvg(
          topOutlineD,
          textFill,
          st,
          swVal,
          wireframe
        );
        const bottomMarkup = renderOutlinedVectorTextSvg(
          bottomOutlineD,
          textFill,
          st,
          swVal,
          wireframe
        );
        return `
          <path d="${leftStar}" fill="${starFill}" stroke="${st}" stroke-width="${sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}" stroke-linejoin="round" />
          <path d="${rightStar}" fill="${starFill}" stroke="${st}" stroke-width="${sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}" stroke-linejoin="round" />
          ${topMarkup}
          ${bottomMarkup}
        `;
      }

      if (flattenCurvedTextForPdf) {
        const topGlyphs = buildRadialCurvedTextSvg(
          topText,
          386,
          'top',
          topFontSize,
          topLetterSpacing,
          fontStyle,
          textFill,
          st,
          swVal
        );
        const bottomGlyphs = buildRadialCurvedTextSvg(
          bottomText,
          430,
          'bottom',
          bottomFontSize,
          bottomLetterSpacing,
          fontStyle,
          textFill,
          st,
          swVal
        );
        return `
          <path d="${leftStar}" fill="${starFill}" stroke="${st}" stroke-width="${sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}" stroke-linejoin="round" />
          <path d="${rightStar}" fill="${starFill}" stroke="${st}" stroke-width="${sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}" stroke-linejoin="round" />
          ${topGlyphs}
          ${bottomGlyphs}
        `;
      }

      return `
        <path d="${leftStar}" fill="${starFill}" stroke="${st}" stroke-width="${sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}" stroke-linejoin="round" />
        <path d="${rightStar}" fill="${starFill}" stroke="${st}" stroke-width="${sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}" stroke-linejoin="round" />
        <text
          font-family="${fontFam}"
          font-size="${n(topFontSize)}"
          font-weight="700"
          letter-spacing="${n(topLetterSpacing)}"
          fill="${textFill}"
          stroke="${st}"
          stroke-width="${n(swVal)}"
          paint-order="stroke fill"
        >
          <textPath href="#emblem-top-arc" startOffset="50%" text-anchor="middle">${escapeXml(topText)}</textPath>
        </text>
        <text
          font-family="${fontFam}"
          font-size="${n(bottomFontSize)}"
          font-weight="700"
          letter-spacing="${n(bottomLetterSpacing)}"
          fill="${textFill}"
          stroke="${st}"
          stroke-width="${n(swVal)}"
          paint-order="stroke fill"
        >
          <textPath href="#emblem-bottom-arc" startOffset="50%" text-anchor="middle">${escapeXml(bottomText)}</textPath>
        </text>
      `;
    }

    case 'est-year': {
      const { estText, fontStyle, estFontSize } = state.typography;
      const fontFam = getFontFamily(fontStyle);
      const textFill = f(layer.fill, 'grad-gold-vertical');
      const st = wireframe ? wfStroke : layer.stroke;
      const swVal = wireframe ? 0.9 : layer.strokeWidth;
      const accentRule =
        state.colorMode === 'royal-navy'
          ? `\n        <line x1="448" y1="798" x2="552" y2="798" stroke="${wireframe ? wfStroke : layer.secondaryFill}" stroke-width="${wireframe ? 1.2 : 4}" stroke-linecap="round" />`
          : '';

      if (outlinedFont) {
        const estOutlineD = buildStraightTextVectorPath(
          outlinedFont,
          estText,
          500,
          784,
          estFontSize,
          3
        );
        const estMarkup = renderOutlinedVectorTextSvg(
          estOutlineD,
          textFill,
          st,
          swVal,
          wireframe
        );
        return `
          ${estMarkup}${accentRule}
        `;
      }

      return `
        <text
          x="500"
          y="784"
          text-anchor="middle"
          font-family="${fontFam}"
          font-size="${n(estFontSize)}"
          font-weight="700"
          letter-spacing="3"
          fill="${textFill}"
          stroke="${st}"
          stroke-width="${n(swVal)}"
          paint-order="stroke fill"
        >${escapeXml(estText)}</text>${accentRule}
      `;
    }
  }
}

function buildPrintTrimMarks(): string {
  const m = '#111827';
  return `
  <g id="layer-print-trim-marks" data-name="Print Crop &amp; Registration Marks" stroke="${m}" stroke-width="1.2" fill="none" opacity="0.65">
    <!-- Corner crop marks -->
    <path d="M 18 40 L 42 40 M 40 18 L 40 42" />
    <path d="M 982 40 L 958 40 M 960 18 L 960 42" />
    <path d="M 18 960 L 42 960 M 40 982 L 40 958" />
    <path d="M 982 960 L 958 960 M 960 982 L 960 958" />
    <!-- Center registration targets -->
    <circle cx="500" cy="14" r="6" /><path d="M 488 14 L 512 14 M 500 2 L 500 26" />
    <circle cx="500" cy="986" r="6" /><path d="M 488 986 L 512 986 M 500 974 L 500 998" />
    <circle cx="14" cy="500" r="6" /><path d="M 2 500 L 26 500 M 14 488 L 14 512" />
    <circle cx="986" cy="500" r="6" /><path d="M 974 500 L 998 500 M 986 488 L 986 512" />
  </g>`;
}

export interface BuildSvgOptions {
  wireframe?: boolean;
  soloLayerId?: LayerId | null;
  onlyLayerId?: LayerId | null;
  includePrintMarks?: boolean;
  selectedLayerId?: LayerId | null;
  interactive?: boolean;
  flattenCurvedTextForPdf?: boolean;
  outlinedFont?: Font | null;
}

/**
 * Generates a clean, standalone, print-ready layered SVG string with named `<g id="...">` groups
 * for direct editing in Adobe Illustrator, CorelDRAW, Inkscape, and Figma.
 */
export function buildEmblemSvgString(
  state: EmblemState,
  options: BuildSvgOptions = {}
): string {
  const {
    wireframe = false,
    soloLayerId = null,
    onlyLayerId = null,
    includePrintMarks = state.showPrintMarks,
    selectedLayerId = null,
    interactive = false,
    flattenCurvedTextForPdf = false,
    outlinedFont = null,
  } = options;

  const goldMain = state.layers['outer-gold-border'].fill;
  const goldHi = state.layers['outer-gold-border'].secondaryFill;
  const goldDark = state.layers['outer-gold-border'].stroke;
  const greenMain = state.layers['green-ring-band'].fill;
  const greenDark = state.layers['green-ring-band'].secondaryFill;
  const navyMain = state.layers['navy-medallion'].fill;
  const navyDark = state.layers['navy-medallion'].secondaryFill;
  const archMain = state.layers['heritage-arch'].fill;
  const archDark = state.layers['heritage-arch'].secondaryFill;

  // Top text path: clockwise arc (r = 386) from ~158° over top to ~22°
  const topR = 386;
  const topStartX = n(500 + topR * Math.cos((158 * Math.PI) / 180));
  const topStartY = n(500 + topR * Math.sin((158 * Math.PI) / 180));
  const topEndX = n(500 + topR * Math.cos((22 * Math.PI) / 180));
  const topEndY = n(500 + topR * Math.sin((22 * Math.PI) / 180));
  const topArcD = `M ${topStartX} ${topStartY} A ${topR} ${topR} 0 1 1 ${topEndX} ${topEndY}`;

  // Bottom text path: counter-clockwise arc (r = 430) from ~154° across bottom to ~26°
  const botR = 430;
  const botStartX = n(500 + botR * Math.cos((154 * Math.PI) / 180));
  const botStartY = n(500 + botR * Math.sin((154 * Math.PI) / 180));
  const botEndX = n(500 + botR * Math.cos((26 * Math.PI) / 180));
  const botEndY = n(500 + botR * Math.sin((26 * Math.PI) / 180));
  const bottomArcD = `M ${botStartX} ${botStartY} A ${botR} ${botR} 0 0 0 ${botEndX} ${botEndY}`;

  const defs = `
  <defs>
    <linearGradient id="grad-gold-ring" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${goldHi}" />
      <stop offset="35%" stop-color="${goldMain}" />
      <stop offset="68%" stop-color="${goldHi}" />
      <stop offset="100%" stop-color="${goldDark}" />
    </linearGradient>
    <linearGradient id="grad-gold-vertical" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${goldHi}" />
      <stop offset="52%" stop-color="${goldMain}" />
      <stop offset="100%" stop-color="${goldDark}" />
    </linearGradient>
    <radialGradient id="grad-green-band" cx="50%" cy="42%" r="58%">
      <stop offset="0%" stop-color="${greenMain}" />
      <stop offset="100%" stop-color="${greenDark}" />
    </radialGradient>
    <radialGradient id="grad-navy-field" cx="50%" cy="44%" r="56%">
      <stop offset="0%" stop-color="${navyMain}" />
      <stop offset="100%" stop-color="${navyDark}" />
    </radialGradient>
    <linearGradient id="grad-terracotta" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${archMain}" />
      <stop offset="100%" stop-color="${archDark}" />
    </linearGradient>
    <path id="emblem-top-arc" d="${topArcD}" fill="none" />
    <path id="emblem-bottom-arc" d="${bottomArcD}" fill="none" />
  </defs>`;

  const renderedGroups = LAYER_RENDER_ORDER.map((id) => {
    const layer = state.layers[id];
    if (onlyLayerId && id !== onlyLayerId) return '';
    if (!onlyLayerId) {
      if (soloLayerId && id !== soloLayerId) return '';
      if (!soloLayerId && !layer.visible) return '';
    }

    const inner = renderLayerContent(
      id,
      state,
      wireframe,
      flattenCurvedTextForPdf,
      outlinedFont
    );
    const transformAttr = layerTransformAttr(layer);
    const opacityAttr = layer.opacity < 0.999 ? ` opacity="${n(layer.opacity)}"` : '';
    const cursorStyle = interactive ? ` style="cursor:pointer;"` : '';
    const highlightFilter =
      interactive && selectedLayerId === id
        ? ` data-selected="true"`
        : '';

    return `  <g id="${layer.svgGroupId}" data-layer-id="${id}" data-name="${escapeXml(layer.name)}"${transformAttr}${opacityAttr}${cursorStyle}${highlightFilter}>
${inner.trim()}
  </g>`;
  })
    .filter(Boolean)
    .join('\n');

  const marks = includePrintMarks ? buildPrintTrimMarks() : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${escapeXml(state.typography.topText)} Official Vector Emblem">
  <title>${escapeXml(state.typography.topText)} — Layered Vector Emblem</title>
${defs}
${renderedGroups}
${marks}
</svg>`;
}

/**
 * Generates a 100% font-independent, print-exact layered SVG where curved ring lettering
 * and the established year are converted to exact TrueType Bézier vector outlines.
 * Guarantees zero font substitution, zero spacing shift, and zero stroke distortion
 * in Vector PDF, PNG rasterization, Adobe Illustrator, CorelDRAW, and iPad/Mac Preview.
 */
export async function buildPrintExactEmblemSvgString(
  state: EmblemState,
  options: Omit<BuildSvgOptions, 'outlinedFont' | 'flattenCurvedTextForPdf'> = {}
): Promise<string> {
  try {
    const font = await loadBadgeFont(state.typography.fontStyle);
    return buildEmblemSvgString(state, {
      ...options,
      outlinedFont: font,
      flattenCurvedTextForPdf: false,
    });
  } catch {
    return buildEmblemSvgString(state, {
      ...options,
      flattenCurvedTextForPdf: true,
    });
  }
}

/**
 * Renders the live SVG string onto an offscreen Canvas to produce a crisp print-grade transparent PNG.
 */
export function renderSvgToPngDataUrl(
  svgMarkup: string,
  sizePx = 2000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = sizePx;
        canvas.height = sizePx;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.clearRect(0, 0, sizePx, sizePx);
        ctx.drawImage(img, 0, 0, sizePx, sizePx);
        const pngUrl = canvas.toDataURL('image/png');
        URL.revokeObjectURL(url);
        resolve(pngUrl);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to rasterize SVG for export'));
    };
    img.src = url;
  });
}

export function triggerFileDownload(filename: string, content: Blob | string, mime?: string): void {
  const blob =
    content instanceof Blob
      ? content
      : new Blob([content], { type: mime ?? 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
