export type LayerId =
  | 'outer-gold-border'
  | 'green-ring-band'
  | 'inner-gold-divider'
  | 'navy-medallion'
  | 'heritage-arch'
  | 'rising-sun'
  | 'laurel-wreath'
  | 'open-book'
  | 'crossed-swords'
  | 'outer-typography'
  | 'est-year';

export type ColorMode = 'royal-navy' | 'black-stamp';

export type BadgeFontStyle = 'oswald' | 'cinzel' | 'sans';

export type CanvasViewMode = 'vector' | 'wireframe';

export type CanvasBackdrop = 'checker' | 'white' | 'dark' | 'navy';

export type StudioTab = 'crests' | 'print' | 'mockups' | 'code';

export type MockupImageSize = '1K' | '2K' | '4K';

export type MockupAspectRatio = '1:1' | '4:3' | '16:9' | '3:4';

export interface LayerConfig {
  id: LayerId;
  name: string;
  svgGroupId: string;
  description: string;
  pathCount: number;
  visible: boolean;
  locked: boolean;
  fill: string;
  secondaryFill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  scale: number;
  offsetY: number;
}

export interface TypographyConfig {
  topText: string;
  bottomText: string;
  estText: string;
  fontStyle: BadgeFontStyle;
  topFontSize: number;
  bottomFontSize: number;
  estFontSize: number;
  topLetterSpacing: number;
  bottomLetterSpacing: number;
  starSize: number;
  starVerticalAngle: number;
}

export interface EmblemState {
  colorMode: ColorMode;
  showPrintMarks: boolean;
  typography: TypographyConfig;
  layers: Record<LayerId, LayerConfig>;
}

export interface PrintSheetConfig {
  paperMode: 'logo-info' | 'blank-proof' | 'letterhead';
  institutionSubtitle: string;
  institutionAddress: string;
  institutionContact: string;
  logoSizeMm: number;
  logoXPercent: number;
  logoYPercent: number;
  showStampOverlay: boolean;
  stampSizeMm: number;
  stampXPercent: number;
  stampYPercent: number;
  stampOpacity: number;
  showCropMarks: boolean;
}
