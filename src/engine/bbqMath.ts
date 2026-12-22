export type CutId =
  | 'brisket'
  | 'pork_butt'
  | 'ribs'
  | 'burnt_ends'
  | 'turkey_breast'
  | 'pork_belly_brisket'
  | 'beef_ribs'
  | 'chuck_roast';

export type SmokerTemp = 225 | 250 | 275;
export type CookerType = 'offset' | 'kettle' | 'pellet' | 'kamado';
export type CookStyle = 'regular' | 'hot_and_fast' | 'dynamic';
export type WrapMethod = 'foil_wrap' | 'butcher_paper' | 'foil_boat' | 'no_wrap';

export const WRAP_METHODS: Record<
  WrapMethod,
  { label: string; shortLabel: string; multiplier: number }
> = {
  foil_wrap: { label: 'Foil Wrap (Fastest)', shortLabel: 'Foil Wrap', multiplier: 0.84 },
  butcher_paper: { label: 'Butcher Paper', shortLabel: 'Butcher Paper', multiplier: 1.0 },
  foil_boat: { label: 'Foil Boat', shortLabel: 'Foil Boat', multiplier: 1.06 },
  no_wrap: { label: 'No Wrap (Slowest)', shortLabel: 'No Wrap', multiplier: 1.14 },
};

export interface MeatItem {
  id: string;
  cutId: CutId;
  weightLbs: number;
}

export interface CookInput {
  cutId: CutId;
  weightLbs: number;
  smokerTemp: SmokerTemp;
  cookerType: CookerType;
  serveTime: Date;
  coldStart?: boolean;
  cookStyle?: CookStyle;
  wrapMethod?: WrapMethod;
  dynamicPitTemp?: number;
}

export interface HourlyTempCheckpoint {
  hour: number;
  range: string;
}

export interface TimelineStep {
  id: string;
  time: Date;
  title: string;
  detail: string;
  targetTempF?: string;
  hourlyTemps?: HourlyTempCheckpoint[];
  isStall?: boolean;
  cutName?: string;
  colorIndex?: number;
}

export interface CutConfig {
  id: CutId;
  name: string;
  shortName: string;
  defaultWeight: number;
  minWeight: number;
  maxWeight: number;
  hasStall: boolean;
  supportsWrap: boolean;
  stallTempF?: string;
  pullTempF: string;
  pullTempNum: number;
  restMinutes: number;
  minRestMinutes: number;
  sliceMinutes: number;
  baseCookMinutesAt250: (weightLbs: number) => number;
  hotAndFastCookMinutes: (weightLbs: number) => number;
}

