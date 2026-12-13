import React, { useState } from 'react';
import { Download, FileText, Loader2, Printer } from 'lucide-react';
import type { BadgeFontStyle, EmblemState, PrintSheetConfig } from '../types/emblem';
import {
  hexToCmyk,
  hexToRgb,
  LAYER_DISPLAY_ORDER,
  type LockedVariantId,
} from '../lib/emblemConfig';
import { downloadA4ProofPdf, downloadLogoInfoPdf } from '../lib/pdfExport';
import { EmblemSvg } from './EmblemSvg';

interface PrintSheetViewProps {
  emblemState: EmblemState;
  allVariants: Record<LockedVariantId, EmblemState>;
  activeVariantLabel: string;
  printConfig: PrintSheetConfig;
  onUpdatePrintConfig: (patch: Partial<PrintSheetConfig>) => void;
}

function getFontDisplayMeta(style: BadgeFontStyle): { name: string; category: string; weight: string } {
  if (style === 'cinzel') {
    return { name: 'Cinzel', category: 'Classical Heraldic Serif', weight: 'Bold (700)' };
  }
  if (style === 'sans') {
    return { name: 'Plus Jakarta Sans', category: 'Modern Geometric Sans', weight: 'Bold (700)' };
  }
  return { name: 'Oswald', category: 'Condensed Cadet Sans', weight: 'Bold (700)' };
}

