import {
  COOKER_PREHEAT_MINUTES,
  CUTS,
  WRAP_METHODS,
  type CookerType,
  type CookStyle,
  type CutId,
  type MeatItem,
  type SmokerTemp,
  type WrapMethod,
} from '../engine/bbqMath';

export interface SharedCookState {
  items: MeatItem[];
  smokerTemp: SmokerTemp;
  cookerType: CookerType;
  serveInput: string;
  coldStart: boolean;
  cookStyle: CookStyle;
  wrapMethod: WrapMethod;
  targetTotalHours: number;
}

export function buildShareUrl(state: SharedCookState): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('t', String(state.smokerTemp));
  url.searchParams.set('c', state.cookerType);
  url.searchParams.set('d', state.serveInput);
  url.searchParams.set('w', state.wrapMethod);
  if (state.coldStart) {
    url.searchParams.set('cs', '1');
  }
  if (state.cookStyle === 'hot_and_fast') {
    url.searchParams.set('s', 'hf');
  } else if (state.cookStyle === 'dynamic') {
    url.searchParams.set('s', 'dyn');
    url.searchParams.set('h', String(state.targetTotalHours));
  }
  url.searchParams.set(
    'm',
    state.items.map((item) => `${item.cutId}:${item.weightLbs}`).join(',')
  );
  return url.toString();
}

export function parseShareUrl(): Partial<SharedCookState> | null {
  const params = new URLSearchParams(window.location.search);
  const mParam = params.get('m');
  if (!mParam) return null;

  const result: Partial<SharedCookState> = {};

  const parsedItems: MeatItem[] = [];
  mParam.split(',').forEach((entry, idx) => {
    const [rawCut, rawWeight] = entry.split(':');
    if (rawCut && rawCut in CUTS) {
      const cutId = rawCut as CutId;
      const weight = parseFloat(rawWeight);
      parsedItems.push({
        id: `shared-${idx}-${Date.now()}`,
        cutId,
        weightLbs: Number.isFinite(weight) ? weight : CUTS[cutId].defaultWeight,
      });
    }
  });

  if (parsedItems.length > 0) {
    result.items = parsedItems;
  }

  const tParam = Number(params.get('t'));
  if (tParam === 225 || tParam === 250 || tParam === 275) {
    result.smokerTemp = tParam;
  }

  const cParam = params.get('c');
  if (cParam && cParam in COOKER_PREHEAT_MINUTES) {
    result.cookerType = cParam as CookerType;
  }

  const dParam = params.get('d');
  if (dParam && !Number.isNaN(new Date(dParam).getTime())) {
    result.serveInput = dParam;
  }

  const wParam = params.get('w');
  if (wParam && wParam in WRAP_METHODS) {
    result.wrapMethod = wParam as WrapMethod;
  }

  result.coldStart = params.get('cs') === '1';

  const sParam = params.get('s');
  if (sParam === 'hf') result.cookStyle = 'hot_and_fast';
  else if (sParam === 'dyn') result.cookStyle = 'dynamic';
  else result.cookStyle = 'regular';

  const hParam = parseFloat(params.get('h') ?? '');
  if (Number.isFinite(hParam) && hParam >= 1 && hParam <= 24) {
    result.targetTotalHours = hParam;
  }

  return result;
}