export const CUTS: Record<CutId, CutConfig> = {
  brisket: {
    id: 'brisket',
    name: 'Whole Packer Brisket',
    shortName: 'Brisket',
    defaultWeight: 14,
    minWeight: 6,
    maxWeight: 22,
    hasStall: true,
    supportsWrap: true,
    stallTempF: '~165°F',
    pullTempF: '~203°F (probe tender)',
    pullTempNum: 203,
    restMinutes: 120,
    minRestMinutes: 60,
    sliceMinutes: 15,
    baseCookMinutesAt250: (w) => Math.round(w * 65),
    hotAndFastCookMinutes: (w) => Math.round(312 + w * 12),
  },
  beef_ribs: {
    id: 'beef_ribs',
    name: 'Beef Plate Ribs (Dino)',
    shortName: 'Beef Ribs',
    defaultWeight: 5,
    minWeight: 3,
    maxWeight: 10,
    hasStall: true,
    supportsWrap: true,
    stallTempF: '~165°F',
    pullTempF: '~203°F (probe tender)',
    pullTempNum: 203,
    restMinutes: 60,
    minRestMinutes: 30,
    sliceMinutes: 10,
    baseCookMinutesAt250: (w) => Math.round(240 + w * 40),
    hotAndFastCookMinutes: (w) => Math.round(160 + w * 24),
  },
  chuck_roast: {
    id: 'chuck_roast',
    name: "Chuck Roast (Poor Man's Brisket)",
    shortName: 'Chuck Roast',
    defaultWeight: 4,
    minWeight: 2,
    maxWeight: 8,
    hasStall: true,
    supportsWrap: true,
    stallTempF: '~165°F',
    pullTempF: '~203°F (probe tender)',
    pullTempNum: 203,
    restMinutes: 60,
    minRestMinutes: 30,
    sliceMinutes: 10,
    baseCookMinutesAt250: (w) => Math.round(180 + w * 50),
    hotAndFastCookMinutes: (w) => Math.round(120 + w * 30),
  },
  pork_butt: {
    id: 'pork_butt',
    name: 'Pork Butt / Shoulder',
    shortName: 'Pork Butt',
    defaultWeight: 8,
    minWeight: 4,
    maxWeight: 14,
    hasStall: true,
    supportsWrap: true,
    stallTempF: '~165°F',
    pullTempF: '~203°F (bone pulls clean)',
    pullTempNum: 203,
    restMinutes: 60,
    minRestMinutes: 30,
    sliceMinutes: 15,
    baseCookMinutesAt250: (w) => Math.round(w * 70),
    hotAndFastCookMinutes: (w) => Math.round(210 + w * 15),
  },
  pork_belly_brisket: {
    id: 'pork_belly_brisket',
    name: 'Pork Belly Brisket',
    shortName: 'Pork Belly',
    defaultWeight: 5,
    minWeight: 2,
    maxWeight: 10,
    hasStall: true,
    supportsWrap: true,
    stallTempF: '~165°F',
    pullTempF: '~200°F (probe tender)',
    pullTempNum: 200,
    restMinutes: 45,
    minRestMinutes: 30,
    sliceMinutes: 10,
    baseCookMinutesAt250: (w) => Math.round(150 + w * 35),
    hotAndFastCookMinutes: (w) => Math.round(110 + w * 20),
  },
  ribs: {
    id: 'ribs',
    name: 'Spare / St. Louis Ribs',
    shortName: 'Ribs',
    defaultWeight: 3,
    minWeight: 1.5,
    maxWeight: 6,
    hasStall: false,
    supportsWrap: true,
    pullTempF: '~198°F (passes bend test)',
    pullTempNum: 198,
    restMinutes: 20,
    minRestMinutes: 15,
    sliceMinutes: 10,
    baseCookMinutesAt250: (w) => Math.round(270 + Math.max(0, w - 2.5) * 20),
    hotAndFastCookMinutes: (w) => Math.round(170 + Math.max(0, w - 2.5) * 15),
  },
  burnt_ends: {
    id: 'burnt_ends',
    name: 'Pork Belly Burnt Ends',
    shortName: 'Burnt Ends',
    defaultWeight: 4,
    minWeight: 2,
    maxWeight: 10,
    hasStall: false,
    supportsWrap: false,
    pullTempF: '~200°F (tender cubes)',
    pullTempNum: 200,
    restMinutes: 15,
    minRestMinutes: 10,
    sliceMinutes: 5,
    baseCookMinutesAt250: (w) => Math.round(210 + Math.max(0, w - 3) * 10),
    hotAndFastCookMinutes: (w) => Math.round(135 + Math.max(0, w - 3) * 10),
  },
  turkey_breast: {
    id: 'turkey_breast',
    name: 'Boneless Turkey Breast',
    shortName: 'Turkey',
    defaultWeight: 3,
    minWeight: 1.5,
    maxWeight: 8,
    hasStall: false,
    supportsWrap: false,
    pullTempF: '~160°F (carryover to 165°F)',
    pullTempNum: 160,
    restMinutes: 25,
    minRestMinutes: 15,
    sliceMinutes: 10,
    baseCookMinutesAt250: (w) => Math.round(40 + w * 25),
    hotAndFastCookMinutes: (w) => Math.round(45 + w * 15),
  },
};

export const COOKER_PREHEAT_MINUTES: Record<CookerType, { label: string; minutes: number }> = {
  offset: { label: 'Offset Smoker', minutes: 45 },
  kettle: { label: 'Charcoal Kettle', minutes: 30 },
  kamado: { label: 'Kamado / Ceramic', minutes: 40 },
  pellet: { label: 'Pellet Grill', minutes: 15 },
};

