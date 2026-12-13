import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Lock } from 'lucide-react';
import type { LockedVariantSpec } from '../lib/emblemConfig';
import { buildEmblemSvgString, triggerFileDownload } from '../lib/emblemSvg';

interface SvgCodeViewProps {
  variant: LockedVariantSpec;
}

type TransferFormat = 'svg' | 'data-uri' | 'html-img';

export const SvgCodeView: React.FC<SvgCodeViewProps> = ({ variant }) => {
  const [format, setFormat] = useState<TransferFormat>('svg');
  const [includeMarks, setIncludeMarks] = useState(false);
  const [copied, setCopied] = useState(false);

  const svgMarkup = useMemo(
    () =>
      buildEmblemSvgString(variant.state, {
        includePrintMarks: includeMarks,
      }),
    [variant, includeMarks]
  );

  const dataUri = useMemo(() => {
    const encoded = encodeURIComponent(svgMarkup)
      .replace(/'/g, '%27')
      .replace(/"/g, '%22');
    return `data:image/svg+xml;utf8,${encoded}`;
  }, [svgMarkup]);

  const htmlSnippet = useMemo(
    () =>
      `<img src="${dataUri}" alt="${variant.state.typography.topText} Official Crest (${variant.label})" width="240" height="240" />`,
    [dataUri, variant]
  );

  const displayedContent =
    format === 'svg' ? svgMarkup : format === 'data-uri' ? dataUri : htmlSnippet;

  const byteSize = new Blob([svgMarkup]).size;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    triggerFileDownload(
      `${variant.filenameSlug}.svg`,
      svgMarkup,
      'image/svg+xml;charset=utf-8'
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#F5F6F8] p-5 lg:p-8 overflow-hidden">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col min-h-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>Transfer Asset · {variant.label}</span>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {(byteSize / 1024).toFixed(1)} KB · 11 locked layers · 1000 × 1000
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'svg', label: 'Raw SVG' },
                  { id: 'data-uri', label: 'Data URI' },
                  { id: 'html-img', label: 'HTML Embed' },
                ] as Array<{ id: TransferFormat; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormat(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    format === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={includeMarks}
                onChange={(e) => setIncludeMarks(e.target.checked)}
                className="rounded border-slate-300 text-[#13315C] focus:ring-[#13315C]"
              />
              <span>Crop marks</span>
            </label>

            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#144E2D]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-1.5 rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .svg</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
          Copy the <span className="font-medium text-slate-800">Raw SVG</span> or{' '}
          <span className="font-medium text-slate-800">Data URI</span> below to embed this finalized crest directly into another web app, school management portal, or print template.
        </div>

        <pre className="flex-1 overflow-auto p-5 bg-[#0F172A] text-slate-200 text-xs font-mono leading-relaxed whitespace-pre-wrap break-all">
          <code>{displayedContent}</code>
        </pre>
      </div>
    </div>
  );
};