export const PrintSheetView: React.FC<PrintSheetViewProps> = ({
  emblemState,
  allVariants,
  activeVariantLabel,
  printConfig,
  onUpdatePrintConfig,
}) => {
  const [downloadingPdf, setDownloadingPdf] = useState<'vector' | 'normal' | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const mode = printConfig.paperMode;
  const isInfo = mode === 'logo-info';
  const isLetterhead = mode === 'letterhead';

  const handleDirectPdfDownload = async (pdfMode: 'vector' | 'normal') => {
    setDownloadingPdf(pdfMode);
    setPdfError(null);
    try {
      if (isInfo) {
        await downloadLogoInfoPdf({
          activeState: emblemState,
          activeVariantLabel,
          allVariants,
          pdfMode,
        });
      } else {
        await downloadA4ProofPdf(
          emblemState,
          activeVariantLabel,
          printConfig.showCropMarks,
          pdfMode
        );
      }
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setDownloadingPdf(null);
    }
  };

  const brandInk =
    emblemState.layers['green-ring-band'].fill === '#FFFFFF'
      ? '#111827'
      : emblemState.layers['green-ring-band'].fill;

  const fontMeta = getFontDisplayMeta(emblemState.typography.fontStyle);
  const starAngle = emblemState.typography.starVerticalAngle ?? 0;
  const starPositionText =
    starAngle === 0
      ? '0° (Horizontal Midline · 9 & 3 o’clock)'
      : starAngle > 0
        ? `+${starAngle}° Up from Midline`
        : `${starAngle}° Down from Midline`;

  const detailedInks = [
    {
      element: 'Outer Gold Trim Ring',
      layer: '#layer-outer-gold-border',
      hex: emblemState.layers['outer-gold-border'].fill,
    },
    {
      element: 'Outer Ring Accent Line',
      layer: '#layer-outer-gold-border',
      hex: emblemState.layers['outer-gold-border'].secondaryFill,
    },
    {
      element: 'Outer Ring Band',
      layer: '#layer-outer-ring-band',
      hex: emblemState.layers['green-ring-band'].fill,
    },
    {
      element: 'Central Medallion Field',
      layer: '#layer-central-medallion',
      hex: emblemState.layers['navy-medallion'].fill,
    },
    {
      element: 'Heritage Archway (Primary)',
      layer: '#layer-heritage-arch',
      hex: emblemState.layers['heritage-arch'].fill,
    },
    {
      element: 'Heritage Archway (Detail)',
      layer: '#layer-heritage-arch',
      hex: emblemState.layers['heritage-arch'].secondaryFill,
    },
    {
      element: 'Rising Sun & Horizon',
      layer: '#layer-rising-sun',
      hex: emblemState.layers['rising-sun'].fill,
    },
    {
      element: 'Laurel Wreath Leaf Fill',
      layer: '#layer-laurel-wreath',
      hex: emblemState.layers['laurel-wreath'].fill,
    },
    {
      element: 'Laurel Leaf Outline',
      layer: '#layer-laurel-wreath',
      hex: emblemState.layers['laurel-wreath'].stroke,
    },
    {
      element: 'Crossed Cadet Swords',
      layer: '#layer-crossed-swords',
      hex: emblemState.layers['crossed-swords'].fill,
    },
    {
      element: 'Ring Typography',
      layer: '#layer-outer-typography',
      hex: emblemState.layers['outer-typography'].fill,
    },
    {
      element: 'Twin 5-Pointed Stars',
      layer: '#layer-outer-typography',
      hex: emblemState.layers['outer-typography'].secondaryFill,
    },
  ];

  const proofInkTable = [
    { name: 'Outer Gold', hex: emblemState.layers['outer-gold-border'].fill },
    { name: 'Ring Band', hex: emblemState.layers['green-ring-band'].fill },
    { name: 'Medallion', hex: emblemState.layers['navy-medallion'].fill },
    { name: 'Heritage Arch', hex: emblemState.layers['heritage-arch'].fill },
    { name: 'Laurel Wreath', hex: emblemState.layers['laurel-wreath'].fill },
  ];

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-[#ECEFF3]">
      <aside className="no-print w-full lg:w-[304px] shrink-0 bg-white border-r border-slate-200 p-4 overflow-y-auto space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">A4 PDF &amp; Print Sheets</h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Save a complete Logo Information PDF with exact Hex/RGB/CMYK codes, fonts, and sizes, or print A4 proofs and letterhead.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'logo-info', label: 'Info PDF' },
              { id: 'blank-proof', label: 'A4 Proof' },
              { id: 'letterhead', label: 'Letterhead' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onUpdatePrintConfig({ paperMode: tab.id })}
              className={`py-1.5 px-1.5 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isInfo && (
          <div className="space-y-3 pt-2 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <FileText className="w-4 h-4 text-[#13315C]" />
              <span>Brand Specification Sheet</span>
            </div>
            <p>
              Auto-filled from your saved adjustments for <strong>{activeVariantLabel}</strong> along with side-by-side vector previews of both locked official variants.
            </p>
            <ul className="space-y-1 text-[11.5px] text-slate-500 list-disc pl-4">
              <li>Exact Hex, RGB &amp; CMYK color codes</li>
              <li>Font family, weight, sizes &amp; tracking</li>
              <li>Star radius, vertical angle &amp; arc radii</li>
              <li>11 separated SVG layer IDs &amp; stroke weights</li>
            </ul>
          </div>
        )}

        {mode === 'blank-proof' && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
              <span>Show A4 Trim &amp; Crop Marks</span>
              <input
                type="checkbox"
                checked={printConfig.showCropMarks}
                onChange={(e) => onUpdatePrintConfig({ showCropMarks: e.target.checked })}
                className="rounded border-slate-300 text-[#13315C] focus:ring-[#13315C]"
              />
            </label>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Includes 100mm master emblem, 60mm letterhead badge, 35mm pocket crest, and 20mm lapel pin legibility checks plus CMYK ink table.
            </p>
          </div>
        )}

        {isLetterhead && (
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Address Line
                </label>
                <input
                  type="text"
                  value={printConfig.institutionAddress}
                  onChange={(e) => onUpdatePrintConfig({ institutionAddress: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 focus:outline-none focus:border-[#13315C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Office / Contact Line
                </label>
                <input
                  type="text"
                  value={printConfig.institutionContact}
                  onChange={(e) => onUpdatePrintConfig({ institutionContact: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 focus:outline-none focus:border-[#13315C]"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-800">Header Crest Placement</div>
              <SliderControl
                label="Crest Diameter"
                value={printConfig.logoSizeMm}
                min={20}
                max={54}
                unit="mm"
                onChange={(v) => onUpdatePrintConfig({ logoSizeMm: v })}
              />
              <SliderControl
                label="Horizontal Position"
                value={printConfig.logoXPercent}
                min={14}
                max={86}
                unit="%"
                onChange={(v) => onUpdatePrintConfig({ logoXPercent: v })}
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="flex items-center justify-between text-xs font-semibold text-slate-800 cursor-pointer">
                <span>Movable Official Stamp Overlay</span>
                <input
                  type="checkbox"
                  checked={printConfig.showStampOverlay}
                  onChange={(e) => onUpdatePrintConfig({ showStampOverlay: e.target.checked })}
                  className="rounded border-slate-300 text-[#13315C] focus:ring-[#13315C]"
                />
              </label>
              {printConfig.showStampOverlay && (
                <>
                  <SliderControl
                    label="Stamp Diameter"
                    value={printConfig.stampSizeMm}
                    min={22}
                    max={60}
                    unit="mm"
                    onChange={(v) => onUpdatePrintConfig({ stampSizeMm: v })}
                  />
                  <SliderControl
                    label="Stamp X Position"
                    value={printConfig.stampXPercent}
                    min={15}
                    max={85}
                    unit="%"
                    onChange={(v) => onUpdatePrintConfig({ stampXPercent: v })}
                  />
                  <SliderControl
                    label="Stamp Y Position"
                    value={printConfig.stampYPercent}
                    min={55}
                    max={90}
                    unit="%"
                    onChange={(v) => onUpdatePrintConfig({ stampYPercent: v })}
                  />
                  <SliderControl
                    label="Stamp Ink Opacity"
                    value={Math.round(printConfig.stampOpacity * 100)}
                    min={25}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdatePrintConfig({ stampOpacity: v / 100 })}
                  />
                </>
              )}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 space-y-2">
          {!isLetterhead && (
            <>
              <button
                type="button"
                disabled={downloadingPdf !== null}
                onClick={() => handleDirectPdfDownload('vector')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {downloadingPdf === 'vector' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  {downloadingPdf === 'vector'
                    ? 'Building Vector PDF...'
                    : isInfo
                      ? 'Download Vector Info PDF (.pdf)'
                      : 'Download Vector Proof PDF (.pdf)'}
                </span>
              </button>

              <button
                type="button"
                disabled={downloadingPdf !== null}
                onClick={() => handleDirectPdfDownload('normal')}
                className="w-full py-2 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {downloadingPdf === 'normal' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {downloadingPdf === 'normal'
                    ? 'Building Print PDF...'
                    : 'Download Normal Print PDF (300 DPI)'}
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className={`w-full py-2 px-4 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
              isLetterhead
                ? 'bg-[#13315C] hover:bg-[#0D2345] text-white'
                : 'border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isLetterhead ? 'Print / Save Letterhead PDF' : 'Print A4 Sheet'}</span>
          </button>

          {pdfError && (
            <p className="text-xs text-red-600 leading-snug">{pdfError}</p>
          )}

          <p className="text-[11px] text-slate-500 leading-relaxed">
            <strong>Vector PDF</strong> embeds true scalable PDF paths for print shops &amp; Illustrator; <strong>Normal Print PDF</strong> embeds exact 300 DPI Oswald rendering.
          </p>
        </div>
      </aside>

      <div className="flex-1 overflow-auto p-6 lg:p-10 flex justify-center items-start">
        <div
          className={`print-only-sheet relative bg-white border border-slate-200 shadow-sm w-full max-w-[794px] text-slate-900 ${
            isInfo ? 'min-h-[1123px] p-9 space-y-6' : 'aspect-[210/297] p-10 flex flex-col justify-between'
          }`}
        >
          {printConfig.showCropMarks && mode === 'blank-proof' && (
            <div className="pointer-events-none absolute inset-4 border border-dashed border-slate-200" />
          )}

          {isInfo && (
            <>
              {/* Logo Info PDF Header */}
              <div
                className="flex items-start justify-between border-b-2 pb-4"
                style={{ borderColor: brandInk }}
              >
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Official Visual Identity &amp; Print Specification Sheet
                  </div>
                  <h1 className="text-lg font-bold tracking-tight mt-0.5" style={{ color: brandInk }}>
                    {emblemState.typography.topText}
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {emblemState.typography.bottomText} · {emblemState.typography.estText}
                  </p>
                </div>
                <div className="text-right text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                  <div>Format: Vector SVG / A4 PDF</div>
                  <div>Artboard: 1000 × 1000 units</div>
                  <div>Active Spec: {activeVariantLabel}</div>
                </div>
              </div>

              {/* Section 1: Approved 2 Official Variants */}
              <div>
                <h2 className="text-xs font-semibold text-slate-900 mb-2.5">
                  01. Approved Official Logo Variants
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  {(
                    [
                      {
                        id: 'royal-navy',
                        title: 'Royal Navy & Gold',
                        usage: 'Primary institutional crest, digital, print, certificates & blazers',
                      },
                      {
                        id: 'black-white',
                        title: 'Black & White',
                        usage: 'Official rubber stamps, exam papers & single-ink forms',
                      },
                    ] as Array<{ id: LockedVariantId; title: string; usage: string }>
                  ).map((item) => (
                    <div
                      key={item.id}
                      className="border border-slate-200 rounded-lg p-3 flex flex-col items-center text-center"
                    >
                      <div className="w-[126px] h-[126px]">
                        <EmblemSvg
                          state={allVariants[item.id]}
                          idPrefix={`spec-${item.id}`}
                          showPrintMarks={false}
                        />
                      </div>
                      <div className="text-xs font-semibold text-slate-900 mt-2">{item.title}</div>
                      <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{item.usage}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2: Typography, Font & Sizing Specifications */}
              <div>
                <h2 className="text-xs font-semibold text-slate-900 mb-2">
                  02. Typography, Font &amp; Geometry Specifications
                </h2>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2 px-3 font-semibold">Element</th>
                        <th className="py-2 px-3 font-semibold">Content / Specification</th>
                        <th className="py-2 px-3 font-semibold text-right">Size</th>
                        <th className="py-2 px-3 font-semibold text-right">Tracking / Pos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-1.5 px-3 font-medium text-slate-800">Primary Typeface</td>
                        <td className="py-1.5 px-3 text-slate-700">
                          {fontMeta.name} ({fontMeta.category})
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-700">
                          {fontMeta.weight}
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-500">
                          Uppercase
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 font-medium text-slate-800">Top Ring Text</td>
                        <td className="py-1.5 px-3 font-mono text-[10.5px] text-slate-700">
                          {emblemState.typography.topText}
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-800">
                          {emblemState.typography.topFontSize} px
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-600">
                          +{emblemState.typography.topLetterSpacing} px · r=386
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 font-medium text-slate-800">Bottom Motto</td>
                        <td className="py-1.5 px-3 font-mono text-[10.5px] text-slate-700">
                          {emblemState.typography.bottomText}
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-800">
                          {emblemState.typography.bottomFontSize} px
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-600">
                          +{emblemState.typography.bottomLetterSpacing} px · r=430
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 font-medium text-slate-800">Established Line</td>
                        <td className="py-1.5 px-3 font-mono text-[10.5px] text-slate-700">
                          {emblemState.typography.estText}
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-800">
                          {emblemState.typography.estFontSize} px
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-600">
                          +3.0 px · y=784
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 font-medium text-slate-800">Twin 5-Point Stars</td>
                        <td className="py-1.5 px-3 text-slate-700">{starPositionText}</td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-800">
                          r={emblemState.typography.starSize} px
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-600">
                          Ring r=410
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 font-medium text-slate-800">Laurel Leaf Outline</td>
                        <td className="py-1.5 px-3 text-slate-700">
                          46 symmetrical leaves · {emblemState.layers['laurel-wreath'].stroke.toUpperCase()} rim
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-800">
                          {emblemState.layers['laurel-wreath'].strokeWidth} px
                        </td>
                        <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-600">
                          Round join
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 3: Exact Color Codes (HEX / RGB / CMYK) */}
              <div>
                <h2 className="text-xs font-semibold text-slate-900 mb-2">
                  03. Color Code Specification — {activeVariantLabel}
                </h2>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-[10.5px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-1.5 px-3 font-semibold">Swatch &amp; Element</th>
                        <th className="py-1.5 px-3 font-semibold">SVG Layer ID</th>
                        <th className="py-1.5 px-3 font-semibold text-right">HEX</th>
                        <th className="py-1.5 px-3 font-semibold text-right">RGB</th>
                        <th className="py-1.5 px-3 font-semibold text-right">CMYK (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailedInks.map((ink) => (
                        <tr key={`${ink.element}-${ink.layer}`}>
                          <td className="py-1.5 px-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3.5 h-3.5 rounded-xs border border-slate-300 shrink-0"
                                style={{ backgroundColor: ink.hex }}
                              />
                              <span className="font-medium text-slate-800">{ink.element}</span>
                            </div>
                          </td>
                          <td className="py-1.5 px-3 font-mono text-slate-500">{ink.layer}</td>
                          <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-800 uppercase">
                            {ink.hex}
                          </td>
                          <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-600">
                            {hexToRgb(ink.hex)}
                          </td>
                          <td className="py-1.5 px-3 font-mono tabular-nums text-right text-slate-600">
                            {hexToCmyk(ink.hex)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 4: Print Sizing & Layer Architecture Footer */}
              <div className="grid grid-cols-2 gap-4 pt-1 border-t border-slate-200 text-[10.5px]">
                <div>
                  <div className="font-semibold text-slate-800 mb-1">
                    04. Recommended Print Dimensions
                  </div>
                  <div className="text-slate-600 space-y-0.5 font-mono tabular-nums">
                    <div>Master Signage / Backdrop: 100 mm+ (Infinite Vector SVG)</div>
                    <div>Official Letterhead Header: 34 mm – 42 mm diameter</div>
                    <div>Uniform Blazer Patch: 35 mm – 65 mm diameter</div>
                    <div>Minimum Stamp / Lapel Pin: 20 mm diameter</div>
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-800 mb-1">
                    05. Vector File Structure ({LAYER_DISPLAY_ORDER.length} Layers)
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    All outer bands use non-overlapping hollow compound paths (<span className="font-mono">fill-rule=&quot;evenodd&quot;</span>). Text sizes are calibrated against a <span className="font-mono">1000 × 1000</span> SVG coordinate viewBox (scale proportionally for physical mm output).
                  </p>
                </div>
              </div>
            </>
          )}

          {mode === 'blank-proof' && (
            <>
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-slate-900">
                    {emblemState.typography.topText}
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Commercial Vector Print Proof · {activeVariantLabel} · {emblemState.typography.estText}
                  </p>
                </div>
                <div className="text-right text-[11px] font-mono tabular-nums text-slate-500">
                  <div>A4 · 210 × 297 mm</div>
                  <div>Profile: {emblemState.colorMode}</div>
                </div>
              </div>

              <div className="my-6 flex flex-col items-center">
                <div className="w-[300px] h-[300px]">
                  <EmblemSvg
                    state={emblemState}
                    idPrefix="proof-main"
                    showPrintMarks={printConfig.showCropMarks}
                  />
                </div>
                <div className="mt-2 text-[11px] font-mono tabular-nums text-slate-500">
                  Master Vector Proof · 100 mm × 100 mm
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6 py-5 border-y border-slate-200 items-end">
                {[
                  { label: 'Letterhead Crest', mm: '60 mm', px: 136, key: 's60' },
                  { label: 'Blazer Pocket Badge', mm: '35 mm', px: 88, key: 's35' },
                  { label: 'Lapel Pin / Stamp', mm: '20 mm', px: 54, key: 's20' },
                ].map((item) => (
                  <div key={item.key} className="flex flex-col items-center">
                    <div style={{ width: item.px, height: item.px }}>
                      <EmblemSvg
                        state={emblemState}
                        idPrefix={`proof-${item.key}`}
                        showPrintMarks={false}
                      />
                    </div>
                    <div className="mt-2 text-xs font-medium text-slate-800">{item.label}</div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">{item.mm}</div>
                  </div>
                ))}
              </div>

              <div className="pt-4">
                <div className="text-xs font-semibold text-slate-800 mb-2">
                  Ink Separation Reference (Hex / CMYK)
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {proofInkTable.map((ink) => (
                    <div key={ink.name} className="border border-slate-200 rounded p-2">
                      <div
                        className="w-full h-5 rounded-xs border border-slate-200 mb-1.5"
                        style={{ backgroundColor: ink.hex }}
                      />
                      <div className="text-[10.5px] font-medium text-slate-800 truncate">
                        {ink.name}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-slate-500 uppercase">
                        {ink.hex}
                      </div>
                      <div className="text-[9.5px] font-mono tabular-nums text-slate-400">
                        {hexToCmyk(ink.hex)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {isLetterhead && (
            <div className="relative flex-1 flex flex-col">
              {/* Official Letterhead Header */}
              <div
                className="relative border-b-2 pb-5 pt-2 min-h-[140px]"
                style={{ borderColor: brandInk }}
              >
                <div
                  className="absolute top-0 -translate-x-1/2"
                  style={{
                    left: `${printConfig.logoXPercent}%`,
                    width: `${printConfig.logoSizeMm * 3.1}px`,
                    height: `${printConfig.logoSizeMm * 3.1}px`,
                  }}
                >
                  <EmblemSvg
                    state={emblemState}
                    idPrefix="letterhead-top"
                    showPrintMarks={false}
                  />
                </div>

                <div
                  className="text-center"
                  style={{ paddingTop: `${printConfig.logoSizeMm * 3.1 + 10}px` }}
                >
                  <h1 className="text-xl font-bold tracking-tight" style={{ color: brandInk }}>
                    {emblemState.typography.topText}
                  </h1>
                  <p className="text-xs font-medium text-slate-600 mt-1">
                    {emblemState.typography.bottomText}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {printConfig.institutionAddress} · {printConfig.institutionContact}
                  </p>
                </div>
              </div>

              {/* Letter Body Space */}
              <div className="flex-1 py-8 space-y-6 text-sm text-slate-700 leading-relaxed">
                <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500">
                  <span>Ref: SPCSC/2027/________</span>
                  <span>Date: ____ / ____ / 2027</span>
                </div>
                <div className="pt-8 space-y-4">
                  <div className="h-3 bg-slate-100 rounded w-1/3" />
                  <div className="h-2.5 bg-slate-100 rounded w-full" />
                  <div className="h-2.5 bg-slate-100 rounded w-11/12" />
                  <div className="h-2.5 bg-slate-100 rounded w-4/5" />
                </div>
              </div>

              {/* Signature Footer */}
              <div className="pt-10 pb-4 flex items-end justify-between border-t border-slate-200">
                <div className="text-xs text-slate-600">
                  <div className="w-40 border-b border-slate-400 mb-1.5" />
                  <div className="font-medium text-slate-800">Principal / Head of Institution</div>
                  <div className="text-[11px] text-slate-500">{emblemState.typography.estText}</div>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  Official Vector Stationery
                </div>
              </div>

              {/* Movable, Scalable Official Stamp Overlay */}
              {printConfig.showStampOverlay && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${printConfig.stampXPercent}%`,
                    top: `${printConfig.stampYPercent}%`,
                    width: `${printConfig.stampSizeMm * 3.1}px`,
                    height: `${printConfig.stampSizeMm * 3.1}px`,
                    opacity: printConfig.stampOpacity,
                  }}
                >
                  <EmblemSvg
                    state={emblemState}
                    idPrefix="letterhead-stamp"
                    showPrintMarks={false}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}) => (
  <div>
    <div className="flex items-center justify-between text-xs mb-1">
      <span className="text-slate-600">{label}</span>
      <span className="font-mono tabular-nums text-slate-500">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[#13315C] cursor-pointer"
    />
  </div>
);
