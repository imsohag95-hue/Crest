import opentype, { type Font, type PathCommand } from 'opentype.js';
import type { BadgeFontStyle } from '../types/emblem';

const FONT_URLS: Record<BadgeFontStyle, string> = {
  oswald: '/fonts/Oswald-Bold.ttf',
  cinzel: '/fonts/Cinzel-Bold.ttf',
  sans: '/fonts/PlusJakartaSans-Bold.ttf',
};

const fontCache = new Map<BadgeFontStyle, Promise<Font>>();

const n = (v: number): number => Number(v.toFixed(2));

/**
 * Loads and caches the genuine local TrueType binary font for exact vector outline conversion.
 */
export function loadBadgeFont(style: BadgeFontStyle): Promise<Font> {
  const existing = fontCache.get(style);
  if (existing) return existing;

  const url = FONT_URLS[style] ?? FONT_URLS.oswald;
  const loader = fetch(url)
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Unable to load vector font ${url} (HTTP ${res.status})`);
      }
      return res.arrayBuffer();
    })
    .then((buffer) => opentype.parse(buffer));

  fontCache.set(style, loader);
  loader.catch(() => {
    fontCache.delete(style);
  });
  return loader;
}

function transformPoint(
  px: number,
  py: number,
  originX: number,
  originY: number,
  cos: number,
  sin: number
): [number, number] {
  return [
    n(originX + px * cos - py * sin),
    n(originY + px * sin + py * cos),
  ];
}

function serializeTransformedCommands(
  commands: PathCommand[],
  originX: number,
  originY: number,
  rotRad: number
): string {
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  const parts: string[] = [];

  for (const cmd of commands) {
    if (cmd.type === 'M') {
      const [x, y] = transformPoint(cmd.x, cmd.y, originX, originY, cos, sin);
      parts.push(`M ${x} ${y}`);
    } else if (cmd.type === 'L') {
      const [x, y] = transformPoint(cmd.x, cmd.y, originX, originY, cos, sin);
      parts.push(`L ${x} ${y}`);
    } else if (cmd.type === 'Q') {
      const [x1, y1] = transformPoint(cmd.x1, cmd.y1, originX, originY, cos, sin);
      const [x, y] = transformPoint(cmd.x, cmd.y, originX, originY, cos, sin);
      parts.push(`Q ${x1} ${y1} ${x} ${y}`);
    } else if (cmd.type === 'C') {
      const [x1, y1] = transformPoint(cmd.x1, cmd.y1, originX, originY, cos, sin);
      const [x2, y2] = transformPoint(cmd.x2, cmd.y2, originX, originY, cos, sin);
      const [x, y] = transformPoint(cmd.x, cmd.y, originX, originY, cos, sin);
      parts.push(`C ${x1} ${y1} ${x2} ${y2} ${x} ${y}`);
    } else if (cmd.type === 'Z') {
      parts.push('Z');
    }
  }

  return parts.join(' ');
}

function getSafeKerning(font: Font, left: opentype.Glyph, right: opentype.Glyph): number {
  try {
    return font.getKerningValue(left, right) || 0;
  } catch {
    return 0;
  }
}

/**
 * Converts curved circular ring text into exact world-coordinate SVG Bézier vector outlines
 * using genuine TrueType glyph metrics, kerning, and exact letter-spacing.
 *
 * Matches `<textPath startOffset="50%" text-anchor="middle">` along:
 * - top: clockwise circle of `radius` centered at 12 o'clock (-90°)
 * - bottom: counter-clockwise circle of `radius` centered at 6 o'clock (+90°)
 */
export function buildCurvedTextVectorPath(
  font: Font,
  text: string,
  radius: number,
  arcPosition: 'top' | 'bottom',
  fontSize: number,
  letterSpacing: number,
  centerX = 500,
  centerY = 500
): string {
  const chars = Array.from(text);
  if (chars.length === 0) return '';

  const scale = fontSize / font.unitsPerEm;
  const glyphs = chars.map((ch) => font.charToGlyph(ch));

  const advances: number[] = [];
  const stepAfter: number[] = [];
  let totalWidth = 0;

  for (let i = 0; i < glyphs.length; i++) {
    const adv = (glyphs[i].advanceWidth ?? font.unitsPerEm * 0.5) * scale;
    advances.push(adv);
    let extra = 0;
    if (i < glyphs.length - 1) {
      extra = getSafeKerning(font, glyphs[i], glyphs[i + 1]) * scale + letterSpacing;
    }
    stepAfter.push(extra);
    totalWidth += adv + extra;
  }

  let cursor = -totalWidth / 2;
  const pathSegments: string[] = [];

  for (let i = 0; i < glyphs.length; i++) {
    const adv = advances[i];
    const glyphMidS = cursor + adv / 2;

    if (chars[i] !== ' ') {
      const theta =
        arcPosition === 'top'
          ? -Math.PI / 2 + glyphMidS / radius
          : Math.PI / 2 - glyphMidS / radius;

      const gx = centerX + radius * Math.cos(theta);
      const gy = centerY + radius * Math.sin(theta);
      const rotRad = arcPosition === 'top' ? theta + Math.PI / 2 : theta - Math.PI / 2;

      const glyphPath = glyphs[i].getPath(-adv / 2, 0, fontSize);
      if (glyphPath.commands.length > 0) {
        const d = serializeTransformedCommands(glyphPath.commands, gx, gy, rotRad);
        if (d) pathSegments.push(d);
      }
    }

    cursor += adv + stepAfter[i];
  }

  return pathSegments.join(' ');
}

/**
 * Converts centered horizontal text (such as `EST : 2027`) into exact SVG Bézier vector outlines
 * with exact letter-spacing and kerning.
 */
export function buildStraightTextVectorPath(
  font: Font,
  text: string,
  centerX: number,
  baselineY: number,
  fontSize: number,
  letterSpacing: number
): string {
  const chars = Array.from(text);
  if (chars.length === 0) return '';

  const scale = fontSize / font.unitsPerEm;
  const glyphs = chars.map((ch) => font.charToGlyph(ch));

  const advances: number[] = [];
  const stepAfter: number[] = [];
  let totalWidth = 0;

  for (let i = 0; i < glyphs.length; i++) {
    const adv = (glyphs[i].advanceWidth ?? font.unitsPerEm * 0.5) * scale;
    advances.push(adv);
    let extra = 0;
    if (i < glyphs.length - 1) {
      extra = getSafeKerning(font, glyphs[i], glyphs[i + 1]) * scale + letterSpacing;
    }
    stepAfter.push(extra);
    totalWidth += adv + extra;
  }

  let cursorX = centerX - totalWidth / 2;
  const pathSegments: string[] = [];

  for (let i = 0; i < glyphs.length; i++) {
    if (chars[i] !== ' ') {
      const glyphPath = glyphs[i].getPath(cursorX, baselineY, fontSize);
      const d = glyphPath.toPathData(2);
      if (d) pathSegments.push(d);
    }
    cursorX += advances[i] + stepAfter[i];
  }

  return pathSegments.join(' ');
}

/**
 * Renders outlined vector text paths with true `stroke behind fill` paint ordering
 * compatible with every PDF viewer, Adobe Illustrator, CorelDRAW, and browser canvas.
 */
export function renderOutlinedVectorTextSvg(
  pathData: string,
  fill: string,
  stroke: string,
  strokeWidth: number,
  wireframe: boolean
): string {
  if (!pathData) return '';

  if (wireframe) {
    return `<path d="${pathData}" fill="none" stroke="#0E5A8A" stroke-width="1.0" stroke-linejoin="round" />`;
  }

  const hasStroke = Boolean(stroke && stroke !== 'none' && strokeWidth > 0.05);
  if (hasStroke) {
    // Draw clean outer rim underneath, then crisp filled letterforms on top
    return [
      `<path d="${pathData}" fill="none" stroke="${stroke}" stroke-width="${n(strokeWidth)}" stroke-linejoin="round" stroke-linecap="round" />`,
      `<path d="${pathData}" fill="${fill}" stroke="none" />`,
    ].join('\n');
  }

  return `<path d="${pathData}" fill="${fill}" stroke="none" />`;
}
