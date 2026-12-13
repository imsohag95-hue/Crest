import { jsPDF } from 'jspdf';
import 'svg2pdf.js';
import type { BadgeFontStyle, EmblemState } from '../types/emblem';
import {
  hexToCmyk,
  hexToRgb,
  LAYER_DISPLAY_ORDER,
  type LockedVariantId,
} from './emblemConfig';
import { buildPrintExactEmblemSvgString, renderSvgToPngDataUrl } from './emblemSvg';

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return [19, 49, 92];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function getFontSpecText(style: BadgeFontStyle): string {
  if (style === 'cinzel') return 'Cinzel (Classical Heraldic Serif)';
  if (style === 'sans') return 'Plus Jakarta Sans (Modern Geometric Sans)';
  return 'Oswald (Condensed Cadet Sans)';
}

function parseSvgToElement(svgMarkup: string): SVGSVGElement {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  const svgEl = doc.documentElement as unknown as SVGSVGElement;
  svgEl.setAttribute('width', '1000');
  svgEl.setAttribute('height', '1000');
  return svgEl;
}

async function drawEmblemIntoPdf(
  doc: jsPDF,
  state: EmblemState,
  xMm: number,
  yMm: number,
  sizeMm: number,
  pdfMode: 'vector' | 'normal',
  includePrintMarks = false
): Promise<void> {
  const svgString = await buildPrintExactEmblemSvgString(state, {
    includePrintMarks,
  });

  if (pdfMode === 'vector') {
    const svgEl = parseSvgToElement(svgString);
    const host = document.createElement('div');
    host.style.position = 'fixed';
    host.style.left = '-99999px';
    host.style.top = '-99999px';
    host.style.width = '1000px';
    host.style.height = '1000px';
    host.style.pointerEvents = 'none';
    host.style.opacity = '0';
    host.appendChild(svgEl);
    document.body.appendChild(host);
    try {
      await doc.svg(svgEl, {
        x: xMm,
        y: yMm,
        width: sizeMm,
        height: sizeMm,
      });
    } finally {
      host.remove();
    }
  } else {
    const pngDataUrl = await renderSvgToPngDataUrl(svgString, 2400);
    doc.addImage(pngDataUrl, 'PNG', xMm, yMm, sizeMm, sizeMm, undefined, 'FAST');
  }
}

/**
 * Downloads a standalone scalable Vector PDF (or 300+ DPI Print PDF) of a single official logo variant.
 */
export async function downloadSingleLogoPdf(
  state: EmblemState,
  filenameSlug: string,
  pdfMode: 'vector' | 'normal' = 'vector',
  includePrintMarks = false
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [200, 200],
    compress: true,
  });

  doc.setProperties({
    title: `${state.typography.topText} — Official Logo (${pdfMode === 'vector' ? 'Vector PDF' : 'Print PDF'})`,
    subject: 'Official School Crest Vector Asset',
    creator: 'Sonargaon Crest Vault',
  });

  await drawEmblemIntoPdf(doc, state, 10, 10, 180, pdfMode, includePrintMarks);

  const suffix = pdfMode === 'vector' ? 'vector' : 'print-300dpi';
  doc.save(`${filenameSlug}-${suffix}.pdf`);
}

export interface LogoInfoPdfParams {
  activeState: EmblemState;
  activeVariantLabel: string;
  allVariants: Record<LockedVariantId, EmblemState>;
  pdfMode: 'vector' | 'normal';
}

/**
 * Directly generates and downloads the A4 Official Logo Information & Brand Specification PDF.
 * - pdfMode === 'vector': True scalable PDF vector paths for both official crests + vector typography & swatch tables.
 * - pdfMode === 'normal': Exact browser-font 300+ DPI crest renders + native vector tables & swatches.
 */
