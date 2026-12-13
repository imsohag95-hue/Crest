import React, { useMemo } from 'react';
import type { BadgeFontStyle, EmblemState, LayerConfig, LayerId } from '../types/emblem';
import { LAYER_RENDER_ORDER } from '../lib/emblemConfig';

const n = (v: number) => Number(v.toFixed(2));

function getFontFamily(style: BadgeFontStyle): string {
  if (style === 'cinzel') return "'Cinzel', Georgia, serif";
  if (style === 'sans') return "'Plus Jakarta Sans', Arial, sans-serif";
  return "'Oswald', 'Arial Narrow', Arial, sans-serif";
}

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
    pts.push(`${i === 0 ? 'M' : 'L'} ${n(cx + r * Math.cos(rad))} ${n(cy + r * Math.sin(rad))}`);
  }
  return `${pts.join(' ')} Z`;
}

function cubicPoint(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number]
) {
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

  return { x, y, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI };
}

function buildLaurelLeafWorldPath(
  originX: number,
  originY: number,
  angleDeg: number,
  length: number,
  halfWidth: number
) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const pt = (lx: number, ly: number) =>
    `${n(originX + lx * cos - ly * sin)} ${n(originY + lx * sin + ly * cos)}`;

  return {
    outline: [
      `M ${pt(0, 0)}`,
      `C ${pt(length * 0.28, -halfWidth * 1.22)}, ${pt(length * 0.72, -halfWidth * 1.0)}, ${pt(length, 0)}`,
      `C ${pt(length * 0.72, halfWidth * 1.0)}, ${pt(length * 0.28, halfWidth * 1.22)}, ${pt(0, 0)} Z`,
    ].join(' '),
    vein: `M ${pt(length * 0.08, 0)} L ${pt(length * 0.78, 0)}`,
  };
}

function getLayerTransform(layer: LayerConfig): string | undefined {
  const hasScale = Math.abs(layer.scale - 1) > 0.001;
  const hasOffset = Math.abs(layer.offsetY) > 0.01;
  if (!hasScale && !hasOffset) return undefined;
  const parts: string[] = [];
  if (hasOffset) parts.push(`translate(0 ${n(layer.offsetY)})`);
  if (hasScale) parts.push(`translate(500 500) scale(${n(layer.scale)}) translate(-500 -500)`);
  return parts.join(' ');
}

interface SwordElementProps {
  cx: number;
  cy: number;
  angleDeg: number;
  flipY: boolean;
  bladeLight: string;
  bladeDark: string;
  strokeColor: string;
  strokeWidth: number;
  wireframe: boolean;
  haloStroke?: string;
}

const SwordElement: React.FC<SwordElementProps> = ({
  cx,
  cy,
  angleDeg,
  flipY,
  bladeLight,
  bladeDark,
  strokeColor,
  strokeWidth,
  wireframe,
  haloStroke,
}) => {
  const transform = `translate(${n(cx)} ${n(cy)}) rotate(${n(angleDeg)})${flipY ? ' scale(1,-1)' : ''}`;
  const st = wireframe ? '#0E5A8A' : strokeColor;
  const sw = wireframe ? 1.3 : n(strokeWidth);

  return (
    <g transform={transform}>
      {!wireframe && haloStroke && (
        <path
          d="M -52 -5 L 78 -11 Q 108 -9 124 0 Q 106 10 74 11 L -52 6 Z"
          fill="none"
          stroke={haloStroke}
          strokeWidth={n(strokeWidth + 4.5)}
          strokeLinejoin="round"
        />
      )}
      <path
        d="M -46 -8 L 76 -11 Q 105 -9 124 0 L -46 0 Z"
        fill={wireframe ? 'none' : bladeLight}
        stroke={st}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <path
        d="M -46 0 L 124 0 Q 104 10 74 11 L -46 8 Z"
        fill={wireframe ? 'none' : bladeDark}
        stroke={st}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <path
        d="M -44 0 L 104 0"
        fill="none"
        stroke={st}
        strokeWidth={wireframe ? 1 : 1.2}
        strokeLinecap="round"
      />
      <path
        d="M -56 -24 C -47 -18, -45 -10, -45 0 C -45 10, -47 18, -56 24 C -59 25, -62 22, -60 18 C -55 12, -55 -12, -60 -18 C -62 -22, -59 -25, -56 -24 Z"
        fill={wireframe ? 'none' : bladeLight}
        stroke={st}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <path
        d="M -56 -7 L -102 -8 L -102 8 L -56 7 Z"
        fill={wireframe ? 'none' : bladeDark}
        stroke={st}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <path
        d="M -62 -6.5 L -74 6.5 M -74 -7 L -86 7 M -86 -7.5 L -98 7.5 M -62 6.5 L -74 -6.5 M -74 7 L -86 -7 M -86 7.5 L -98 -7.5"
        fill="none"
        stroke={st}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <path
        d="M -102 -11 C -114 -12, -120 -6, -120 0 C -120 6, -114 12, -102 11 C -99 8, -99 -8, -102 -11 Z"
        fill={wireframe ? 'none' : bladeLight}
        stroke={st}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
    </g>
  );
};

