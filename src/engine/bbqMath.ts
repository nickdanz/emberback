export type CutId =
  | 'brisket'
  | 'pork_butt'
  | 'ribs'
  | 'burnt_ends'
  | 'turkey_breast';

export type SmokerTemp = 225 | 250 | 275;
export type CookerType = 'offset' | 'kettle' | 'pellet' | 'kamado';
export type CookStyle = 'regular' | 'hot_and_fast';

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
}

export interface TimelineStep {
  id: string;
  time: Date;
  title: string;
  detail: string;
  targetTempF?: string;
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
  stallTempF?: string;
  pullTempF: string;
  restMinutes: number;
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
    stallTempF: '165°F',
    pullTempF: '203°F (probe tender)',
    restMinutes: 120,
    sliceMinutes: 15,
    baseCookMinutesAt250: (w) => Math.round(w * 65),
    // ~8 hrs (480 min) for a 14 lb packer brisket
    hotAndFastCookMinutes: (w) => Math.round(312 + w * 12),
  },
  pork_butt: {
    id: 'pork_butt',
    name: 'Pork Butt / Shoulder',
    shortName: 'Pork Butt',
    defaultWeight: 8,
    minWeight: 4,
    maxWeight: 14,
    hasStall: true,
    stallTempF: '165°F',
    pullTempF: '203°F (bone pulls clean)',
    restMinutes: 60,
    sliceMinutes: 15,
    baseCookMinutesAt250: (w) => Math.round(w * 70),
    // ~5.5 hrs (330 min) for an 8 lb butt
    hotAndFastCookMinutes: (w) => Math.round(210 + w * 15),
  },
  ribs: {
    id: 'ribs',
    name: 'Spare / St. Louis Ribs',
    shortName: 'Ribs',
    defaultWeight: 3,
    minWeight: 1.5,
    maxWeight: 6,
    hasStall: false,
    pullTempF: '198°F (passes bend test)',
    restMinutes: 20,
    sliceMinutes: 10,
    baseCookMinutesAt250: (w) => Math.round(270 + Math.max(0, w - 2.5) * 20),
    // ~3 hrs (180 min) hot & fast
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
    pullTempF: '200°F (tender cubes)',
    restMinutes: 15,
    sliceMinutes: 5,
    baseCookMinutesAt250: (w) => Math.round(210 + Math.max(0, w - 3) * 10),
    // ~2.5 hrs (145 min) hot & fast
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
    pullTempF: '160°F (carryover to 165°F)',
    restMinutes: 25,
    sliceMinutes: 10,
    baseCookMinutesAt250: (w) => Math.round(40 + w * 25),
    // ~1.5 hrs (90 min) hot & fast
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

export function generateReverseTimeline(input: CookInput): {
  steps: TimelineStep[];
  totalMinutes: number;
  clampedWeight: number;
  wasWeightClamped: boolean;
} {
  const cut = CUTS[input.cutId];
  const cooker = COOKER_PREHEAT_MINUTES[input.cookerType];
  const isHotFast = input.cookStyle === 'hot_and_fast';
  const preheatMinutes = input.coldStart ? 0 : cooker.minutes;

  const clampedWeight = Math.min(cut.maxWeight, Math.max(cut.minWeight, input.weightLbs));
  const wasWeightClamped = clampedWeight !== input.weightLbs;

  const cookMinutes = isHotFast
    ? cut.hotAndFastCookMinutes(clampedWeight)
    : Math.round(cut.baseCookMinutesAt250(clampedWeight) * TEMP_MULTIPLIER[input.smokerTemp]);

  const startPitTempLabel = isHotFast ? '275°F–300°F' : `${input.smokerTemp}°F`;

  const serveTime = input.serveTime;
  const sliceTime = addMinutes(serveTime, -cut.sliceMinutes);
  const pullTime = addMinutes(sliceTime, -cut.restMinutes);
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
        : `Stabilize chamber at ${startPitTempLabel} with clean blue smoke (~${cooker.minutes} min).`, }, { id: 'meat-on', time: meatOnTime, title: `${cut.name} goes on`,
      detail: isHotFast
        ? `${clampedWeight} lb cut on the grate at${startPitTempLabel} (Hot & Fast). Insert ambient & meat probes.`
        : `${clampedWeight} lb cut on the grate at${startPitTempLabel}. Insert ambient & meat probes.`,
    },
  ];

  if (cut.hasStall) {
    const spritzTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.3));
    const stallTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.55));

    steps.push({
      id: 'spritz-check',
      time: spritzTime,
      title: isHotFast ? 'Bark Check & Hold 300°F' : 'First Bark & Spritz Check',
      detail: isHotFast
        ? 'Check color and spritz dry edges. Keep pit cruising at 300°F to build dark bark quickly.'
        : 'Check bark set and spritz dry edges if needed. Keep the lid closed as much as possible.',
    });

    steps.push({
      id: 'stall-wrap',
      time: stallTime,
      title: isHotFast ? 'Wrap & Bump Pit to 325°F (Break the Stall)' : 'Stall Zone / Wrap Window',
      detail: isHotFast
        ? 'Wrap tight in foil or butcher paper and increase pit temp to 325°F to blast straight through the stall.'
        : 'Expect internal temp to plateau here. Wrap in butcher paper or foil once bark is dark and set.',
      targetTempF: cut.stallTempF,
      isStall: true,
    });
  } else if (cut.id === 'burnt_ends') {
    const braiseTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.55));
    const glazeTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.85));

    steps.push({
      id: 'pan-braise',
      time: braiseTime,
      title: isHotFast ? 'Pan Braise & Bump Pit to 325°F' : 'Pan, Butter & Brown Sugar Braise',
      detail: isHotFast
        ? 'Transfer cubes to a foil pan with butter and brown sugar, cover tight, and bump pit to 325°F to render fast.'
        : 'Transfer smoked cubes to a foil pan with butter, brown sugar, and a splash of sauce. Cover tight.',
    });

    steps.push({
      id: 'glaze',
      time: glazeTime,
      title: 'Uncover & Set Glaze',
      detail: isHotFast
        ? 'Drain excess liquid, toss in glaze, and run uncovered at 300°F–325°F for 15–20 min until tacky.'
        : 'Drain excess liquid, toss in glaze, and return uncovered for 20–30 min until tacky.',
    });
  } else if (cut.id === 'ribs') {
    const wrapTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.55));
    const glazeTime = addMinutes(meatOnTime, Math.round(cookMinutes * 0.85));

    steps.push({
      id: 'rib-wrap',
      time: wrapTime,
      title: isHotFast ? 'Wrap & Bump Pit to 300°F–325°F' : 'Check Bark / Optional Wrap',
      detail: isHotFast
        ? 'Wrap tight in foil with butter/spritz and bump pit temp to 300°F–325°F to tenderize fast.'
        : 'Wrap in foil or butcher paper if color is where you want it, or keep running unwrapped.',
    });

    steps.push({
      id: 'rib-glaze',
      time: glazeTime,
      title: 'Unwrap & Glaze',
      detail: 'Brush with thin glaze and let tack up for the final 15–25 minutes.',
    });
  } else {
    const midCheck = addMinutes(meatOnTime, Math.round(cookMinutes * 0.5));
    steps.push({
      id: 'mid-check',
      time: midCheck,
      title: isHotFast ? 'Mid-Cook Check & Bump to 325°F' : 'Mid-Cook Temp & Color Check',
      detail: isHotFast
        ? 'Baste with butter and bump pit to 325°F to finish fast with golden color. Watch internal temp closely.'
        : 'No stall on poultry—watch temp closely so it does not overshoot.',
      targetTempF: '130°F–140°F',
    });
  }

  steps.push(
    {
      id: 'pull',
      time: pullTime,
      title: 'Pull & Rest / Cooler Hold',
      detail: `Cook to temp, not the clock. Rest wrapped for ${cut.restMinutes} min (acts as your built-in safety buffer).`,
      targetTempF: cut.pullTempF,
    },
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

  const totalMinutes = preheatMinutes + cookMinutes + cut.restMinutes + cut.sliceMinutes;
  return { steps, totalMinutes, clampedWeight, wasWeightClamped };
}

