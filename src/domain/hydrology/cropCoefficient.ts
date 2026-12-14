import { CROPS } from './catalog';
import { diffDays } from './dates';
import type { CropType, GrowthStage } from './types';

export interface CropPhase {
  stage: GrowthStage;
  /** Day after planting (0-based) */
  dap: number;
  kc: number;
  /** Season progress 0..1 */
  progress: number;
}

/**
 * Crop coefficient curve Kc(t) — FAO-56 single crop coefficient approach (Fig. 25):
 * constant Kc_ini → linear rise → constant Kc_mid → linear decline to Kc_end.
 */
export function cropPhase(crop: CropType, plantingDate: string, date: string): CropPhase {
  const params = CROPS[crop];
  const [lIni, lDev, lMid, lLate] = params.stageDays;
  const season = lIni + lDev + lMid + lLate;
  const dap = diffDays(plantingDate, date);

  if (dap < 0 || dap >= season) {
    return { stage: 'offSeason', dap, kc: 0, progress: dap < 0 ? 0 : 1 };
  }
  const progress = dap / season;
  if (dap < lIni) return { stage: 'initial', dap, kc: params.kcIni, progress };
  if (dap < lIni + lDev) {
    const f = (dap - lIni) / lDev;
    return { stage: 'development', dap, kc: params.kcIni + f * (params.kcMid - params.kcIni), progress };
  }
  if (dap < lIni + lDev + lMid) return { stage: 'mid', dap, kc: params.kcMid, progress };
  const f = (dap - lIni - lDev - lMid) / lLate;
  return { stage: 'late', dap, kc: params.kcMid + f * (params.kcEnd - params.kcMid), progress };
}

export const STAGE_LABELS: Record<GrowthStage, string> = {
  initial: 'Начальная',
  development: 'Развитие',
  mid: 'Середина сезона',
  late: 'Поздняя',
  offSeason: 'Вне сезона',
};
