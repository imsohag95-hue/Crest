import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Loader2,
  Lock,
  Printer,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  CanvasBackdrop,
  LayerConfig,
  LayerId,
  PrintSheetConfig,
  StudioTab,
  TypographyConfig,
} from './types/emblem';
import {
  buildLockedVariants,
  createDefaultPrintSheet,
  hexToCmyk,
  LOCKED_VARIANT_ORDER,
  type LockedVariantId,
  type LockedVariantSpec,
} from './lib/emblemConfig';
import {
  buildPrintExactEmblemSvgString,
  renderSvgToPngDataUrl,
  triggerFileDownload,
} from './lib/emblemSvg';
import { downloadLogoInfoPdf, downloadSingleLogoPdf } from './lib/pdfExport';
import { loadVaultData, saveVaultData, type SavedVaultData } from './lib/vaultStorage';
import { EmblemSvg } from './components/EmblemSvg';
import { VaultEditorPanel } from './components/VaultEditorPanel';
import { PrintSheetView } from './components/PrintSheetView';
import { MockupStudioView } from './components/MockupStudioView';
import { SvgCodeView } from './components/SvgCodeView';

const NAV_TABS: Array<{ id: StudioTab; label: string }> = [
  { id: 'crests', label: 'Official Logos' },
  { id: 'print', label: 'Logo Info PDF' },
  { id: 'mockups', label: 'Mockup Studio' },
  { id: 'code', label: 'Transfer Code' },
];