export function generateMasterTimeline(params: {
  items: MeatItem[];
  smokerTemp: SmokerTemp;
  cookerType: CookerType;
  serveTime: Date;
  coldStart?: boolean;
  cookStyle?: CookStyle;
}): {
  steps: TimelineStep[];
  totalMinutes: number;
  anyWeightClamped: boolean;
  summaryLabel: string;
} {
  const {
    items,
    smokerTemp,
    cookerType,
    serveTime,
    coldStart = false,
    cookStyle = 'regular',
  } = params;
  const cooker = COOKER_PREHEAT_MINUTES[cookerType];
  const isHotFast = cookStyle === 'hot_and_fast';
  const preheatMinutes = coldStart ? 0 : cooker.minutes;
  const startPitTempLabel = isHotFast ? '275°F–300°F' : `${smokerTemp}°F`;

  const activeItems =
    items.length > 0 ? items : [{ id: 'default', cutId: 'brisket' as CutId, weightLbs: 14 }];
  const isMulti = activeItems.length > 1;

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
    });

    if (single.wasWeightClamped) anyWeightClamped = true;
    summaryParts.push(`${single.clampedWeight} lb${cut.shortName}`);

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
        : `Stabilize chamber at ${startPitTempLabel} with clean blue smoke (~${cooker.minutes} min).`, }, ...mergedSteps, { id: 'master-serve', time: serveTime, title: 'Dinner Time — Serve Hot', detail: isMulti ? `All ${activeItems.length} cuts synced to land on the table together.`
        : 'Target serve time reached.',
    },
  ];

  const totalMinutes = Math.max(
    0,
    Math.round((serveTime.getTime() - fireStartTime.getTime()) / 60_000)
  );

  const baseSummary = summaryParts.join(' + ');

  return {
    steps: finalSteps,
    totalMinutes,
    anyWeightClamped,
    summaryLabel: isHotFast ? `${baseSummary} (Hot & Fast)` : baseSummary, }; } 