import type { EmblemState, LayerId } from '../types/emblem';
import {
  buildLockedVariants,
  LAYER_DISPLAY_ORDER,
  LOCKED_VARIANT_ORDER,
  type LockedVariantId,
} from './emblemConfig';

const VAULT_STORAGE_KEY = 'sonargaon_crest_vault_v1';
const CURRENT_SPEC_VERSION = 3;

export interface SavedVaultData {
  specVersion?: number;
  locked: boolean;
  activeVariantId: LockedVariantId;
  variants: Record<LockedVariantId, EmblemState>;
}

function mergeEmblemState(defaults: EmblemState, saved?: Partial<EmblemState>): EmblemState {
  if (!saved) return defaults;
  const mergedLayers = { ...defaults.layers };
  if (saved.layers) {
    for (const id of LAYER_DISPLAY_ORDER) {
      const savedLayer = saved.layers[id as LayerId];
      if (savedLayer) {
        mergedLayers[id] = {
          ...defaults.layers[id],
          ...savedLayer,
          id,
        };
      }
    }
  }
  return {
    ...defaults,
    ...saved,
    typography: {
      ...defaults.typography,
      ...(saved.typography ?? {}),
    },
    layers: mergedLayers,
  };
}

export function loadVaultData(): SavedVaultData {
  const defaultsMap = buildLockedVariants();
  const fallback: SavedVaultData = {
    specVersion: CURRENT_SPEC_VERSION,
    locked: true,
    activeVariantId: 'royal-navy',
    variants: {
      'royal-navy': defaultsMap['royal-navy'].state,
      'black-white': defaultsMap['black-white'].state,
    },
  };

  try {
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedVaultData>;
    const activeId =
      parsed.activeVariantId && LOCKED_VARIANT_ORDER.includes(parsed.activeVariantId)
        ? parsed.activeVariantId
        : 'royal-navy';

    // Upgrade pre-v2 stored settings once to apply the user's finalized official specification table and lock
    const savedVersion = parsed.specVersion ?? 1;
    if (savedVersion < 2) {
      return {
        ...fallback,
        activeVariantId: activeId,
      };
    }

    const mergedRoyal = mergeEmblemState(
      defaultsMap['royal-navy'].state,
      parsed.variants?.['royal-navy']
    );
    const mergedBlack = mergeEmblemState(
      defaultsMap['black-white'].state,
      parsed.variants?.['black-white']
    );

    // Surgical v2 -> v3 migration: apply crisp #FFFFFF outer ring outline gap on B&W without resetting any user edits
    if (savedVersion < 3) {
      mergedBlack.layers['outer-gold-border'] = {
        ...mergedBlack.layers['outer-gold-border'],
        secondaryFill: '#FFFFFF',
        stroke: '#111111',
        strokeWidth: 1.4,
      };
    }

    return {
      specVersion: CURRENT_SPEC_VERSION,
      locked: parsed.locked ?? true,
      activeVariantId: activeId,
      variants: {
        'royal-navy': mergedRoyal,
        'black-white': mergedBlack,
      },
    };
  } catch {
    return fallback;
  }
}

export function saveVaultData(data: SavedVaultData): void {
  try {
    window.localStorage.setItem(
      VAULT_STORAGE_KEY,
      JSON.stringify({ ...data, specVersion: CURRENT_SPEC_VERSION })
    );
  } catch {
    // Ignore quota errors in restricted iframe storage
  }
}