export default function App() {
  const variantSpecsBase = useMemo(() => buildLockedVariants(), []);
  const [vault, setVault] = useState<SavedVaultData>(() => loadVaultData());
  const [activeTab, setActiveTab] = useState<StudioTab>('crests');
  const [selectedLayerId, setSelectedLayerId] = useState<LayerId>('laurel-wreath');

  const [backdrop, setBackdrop] = useState<CanvasBackdrop>('checker');
  const [wireframe, setWireframe] = useState(false);
  const [includeMarks, setIncludeMarks] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [pngSize, setPngSize] = useState<1000 | 2000 | 4000>(2000);
  const [busyPng, setBusyPng] = useState(false);
  const [busyPdf, setBusyPdf] = useState<'logo-vector' | 'info-vector' | null>(null);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lockModalAction, setLockModalAction] = useState<'lock' | 'unlock' | null>(null);

  const [printConfig, setPrintConfig] = useState<PrintSheetConfig>(() =>
    createDefaultPrintSheet()
  );

  useEffect(() => {
    saveVaultData(vault);
  }, [vault]);

  const activeVariantId = vault.activeVariantId;
  const activeState = vault.variants[activeVariantId];
  const activeVariant: LockedVariantSpec = {
    ...variantSpecsBase[activeVariantId],
    state: activeState,
  };

  const handleSelectVariant = (id: LockedVariantId) => {
    setVault((prev) => ({ ...prev, activeVariantId: id }));
  };

  const handleUpdateTypographyAll = (patch: Partial<TypographyConfig>) => {
    setVault((prev) => ({
      ...prev,
      variants: {
        'royal-navy': {
          ...prev.variants['royal-navy'],
          typography: { ...prev.variants['royal-navy'].typography, ...patch },
        },
        'black-white': {
          ...prev.variants['black-white'],
          typography: { ...prev.variants['black-white'].typography, ...patch },
        },
      },
    }));
  };

  const handleUpdateLayerActive = (id: LayerId, patch: Partial<LayerConfig>) => {
    setVault((prev) => {
      const current = prev.variants[prev.activeVariantId];
      return {
        ...prev,
        variants: {
          ...prev.variants,
          [prev.activeVariantId]: {
            ...current,
            layers: {
              ...current.layers,
              [id]: { ...current.layers[id], ...patch },
            },
          },
        },
      };
    });
  };

  const handleResetActiveVariant = () => {
    const fresh = buildLockedVariants()[activeVariantId].state;
    setVault((prev) => ({
      ...prev,
      variants: {
        ...prev.variants,
        [activeVariantId]: {
          ...fresh,
          typography: { ...prev.variants[activeVariantId].typography },
        },
      },
    }));
  };

  const handleConfirmLockAction = () => {
    if (lockModalAction === 'lock') {
      setVault((prev) => ({ ...prev, locked: true }));
    } else if (lockModalAction === 'unlock') {
      setVault((prev) => ({ ...prev, locked: false }));
    }
    setLockModalAction(null);
  };

  const handleDownloadActiveSvg = async () => {
    setExportError(null);
    try {
      const svg = await buildPrintExactEmblemSvgString(activeState, {
        includePrintMarks: includeMarks,
      });
      triggerFileDownload(`${activeVariant.filenameSlug}.svg`, svg, 'image/svg+xml;charset=utf-8');
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export SVG.');
    }
  };

  const handleDownloadAllSvgs = async () => {
    setExportError(null);
    try {
      for (let index = 0; index < LOCKED_VARIANT_ORDER.length; index++) {
        const id = LOCKED_VARIANT_ORDER[index];
        const spec = variantSpecsBase[id];
        const svg = await buildPrintExactEmblemSvgString(vault.variants[id], {
          includePrintMarks: includeMarks,
        });
        setTimeout(() => {
          triggerFileDownload(`${spec.filenameSlug}.svg`, svg, 'image/svg+xml;charset=utf-8');
        }, index * 220);
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export SVGs.');
    }
  };

  const handleDownloadPng = async () => {
    setBusyPng(true);
    setExportError(null);
    try {
      const svg = await buildPrintExactEmblemSvgString(activeState, {
        includePrintMarks: includeMarks,
      });
      const pngUrl = await renderSvgToPngDataUrl(svg, pngSize);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${activeVariant.filenameSlug}-${pngSize}px.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export PNG.');
    } finally {
      setBusyPng(false);
    }
  };

  const handleCopySvgForTransfer = async () => {
    try {
      const svg = await buildPrintExactEmblemSvgString(activeState, { includePrintMarks: false });
      await navigator.clipboard.writeText(svg);
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 1800);
    } catch {
      setCopiedSvg(false);
    }
  };

  const handleDownloadLogoVectorPdf = async () => {
    setBusyPdf('logo-vector');
    setExportError(null);
    try {
      await downloadSingleLogoPdf(activeState, activeVariant.filenameSlug, 'vector', includeMarks);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export Vector PDF.');
    } finally {
      setBusyPdf(null);
    }
  };

  const handleDownloadInfoVectorPdf = async () => {
    setBusyPdf('info-vector');
    setExportError(null);
    try {
      await downloadLogoInfoPdf({
        activeState,
        activeVariantLabel: activeVariant.label,
        allVariants: vault.variants,
        pdfMode: 'vector',
      });
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export Logo Info PDF.');
    } finally {
      setBusyPdf(null);
    }
  };

  const backdropClasses: Record<CanvasBackdrop, string> = {
    checker: 'canvas-checkerboard',
    white: 'bg-white',
    dark: 'bg-[#111827]',
    navy: 'bg-[#0C1D42]',
  };

  const activeSwatches = [
    { label: 'Outer Trim', hex: activeState.layers['outer-gold-border'].fill },
    { label: 'Outer Ring', hex: activeState.layers['green-ring-band'].fill },
    { label: 'Medallion Field', hex: activeState.layers['navy-medallion'].fill },
    { label: 'Heritage Arch', hex: activeState.layers['heritage-arch'].fill },
    { label: 'Laurel Wreath', hex: activeState.layers['laurel-wreath'].fill },
    { label: 'Leaf Outline', hex: activeState.layers['laurel-wreath'].stroke },
  ];

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#F5F6F8] text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="no-print h-14 px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0">
        <a
          href="#official"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('crests');
          }}
          className="text-[16px] font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Sonargaon Crest Vault
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto">
          {NAV_TABS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#13315C]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#13315C]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleDownloadActiveSvg}
            className="px-4 py-2 rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download SVG</span>
          </button>
        </div>
      </header>

      {/* Main Official Logos View */}
      {activeTab === 'crests' && (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Left Panel: ONLY the 3 Official Variants */}
          <aside className="w-full lg:w-[292px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                  {vault.locked ? (
                    <Lock className="w-3.5 h-3.5 text-[#13315C]" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <span>{vault.locked ? 'Locked Official Logos' : '2 Official Logos'}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  {vault.locked
                    ? 'Finalized & saved locally. Editing is locked.'
                    : 'All changes auto-save permanently to your browser.'}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {LOCKED_VARIANT_ORDER.map((id) => {
                const spec = variantSpecsBase[id];
                const stateForThumb = vault.variants[id];
                const isSelected = activeVariantId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectVariant(id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center gap-3 ${
                      isSelected
                        ? 'bg-slate-900/[0.04] border-[#13315C]'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-16 h-16 shrink-0 rounded-lg bg-slate-50 border border-slate-200 p-1">
                      <EmblemSvg
                        state={stateForThumb}
                        idPrefix={`thumb-${id}`}
                        showPrintMarks={false}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-slate-900 truncate">
                        {spec.label}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                        {spec.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-2">
              <button
                type="button"
                onClick={handleDownloadAllSvgs}
                className="w-full py-2.5 px-3 rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Both SVGs</span>
              </button>
              <p className="text-[10.5px] text-slate-500 text-center">
                Royal Navy &amp; Gold · Black &amp; White
              </p>
            </div>
          </aside>

          {/* Center Preview Stage */}
          <section className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#ECEFF3]">
            <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">{activeVariant.label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {vault.locked ? 'Locked Final' : 'Editing (Auto-Saved)'}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'checker', label: 'Grid' },
                      { id: 'white', label: 'White' },
                      { id: 'dark', label: 'Dark' },
                      { id: 'navy', label: 'Blazer' },
                    ] as Array<{ id: CanvasBackdrop; label: string }>
                  ).map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setBackdrop(bg.id)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors ${
                        backdrop === bg.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setWireframe((w) => !w)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors ${
                    wireframe
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {wireframe ? 'Wireframe On' : 'Inspect Paths'}
                </button>

                <div className="flex items-center gap-1 border border-slate-200 rounded-lg bg-white px-1 py-0.5">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(60, z - 15))}
                    className="p-1 text-slate-600 hover:text-slate-900 rounded"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(100)}
                    className="px-1.5 text-[11px] font-mono tabular-nums text-slate-700"
                  >
                    {zoom}%
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(180, z + 15))}
                    className="p-1 text-slate-600 hover:text-slate-900 rounded"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setLockModalAction(vault.locked ? 'unlock' : 'lock')}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    vault.locked
                      ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      : 'bg-[#13315C] border-[#13315C] text-white hover:bg-[#0D2345]'
                  }`}
                >
                  {vault.locked ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Unlock</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Lock Logos</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto flex flex-col items-center justify-center p-6 lg:p-8">
              <div
                className={`relative rounded-2xl border border-slate-300/80 shadow-xs overflow-hidden gpu-smooth transition-transform duration-150 ${backdropClasses[backdrop]}`}
                style={{
                  width: `${Math.round((540 * zoom) / 100)}px`,
                  height: `${Math.round((540 * zoom) / 100)}px`,
                  maxWidth: '92vw',
                  maxHeight: '72vh',
                  aspectRatio: '1 / 1',
                }}
              >
                <div className="absolute inset-0 p-5">
                  <EmblemSvg
                    state={activeState}
                    idPrefix={`stage-${activeVariantId}`}
                    wireframe={wireframe}
                    showPrintMarks={includeMarks}
                    selectedLayerId={vault.locked ? null : selectedLayerId}
                    onSelectLayer={vault.locked ? undefined : setSelectedLayerId}
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                <span>
                  {vault.locked
                    ? 'Finalized vector emblem ready for download & transfer'
                    : 'Click any layer on the emblem or use the right panel · Auto-saved'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeState.typography.estText}</span>
              </div>
            </div>
          </section>

          {/* Right Panel: Adjustment Panel when Unlocked, Locked Export & Transfer Vault when Locked */}
          {!vault.locked ? (
            <VaultEditorPanel
              variantLabel={activeVariant.shortLabel}
              state={activeState}
              selectedLayerId={selectedLayerId}
              onSelectLayer={setSelectedLayerId}
              onUpdateTypographyAll={handleUpdateTypographyAll}
              onUpdateLayerActive={handleUpdateLayerActive}
              onResetActiveVariant={handleResetActiveVariant}
              onRequestLock={() => setLockModalAction('lock')}
            />
          ) : (
            <aside className="w-full lg:w-[324px] shrink-0 bg-white border-l border-slate-200 flex flex-col h-full overflow-y-auto p-4 space-y-5">
              <div className="space-y-3 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Export &amp; Transfer</h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Your 3 finalized variants are locked and preserved locally. Download files or copy SVG markup for another app.
                  </p>
                </div>

                <label className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 cursor-pointer">
                  <span>Include crop &amp; trim marks</span>
                  <input
                    type="checkbox"
                    checked={includeMarks}
                    onChange={(e) => setIncludeMarks(e.target.checked)}
                    className="rounded border-slate-300 text-[#13315C] focus:ring-[#13315C]"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleDownloadActiveSvg}
                  className="w-full py-2.5 px-3.5 rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <FileCode2 className="w-4 h-4" />
                  <span>Download Layered SVG (.svg)</span>
                </button>

                <button
                  type="button"
                  disabled={busyPdf !== null}
                  onClick={handleDownloadLogoVectorPdf}
                  className="w-full py-2 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {busyPdf === 'logo-vector' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {busyPdf === 'logo-vector'
                      ? 'Generating Vector PDF...'
                      : 'Download Vector Logo PDF (.pdf)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopySvgForTransfer}
                  className="w-full py-2 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  {copiedSvg ? (
                    <Check className="w-3.5 h-3.5 text-[#144E2D]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedSvg ? 'SVG Copied for App Transfer' : 'Copy SVG for Another App'}
                  </span>
                </button>
              </div>

              <div className="space-y-2.5 pb-4 border-b border-slate-200">
                <div className="text-xs font-semibold text-slate-900">High-DPI Transparent PNG</div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                  {([1000, 2000, 4000] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPngSize(sz)}
                      className={`py-1.5 text-[11px] font-mono tabular-nums font-medium rounded-md transition-colors ${
                        pngSize === sz
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busyPng}
                  onClick={handleDownloadPng}
                  className="w-full py-2 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>
                    {busyPng ? 'Rendering PNG...' : `Download ${pngSize}×${pngSize} PNG`}
                  </span>
                </button>
                {exportError && <p className="text-xs text-red-600">{exportError}</p>}
              </div>

              <div className="space-y-2 pb-4 border-b border-slate-200">
                <div className="text-xs font-semibold text-slate-900">
                  Logo Information PDF
                </div>
                <button
                  type="button"
                  disabled={busyPdf !== null}
                  onClick={handleDownloadInfoVectorPdf}
                  className="w-full py-2 px-3.5 rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {busyPdf === 'info-vector' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {busyPdf === 'info-vector'
                      ? 'Building Info PDF...'
                      : 'Download Logo Info Vector PDF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrintConfig((prev) => ({ ...prev, paperMode: 'logo-info' }));
                    setActiveTab('print');
                  }}
                  className="w-full py-2 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Preview A4 Info &amp; Letterhead</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-900">Locked Ink Specification</div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {activeSwatches.map((swatch) => (
                    <div
                      key={swatch.label}
                      className="px-2.5 py-2 bg-white flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-4 h-4 rounded-xs border border-slate-300 shrink-0"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-medium text-slate-900 truncate">
                            {swatch.label}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500">
                            CMYK {hexToCmyk(swatch.hex)}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10.5px] font-mono tabular-nums text-slate-600 uppercase shrink-0">
                        {swatch.hex}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </main>
      )}

      {activeTab === 'print' && (
        <PrintSheetView
          emblemState={activeState}
          allVariants={vault.variants}
          activeVariantLabel={activeVariant.label}
          printConfig={printConfig}
          onUpdatePrintConfig={(patch) =>
            setPrintConfig((prev) => ({ ...prev, ...patch }))
          }
        />
      )}

      {activeTab === 'mockups' && <MockupStudioView emblemState={activeState} />}

      {activeTab === 'code' && <SvgCodeView variant={activeVariant} />}

      {/* Lock / Unlock Confirmation Modal with top-right X and Cancel */}
      {lockModalAction && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lock-modal-title"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 id="lock-modal-title" className="text-sm font-semibold text-slate-900">
                {lockModalAction === 'lock'
                  ? 'Finalize & Lock Both Official Logos'
                  : 'Unlock Logos for Adjustment'}
              </h3>
              <button
                type="button"
                onClick={() => setLockModalAction(null)}
                aria-label="Close dialog"
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-4 text-sm text-slate-600 leading-relaxed">
              {lockModalAction === 'lock'
                ? 'This saves your exact current adjustments for Royal Navy & Gold and Black & White to local storage and hides all editing controls.'
                : 'Your saved adjustments will stay intact while you re-open the editing panel to fine-tune text, star position, or layer styles.'}
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLockModalAction(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLockAction}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white transition-colors"
              >
                {lockModalAction === 'lock' ? 'Lock Logos Now' : 'Unlock Editor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