const TEMP_MULTIPLIER: Record<SmokerTemp, number> = {
  225: 1.18,
  250: 1.0,
  275: 0.84,
};

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

function ratioToPitTemp(ratio: number): number {
  const safeRatio = Math.max(0.15, ratio);
  const raw = 250 - Math.log(safeRatio) * 145;
  return Math.round(raw / 5) * 5;
}

function pitTempToRatio(pitTemp: number): number {
  return Math.exp((250 - pitTemp) / 145);
}

function estimateInternalRange(cut: CutConfig, progress: number): string {
  const p = Math.min(1, Math.max(0, progress));
  const startTemp = 40;
  const endTemp = cut.pullTempNum;
  let mid: number;

  if (cut.hasStall) {
    if (p <= 0.45) {
      const t = p / 0.45;
      mid = startTemp + (160 - startTemp) * Math.pow(t, 0.82);
    } else if (p <= 0.7) {
      const t = (p - 0.45) / 0.25;
      mid = 160 + 12 * t;
    } else {
      const t = (p - 0.7) / 0.3;
      mid = 172 + (endTemp - 172) * t;
    }
  } else {
    mid = startTemp + (endTemp - startTemp) * Math.pow(p, 0.85);
  }

  const spread = p > 0.85 ? 4 : 7;
  const low = Math.max(40, Math.round(mid - spread));
  const high = Math.min(endTemp + 3, Math.round(mid + spread));
  return `~${low}°F–~${high}°F`;
}

function buildHourlySlice(
  cut: CutConfig,
  cookMinutes: number,
  fromHourExclusive: number,
  toHourInclusive: number
): HourlyTempCheckpoint[] {
  const totalHours = cookMinutes / 60;
  const list: HourlyTempCheckpoint[] = [];
  const startHr = Math.max(1, Math.floor(fromHourExclusive) + 1);
  const endHr = Math.min(Math.floor(totalHours), Math.floor(toHourInclusive));

  for (let hr = startHr; hr <= endHr; hr++) {
    list.push({
      hour: hr,
      range: estimateInternalRange(cut, (hr * 60) / cookMinutes),
    });
  }
  return list;
}

function getStallWrapCopy(
  wrapMethod: WrapMethod,
  isFastBump: boolean,
  bumpTemp: number
): { title: string; detail: string } {
  const bumpText = isFastBump ? ` & Bump Pit to ~${bumpTemp}°F` : '';

  switch (wrapMethod) {
    case 'foil_wrap':
      return {
        title: `Foil Wrap (Texas Crutch)${bumpText}`,
        detail: isFastBump
          ? `Wrap tight in heavy-duty foil and bump pit to ~${bumpTemp}°F to blast through the stall as fast as possible.`
          : 'Wrap tight in heavy-duty foil to trap moisture and push through the stall quickly (bark will soften slightly).',
      };
    case 'foil_boat':
      return {
        title: `Foil Boat${bumpText}`,
        detail: isFastBump
          ? `Place meat in a tight foil boat (bottom & sides covered, top exposed) and bump pit to ~${bumpTemp}°F for crunchy top bark.`
          : 'Cradle the bottom and sides in foil while leaving the top exposed—protects the bottom and keeps top bark crispy.',
      };
    case 'no_wrap':
      return {
        title: `Ride Out the Stall (No Wrap)${bumpText}`,
        detail: isFastBump
          ? `Leave unwrapped for maximum bark and bump pit to ~${bumpTemp}°F to help power through the stall.`
          : 'Leave unwrapped for the firmest bark. Expect a longer stall here—spritz dry edges if needed and stay patient.',
      };
    case 'butcher_paper':
    default:
      return {
        title: `Wrap in Butcher Paper${bumpText}`,
        detail: isFastBump
          ? `Wrap tight in unwaxed butcher paper and bump pit to ~${bumpTemp}°F to push through the stall while protecting bark.`
          : 'Wrap tight in unwaxed butcher paper once bark is dark and set—breathes enough to preserve bark while speeding up the stall.',
      };
  }
}

