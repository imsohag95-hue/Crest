import React, { useEffect, useState } from 'react';
import { Download, Image as ImageIcon, Loader2, RefreshCw } from 'lucide-react';
import type { EmblemState, MockupAspectRatio, MockupImageSize } from '../types/emblem';
import {
  renderLocalPhysicalMockup,
  type MockupSceneId,
} from '../lib/localMockupRenderer';

interface MockupStudioViewProps {
  emblemState: EmblemState;
}

const PRESET_SCENES: Array<{
  id: MockupSceneId;
  label: string;
  description: string;
  supportsHeadline?: boolean;
  defaultHeadline?: string;
}> = [
  {
    id: 'blazer-patch',
    label: 'Embroidered Blazer Patch',
    description: 'Tailored dark navy wool-twill cadet blazer pocket with stitched edges.',
  },
  {
    id: 'diploma-foil',
    label: 'Academic Diploma Certificate',
    description: 'Ivory cotton-rag certificate with double border on a walnut desk.',
    supportsHeadline: true,
    defaultHeadline: 'CERTIFICATE OF EXCELLENCE',
  },
  {
    id: 'brass-plaque',
    label: 'Campus Brass Gate Plaque',
    description: 'Brushed antique brass & dark enamel plaque mounted on granite stone.',
    supportsHeadline: true,
    defaultHeadline: 'INSTITUTION FOR MAKING GOOD HUMAN BEING',
  },
  {
    id: 'stationery-suite',
    label: 'Official Stationery Suite',
    description: 'Coordinated A4 letterhead, DL envelope, and Cadet ID card flat-lay.',
  },
  {
    id: 'rubber-stamp',
    label: 'Official Seal & Stamp Proof',
    description: 'Clean stamped impression proof on official institutional bond paper.',
  },
];

const SIZES: MockupImageSize[] = ['1K', '2K', '4K'];
const RATIOS: MockupAspectRatio[] = ['1:1', '4:3', '16:9', '3:4'];

export const MockupStudioView: React.FC<MockupStudioViewProps> = ({ emblemState }) => {
  const [selectedPreset, setSelectedPreset] = useState<MockupSceneId>('blazer-patch');
  const [imageSize, setImageSize] = useState<MockupImageSize>('2K');
  const [aspectRatio, setAspectRatio] = useState<MockupAspectRatio>('4:3');
  const [customHeadline, setCustomHeadline] = useState('CERTIFICATE OF EXCELLENCE');
  const [loading, setLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [resultMeta, setResultMeta] = useState<{ size: string; ratio: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeSceneMeta =
    PRESET_SCENES.find((p) => p.id === selectedPreset) ?? PRESET_SCENES[0];

  const handleSelectPreset = (id: MockupSceneId) => {
    setSelectedPreset(id);
    const found = PRESET_SCENES.find((p) => p.id === id);
    if (found?.defaultHeadline) {
      setCustomHeadline(found.defaultHeadline);
    }
  };

  const renderPreview = async (
    scene: MockupSceneId,
    size: MockupImageSize,
    ratio: MockupAspectRatio,
    headline: string
  ) => {
    setLoading(true);
    setError(null);
    try {
      const dataUrl = await renderLocalPhysicalMockup(emblemState, {
        scene,
        imageSize: size,
        aspectRatio: ratio,
        customHeadline: headline,
      });
      setResultImage(dataUrl);
      setResultMeta({ size, ratio });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to render mockup.');
    } finally {
      setLoading(false);
    }
  };

  // Automatically render crisp 1K preview whenever variant, preset, or aspect ratio changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    renderLocalPhysicalMockup(emblemState, {
      scene: selectedPreset,
      imageSize: '1K',
      aspectRatio,
      customHeadline,
    })
      .then((dataUrl) => {
        if (!cancelled) {
          setResultImage(dataUrl);
          setResultMeta({ size: '1K Preview', ratio: aspectRatio });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to render mockup preview.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [emblemState, selectedPreset, aspectRatio, customHeadline]);

  const handleRenderAndDownload = async () => {
    setLoading(true);
    setError(null);
    try {
      const dataUrl = await renderLocalPhysicalMockup(emblemState, {
        scene: selectedPreset,
        imageSize,
        aspectRatio,
        customHeadline,
      });
      setResultImage(dataUrl);
      setResultMeta({ size: imageSize, ratio: aspectRatio });

      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `sonargaon-${selectedPreset}-${imageSize.toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export mockup PNG.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-[#F5F6F8]">
      <aside className="w-full lg:w-[340px] shrink-0 bg-white border-r border-slate-200 p-5 overflow-y-auto space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Free Print Mockup Studio</h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            100% free, instant local renderer using your exact Oswald vector crest. No paid API key or quota required.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-700">Physical Print Surfaces</div>
          <div className="grid grid-cols-1 gap-1.5">
            {PRESET_SCENES.map((scene) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => handleSelectPreset(scene.id)}
                className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                  selectedPreset === scene.id
                    ? 'bg-[#13315C] border-[#13315C] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-medium">{scene.label}</div>
                <div
                  className={`text-[10.5px] mt-0.5 leading-snug ${
                    selectedPreset === scene.id ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {scene.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">
            Download Resolution (Free)
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setImageSize(sz)}
                className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors ${
                  imageSize === sz
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">Aspect Ratio</label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
            {RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setAspectRatio(ratio)}
                className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors ${
                  aspectRatio === ratio
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
        </div>

        {activeSceneMeta.supportsHeadline && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Plaque / Certificate Title
            </label>
            <input
              type="text"
              value={customHeadline}
              onChange={(e) => setCustomHeadline(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-[#13315C]"
            />
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={handleRenderAndDownload}
            className="w-full py-2.5 px-4 rounded-lg bg-[#144E2D] hover:bg-[#0F3D22] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Rendering {imageSize} PNG...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download {imageSize} Mockup PNG</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => renderPreview(selectedPreset, imageSize, aspectRatio, customHeadline)}
            className="w-full py-2 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh {imageSize} Preview</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          Renders locally on your device using your exact vector-outlined school crest so every letter stays 100% sharp and spelling-exact at up to 4K resolution.
        </p>
      </aside>

      <div className="flex-1 p-6 lg:p-10 flex flex-col items-center justify-center overflow-auto">
        {error && (
          <div className="w-full max-w-2xl mb-5 p-4 rounded-xl border border-amber-200 bg-amber-50 text-sm text-amber-900 leading-relaxed">
            <div className="font-semibold mb-1">Mockup Render Notice</div>
            <p className="text-xs text-amber-800">{error}</p>
          </div>
        )}

        {resultImage ? (
          <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-600 font-mono tabular-nums">
                {activeSceneMeta.label} · {resultMeta?.size ?? imageSize} ·{' '}
                {resultMeta?.ratio ?? aspectRatio}
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleRenderAndDownload}
                className="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download {imageSize} PNG</span>
              </button>
            </div>
            <div className="bg-slate-100 flex items-center justify-center p-4 min-h-[380px]">
              <img
                src={resultImage}
                alt={`${activeSceneMeta.label} physical print mockup`}
                className="max-h-[600px] w-auto object-contain rounded shadow-xs"
              />
            </div>
          </div>
        ) : (
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
              <ImageIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Preparing Your Free Print Mockup...
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Compositing your exact vector-outlined school crest onto {activeSceneMeta.label}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