export interface EmblemSvgProps {
  state: EmblemState;
  idPrefix?: string;
  wireframe?: boolean;
  soloLayerId?: LayerId | null;
  selectedLayerId?: LayerId | null;
  onSelectLayer?: (id: LayerId) => void;
  showPrintMarks?: boolean;
  className?: string;
}

export const EmblemSvg: React.FC<EmblemSvgProps> = ({
  state,
  idPrefix = 'live',
  wireframe = false,
  soloLayerId = null,
  selectedLayerId = null,
  onSelectLayer,
  showPrintMarks = state.showPrintMarks,
  className = 'w-full h-full',
}) => {
  const wfStroke = '#0E5A8A';

  const goldMain = state.layers['outer-gold-border'].fill;
  const goldHi = state.layers['outer-gold-border'].secondaryFill;
  const goldDark = state.layers['outer-gold-border'].stroke;
  const greenMain = state.layers['green-ring-band'].fill;
  const greenDark = state.layers['green-ring-band'].secondaryFill;
  const navyMain = state.layers['navy-medallion'].fill;
  const navyDark = state.layers['navy-medallion'].secondaryFill;
  const archMain = state.layers['heritage-arch'].fill;
  const archDark = state.layers['heritage-arch'].secondaryFill;

  const staticGeometry = useMemo(() => {
    const topR = 386;
    const topArcD = `M ${n(500 + topR * Math.cos((158 * Math.PI) / 180))} ${n(500 + topR * Math.sin((158 * Math.PI) / 180))} A ${topR} ${topR} 0 1 1 ${n(500 + topR * Math.cos((22 * Math.PI) / 180))} ${n(500 + topR * Math.sin((22 * Math.PI) / 180))}`;

    const botR = 430;
    const bottomArcD = `M ${n(500 + botR * Math.cos((154 * Math.PI) / 180))} ${n(500 + botR * Math.sin((154 * Math.PI) / 180))} A ${botR} ${botR} 0 0 0 ${n(500 + botR * Math.cos((26 * Math.PI) / 180))} ${n(500 + botR * Math.sin((26 * Math.PI) / 180))}`;

    const outerGoldRing = annulusPath(500, 500, 490, 466);
    const greenRing = annulusPath(500, 500, 466, 352);
    const innerGoldRing = annulusPath(500, 500, 352, 336);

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
      rays.push(
        `M ${n(500 + rInner * Math.cos(rad - spread))} ${n(486 + rInner * Math.sin(rad - spread))} L ${n(500 + rOuter * Math.cos(rad))} ${n(486 + rOuter * Math.sin(rad))} L ${n(500 + rInner * Math.cos(rad + spread))} ${n(486 + rInner * Math.sin(rad + spread))} Z`
      );
    }

    const leaves: Array<{ outline: string; vein: string }> = [];
    const buildSide = (
      p0: [number, number],
      p1: [number, number],
      p2: [number, number],
      p3: [number, number],
      side: 'left' | 'right'
    ) => {
      const sign = side === 'left' ? 1 : -1;
      const pairCount = 11;
      for (let i = 0; i < pairCount; i++) {
        const t = 0.1 + (i / (pairCount - 1)) * 0.82;
        const pt = cubicPoint(t, p0, p1, p2, p3);
        const taper = 1 - Math.abs(t - 0.48) * 0.38;
        const length = 49 * taper;
        const halfWidth = 15.2 * taper;
        leaves.push(buildLaurelLeafWorldPath(pt.x, pt.y, pt.angleDeg - sign * 38, length, halfWidth));
        leaves.push(
          buildLaurelLeafWorldPath(pt.x, pt.y, pt.angleDeg + sign * 36, length * 0.92, halfWidth * 0.94)
        );
      }
      const tip = cubicPoint(1, p0, p1, p2, p3);
      leaves.push(buildLaurelLeafWorldPath(tip.x, tip.y, tip.angleDeg, 42, 12.2));
    };

    buildSide([496, 724], [398, 706], [258, 628], [282, 412], 'left');
    buildSide([504, 724], [602, 706], [742, 628], [718, 412], 'right');

    return {
      topArcD,
      bottomArcD,
      outerGoldRing,
      greenRing,
      innerGoldRing,
      rays,
      leaves,
    };
  }, []);

  const f = (color: string, _gradSuffix?: string) => (wireframe ? 'none' : color);
  const s = (color: string) => (wireframe ? wfStroke : color);
  const sw = (w: number, minWire = 1.2) => (wireframe ? minWire : w);

  const renderLayer = (id: LayerId) => {
    const layer = state.layers[id];
    if (soloLayerId && id !== soloLayerId) return null;
    if (!soloLayerId && !layer.visible) return null;

    const isSelected = Boolean(onSelectLayer && selectedLayerId === id);

    let content: React.ReactNode = null;

    switch (id) {
      case 'outer-gold-border': {
        content = (
          <>
            <path d={staticGeometry.outerGoldRing} fill={f(layer.fill, 'gold-ring')} fillRule="evenodd" stroke="none" />
            <circle
              cx={500}
              cy={500}
              r={474}
              fill="none"
              stroke={s(layer.secondaryFill)}
              strokeWidth={sw(3.2, 0.9)}
              strokeOpacity={wireframe ? 0.65 : 1}
            />
            <circle cx={500} cy={500} r={489.5} fill="none" stroke={s(layer.stroke)} strokeWidth={sw(layer.strokeWidth, 1.3)} />
            <circle
              cx={500}
              cy={500}
              r={466.5}
              fill="none"
              stroke={s(layer.stroke)}
              strokeWidth={sw(Math.max(1.2, layer.strokeWidth * 0.8), 1.1)}
            />
          </>
        );
        break;
      }

      case 'green-ring-band':
        content = (
          <path
            d={staticGeometry.greenRing}
            fill={f(layer.fill, 'green-band')}
            fillRule="evenodd"
            stroke={wireframe ? wfStroke : layer.stroke}
            strokeWidth={sw(layer.strokeWidth, 1.2)}
          />
        );
        break;

      case 'inner-gold-divider':
        content = (
          <>
            <path d={staticGeometry.innerGoldRing} fill={f(layer.fill, 'gold-ring')} fillRule="evenodd" stroke="none" />
            <circle cx={500} cy={500} r={351.5} fill="none" stroke={s(layer.stroke)} strokeWidth={sw(layer.strokeWidth, 1.1)} />
            <circle cx={500} cy={500} r={336.5} fill="none" stroke={s(layer.stroke)} strokeWidth={sw(layer.strokeWidth, 1.1)} />
          </>
        );
        break;

      case 'navy-medallion':
        content = (
          <circle
            cx={500}
            cy={500}
            r={336}
            fill={f(layer.fill, 'navy-field')}
            stroke={wireframe ? wfStroke : layer.stroke}
            strokeWidth={sw(layer.strokeWidth, 1.2)}
          />
        );
        break;

      case 'heritage-arch': {
        const mainFill = f(layer.fill, 'terracotta');
        const deepFill = wireframe ? 'none' : layer.secondaryFill;
        const st = s(layer.stroke);
        const w = sw(layer.strokeWidth, 1.1);
        const navyCutout = wireframe ? 'none' : state.layers['navy-medallion'].fill;

        content = (
          <>
            <rect x={342} y={232} width={316} height={10} rx={2} fill={mainFill} stroke={st} strokeWidth={w} />
            <rect x={349} y={242} width={302} height={9} rx={1} fill={deepFill} stroke={st} strokeWidth={w} />
            <rect x={355} y={251} width={290} height={16} fill={mainFill} stroke={st} strokeWidth={w} />
            {Array.from({ length: 13 }).map((_, i) => (
              <rect
                key={`dentil-${i}`}
                x={374 + i * 20}
                y={253}
                width={12}
                height={9}
                rx={1}
                fill={deepFill}
                stroke={st}
                strokeWidth={sw(1, 0.7)}
              />
            ))}
            <rect x={390} y={267} width={220} height={203} fill={mainFill} stroke={st} strokeWidth={w} />
            <rect x={399} y={274} width={202} height={196} fill="none" stroke={st} strokeWidth={sw(1.8, 0.9)} />
            <rect x={399} y={274} width={202} height={20} fill={mainFill} stroke={st} strokeWidth={sw(1.4, 0.8)} />
            {Array.from({ length: 9 }).map((_, i) => {
              const fx = 407 + i * 21;
              return (
                <path
                  key={`niche-${i}`}
                  d={`M ${fx} 290 L ${fx} 281 Q ${fx + 7} 274 ${fx + 14} 281 L ${fx + 14} 290 Z`}
                  fill={deepFill}
                  stroke={st}
                  strokeWidth={sw(1, 0.7)}
                />
              );
            })}
            {[362, 610].map((px) => (
              <g key={`pilaster-${px}`}>
                <rect x={px} y={268} width={28} height={202} fill={mainFill} stroke={st} strokeWidth={w} />
                <rect x={px - 3} y={266} width={34} height={12} rx={1.5} fill={mainFill} stroke={st} strokeWidth={w} />
                <rect x={px - 2} y={278} width={32} height={6} fill={deepFill} stroke={st} strokeWidth={sw(1.1, 0.8)} />
                <line x1={px + 7} y1={286} x2={px + 7} y2={452} stroke={st} strokeWidth={sw(1.6, 0.9)} />
                <line x1={px + 14} y1={286} x2={px + 14} y2={452} stroke={st} strokeWidth={sw(1.6, 0.9)} />
                <line x1={px + 21} y1={286} x2={px + 21} y2={452} stroke={st} strokeWidth={sw(1.6, 0.9)} />
                <rect x={px - 2} y={424} width={32} height={7} fill={deepFill} stroke={st} strokeWidth={sw(1.1, 0.8)} />
                <rect x={px - 3} y={452} width={34} height={18} rx={1} fill={mainFill} stroke={st} strokeWidth={w} />
              </g>
            ))}
            <path
              d="M 406 306 C 420 302, 434 306, 442 316 C 430 320, 418 328, 412 342 C 406 330, 405 316, 406 306 Z"
              fill={deepFill}
              stroke={st}
              strokeWidth={sw(1.2, 0.8)}
            />
            <circle cx={420} cy={316} r={4.5} fill={mainFill} stroke={st} strokeWidth={sw(1, 0.7)} />
            <path
              d="M 594 306 C 580 302, 566 306, 558 316 C 570 320, 582 328, 588 342 C 594 330, 595 316, 594 306 Z"
              fill={deepFill}
              stroke={st}
              strokeWidth={sw(1.2, 0.8)}
            />
            <circle cx={580} cy={316} r={4.5} fill={mainFill} stroke={st} strokeWidth={sw(1, 0.7)} />
            <path
              d="M 405 470 L 405 398 Q 398 386 410 378 Q 405 364 420 358 Q 419 342 436 339 Q 440 322 459 324 Q 472 308 487 314 Q 496 304 500 298 Q 504 304 513 314 Q 528 308 541 324 Q 560 322 564 339 Q 581 342 580 358 Q 595 364 590 378 Q 602 386 595 398 L 595 470 Z"
              fill={deepFill}
              stroke={st}
              strokeWidth={w}
              strokeLinejoin="round"
            />
            <path
              d="M 422 470 L 422 404 Q 416 393 426 386 Q 422 374 434 368 Q 434 354 448 351 Q 452 337 468 339 Q 478 326 490 331 Q 497 322 500 317 Q 503 322 510 331 Q 522 326 532 339 Q 548 337 552 351 Q 566 354 566 368 Q 578 374 574 386 Q 584 393 578 404 L 578 470 Z"
              fill={navyCutout}
              stroke={st}
              strokeWidth={sw(1.8, 1.1)}
              strokeLinejoin="round"
            />
          </>
        );
        break;
      }

      case 'rising-sun': {
        const fillSun = f(layer.fill, 'gold-vertical');
        const st = s(layer.stroke);
        const w = sw(layer.strokeWidth, 1.1);
        content = (
          <>
            {staticGeometry.rays.map((d, idx) => (
              <path
                key={`ray-${idx}`}
                d={d}
                fill={fillSun}
                stroke={st}
                strokeWidth={w}
                strokeLinejoin="round"
              />
            ))}
            <path
              d="M 454 480 A 46 46 0 0 1 546 480 Q 500 462 454 480 Z"
              fill={fillSun}
              stroke={st}
              strokeWidth={w}
              strokeLinejoin="round"
            />
            <path
              d="M 312 491 Q 500 441 688 491 Q 500 457 312 491 Z"
              fill={f(layer.secondaryFill, 'gold-ring')}
              stroke={st}
              strokeWidth={sw(Math.max(1, layer.strokeWidth * 0.85), 1.1)}
              strokeLinejoin="round"
            />
          </>
        );
        break;
      }

      case 'laurel-wreath': {
        const leafFill = wireframe ? 'none' : layer.fill;
        const leafStroke = s(layer.stroke);
        const stemColor = s(layer.secondaryFill);
        const w = sw(layer.strokeWidth, 1.1);
        const veinWidth = state.colorMode === 'royal-navy' ? 0.85 : 1.1;
        const veinOpacity = state.colorMode === 'royal-navy' ? 0.55 : 0.7;
        content = (
          <>
            <path
              d="M 516 738 Q 505 729 496 724 C 398 706, 258 628, 282 412"
              fill="none"
              stroke={stemColor}
              strokeWidth={sw(5.6, 1.3)}
              strokeLinecap="round"
            />
            <path
              d="M 484 738 Q 495 729 504 724 C 602 706, 742 628, 718 412"
              fill="none"
              stroke={stemColor}
              strokeWidth={sw(5.6, 1.3)}
              strokeLinecap="round"
            />
            {staticGeometry.leaves.map((leaf, idx) => (
              <g key={`leaf-${idx}`}>
                <path
                  d={leaf.outline}
                  fill={leafFill}
                  stroke={leafStroke}
                  strokeWidth={w}
                  strokeLinejoin="round"
                />
                {!wireframe && (
                  <path
                    d={leaf.vein}
                    fill="none"
                    stroke={leafStroke}
                    strokeWidth={veinWidth}
                    strokeOpacity={veinOpacity}
                    strokeLinecap="round"
                  />
                )}
              </g>
            ))}
          </>
        );
        break;
      }

      case 'open-book': {
        const goldFill = f(layer.fill, 'gold-vertical');
        const innerPage = wireframe ? 'none' : layer.secondaryFill;
        const st = s(layer.stroke);
        const w = sw(layer.strokeWidth, 1.2);
        const pageLineStroke = wireframe
          ? wfStroke
          : state.colorMode === 'royal-navy'
            ? layer.stroke
            : layer.fill;
        content = (
          <>
            <path
              d="M 500 554 Q 452 522 402 520 L 360 614 Q 432 618 500 648 Q 568 618 640 614 L 598 520 Q 548 522 500 554 Z"
              fill={goldFill}
              stroke={st}
              strokeWidth={w}
              strokeLinejoin="round"
            />
            <path
              d="M 495 562 Q 452 533 410 532 L 377 604 Q 438 608 495 636 Z"
              fill={innerPage}
              stroke={st}
              strokeWidth={sw(1.8, 1.0)}
              strokeLinejoin="round"
            />
            <path
              d="M 505 562 Q 548 533 590 532 L 623 604 Q 562 608 505 636 Z"
              fill={innerPage}
              stroke={st}
              strokeWidth={sw(1.8, 1.0)}
              strokeLinejoin="round"
            />
            <path
              d="M 488 574 Q 450 549 417 548 L 392 595 Q 442 599 488 622"
              fill="none"
              stroke={pageLineStroke}
              strokeWidth={sw(3.0, 1.0)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 512 574 Q 550 549 583 548 L 608 595 Q 558 599 512 622"
              fill="none"
              stroke={pageLineStroke}
              strokeWidth={sw(3.0, 1.0)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1={500} y1={554} x2={500} y2={646} stroke={st} strokeWidth={sw(2.2, 1.0)} />
          </>
        );
        break;
      }

      case 'crossed-swords': {
        const light = wireframe ? 'none' : layer.fill;
        const dark = wireframe ? 'none' : layer.secondaryFill;
        const st = s(layer.stroke);
        const w = sw(layer.strokeWidth, 1.1);
        const halo = state.layers['navy-medallion'].fill;
        content = (
          <>
            <SwordElement
              cx={500}
              cy={566}
              angleDeg={-142}
              flipY={true}
              bladeLight={light}
              bladeDark={dark}
              strokeColor={st}
              strokeWidth={w}
              wireframe={wireframe}
            />
            <SwordElement
              cx={500}
              cy={566}
              angleDeg={-38}
              flipY={false}
              bladeLight={light}
              bladeDark={dark}
              strokeColor={st}
              strokeWidth={w}
              wireframe={wireframe}
              haloStroke={halo}
            />
          </>
        );
        break;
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
        const textFill = f(layer.fill, 'gold-vertical');
        const starFill = f(layer.secondaryFill, 'gold-vertical');
        const st = wireframe ? wfStroke : layer.stroke;
        const swVal = wireframe ? 1.0 : layer.strokeWidth;

        const leftAngleRad = ((180 + starVerticalAngle) * Math.PI) / 180;
        const rightAngleRad = (-starVerticalAngle * Math.PI) / 180;
        const leftStarX = 500 + 410 * Math.cos(leftAngleRad);
        const leftStarY = 500 + 410 * Math.sin(leftAngleRad);
        const rightStarX = 500 + 410 * Math.cos(rightAngleRad);
        const rightStarY = 500 + 410 * Math.sin(rightAngleRad);

        content = (
          <>
            <path
              d={starPath(leftStarX, leftStarY, starSize, starSize * 0.42, -90)}
              fill={starFill}
              stroke={st}
              strokeWidth={sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}
              strokeLinejoin="round"
            />
            <path
              d={starPath(rightStarX, rightStarY, starSize, starSize * 0.42, -90)}
              fill={starFill}
              stroke={st}
              strokeWidth={sw(layer.strokeWidth > 0 ? 1.2 : 0, 1.0)}
              strokeLinejoin="round"
            />
            <text
              fontFamily={fontFam}
              fontSize={topFontSize}
              fontWeight={700}
              letterSpacing={topLetterSpacing}
              fill={textFill}
              stroke={st}
              strokeWidth={swVal}
              paintOrder="stroke fill"
            >
              <textPath href={`#${idPrefix}-top-arc`} startOffset="50%" textAnchor="middle">
                {topText}
              </textPath>
            </text>
            <text
              fontFamily={fontFam}
              fontSize={bottomFontSize}
              fontWeight={700}
              letterSpacing={bottomLetterSpacing}
              fill={textFill}
              stroke={st}
              strokeWidth={swVal}
              paintOrder="stroke fill"
            >
              <textPath href={`#${idPrefix}-bottom-arc`} startOffset="50%" textAnchor="middle">
                {bottomText}
              </textPath>
            </text>
          </>
        );
        break;
      }

      case 'est-year': {
        const { estText, fontStyle, estFontSize } = state.typography;
        const fontFam = getFontFamily(fontStyle);
        const textFill = f(layer.fill, 'gold-vertical');
        const st = wireframe ? wfStroke : layer.stroke;
        const swVal = wireframe ? 0.9 : layer.strokeWidth;
        content = (
          <>
            <text
              x={500}
              y={784}
              textAnchor="middle"
              fontFamily={fontFam}
              fontSize={estFontSize}
              fontWeight={700}
              letterSpacing={3}
              fill={textFill}
              stroke={st}
              strokeWidth={swVal}
              paintOrder="stroke fill"
            >
              {estText}
            </text>
            {state.colorMode === 'royal-navy' && (
              <line
                x1={448}
                y1={798}
                x2={552}
                y2={798}
                stroke={wireframe ? wfStroke : layer.secondaryFill}
                strokeWidth={wireframe ? 1.2 : 4}
                strokeLinecap="round"
              />
            )}
          </>
        );
        break;
      }
    }

    return (
      <g
        key={id}
        id={`${idPrefix}-${layer.svgGroupId}`}
        data-layer-id={id}
        transform={getLayerTransform(layer)}
        opacity={layer.opacity}
        onClick={
          onSelectLayer
            ? (e) => {
                e.stopPropagation();
                onSelectLayer(id);
              }
            : undefined
        }
        className={onSelectLayer ? 'cursor-pointer transition-opacity duration-150' : undefined}
        style={
          isSelected
            ? { filter: 'drop-shadow(0 0 6px rgba(20, 78, 45, 0.35))' }
            : undefined
        }
      >
        {content}
      </g>
    );
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1000 1000"
      role="img"
      aria-label={`${state.typography.topText} Layered Vector Emblem`}
      className={className}
    >
      <defs>
        <linearGradient id={`${idPrefix}-gold-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={goldHi} />
          <stop offset="35%" stopColor={goldMain} />
          <stop offset="68%" stopColor={goldHi} />
          <stop offset="100%" stopColor={goldDark} />
        </linearGradient>
        <linearGradient id={`${idPrefix}-gold-vertical`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={goldHi} />
          <stop offset="52%" stopColor={goldMain} />
          <stop offset="100%" stopColor={goldDark} />
        </linearGradient>
        <radialGradient id={`${idPrefix}-green-band`} cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor={greenMain} />
          <stop offset="100%" stopColor={greenDark} />
        </radialGradient>
        <radialGradient id={`${idPrefix}-navy-field`} cx="50%" cy="44%" r="56%">
          <stop offset="0%" stopColor={navyMain} />
          <stop offset="100%" stopColor={navyDark} />
        </radialGradient>
        <linearGradient id={`${idPrefix}-terracotta`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={archMain} />
          <stop offset="100%" stopColor={archDark} />
        </linearGradient>
        <path id={`${idPrefix}-top-arc`} d={staticGeometry.topArcD} fill="none" />
        <path id={`${idPrefix}-bottom-arc`} d={staticGeometry.bottomArcD} fill="none" />
      </defs>

      {LAYER_RENDER_ORDER.map((id) => renderLayer(id))}

      {showPrintMarks && (
        <g stroke="#111827" strokeWidth={1.2} fill="none" opacity={0.6} pointerEvents="none">
          <path d="M 18 40 L 42 40 M 40 18 L 40 42" />
          <path d="M 982 40 L 958 40 M 960 18 L 960 42" />
          <path d="M 18 960 L 42 960 M 40 982 L 40 958" />
          <path d="M 982 960 L 958 960 M 960 982 L 960 958" />
          <circle cx={500} cy={14} r={6} />
          <path d="M 488 14 L 512 14 M 500 2 L 500 26" />
          <circle cx={500} cy={986} r={6} />
          <path d="M 488 986 L 512 986 M 500 974 L 500 998" />
          <circle cx={14} cy={500} r={6} />
          <path d="M 2 500 L 26 500 M 14 488 L 14 512" />
          <circle cx={986} cy={500} r={6} />
          <path d="M 974 500 L 998 500 M 986 488 L 986 512" />
        </g>
      )}
    </svg>
  );
};