export function generateReverseTimeline(input: CookInput): {
  steps: TimelineStep[];
  totalMinutes: number;
  clampedWeight: number;
  wasWeightClamped: boolean;
} {
  const cut = CUTS[input.cutId];
  const cooker = COOKER_PREHEAT_MINUTES[input.cookerType];
  const wrapMethod: WrapMethod = input.wrapMethod ?? 'butcher_paper';
  const wrapMultiplier = cut.supportsWrap ? WRAP_METHODS[wrapMethod].multiplier : 1.0;

  const isHotFast = input.cookStyle === 'hot_and_fast';
  const isDynamic = input.cookStyle === 'dynamic';
  const preheatMinutes = input.coldStart ? 0 : cooker.minutes;
  const restToUse = isDynamic ? cut.minRestMinutes : cut.restMinutes;

  const clampedWeight = Math.min(cut.maxWeight, Math.max(cut.minWeight, input.weightLbs));
  const wasWeightClamped = clampedWeight !== input.weightLbs;

  let cookMinutes: number;
  if (isDynamic && input.dynamicPitTemp) {
    cookMinutes = Math.max(
      30,
      Math.round(
        cut.baseCookMinutesAt250(clampedWeight) *
          wrapMultiplier *
          pitTempToRatio(input.dynamicPitTemp)
      )
    );
  } else if (isHotFast) {
    cookMinutes = Math.round(cut.hotAndFastCookMinutes(clampedWeight) * wrapMultiplier);
  } else {
    cookMinutes = Math.round(
      cut.baseCookMinutesAt250(clampedWeight) * TEMP_MULTIPLIER[input.smokerTemp] * wrapMultiplier
    );
  }

  const dynTemp = input.dynamicPitTemp ?? 250;
  const isFastDynamic = isDynamic && dynTemp >= 285;
  const isFastBump = isHotFast || isFastDynamic;
  const bumpTemp = isDynamic ? Math.min(375, dynTemp + 25) : 325;
  const startPitTempLabel = isDynamic
    ? `~${dynTemp}°F`
    : isHotFast
      ? '275°F–300°F'
      : `${input.smokerTemp}°F`;

  const serveTime = input.serveTime;
  const sliceTime = addMinutes(serveTime, -cut.sliceMinutes);
  const pullTime = addMinutes(sliceTime, -restToUse);
  const meatOnTime = addMinutes(pullTime, -cookMinutes);
  const fireStartTime = addMinutes(meatOnTime, -preheatMinutes);

  const steps: TimelineStep[] = [
    {
      id: 'fire-start',
      time: fireStartTime,
      title: input.coldStart
        ? `Cold Start: Light ${cooker.label}`
        : `Fire up the ${cooker.label}`,
      detail: input.coldStart
        ? `Light the fire and load the pit immediately (0 min preheat) as chamber climbs to ${startPitTempLabel}.`
        : `Stabilize chamber at ${startPitTempLabel} with clean blue smoke (~${cooker.minutes} min).`,
    },
    {
      id: 'meat-on',
      time: meatOnTime,
      title: `${cut.name} goes on`,
      detail: `${clampedWeight} lb cut on the grate at ${startPitTempLabel}. Insert ambient & meat probes.`,
    },
  ];

  const totalCookHours = cookMinutes / 60;

  if (cut.hasStall) {
    const spritzHour = totalCookHours * 0.3;
    const stallHour = totalCookHours * 0.55;
    const spritzTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.3));
    const stallTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.55));
    const stallCopy = getStallWrapCopy(wrapMethod, isFastBump, bumpTemp);

    steps.push({
      id: 'spritz-check',
      time: spritzTime,
      title: isFastBump
        ? `Bark Check & Hold ${startPitTempLabel}`
        : 'First Bark & Spritz Check',
      detail: isFastBump
        ? `Check color and spritz dry edges. Keep pit cruising at ${startPitTempLabel} to build bark quickly.`
        : 'Check bark set and spritz dry edges if needed. Keep the lid closed as much as possible.',
      targetTempF: estimateInternalRange(cut, 0.3),
      hourlyTemps: buildHourlySlice(cut, cookMinutes, 0, spritzHour),
    });

    steps.push({
      id: 'stall-wrap',
      time: stallTime,
      title: stallCopy.title,
      detail: stallCopy.detail,
      targetTempF: cut.stallTempF,
      hourlyTemps: buildHourlySlice(cut, cookMinutes, spritzHour, stallHour),
      isStall: true,
    });

    steps.push({
      id: 'pull',
      time: pullTime,
      title: 'Pull & Rest / Cooler Hold',
      detail: isDynamic
        ? `Cook to temp, not the clock. Minimum rest: ${cut.minRestMinutes} min (Recommended: ${cut.restMinutes} min if you have extra time).`
        : `Cook to temp, not the clock. Rest wrapped for ${cut.restMinutes} min (acts as your built-in safety buffer).`,
      targetTempF: cut.pullTempF,
      hourlyTemps: buildHourlySlice(cut, cookMinutes, stallHour, totalCookHours),
    });
  } else if (cut.id === 'burnt_ends') {
    const braiseHour = totalCookHours * 0.55;
    const glazeHour = totalCookHours * 0.85;
    const braiseTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.55));
    const glazeTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.85));

    steps.push({
      id: 'pan-braise',
      time: braiseTime,
      title: isFastBump
        ? `Pan Braise & Bump Pit to ~${bumpTemp}°F`
        : 'Pan, Butter & Brown Sugar Braise',
      detail: isFastBump
        ? `Transfer cubes to a foil pan with butter and brown sugar, cover tight, and bump pit to ~${bumpTemp}°F to render fast.`
        : 'Transfer smoked cubes to a foil pan with butter, brown sugar, and a splash of sauce. Cover tight.',
      targetTempF: estimateInternalRange(cut, 0.55),
      hourlyTemps: buildHourlySlice(cut, cookMinutes, 0, braiseHour),
    });

    steps.push({
      id: 'glaze',
      time: glazeTime,
      title: 'Uncover & Set Glaze',
      detail: 'Drain excess liquid, toss in glaze, and return uncovered for 15–25 min until tacky.',
      targetTempF: estimateInternalRange(cut, 0.85),
      hourlyTemps: buildHourlySlice(cut, cookMinutes, braiseHour, glazeHour),
    });

    steps.push({
      id: 'pull',
      time: pullTime,
      title: 'Pull & Rest',
      detail: isDynamic
        ? `Minimum rest: ${cut.minRestMinutes} min (Recommended: ${cut.restMinutes} min).`
        : `Rest for ${cut.restMinutes} min before serving.`,
      targetTempF: cut.pullTempF,
      hourlyTemps: buildHourlySlice(cut, cookMinutes, glazeHour, totalCookHours),
    });
  } else if (cut.id === 'ribs') {
    const wrapHour = totalCookHours * 0.55;
    const glazeHour = totalCookHours * 0.85;
    const wrapTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.55));
    const glazeTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.85));
    const ribWrapCopy = getStallWrapCopy(wrapMethod, isFastBump, bumpTemp);

    steps.push({
      id: 'rib-wrap',
      time: wrapTime,
      title: ribWrapCopy.title,
      detail: ribWrapCopy.detail,
      targetTempF: estimateInternalRange(cut, 0.55),
      hourlyTemps: buildHourlySlice(cut, cookMinutes, 0, wrapHour),
    });

    steps.push({
      id: 'rib-glaze',
      time: glazeTime,
      title: wrapMethod === 'no_wrap' ? 'Glaze Ribs' : 'Unwrap & Glaze',
      detail: 'Brush with thin glaze and let tack up for the final 15–25 minutes.',
      targetTempF: estimateInternalRange(cut, 0.85),
      hourlyTemps: buildHourlySlice(cut, cookMinutes, wrapHour, glazeHour),
    });

    steps.push({
      id: 'pull',
      time: pullTime,
      title: 'Pull & Rest',
      detail: isDynamic
        ? `Minimum rest: ${cut.minRestMinutes} min (Recommended: ${cut.restMinutes} min).`
        : `Rest loosely tented for ${cut.restMinutes} min before slicing.`,
      targetTempF: cut.pullTempF,
      hourlyTemps: buildHourlySlice(cut, cookMinutes, glazeHour, totalCookHours),
    });
  } else {
    const midHour = totalCookHours * 0.5;
    const midCheck = addMinutes(meatOnTime, Math.round(cookMinutes * 0.5));
    steps.push({
      id: 'mid-check',
      time: midCheck,
      title: isFastBump
        ? `Mid-Cook Check & Bump to ~${bumpTemp}°F`
        : 'Mid-Cook Temp & Color Check',
      detail: isFastBump
        ? `Baste with butter and bump pit to ~${bumpTemp}°F. Watch internal temp closely so it does not overshoot.`
        : 'No stall on poultry—watch temp closely so it does not overshoot.',
      targetTempF: estimateInternalRange(cut, 0.5),
      hourlyTemps: buildHourlySlice(cut, cookMinutes, 0, midHour),
    });

    steps.push({
      id: 'pull',
      time: pullTime,
      title: 'Pull & Rest',
      detail: isDynamic
        ? `Minimum rest: ${cut.minRestMinutes} min (Recommended: ${cut.restMinutes} min).`
        : `Rest loosely tented for ${cut.restMinutes} min before slicing.`,
      targetTempF: cut.pullTempF,
      hourlyTemps: buildHourlySlice(cut, cookMinutes, midHour, totalCookHours),
    });
  }

  steps.push(
    {
      id: 'slice',
      time: sliceTime,
      title: 'Unwrap & Slice / Pull',
      detail: `Give yourself ${cut.sliceMinutes} min to slice against the grain or shred before plating.`,
    },
    {
      id: 'serve',
      time: serveTime,
      title: 'Dinner Time — Serve Hot',
      detail: 'Target serve time reached.',
    }
  );

  const totalMinutes = preheatMinutes + cookMinutes + restToUse + cut.sliceMinutes;
  return { steps, totalMinutes, clampedWeight, wasWeightClamped };
}

