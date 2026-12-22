import { useMemo, useState } from 'react';
import { BRAND } from '../config/brand';
import type { TimelineStep } from '../engine/bbqMath';
import { formatStepTime, formatTimelineAsText } from '../utils/formatTimelineText';
import { buildCookIcs, downloadIcsFile } from '../utils/generateIcs';

interface TimelineViewProps {
  summaryLabel: string;
  smokerTemp: number;
  cookerLabel: string;
  serveDate: Date;
  totalMinutes: number;
  steps: TimelineStep[];
  isUnrealistic?: boolean;
  warningMessage?: string;
  onShareLink: () => Promise<boolean>;
  isLive: boolean;
  completedIds: string[];
  shiftMinutes: number;
  onToggleLive: () => void;
  onToggleStep: (stepId: string) => void;
  onShiftTime: (deltaMinutes: number) => void;
  onResetLive: () => void;
}

const CUT_BADGE_STYLES = [
  'bg-orange-100 text-orange-900 dark:bg-orange-900/60 dark:text-orange-200',
  'bg-sky-100 text-sky-900 dark:bg-sky-900/60 dark:text-sky-200',
  'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200',
  'bg-purple-100 text-purple-900 dark:bg-purple-900/60 dark:text-purple-200',
];

export function TimelineView({
  summaryLabel,
  smokerTemp,
  cookerLabel,
  serveDate,
  totalMinutes,
  steps,
  isUnrealistic = false,
  warningMessage,
  onShareLink,
  isLive,
  completedIds,
  shiftMinutes,
  onToggleLive,
  onToggleStep,
  onShiftTime,
  onResetLive,
}: TimelineViewProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const effectiveSteps = useMemo(() => {
    if (!isLive || shiftMinutes === 0) return steps;
    return steps.map((step) => {
      if (completedIds.includes(step.id)) return step;
      return {
        ...step,
        time: new Date(step.time.getTime() + shiftMinutes * 60_000),
      };
    });
  }, [steps, isLive, shiftMinutes, completedIds]);

  const effectiveServeDate = useMemo(() => {
    if (!isLive || shiftMinutes === 0) return serveDate;
    return new Date(serveDate.getTime() + shiftMinutes * 60_000);
  }, [serveDate, isLive, shiftMinutes]);

  const fireStartStep = effectiveSteps[0];
  const totalHours = (totalMinutes / 60).toFixed(1);

  const completedCount = effectiveSteps.filter((s) => completedIds.includes(s.id)).length;
  const progressPct =
    effectiveSteps.length > 0 ? Math.round((completedCount / effectiveSteps.length) * 100) : 0;
  const nextStepId = effectiveSteps.find((s) => !completedIds.includes(s.id))?.id;

  const shiftLabel =
    shiftMinutes === 0
      ? 'On Schedule'
      : shiftMinutes > 0
        ? `+${shiftMinutes}m shifted`
        : `${shiftMinutes}m shifted`;

  const handleCopy = async () => {
    const text = formatTimelineAsText({
      summaryLabel,
      smokerTemp,
      cookerLabel,
      serveDate: effectiveServeDate,
      steps: effectiveSteps,
    });

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const ok = await onShareLink();
    if (ok) {
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  };

  const handleExportIcs = () => {
    const ics = buildCookIcs({
      summaryLabel,
      smokerTemp,
      cookerLabel,
      steps: effectiveSteps,
    });
    const safeName = summaryLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    downloadIcsFile(`${BRAND.appName.toLowerCase()}-${safeName}.ics`, ics);
  };

  return (
    <section className="space-y-4">
      {/* Dynamic Guardrail Warning Banner */}
      {warningMessage && (
        <div
          className={`rounded-2xl border-2 p-4 text-xs font-bold leading-relaxed ${
            isUnrealistic
              ? 'border-red-600 bg-red-50 text-red-950 dark:bg-red-950/60 dark:text-red-200'
              : 'border-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-950/50 dark:text-amber-200'
          }`}
        >
          {isUnrealistic ? '🚫 ' : '⚠️ '}
          {warningMessage}
        </div>
      )}

      {/* Hero Summary Card */}
      <div className="rounded-2xl border-2 border-orange-600 dark:border-orange-500 bg-orange-600 dark:bg-orange-950/80 p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange-100 dark:text-orange-300">
              {isLive ? 'Projected Dinner Time' : 'Light Your Fire At'}
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-tight">
              {isLive
                ? formatStepTime(effectiveServeDate, effectiveServeDate)
                : formatStepTime(fireStartStep.time, effectiveServeDate)}
            </p>
          </div>
          <div className="rounded-xl bg-black/20 px-3 py-1.5 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-100">
              {isLive ? 'Progress' : 'Total Time'}
            </p>
            <p className="text-sm font-extrabold">
              {isLive ? `${completedCount}/${effectiveSteps.length} done` : `~${totalHours} hrs`}
            </p>
          </div>
        </div>
        <p className="mt-2 text-xs font-medium text-orange-100 dark:text-orange-200">
          {summaryLabel} · {cookerLabel} @ ~{smokerTemp}°F
        </p>
      </div>

      {/* Live Cook Mode Control Bar */}
      <div className="rounded-2xl border-2 border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isLive && (
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            )}
            <span className="text-xs font-extrabold uppercase tracking-wide text-stone-700 dark:text-stone-300">
              {isLive ? 'Live Cook Active' : 'Ready to Smoke?'}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLive}
            className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors active:scale-95 ${
              isLive
                ? 'border-2 border-stone-900 dark:border-stone-500 bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100'
                : 'bg-emerald-600 text-white shadow-xs'
            }`}
          >
            {isLive ? 'Exit Live Mode' : '▶ Start Live Cook'}
          </button>
        </div>

        {isLive && (
          <div className="space-y-3 pt-1 border-t border-stone-200 dark:border-stone-800">
            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-stone-600 dark:text-stone-400">
                <span>
                  {completedCount} of {effectiveSteps.length} steps checked
                </span>
                <span
                  className={
                    shiftMinutes === 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-orange-700 dark:text-orange-400'
                  }
                >
                  {shiftLabel}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Real-Time Shift Buttons */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Shift Remaining Schedule
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => onShiftTime(-15)}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 py-2 text-xs font-extrabold active:scale-95"
                >
                  −15m
                </button>
                <button
                  type="button"
                  onClick={() => onShiftTime(15)}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 py-2 text-xs font-extrabold active:scale-95"
                >
                  +15m
                </button>
                <button
                  type="button"
                  onClick={() => onShiftTime(30)}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 py-2 text-xs font-extrabold active:scale-95"
                >
                  +30m
                </button>
                <button
                  type="button"
                  onClick={onResetLive}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-800/80 py-2 text-xs font-bold text-stone-600 dark:text-stone-300 active:scale-95"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold tracking-tight">
          {isLive ? 'Tap Steps to Check Off' : 'Cook Timeline'}
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border-2 border-stone-900 dark:border-stone-500 bg-white dark:bg-stone-900 px-2.5 py-1.5 text-xs font-bold active:scale-95 transition-transform"
          >
            {copied ? '✓ Copied' : '📋 Copy'}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="rounded-lg border-2 border-stone-900 dark:border-stone-500 bg-white dark:bg-stone-900 px-2.5 py-1.5 text-xs font-bold active:scale-95 transition-transform"
          >
            {shared ? '✓ Link Copied' : '🔗 Share'}
          </button>

          <button
            type="button"
            onClick={handleExportIcs}
            className="rounded-lg border-2 border-orange-600 bg-orange-600 px-2.5 py-1.5 text-xs font-bold text-white active:scale-95 transition-transform"
          >
            📅 .ics
          </button>
        </div>
      </div>

      {/* Vertical Connected Timeline */}
      <ol className="relative ml-3 border-l-2 border-stone-300 dark:border-stone-700 space-y-4 pb-2">
        {effectiveSteps.map((step, index) => {
          const isFirst = index === 0;
          const isLast = index === effectiveSteps.length - 1;
          const isCompleted = isLive && completedIds.includes(step.id);
          const isUpNext = isLive && step.id === nextStepId;

          const dotColor = isCompleted
            ? 'bg-emerald-500 ring-emerald-200 dark:ring-emerald-900'
            : isUpNext
              ? 'bg-orange-500 ring-orange-300 dark:ring-orange-800 animate-pulse'
              : step.isStall
                ? 'bg-amber-500 ring-amber-200 dark:ring-amber-900'
                : isFirst || isLast
                  ? 'bg-orange-600 ring-orange-200 dark:ring-orange-900'
                  : 'bg-stone-800 dark:bg-stone-300 ring-stone-200 dark:ring-stone-800';

          const cardStyle = isCompleted
            ? 'border-emerald-400/70 dark:border-emerald-800 bg-stone-50 dark:bg-stone-900/50 opacity-65'
            : isUpNext
              ? 'border-orange-500 bg-white dark:bg-stone-900 ring-2 ring-orange-500/30 shadow-md'
              : step.isStall
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                : 'border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900';

          return (
            <li key={step.id} className="relative pl-6">
              <span
                className={`absolute -left-[9px] top-4 h-4 w-4 rounded-full ring-4 ${dotColor}`}
              />

              <div
                onClick={isLive ? () => onToggleStep(step.id) : undefined}
                role={isLive ? 'button' : undefined}
                tabIndex={isLive ? 0 : undefined}
                onKeyDown={
                  isLive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onToggleStep(step.id);
                        }
                      }
                    : undefined
                }
                className={`rounded-2xl border-2 p-4 shadow-xs transition-all ${cardStyle} ${
                  isLive ? 'cursor-pointer select-none active:scale-[0.99]' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isLive && (
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border-2 text-xs font-black ${
                          isCompleted
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-stone-400 dark:border-stone-600 bg-white dark:bg-stone-950'
                        }`}
                      >
                        {isCompleted ? '✓' : ''}
                      </span>
                    )}

                    <span
                      className={`text-base font-black tracking-tight ${
                        isCompleted
                          ? 'text-stone-500 line-through'
                          : 'text-orange-700 dark:text-orange-400'
                      }`}
                    >
                      {formatStepTime(step.time, effectiveServeDate)}
                    </span>

                    {isUpNext && (
                      <span className="rounded-md bg-orange-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                        Up Next
                      </span>
                    )}

                    {step.cutName && (
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                          CUT_BADGE_STYLES[step.colorIndex ?? 0]
                        }`}
                      >
                        {step.cutName}
                      </span>
                    )}
                  </div>

                  {step.targetTempF && (
                    <span className="rounded-lg bg-stone-900 dark:bg-stone-100 px-2.5 py-1 text-xs font-extrabold text-white dark:text-stone-950">
                      🌡️ {step.targetTempF}
                    </span>
                  )}
                </div>

                <h3
                  className={`mt-1.5 text-sm font-extrabold ${
                    isCompleted ? 'line-through text-stone-500' : ''
                  }`}
                >
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                  {step.detail}
                </p>

                {/* Hourly Internal Temp Checkpoints inside the card */}
                {step.hourlyTemps && step.hourlyTemps.length > 0 && !isCompleted && (
                  <div className="mt-3 rounded-xl bg-stone-100 dark:bg-stone-800/70 p-2.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      Hourly Internal Temp Pace
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {step.hourlyTemps.map((cp) => (
                        <span
                          key={cp.hour}
                          className="rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2 py-0.5 text-[11px] font-bold text-stone-800 dark:text-stone-200"
                        >
                          Hr {cp.hour}: {cp.range}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {step.isStall && !isCompleted && (
                  <div className="mt-3 rounded-xl border border-amber-400 dark:border-amber-700 bg-amber-100/80 dark:bg-amber-900/40 px-3 py-2">
                    <p className="text-xs font-extrabold text-amber-950 dark:text-amber-200">
                      ⚠️ Don't Panic — The Stall Is Normal
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-amber-900 dark:text-amber-300">
                      Evaporative cooling can hold internal temp flat around ~165°F for 2–4 hours.
                      Wrap once the bark is dark and set.
                    </p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}