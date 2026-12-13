import type { ColorMode, EmblemState, LayerId, PrintSheetConfig } from '../types/emblem';

export const ORIGINAL_UPLOADED_LOGO_URL =
  '/assets/aistudio/7f58472a-10d5-4517-8f1e-4db9850c02e0_f0c1d006.jpeg';

export const ROYAL_NAVY_REF_LOGO_URL =
  '/assets/aistudio/sonargaon-crest-deepblue_21e277bb.png';

/**
 * Display order in the Layers panel (top visual layer first, base rings at bottom).
 */
export const LAYER_DISPLAY_ORDER: LayerId[] = [
  'est-year',
  'outer-typography',
  'crossed-swords',
  'open-book',
  'laurel-wreath',
  'rising-sun',
  'heritage-arch',
  'inner-gold-divider',
  'navy-medallion',
  'green-ring-band',
  'outer-gold-border',
];

/**
 * Paint / SVG stacking order (bottom layer first, topmost layer last).
 */
export const LAYER_RENDER_ORDER: LayerId[] = [...LAYER_DISPLAY_ORDER].reverse();

export function createClassicEmblemState(): EmblemState {
  return {
    colorMode: 'royal-navy',
    showPrintMarks: false,
    typography: {
      topText: 'SONARAON PRE CADET SCHOOL & COLEGE',
      bottomText: 'INSTITUTION FOR MAKING GOOD HUMAN BEING',
      estText: 'EST : 2025',
      fontStyle: 'oswald',
      topFontSize: 56,
      bottomFontSize: 40,
      estFontSize: 40,
      topLetterSpacing: 2.2,
      bottomLetterSpacing: 1.4,
      starSize: 22,
      starVerticalAngle: -20,
    },
    layers: {
      'outer-gold-border': {
        id: 'outer-gold-border',
        name: 'Outer Gold Trim Ring',
        svgGroupId: 'layer-outer-gold-border',
        description: 'Hollow compound outer rim with crisp white inner accent ring',
        pathCount: 3,
        visible: true,
        locked: false,
        fill: '#D8B14A',
        secondaryFill: '#FFFFFF',
        stroke: '#8A6719',
        strokeWidth: 1.4,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'green-ring-band': {
        id: 'green-ring-band',
        name: 'Outer Ring Band',
        svgGroupId: 'layer-outer-ring-band',
        description: 'True hollow annulus housing the school name and motto',
        pathCount: 1,
        visible: true,
        locked: false,
        fill: '#144E2D',
        secondaryFill: '#0E3920',
        stroke: '#0B2E1A',
        strokeWidth: 0,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'inner-gold-divider': {
        id: 'inner-gold-divider',
        name: 'Inner Gold Divider Ring',
        svgGroupId: 'layer-inner-gold-divider',
        description: 'Precision compound separator ring between band and medallion',
        pathCount: 2,
        visible: true,
        locked: false,
        fill: '#D8B14A',
        secondaryFill: '#F4DC88',
        stroke: '#8A6719',
        strokeWidth: 1.5,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'navy-medallion': {
        id: 'navy-medallion',
        name: 'Central Medallion Field',
        svgGroupId: 'layer-central-medallion',
        description: 'Central circular heraldic field',
        pathCount: 1,
        visible: true,
        locked: false,
        fill: '#153175',
        secondaryFill: '#0D2154',
        stroke: '#0B1A42',
        strokeWidth: 0,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'heritage-arch': {
        id: 'heritage-arch',
        name: 'Heritage Archway',
        svgGroupId: 'layer-heritage-arch',
        description: 'Multi-cusp Mughal-Bengal gateway with fluted pilasters & frieze',
        pathCount: 28,
        visible: true,
        locked: false,
        fill: '#BD552C',
        secondaryFill: '#7C2E14',
        stroke: '#5C1E0B',
        strokeWidth: 2,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'rising-sun': {
        id: 'rising-sun',
        name: 'Rising Sun & Horizon Arc',
        svgGroupId: 'layer-rising-sun',
        description: '13 symmetrical tapered sun rays, golden dome & curved horizon',
        pathCount: 16,
        visible: true,
        locked: false,
        fill: '#E5BE52',
        secondaryFill: '#FFF0AD',
        stroke: '#8A6719',
        strokeWidth: 1.6,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'laurel-wreath': {
        id: 'laurel-wreath',
        name: 'Symmetrical Laurel Wreath',
        svgGroupId: 'layer-laurel-wreath',
        description: '46 mathematically aligned leaves with stems & rim contours',
        pathCount: 48,
        visible: true,
        locked: false,
        fill: '#1C5E36',
        secondaryFill: '#E2BC52',
        stroke: '#DFB94E',
        strokeWidth: 2.6,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'open-book': {
        id: 'open-book',
        name: 'Open Book Emblem',
        svgGroupId: 'layer-open-book',
        description: 'Geometric open academic volume with layered page spreads',
        pathCount: 7,
        visible: true,
        locked: false,
        fill: '#E3BD52',
        secondaryFill: '#153175',
        stroke: '#8F6A1A',
        strokeWidth: 2,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'crossed-swords': {
        id: 'crossed-swords',
        name: 'Crossed Cadet Swords',
        svgGroupId: 'layer-crossed-swords',
        description: 'Dual ceremonial sabres with bevelled blades & wrapped grips',
        pathCount: 18,
        visible: true,
        locked: false,
        fill: '#E5C056',
        secondaryFill: '#B68522',
        stroke: '#102559',
        strokeWidth: 2.4,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'outer-typography': {
        id: 'outer-typography',
        name: 'Curved Ring Text & Stars',
        svgGroupId: 'layer-outer-typography',
        description: 'Editable curved SVG textPaths and twin 5-pointed stars',
        pathCount: 4,
        visible: true,
        locked: false,
        fill: '#E2BC52',
        secondaryFill: '#E2BC52',
        stroke: '#755613',
        strokeWidth: 0.8,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
      'est-year': {
        id: 'est-year',
        name: 'Established Year Caption',
        svgGroupId: 'layer-est-year',
        description: 'Centered establishment year inside lower medallion',
        pathCount: 2,
        visible: true,
        locked: false,
        fill: '#E2BC52',
        secondaryFill: '#E2BC52',
        stroke: '#755613',
        strokeWidth: 0.5,
        opacity: 1,
        scale: 1,
        offsetY: 0,
      },
    },
  };
}

export function createDefaultEmblemState(): EmblemState {
  const base = createClassicEmblemState();
  const royal = applyColorModePreset(base, 'royal-navy');
  return {
    ...royal,
    typography: {
      ...royal.typography,
      topText: 'SONARGAON PRE CADET SCHOOL & COLLEGE',
      bottomText: 'INSTITUTION FOR MAKING GOOD HUMAN BEING',
      estText: 'EST : 2027',
      fontStyle: 'oswald',
      topFontSize: 59,
      topLetterSpacing: 5.2,
      bottomFontSize: 48,
      bottomLetterSpacing: 1.6,
      estFontSize: 40,
      starSize: 30,
      starVerticalAngle: -14,
    },
  };
}

export function createDefaultPrintSheet(): PrintSheetConfig {
  return {
    paperMode: 'logo-info',
    institutionSubtitle: 'INSTITUTION FOR MAKING GOOD HUMAN BEING',
    institutionAddress: 'Sonargaon, Narayanganj · Official Institutional Stationery',
    institutionContact: 'Office of the Principal · Academic Session 2027',
    logoSizeMm: 34,
    logoXPercent: 50,
    logoYPercent: 10,
    showStampOverlay: true,
    stampSizeMm: 38,
    stampXPercent: 78,
    stampYPercent: 80,
    stampOpacity: 0.85,
    showCropMarks: true,
  };
}

export function applyColorModePreset(state: EmblemState, mode: ColorMode): EmblemState {
  const nextLayers = { ...state.layers };

  if (mode === 'royal-navy') {
    // Deep Royal Navy (#13315C) + Crisp White (#FFFFFF) + Sovereign Gold (#DCA42B)
    nextLayers['outer-gold-border'] = {
      ...state.layers['outer-gold-border'],
      fill: '#DCA42B',
      secondaryFill: '#FFFFFF',
      stroke: '#C48D1E',
      strokeWidth: 1.4,
    };
    nextLayers['green-ring-band'] = {
      ...state.layers['green-ring-band'],
      fill: '#13315C',
      secondaryFill: '#0D2345',
      stroke: '#0C203F',
      strokeWidth: 0,
    };
    nextLayers['inner-gold-divider'] = {
      ...state.layers['inner-gold-divider'],
      fill: '#DCA42B',
      secondaryFill: '#F2C75C',
      stroke: '#C48D1E',
      strokeWidth: 1,
    };
    nextLayers['navy-medallion'] = {
      ...state.layers['navy-medallion'],
      fill: '#FFFFFF',
      secondaryFill: '#F8FAFC',
      stroke: '#E2E8F0',
      strokeWidth: 0,
    };
    nextLayers['heritage-arch'] = {
      ...state.layers['heritage-arch'],
      fill: '#13315C',
      secondaryFill: '#274E82',
      stroke: '#DCA42B',
      strokeWidth: 2,
    };
    nextLayers['rising-sun'] = {
      ...state.layers['rising-sun'],
      fill: '#DCA42B',
      secondaryFill: '#DCA42B',
      stroke: '#B67F17',
      strokeWidth: 1.4,
    };
    nextLayers['laurel-wreath'] = {
      ...state.layers['laurel-wreath'],
      fill: '#13315C',
      secondaryFill: '#13315C',
      stroke: '#DCA42B',
      strokeWidth: 1.4,
    };
    nextLayers['open-book'] = {
      ...state.layers['open-book'],
      fill: '#13315C',
      secondaryFill: '#FFFFFF',
      stroke: '#2D558A',
      strokeWidth: 2.2,
    };
    nextLayers['crossed-swords'] = {
      ...state.layers['crossed-swords'],
      fill: '#E5B03B',
      secondaryFill: '#C8901E',
      stroke: '#9B6C12',
      strokeWidth: 2,
    };
    nextLayers['outer-typography'] = {
      ...state.layers['outer-typography'],
      fill: '#FFFFFF',
      secondaryFill: '#DCA42B',
      stroke: 'none',
      strokeWidth: 0,
    };
    nextLayers['est-year'] = {
      ...state.layers['est-year'],
      fill: '#13315C',
      secondaryFill: '#DCA42B',
      stroke: 'none',
      strokeWidth: 0,
    };
  } else if (mode === 'black-stamp') {
    for (const id of LAYER_DISPLAY_ORDER) {
      const isField = id === 'green-ring-band' || id === 'navy-medallion';
      nextLayers[id] = {
        ...state.layers[id],
        fill: isField ? '#FFFFFF' : '#111111',
        secondaryFill: isField ? '#FFFFFF' : '#333333',
        stroke: isField ? '#111111' : '#FFFFFF',
        strokeWidth:
          id === 'green-ring-band' || id === 'navy-medallion'
            ? 2
            : Math.max(1.2, state.layers[id].strokeWidth),
      };
    }
    nextLayers['outer-gold-border'].secondaryFill = '#FFFFFF';
    nextLayers['outer-gold-border'].stroke = '#111111';
    nextLayers['outer-gold-border'].strokeWidth = 1.4;
    nextLayers['laurel-wreath'].fill = '#FFFFFF';
    nextLayers['laurel-wreath'].stroke = '#111111';
    nextLayers['laurel-wreath'].secondaryFill = '#111111';
    nextLayers['open-book'].secondaryFill = '#FFFFFF';
    nextLayers['crossed-swords'].stroke = '#FFFFFF';
    nextLayers['outer-typography'].fill = '#111111';
    nextLayers['outer-typography'].secondaryFill = '#111111';
    nextLayers['outer-typography'].stroke = 'none';
    nextLayers['est-year'].fill = '#111111';
    nextLayers['est-year'].secondaryFill = '#111111';
    nextLayers['est-year'].stroke = 'none';
  }

  return {
    ...state,
    colorMode: mode,
    layers: nextLayers,
  };
}

export type LockedVariantId = 'royal-navy' | 'black-white';

export interface LockedVariantSpec {
  id: LockedVariantId;
  label: string;
  shortLabel: string;
  subtitle: string;
  filenameSlug: string;
  accentHex: string;
  state: EmblemState;
}

export function buildLockedVariants(): Record<LockedVariantId, LockedVariantSpec> {
  const royalState = createDefaultEmblemState();

  const blackWhiteState: EmblemState = {
    ...applyColorModePreset(royalState, 'black-stamp'),
    typography: { ...royalState.typography },
  };

  return {
    'royal-navy': {
      id: 'royal-navy',
      label: 'Royal Navy & Gold',
      shortLabel: 'Navy & Gold',
      subtitle: 'Official deep royal navy ring, white medallion, sovereign gold trim & thin leaf outline',
      filenameSlug: 'sonargaon-crest-royal-navy-gold',
      accentHex: '#13315C',
      state: royalState,
    },
    'black-white': {
      id: 'black-white',
      label: 'Black & White',
      shortLabel: 'Black & White',
      subtitle: 'Crisp single-ink monochrome vector for official rubber stamps, forms & laser engraving',
      filenameSlug: 'sonargaon-crest-black-white',
      accentHex: '#111111',
      state: blackWhiteState,
    },
  };
}

export const LOCKED_VARIANT_ORDER: LockedVariantId[] = [
  'royal-navy',
  'black-white',
];

/**
 * Exact integer RGB breakdown for digital & web brand guidelines.
 */
export function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return '17, 17, 17';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

/**
 * Exact integer-scaled RGB -> CMYK breakdown for commercial offset / screen print shops.
 */
export function hexToCmyk(hex: string): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return '0 / 0 / 0 / 100';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const k = 1 - Math.max(r, g, b);
  if (k >= 0.9999) return '0 / 0 / 0 / 100';

  const c = Math.round(((1 - r - k) / (1 - k)) * 100);
  const m = Math.round(((1 - g - k) / (1 - k)) * 100);
  const y = Math.round(((1 - b - k) / (1 - k)) * 100);
  const kPct = Math.round(k * 100);
  return `${c} / ${m} / ${y} / ${kPct}`;
}