export function generateMasterTimeline(params: {
  items: MeatItem[];
  smokerTemp: SmokerTemp;
  cookerType: CookerType;
  serveTime: Date;
  coldStart?: boolean;
  cookStyle?: CookStyle;
  wrapMethod?: WrapMethod;
  targetTotalHours?: number;
}): {
  steps: TimelineStep[];
  totalMinutes: number;
  anyWeightClamped: boolean;
  summaryLabel: string;
  calculatedPitTemp?: number;
  isUnrealistic: boolean;
  warningMessage?: string;
} {
  const {
    items,
    smokerTemp,
    cookerType,
    serveTime,
    coldStart = false,
    cookStyle = 'regular',
    wrapMethod = 'butcher_paper',
    targetTotalHours = 8,
  } = params;
  const cooker = COOKER_PREHEAT_MINUTES[cookerType];
  const isHotFast = cookStyle === 'hot_and_fast';
  const isDynamic = cookStyle === 'dynamic';
  const preheatMinutes = coldStart ? 0 : cooker.minutes;

  const activeItems =
    items.length > 0 ? items : [{ id: 'default', cutId: 'brisket' as CutId, weightLbs: 14 }];
  const isMulti = activeItems.length > 1;

  // Solve Dynamic Pit Temp from the longest cut (including wrap multiplier)
  let calculatedPitTemp: number | undefined;
  let isUnrealistic = false;
  let warningMessage: string | undefined;

  if (isDynamic) {
    let anchorBase250 = 0;
    let anchorOverhead = 0;

    for (const item of activeItems) {
      const cut = CUTS[item.cutId];
      const safeW = Number.isFinite(item.weightLbs) ? item.weightLbs : cut.defaultWeight;
      const clampedW = Math.min(cut.maxWeight, Math.max(cut.minWeight, safeW));
      const wrapMult = cut.supportsWrap ? WRAP_METHODS[wrapMethod].multiplier : 1.0;
      const base = cut.baseCookMinutesAt250(clampedW) * wrapMult;
      if (base > anchorBase250) {
        anchorBase250 = base;
        anchorOverhead = preheatMinutes + cut.minRestMinutes + cut.sliceMinutes;
      }
    }

    const availableCookMinutes = targetTotalHours * 60 - anchorOverhead;
    if (availableCookMinutes <= 30) {
      calculatedPitTemp = 450;
      isUnrealistic = true;
    } else {
      calculatedPitTemp = ratioToPitTemp(availableCookMinutes / anchorBase250);
      if (calculatedPitTemp >= 400) {
        isUnrealistic = true;
      }
    }

    if (isUnrealistic) {
      warningMessage = `Unrealistic cook — finishing in ~${targetTotalHours} hrs requires ~${calculatedPitTemp}°F+ pit temps (roasting, not smoking). Add more hours, switch to Foil Wrap, or choose a smaller cut.`;
    } else if (calculatedPitTemp < 200) {
      warningMessage = `Very low pit temp (~${calculatedPitTemp}°F). Consider shortening your target time so the meat stays above 200°F and out of the food-safety danger zone.`;
    }
  }

  const startPitTempLabel = isDynamic
    ? `~${calculatedPitTemp}°F`
    : isHotFast
      ? '275°F–300°F'
      : `${smokerTemp}°F`;

  let earliestMeatOn = serveTime;
  let anyWeightClamped = false;
  const mergedSteps: TimelineStep[] = [];
  const summaryParts: string[] = [];

  activeItems.forEach((item, idx) => {
    const cut = CUTS[item.cutId];
    const safeWeight = Number.isFinite(item.weightLbs) ? item.weightLbs : cut.defaultWeight;
    const single = generateReverseTimeline({
      cutId: item.cutId,
      weightLbs: safeWeight,
      smokerTemp,
      cookerType,
      serveTime,
      coldStart,
      cookStyle,
      wrapMethod,
      dynamicPitTemp: calculatedPitTemp,
    });

    if (single.wasWeightClamped) anyWeightClamped = true;
    summaryParts.push(`${single.clampedWeight} lb ${cut.shortName}`);

    for (const step of single.steps) {
      if (step.id === 'fire-start' || step.id === 'serve') continue;
      if (step.id === 'meat-on' && step.time.getTime() < earliestMeatOn.getTime()) {
        earliestMeatOn = step.time;
      }

      mergedSteps.push({
        ...step,
        id: `${item.id}-${step.id}`,
        cutName: isMulti ? cut.shortName : undefined,
        colorIndex: isMulti ? idx % 4 : undefined,
      });
    }
  });

  const fireStartTime = addMinutes(earliestMeatOn, -preheatMinutes);

  mergedSteps.sort((a, b) => a.time.getTime() - b.time.getTime());

  const finalSteps: TimelineStep[] = [
    {
      id: 'master-fire-start',
      time: fireStartTime,
      title: coldStart
        ? `Cold Start: Light ${cooker.label} & Load Pit`
        : `Fire up the ${cooker.label}`,
      detail: coldStart
        ? `Meat goes on immediately as the fire lights (0 min preheat) to maximize early smoke flavor while coming up to ${startPitTempLabel}.`
        : `Stabilize chamber at ${startPitTempLabel} with clean blue smoke (~${cooker.minutes} min).`,
    },
    ...mergedSteps,
    {
      id: 'master-serve',
      time: serveTime,
      title: 'Dinner Time — Serve Hot',
      detail: isMulti
        ? `All ${activeItems.length} cuts synced to land on the table together.`
        : 'Target serve time reached.',
    },
  ];

  const totalMinutes = Math.max(
    0,
    Math.round((serveTime.getTime() - fireStartTime.getTime()) / 60_000)
  );

  const baseSummary = summaryParts.join(' + ');
  const styleSuffix = isDynamic
    ? ` (Dynamic ~${calculatedPitTemp}°F · ${WRAP_METHODS[wrapMethod].shortLabel})`
    : isHotFast
      ? ` (Hot & Fast · ${WRAP_METHODS[wrapMethod].shortLabel})`
      : ` (${WRAP_METHODS[wrapMethod].shortLabel})`;

  return {
    steps: finalSteps,
    totalMinutes,
    anyWeightClamped,
    summaryLabel: `${baseSummary}${styleSuffix}`,
    calculatedPitTemp,
    isUnrealistic,
    warningMessage,
  };
}