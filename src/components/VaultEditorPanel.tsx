import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, RotateCcw } from 'lucide-react';
import type {
  BadgeFontStyle,
  EmblemState,
  LayerConfig,
  LayerId,
  TypographyConfig,
} from '../types/emblem';
import { LAYER_DISPLAY_ORDER } from '../lib/emblemConfig';

interface VaultEditorPanelProps {
  variantLabel: string;
  state: EmblemState;
  selectedLayerId: LayerId;
  onSelectLayer: (id: LayerId) => void;
  onUpdateTypographyAll: (patch: Partial<TypographyConfig>) => void;
  onUpdateLayerActive: (id: LayerId, patch: Partial<LayerConfig>) => void;
  onResetActiveVariant: () => void;
  onRequestLock: () => void;
}

type EditTab = 'text' | 'layers';

export const VaultEditorPanel: React.FC<VaultEditorPanelProps> = ({
  variantLabel,
  state,
  selectedLayerId,
  onSelectLayer,
  onUpdateTypographyAll,
  onUpdateLayerActive,
  onResetActiveVariant,
  onRequestLock,
}) => {
  const [tab, setTab] = useState<EditTab>('text');
  const layer = state.layers[selectedLayerId];
  const starAngle = state.typography.starVerticalAngle ?? 0;

  const clampAngle = (v: number) => Math.max(-35, Math.min(35, v));
  const starAngleLabel =
    starAngle === 0 ? 'Center (0°)' : starAngle > 0 ? `Up +${starAngle}°` : `Down ${starAngle}°`;

  return (
    <aside className="w-full lg:w-[324px] shrink-0 bg-white border-l border-slate-200 flex flex-col h-full">
      <div className="p-3.5 border-b border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-slate-900">Adjust &amp; Save</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Auto-saved locally · {variantLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestLock}
            className="px-3 py-1.5 rounded-lg bg-[#13315C] hover:bg-[#0D2345] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Finalize &amp; Lock</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('text')}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'text' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Text &amp; Stars (Both)
          </button>
          <button
            type="button"
            onClick={() => setTab('layers')}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'layers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Layer Style
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === 'text' ? (
          <>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Typography and star adjustments sync across <strong>Royal Navy &amp; Gold</strong> and{' '}
              <strong>Black &amp; White</strong> automatically and stay saved.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Top Arc School Name
                </label>
                <input
                  type="text"
                  value={state.typography.topText}
                  onChange={(e) =>
                    onUpdateTypographyAll({ topText: e.target.value.toUpperCase() })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-[#13315C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bottom Arc Motto
                </label>
                <input
                  type="text"
                  value={state.typography.bottomText}
                  onChange={(e) =>
                    onUpdateTypographyAll({ bottomText: e.target.value.toUpperCase() })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-[#13315C]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Established Caption
                  </label>
                  <div className="flex items-center gap-1">
                    {(['EST : 2025', 'EST : 2027'] as const).map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => onUpdateTypographyAll({ estText: yr })}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                          state.typography.estText === yr
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {yr.slice(-4)}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={state.typography.estText}
                  onChange={(e) =>
                    onUpdateTypographyAll({ estText: e.target.value.toUpperCase() })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-[#13315C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Emblem Typeface
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'oswald', label: 'Cadet Sans' },
                      { id: 'cinzel', label: 'Heraldic Serif' },
                      { id: 'sans', label: 'Modern Bold' },
                    ] as Array<{ id: BadgeFontStyle; label: string }>
                  ).map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onUpdateTypographyAll({ fontStyle: font.id })}
                      className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap ${
                        state.typography.fontStyle === font.id
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {font.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100">
              <RangeInput
                label="Top Arc Size"
                value={state.typography.topFontSize}
                min={38}
                max={66}
                step={1}
                unit="px"
                onChange={(v) => onUpdateTypographyAll({ topFontSize: v })}
              />
              <RangeInput
                label="Top Tracking"
                value={state.typography.topLetterSpacing}
                min={0}
                max={6}
                step={0.2}
                unit="px"
                onChange={(v) => onUpdateTypographyAll({ topLetterSpacing: v })}
              />
              <RangeInput
                label="Bottom Motto Size"
                value={state.typography.bottomFontSize}
                min={26}
                max={48}
                step={1}
                unit="px"
                onChange={(v) => onUpdateTypographyAll({ bottomFontSize: v })}
              />
              <RangeInput
                label="Bottom Tracking"
                value={state.typography.bottomLetterSpacing}
                min={0}
                max={5}
                step={0.2}
                unit="px"
                onChange={(v) => onUpdateTypographyAll({ bottomLetterSpacing: v })}
              />
              <RangeInput
                label="Star Radius"
                value={state.typography.starSize}
                min={14}
                max={30}
                step={1}
                unit="px"
                onChange={(v) => onUpdateTypographyAll({ starSize: v })}
              />

              {/* Star Up & Down Position */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Star Mark Position</span>
                  <span className="font-mono tabular-nums text-slate-500">{starAngleLabel}</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={1}
                  value={starAngle}
                  onChange={(e) =>
                    onUpdateTypographyAll({
                      starVerticalAngle: clampAngle(parseInt(e.target.value, 10)),
                    })
                  }
                  aria-label="Star mark vertical position"
                  className="w-full accent-[#13315C] cursor-pointer"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTypographyAll({ starVerticalAngle: clampAngle(starAngle + 2) })
                    }
                    className="py-1.5 px-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1"
                  >
                    <ArrowUp className="w-3 h-3" />
                    <span>Up</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTypographyAll({ starVerticalAngle: 0 })}
                    className="py-1.5 px-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700"
                  >
                    Center
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTypographyAll({ starVerticalAngle: clampAngle(starAngle - 2) })
                    }
                    className="py-1.5 px-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1"
                  >
                    <ArrowDown className="w-3 h-3" />
                    <span>Down</span>
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">Select Vector Layer</label>
                <button
                  type="button"
                  onClick={onResetActiveVariant}
                  className="text-[11px] text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset {variantLabel}</span>
                </button>
              </div>
              <select
                value={selectedLayerId}
                onChange={(e) => onSelectLayer(e.target.value as LayerId)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#13315C]"
              >
                {LAYER_DISPLAY_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {state.layers[id].name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 bg-slate-50">
              <span className="text-xs font-medium text-slate-700">Layer Visibility</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateLayerActive(selectedLayerId, { visible: !layer.visible })
                }
                className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs text-slate-700 inline-flex items-center gap-1.5"
              >
                {layer.visible ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Visible</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hidden</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              <ColorField
                label="Primary Fill"
                value={layer.fill}
                onChange={(v) => onUpdateLayerActive(selectedLayerId, { fill: v })}
              />
              <ColorField
                label="Accent / Stars / Shadow"
                value={layer.secondaryFill}
                onChange={(v) => onUpdateLayerActive(selectedLayerId, { secondaryFill: v })}
              />
              <ColorField
                label="Outline Stroke"
                value={layer.stroke === 'none' ? '#111111' : layer.stroke}
                onChange={(v) => onUpdateLayerActive(selectedLayerId, { stroke: v })}
              />
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100">
              <RangeInput
                label="Outline Thickness"
                value={layer.strokeWidth}
                min={0}
                max={6}
                step={0.2}
                unit="px"
                onChange={(v) => onUpdateLayerActive(selectedLayerId, { strokeWidth: v })}
              />
              <RangeInput
                label="Element Scale"
                value={Number(layer.scale.toFixed(2))}
                min={0.75}
                max={1.25}
                step={0.01}
                unit="×"
                onChange={(v) => onUpdateLayerActive(selectedLayerId, { scale: v })}
              />
              <RangeInput
                label="Vertical Offset"
                value={layer.offsetY}
                min={-40}
                max={40}
                step={1}
                unit="px"
                onChange={(v) => onUpdateLayerActive(selectedLayerId, { offsetY: v })}
              />
            </div>
          </>
        )}
      </div>
    </aside>
  );
};

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

const ColorField: React.FC<ColorFieldProps> = ({ label, value, onChange }) => {
  const safeHex = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#111111';
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-2">
        <label className="relative w-7 h-7 rounded-md border border-slate-300 overflow-hidden cursor-pointer shrink-0">
          <input
            type="color"
            value={safeHex}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <span className="block w-full h-full" style={{ backgroundColor: safeHex }} />
        </label>
        <input
          type="text"
          value={value.toUpperCase()}
          onChange={(e) => {
            const v = e.target.value;
            if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) onChange(v);
          }}
          className="w-[82px] px-2 py-1 text-[11.5px] font-mono tabular-nums rounded-md border border-slate-200 text-slate-800 focus:outline-none focus:border-[#13315C]"
        />
      </div>
    </div>
  );
};

interface RangeInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}

const RangeInput: React.FC<RangeInputProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}) => (
  <div>
    <div className="flex items-center justify-between text-xs mb-1">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="font-mono tabular-nums text-slate-500">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-[#13315C] cursor-pointer"
    />
  </div>
);
