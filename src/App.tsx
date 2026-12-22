import { useEffect, useMemo, useState } from 'react';
import { BRAND } from './config/brand';
import { TimelineView } from './components/TimelineView';
import { FaqSection } from './components/FaqSection';
import {
  COOKER_PREHEAT_MINUTES,
  CUTS,
  WRAP_METHODS,
  generateMasterTimeline,
  type CookerType,
  type CookStyle,
  type CutId,
  type MeatItem,
  type SmokerTemp,
  type WrapMethod,
} from './engine/bbqMath';
import { buildShareUrl, parseShareUrl } from './utils/shareUrl';
import { deleteCookLog, loadCookLogs, saveCookLog, type CookLog } from './utils/cookLogs';
import { loadLiveCookState, saveLiveCookState, type LiveCookState } from './utils/liveCook';

type ThemeMode = 'sunlight' | 'night';

const SMOKER_TEMPS: SmokerTemp[] = [225, 250, 275];
const WRAP_ORDER: WrapMethod[] = ['foil_wrap', 'butcher_paper', 'foil_boat', 'no_wrap'];

function getDefaultServeInput(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function App() {
  const initialShared = useMemo(() => parseShareUrl(), []);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    return localStorage.getItem('emberback-theme') === 'night' ? 'night' : 'sunlight';
  });

  const [items, setItems] = useState<MeatItem[]>(() => {
    return (
      initialShared?.items ?? [
        { id: 'meat-1', cutId: 'brisket', weightLbs: CUTS.brisket.defaultWeight },
      ]
    );
  });

  const [cookStyle, setCookStyle] = useState<CookStyle>(
    initialShared?.cookStyle ?? 'hot_and_fast'
  );
  const [wrapMethod, setWrapMethod] = useState<WrapMethod>(
    initialShared?.wrapMethod ?? 'butcher_paper'
  );
  const [targetTotalHours, setTargetTotalHours] = useState<number>(
    initialShared?.targetTotalHours ?? 10
  );
  const [smokerTemp, setSmokerTemp] = useState<SmokerTemp>(initialShared?.smokerTemp ?? 250);
  const [cookerType, setCookerType] = useState<CookerType>(initialShared?.cookerType ?? 'offset');
  const [coldStart, setColdStart] = useState<boolean>(initialShared?.coldStart ?? true);
  const [serveInput, setServeInput] = useState<string>(
    initialShared?.serveInput ?? getDefaultServeInput()
  );

  // Live Cook Mode state
  const [liveState, setLiveState] = useState<LiveCookState>(() => loadLiveCookState());
  const [showInputsInLive, setShowInputsInLive] = useState(false);

  // Saved Cook Logs state
  const [logs, setLogs] = useState<CookLog[]>(() => loadCookLogs());
  const [logNotes, setLogNotes] = useState('');
  const [showLogs, setShowLogs] = useState(false);

  useEffect(() => {
    document.title = BRAND.appName;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'night');
    localStorage.setItem('emberback-theme', theme);
  }, [theme]);

  useEffect(() => {
    saveLiveCookState(liveState);
  }, [liveState]);

  const handleToggleLive = () => {
    setLiveState((prev) => {
      const nextLive = !prev.isLive;
      if (nextLive) setShowInputsInLive(false);
      return { ...prev, isLive: nextLive };
    });
  };

  const handleToggleStep = (stepId: string) => {
    setLiveState((prev) => {
      const exists = prev.completedIds.includes(stepId);
      const completedIds = exists
        ? prev.completedIds.filter((id) => id !== stepId)
        : [...prev.completedIds, stepId];
      return { ...prev, completedIds };
    });
  };

  const handleShiftTime = (deltaMinutes: number) => {
    setLiveState((prev) => ({
      ...prev,
      shiftMinutes: prev.shiftMinutes + deltaMinutes,
    }));
  };

  const handleResetLive = () => {
    setLiveState((prev) => ({
      ...prev,
      completedIds: [],
      shiftMinutes: 0,
    }));
  };

  const updateItemCut = (id: string, nextCut: CutId) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, cutId: nextCut, weightLbs: CUTS[nextCut].defaultWeight }
          : item
      )
    );
  };

  const updateItemWeight = (id: string, weightLbs: number) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, weightLbs } : item))
    );
  };

  const adjustItemWeight = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const cut = CUTS[item.cutId];
        const base = Number.isFinite(item.weightLbs) ? item.weightLbs : cut.defaultWeight;
        const next = Math.round((base + delta) * 2) / 2;
        return {
          ...item,
          weightLbs: Math.min(cut.maxWeight, Math.max(cut.minWeight, next)),
        };
      })
    );
  };

  const adjustTargetHours = (delta: number) => {
    setTargetTotalHours((prev) => {
      const base = Number.isFinite(prev) ? prev : 10;
      const next = Math.round((base + delta) * 2) / 2;
      return Math.min(24, Math.max(1.5, next));
    });
  };

  const addMeatItem = () => {
    if (items.length >= 4) return;
    const usedCuts = new Set(items.map((i) => i.cutId));
    const nextCut =
      (Object.keys(CUTS) as CutId[]).find((c) => !usedCuts.has(c)) ?? 'ribs';
    setItems((prev) => [
      ...prev,
      {
        id: `meat-${Date.now()}`,
        cutId: nextCut,
        weightLbs: CUTS[nextCut].defaultWeight,
      },
    ]);
  };

  const removeMeatItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const serveDate = useMemo(() => {
    const parsed = new Date(serveInput);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }, [serveInput]);

  const plan = useMemo(() => {
    return generateMasterTimeline({
      items,
      smokerTemp,
      cookerType,
      serveTime: serveDate,
      coldStart,
      cookStyle,
      wrapMethod,
      targetTotalHours,
    });
  }, [items, smokerTemp, cookerType, serveDate, coldStart, cookStyle, wrapMethod, targetTotalHours]);

  const cookerLabel = COOKER_PREHEAT_MINUTES[cookerType].label;
  const displaySmokerTemp =
    cookStyle === 'dynamic'
      ? (plan.calculatedPitTemp ?? 275)
      : cookStyle === 'hot_and_fast'
        ? 300
        : smokerTemp;

  const handleShareLink = async (): Promise<boolean> => {
    const url = buildShareUrl({
      items,
      smokerTemp,
      cookerType,
      serveInput,
      coldStart,
      cookStyle,
      wrapMethod,
      targetTotalHours,
    });
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    }
  };

  const handleSaveLog = () => {
    const startTag = coldStart ? 'Cold Start' : 'Clean Smoke';
    const styleTag =
      cookStyle === 'dynamic'
        ? `Dynamic ~${targetTotalHours}h`
        : cookStyle === 'hot_and_fast'
          ? 'Hot & Fast'
          : `${smokerTemp}°F`;
    const updated = saveCookLog({
      title: plan.summaryLabel,
      notes:
        logNotes.trim() ||
        `${cookerLabel} · ${styleTag} · ${WRAP_METHODS[wrapMethod].shortLabel} (${startTag})`,
      smokerTemp,
      cookerType,
      coldStart,
      cookStyle,
      wrapMethod,
      targetTotalHours,
      items,
    });
    setLogs(updated);
    setLogNotes('');
    setShowLogs(true);
  };

  const handleLoadLog = (log: CookLog) => {
    setItems(log.items);
    setSmokerTemp(log.smokerTemp);
    setCookerType(log.cookerType);
    setColdStart(Boolean(log.coldStart));
    setCookStyle(log.cookStyle ?? 'regular');
    setWrapMethod(log.wrapMethod ?? 'butcher_paper');
    if (log.targetTotalHours) setTargetTotalHours(log.targetTotalHours);
  };

  const handleDeleteLog = (id: string) => {
    setLogs(deleteCookLog(id));
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-950 dark:bg-stone-950 dark:text-stone-100 transition-colors">
      <header className="sticky top-0 z-10 border-b-2 border-stone-300 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-orange-700 dark:text-orange-400">
              {BRAND.appName}
            </h1>
            {liveState.isLive && (
              <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                Live
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setTheme((p) => (p === 'sunlight' ? 'night' : 'sunlight'))}
            className="rounded-lg border-2 border-stone-900 dark:border-stone-500 px-3 py-1.5 text-xs font-bold uppercase tracking-wide active:scale-95"
          >
            {theme === 'sunlight' ? '🌙 Dark Mode' : '☀️ Light Mode'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-5 px-4 py-5 pb-12">
        {/* Collapsible Toggle when Live Cook Mode is active */}
        {liveState.isLive && (
          <button
            type="button"
            onClick={() => setShowInputsInLive((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border-2 border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-stone-700 dark:text-stone-300 active:scale-[0.99]"
          >
            <span>⚙️ Cook Setup ({items.length} cut{items.length > 1 ? 's' : ''})</span>
            <span className="text-orange-700 dark:text-orange-400">
              {showInputsInLive ? 'Hide ▲' : 'Edit ▼'}
            </span>
          </button>
        )}

        {/* Input Card */}
        {(!liveState.isLive || showInputsInLive) && (
          <section className="rounded-2xl border-2 border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-4 shadow-xs">
            {/* Multi-Meat List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                  Meats on the Pit ({items.length}/4)
                </label>
                {items.length < 4 && (
                  <button
                    type="button"
                    onClick={addMeatItem}
                    className="rounded-lg bg-orange-100 dark:bg-orange-950 px-2.5 py-1 text-xs font-extrabold text-orange-800 dark:text-orange-300 active:scale-95"
                  >
                    + Sync Another Meat
                  </button>
                )}
              </div>

              {items.map((item, idx) => {
                const cut = CUTS[item.cutId];
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 p-3 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <select
                        value={item.cutId}
                        onChange={(e) => updateItemCut(item.id, e.target.value as CutId)}
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-2 text-sm font-bold"
                      >
                        {Object.values(CUTS).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>

                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMeatItem(item.id)}
                          aria-label={`Remove meat ${idx + 1}`}
                          className="shrink-0 rounded-lg border border-stone-300 dark:border-stone-700 px-2.5 py-2 text-xs font-extrabold text-stone-600 dark:text-stone-400 hover:text-red-600"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustItemWeight(item.id, -0.5)}
                        className="flex h-10 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-lg font-black active:scale-95"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        step="0.5"
                        min={cut.minWeight}
                        max={cut.maxWeight}
                        value={item.weightLbs}
                        onChange={(e) => updateItemWeight(item.id, parseFloat(e.target.value))}
                        className="h-10 w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2 text-center text-sm font-extrabold"
                      />
                      <button
                        type="button"
                        onClick={() => adjustItemWeight(item.id, 0.5)}
                        className="flex h-10 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-lg font-black active:scale-95"
                      >
                        +
                      </button>
                      <span className="text-xs font-bold text-stone-500">lbs</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Recipe Style (Hot & Fast, Regular, Dynamic) */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                Recipe Style
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setCookStyle('hot_and_fast')}
                  className={`rounded-xl border-2 px-2 py-2 text-xs font-extrabold transition-colors active:scale-95 ${
                    cookStyle === 'hot_and_fast'
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  🔥 Hot & Fast
                </button>
                <button
                  type="button"
                  onClick={() => setCookStyle('regular')}
                  className={`rounded-xl border-2 px-2 py-2 text-xs font-extrabold transition-colors active:scale-95 ${
                    cookStyle === 'regular'
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  🐢 Regular
                </button>
                <button
                  type="button"
                  onClick={() => setCookStyle('dynamic')}
                  className={`rounded-xl border-2 px-2 py-2 text-xs font-extrabold transition-colors active:scale-95 ${
                    cookStyle === 'dynamic'
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  ⏱️ Dynamic
                </button>
              </div>
            </div>

            {/* Style-Specific Controls */}
            {cookStyle === 'regular' && (
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                  Smoker Temp
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {SMOKER_TEMPS.map((temp) => {
                    const active = smokerTemp === temp;
                    return (
                      <button
                        key={temp}
                        type="button"
                        onClick={() => setSmokerTemp(temp)}
                        className={`rounded-xl border-2 py-2.5 text-sm font-extrabold transition-colors active:scale-95 ${
                          active
                            ? 'border-orange-600 bg-orange-600 text-white'
                            : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                        }`}
                      >
                        {temp}°F
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {cookStyle === 'hot_and_fast' && (
              <div className="rounded-xl border border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/40 px-3 py-2.5 text-xs font-semibold text-orange-950 dark:text-orange-200">
                <span className="font-extrabold">Dynamic Pit Temps:</span> Starts at 275°F–300°F,
                then bumps to 325°F at the wrap/stall to finish fast.
              </div>
            )}

            {cookStyle === 'dynamic' && (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                    Target Total Cook Time (hrs)
                  </label>
                  <span className="text-[11px] font-bold text-orange-700 dark:text-orange-400">
                    Est. Pit Temp: ~{plan.calculatedPitTemp ?? 275}°F
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustTargetHours(-0.5)}
                    className="flex h-10 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-lg font-black active:scale-95"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    step="0.5"
                    min={1.5}
                    max={24}
                    value={targetTotalHours}
                    onChange={(e) => setTargetTotalHours(parseFloat(e.target.value))}
                    className="h-10 w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-2 text-center text-sm font-extrabold"
                  />
                  <button
                    type="button"
                    onClick={() => adjustTargetHours(0.5)}
                    className="flex h-10 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-lg font-black active:scale-95"
                  >
                    +
                  </button>
                  <span className="text-xs font-bold text-stone-500">hrs</span>
                </div>
                <p className="text-[11px] text-stone-500">
                  Covers the entire cook including minimum rest & slicing.
                </p>
              </div>
            )}

            {/* Wrap Method */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                Wrap Method
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {WRAP_ORDER.map((method) => {
                  const active = wrapMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setWrapMethod(method)}
                      className={`rounded-xl border-2 px-3 py-2 text-xs font-extrabold transition-colors active:scale-95 ${
                        active
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      {WRAP_METHODS[method].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Start Method (Cold Start vs Clean Smoke) */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                Start Method
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setColdStart(true)}
                  className={`rounded-xl border-2 px-3 py-2 text-xs font-extrabold transition-colors active:scale-95 ${
                    coldStart
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  ❄️ Cold Start (0m preheat)
                </button>
                <button
                  type="button"
                  onClick={() => setColdStart(false)}
                  className={`rounded-xl border-2 px-3 py-2 text-xs font-extrabold transition-colors active:scale-95 ${
                    !coldStart
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  🔥 Clean Smoke (+{COOKER_PREHEAT_MINUTES[cookerType].minutes}m)
                </button>
              </div>
            </div>

            {/* Cooker & Target Serve Time */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                  Cooker Type
                </label>
                <select
                  value={cookerType}
                  onChange={(e) => setCookerType(e.target.value as CookerType)}
                  className="mt-1.5 w-full rounded-xl border-2 border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-3 py-2.5 text-sm font-bold"
                >
                  {Object.entries(COOKER_PREHEAT_MINUTES).map(([key, info]) => (
                    <option key={key} value={key}>
                      {info.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                  Target Serve Time
                </label>
                <input
                  type="datetime-local"
                  value={serveInput}
                  onChange={(e) => setServeInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border-2 border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-3 py-2.5 text-sm font-bold"
                />
              </div>
            </div>

            {plan.anyWeightClamped && (
              <p className="rounded-xl bg-amber-100 dark:bg-amber-950 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                One or more weights were clamped to safe min/max ranges for accurate math.
              </p>
            )}
          </section>
        )}

        {/* Master Visual Timeline */}
        <TimelineView
          summaryLabel={plan.summaryLabel}
          smokerTemp={displaySmokerTemp}
          cookerLabel={cookerLabel}
          serveDate={serveDate}
          totalMinutes={plan.totalMinutes}
          steps={plan.steps}
          isUnrealistic={plan.isUnrealistic}
          warningMessage={plan.warningMessage}
          onShareLink={handleShareLink}
          isLive={liveState.isLive}
          completedIds={liveState.completedIds}
          shiftMinutes={liveState.shiftMinutes}
          onToggleLive={handleToggleLive}
          onToggleStep={handleToggleStep}
          onShiftTime={handleShiftTime}
          onResetLive={handleResetLive}
        />

        {/* Saved Cook Logs */}
        <section className="rounded-2xl border-2 border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-stone-700 dark:text-stone-300">
              Saved Cook Logs ({logs.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowLogs((v) => !v)}
              className="text-xs font-bold text-orange-700 dark:text-orange-400 underline"
            >
              {showLogs ? 'Hide' : 'Show'}
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Notes (e.g. Oak splits, wrapped @ 168°F)"
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-3 py-2 text-xs font-semibold"
            />
            <button
              type="button"
              onClick={handleSaveLog}
              className="shrink-0 rounded-xl bg-stone-900 dark:bg-stone-100 px-3.5 py-2 text-xs font-extrabold text-white dark:text-stone-950 active:scale-95"
            >
              Save
            </button>
          </div>

          {showLogs && (
            <div className="space-y-2 pt-1">
              {logs.length === 0 ? (
                <p className="text-xs text-stone-500">No saved cooks yet.</p>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate">{log.title}</p>
                      <p className="text-[11px] text-stone-600 dark:text-stone-400">
                        {log.notes} · {log.savedAt}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleLoadLog(log)}
                        className="rounded-lg bg-orange-600 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        className="rounded-lg border border-stone-300 dark:border-stone-700 px-2 py-1 text-[11px] font-bold text-stone-500"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        {/* SEO FAQ Accordion */}
        <FaqSection />
      </main>
    </div>
  );
}