export async function downloadLogoInfoPdf({
  activeState,
  activeVariantLabel,
  allVariants,
  pdfMode,
}: LogoInfoPdfParams): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: `${activeState.typography.topText} — Official Logo Information & Specifications`,
    subject: 'Brand Colors, Typography, Sizing & Vector Layer Specifications',
    creator: 'Sonargaon Crest Vault',
  });

  const margin = 14;
  const pageWidth = 210;
  const contentWidth = pageWidth - margin * 2;
  const brandHex =
    activeState.layers['green-ring-band'].fill === '#FFFFFF'
      ? '#111827'
      : activeState.layers['green-ring-band'].fill;
  const [br, bg, bb] = hexToRgbTuple(brandHex);

  // Header
  let y = 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('OFFICIAL VISUAL IDENTITY & PRINT SPECIFICATION SHEET', margin, y);

  doc.setFont('courier', 'normal');
  doc.text(
    pdfMode === 'vector' ? 'FORMAT: VECTOR SCALABLE PDF' : 'FORMAT: 300 DPI PRINT PDF',
    pageWidth - margin,
    y,
    { align: 'right' }
  );

  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(br, bg, bb);
  doc.text(activeState.typography.topText, margin, y);

  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${activeState.typography.bottomText}  |  ${activeState.typography.estText}`,
    margin,
    y
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text(`Active Spec: ${activeVariantLabel}`, pageWidth - margin, y, { align: 'right' });

  y += 3.2;
  doc.setDrawColor(br, bg, bb);
  doc.setLineWidth(0.7);
  doc.line(margin, y, pageWidth - margin, y);

  // Section 01: 2 Approved Official Logo Variants
  y += 6.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('01. Approved Official Logo Variants', margin, y);

  y += 3;
  const cardGap = 6;
  const cardW = (contentWidth - cardGap) / 2;
  const cardH = 49;
  const variantCards: Array<{ id: LockedVariantId; title: string; note: string }> = [
    {
      id: 'royal-navy',
      title: 'Royal Navy & Gold',
      note: 'Primary crest · Digital, Print & Blazers',
    },
    {
      id: 'black-white',
      title: 'Black & White',
      note: 'Official Stamps, Exam Papers & Single-Ink Forms',
    },
  ];

  for (let i = 0; i < variantCards.length; i++) {
    const item = variantCards[i];
    const cx = margin + i * (cardW + cardGap);

    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, y, cardW, cardH, 2, 2, 'FD');

    const crestSize = 33;
    const crestX = cx + (cardW - crestSize) / 2;
    await drawEmblemIntoPdf(
      doc,
      allVariants[item.id],
      crestX,
      y + 3,
      crestSize,
      pdfMode,
      false
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(item.title, cx + cardW / 2, y + 41.2, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(item.note, cx + cardW / 2, y + 45.5, { align: 'center' });
  }

  // Section 02: Typography, Font & Geometry Specifications
  y += cardH + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('02. Typography, Font & Geometry Specifications', margin, y);

  y += 2.5;
  const starAngle = activeState.typography.starVerticalAngle ?? -14;
  const starPos =
    starAngle === 0
      ? '0 deg (Horizontal Midline)'
      : starAngle > 0
        ? `+${starAngle} deg Up from Midline`
        : `${starAngle} deg Down from Midline`;

  const typoRows: Array<[string, string, string, string]> = [
    ['Primary Typeface', getFontSpecText(activeState.typography.fontStyle), 'Bold (700)', 'Uppercase'],
    [
      'Top Ring Text',
      activeState.typography.topText,
      `${activeState.typography.topFontSize} px`,
      `+${activeState.typography.topLetterSpacing} px | r=386`,
    ],
    [
      'Bottom Motto',
      activeState.typography.bottomText,
      `${activeState.typography.bottomFontSize} px`,
      `+${activeState.typography.bottomLetterSpacing} px | r=430`,
    ],
    [
      'Established Line',
      activeState.typography.estText,
      `${activeState.typography.estFontSize} px`,
      '+3.0 px | y=784',
    ],
    [
      'Twin 5-Point Stars',
      starPos,
      `r=${activeState.typography.starSize} px`,
      'Ring r=410',
    ],
    [
      'Laurel Leaf Outline',
      `46 symmetrical leaves | ${activeState.layers['laurel-wreath'].stroke.toUpperCase()} rim`,
      `${activeState.layers['laurel-wreath'].strokeWidth} px`,
      'Round join',
    ],
  ];

  // Table header
  const tColX = [margin, margin + 35, margin + 122, margin + 146];
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.rect(margin, y, contentWidth, 6.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Element', tColX[0] + 2, y + 4.2);
  doc.text('Content / Specification', tColX[1] + 2, y + 4.2);
  doc.text('Size', tColX[2] + 20, y + 4.2, { align: 'right' });
  doc.text('Tracking / Pos', pageWidth - margin - 2, y + 4.2, { align: 'right' });

  y += 6.2;
  const rowH = 5.8;
  typoRows.forEach((row) => {
    doc.setDrawColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, rowH, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);
    doc.text(row[0], tColX[0] + 2, y + 4);

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(51, 65, 85);
    doc.text(row[1], tColX[1] + 2, y + 4);

    doc.setFont('courier', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(row[2], tColX[2] + 20, y + 4, { align: 'right' });

    doc.setFont('courier', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(row[3], pageWidth - margin - 2, y + 4, { align: 'right' });
    y += rowH;
  });

  // Outer border for Section 02 table
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y - typoRows.length * rowH - 6.2, contentWidth, typoRows.length * rowH + 6.2, 'S');

  // Section 03: Color Code Specification Table
  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`03. Color Code Specification — ${activeVariantLabel}`, margin, y);

  y += 2.5;
  const detailedInks = [
    { element: 'Outer Gold Trim Ring', layer: '#layer-outer-gold-border', hex: activeState.layers['outer-gold-border'].fill },
    { element: 'Outer Ring Accent Line', layer: '#layer-outer-gold-border', hex: activeState.layers['outer-gold-border'].secondaryFill },
    { element: 'Outer Ring Band', layer: '#layer-outer-ring-band', hex: activeState.layers['green-ring-band'].fill },
    { element: 'Central Medallion Field', layer: '#layer-central-medallion', hex: activeState.layers['navy-medallion'].fill },
    { element: 'Heritage Archway (Primary)', layer: '#layer-heritage-arch', hex: activeState.layers['heritage-arch'].fill },
    { element: 'Heritage Archway (Detail)', layer: '#layer-heritage-arch', hex: activeState.layers['heritage-arch'].secondaryFill },
    { element: 'Rising Sun & Horizon', layer: '#layer-rising-sun', hex: activeState.layers['rising-sun'].fill },
    { element: 'Laurel Wreath Leaf Fill', layer: '#layer-laurel-wreath', hex: activeState.layers['laurel-wreath'].fill },
    { element: 'Laurel Leaf Outline', layer: '#layer-laurel-wreath', hex: activeState.layers['laurel-wreath'].stroke },
    { element: 'Crossed Cadet Swords', layer: '#layer-crossed-swords', hex: activeState.layers['crossed-swords'].fill },
    { element: 'Ring Typography', layer: '#layer-outer-typography', hex: activeState.layers['outer-typography'].fill },
    { element: 'Twin 5-Pointed Stars', layer: '#layer-outer-typography', hex: activeState.layers['outer-typography'].secondaryFill },
  ];

  const cStartY = y;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(71, 85, 105);
  doc.text('Swatch & Element', margin + 2, y + 4);
  doc.text('SVG Layer ID', margin + 62, y + 4);
  doc.text('HEX', margin + 123, y + 4, { align: 'right' });
  doc.text('RGB', margin + 151, y + 4, { align: 'right' });
  doc.text('CMYK (%)', pageWidth - margin - 2, y + 4, { align: 'right' });

  y += 6;
  const inkRowH = 5.4;
  detailedInks.forEach((ink) => {
    doc.setDrawColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, inkRowH, 'S');

    const [sr, sg, sb] = hexToRgbTuple(ink.hex);
    doc.setFillColor(sr, sg, sb);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.2);
    doc.rect(margin + 2.2, y + 1.1, 3.2, 3.2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(30, 41, 59);
    doc.text(ink.element, margin + 7, y + 3.7);

    doc.setFont('courier', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(100, 116, 139);
    doc.text(ink.layer, margin + 62, y + 3.7);

    doc.setTextColor(15, 23, 42);
    doc.text(ink.hex.toUpperCase(), margin + 123, y + 3.7, { align: 'right' });

    doc.setTextColor(71, 85, 105);
    doc.text(hexToRgb(ink.hex), margin + 151, y + 3.7, { align: 'right' });
    doc.text(hexToCmyk(ink.hex), pageWidth - margin - 2, y + 3.7, { align: 'right' });

    y += inkRowH;
  });

  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, cStartY, contentWidth, y - cStartY, 'S');

  // Section 04 & 05 Footer Specifications
  y += 6.5;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('04. Recommended Print Dimensions', margin, y);
  doc.text(`05. Vector File Architecture (${LAYER_DISPLAY_ORDER.length} Layers)`, margin + 94, y);

  y += 4;
  doc.setFont('courier', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('Master Signage / Backdrop : 100 mm+ (Scalable SVG/PDF)', margin, y);
  doc.text('Official Letterhead Crest : 34 mm - 42 mm diameter', margin, y + 3.8);
  doc.text('Uniform Blazer Patch      : 35 mm - 65 mm diameter', margin, y + 7.6);
  doc.text('Minimum Stamp / Lapel Pin : 20 mm diameter', margin, y + 11.4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  const archLines = doc.splitTextToSize(
    'All concentric bands use non-overlapping hollow compound paths (fill-rule="evenodd"). Coordinates are calibrated to a 1000 x 1000 SVG artboard so commercial print houses can scale cleanly to any physical mm dimension without pixelation.',
    contentWidth - 94
  );
  doc.text(archLines, margin + 94, y);

  const fileSuffix = pdfMode === 'vector' ? 'vector' : 'print-300dpi';
  doc.save(`sonargaon-logo-specification-${fileSuffix}.pdf`);
}

/**
 * Directly downloads an A4 Multi-Size Vector Scale Proof PDF (100mm, 60mm, 35mm, 20mm).
 */
export async function downloadA4ProofPdf(
  state: EmblemState,
  activeVariantLabel: string,
  includeCropMarks: boolean,
  pdfMode: 'vector' | 'normal' = 'vector'
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const margin = 15;
  const pageWidth = 210;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(state.typography.topText, margin, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `A4 Scale Proof Sheet · ${activeVariantLabel} · ${state.typography.estText}`,
    margin,
    23.5
  );
  doc.setFont('courier', 'normal');
  doc.text(pdfMode === 'vector' ? 'VECTOR PDF' : '300 DPI PDF', pageWidth - margin, 18, {
    align: 'right',
  });

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 27, pageWidth - margin, 27);

  // Master 100mm crest
  await drawEmblemIntoPdf(doc, state, (pageWidth - 100) / 2, 36, 100, pdfMode, includeCropMarks);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Master Vector Proof · 100 mm × 100 mm', pageWidth / 2, 142, { align: 'center' });

  // 3 Scaled Proofs: 60mm, 35mm, 20mm
  doc.line(margin, 150, pageWidth - margin, 150);
  await drawEmblemIntoPdf(doc, state, 20, 160, 60, pdfMode, false);
  await drawEmblemIntoPdf(doc, state, 102, 172.5, 35, pdfMode, false);
  await drawEmblemIntoPdf(doc, state, 160, 180, 20, pdfMode, false);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Letterhead · 60 mm', 50, 227, { align: 'center' });
  doc.text('Blazer Patch · 35 mm', 119.5, 227, { align: 'center' });
  doc.text('Stamp · 20 mm', 170, 227, { align: 'center' });

  doc.line(margin, 236, pageWidth - margin, 236);

  // Ink Swatches Row
  const swatches = [
    { name: 'Outer Gold', hex: state.layers['outer-gold-border'].fill },
    { name: 'Ring Band', hex: state.layers['green-ring-band'].fill },
    { name: 'Medallion', hex: state.layers['navy-medallion'].fill },
    { name: 'Heritage Arch', hex: state.layers['heritage-arch'].fill },
    { name: 'Laurel Wreath', hex: state.layers['laurel-wreath'].fill },
  ];

  const boxW = (pageWidth - margin * 2 - 12) / 5;
  swatches.forEach((sw, idx) => {
    const bx = margin + idx * (boxW + 3);
    const [r, g, b] = hexToRgbTuple(sw.hex);
    doc.setDrawColor(226, 232, 240);
    doc.rect(bx, 244, boxW, 24, 'S');
    doc.setFillColor(r, g, b);
    doc.rect(bx + 2, 246, boxW - 4, 8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(30, 41, 59);
    doc.text(sw.name, bx + 2, 258.5);
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text(sw.hex.toUpperCase(), bx + 2, 262.3);
    doc.text(hexToCmyk(sw.hex), bx + 2, 265.8);
  });

  const suffix = pdfMode === 'vector' ? 'vector' : 'print-300dpi';
  doc.save(`sonargaon-a4-scale-proof-${suffix}.pdf`);
}
