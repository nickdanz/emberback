import { useState } from 'react';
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
}: TimelineViewProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const fireStartStep = steps[0];
  const totalHours = (totalMinutes / 60).toFixed(1);

  const handleCopy = async () => {
    const text = formatTimelineAsText({
      summaryLabel,
      smokerTemp,
      cookerLabel,
      serveDate,
      steps,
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
      steps,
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
              Light Your Fire At
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-tight">
              {formatStepTime(fireStartStep.time, serveDate)}
            </p>
          </div>
          <div className="rounded-xl bg-black/20 px-3 py-1.5 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-100">
              Total Time
            </p>
            <p className="text-sm font-extrabold">~{totalHours} hrs</p>
          </div>
        </div>
        <p className="mt-2 text-xs font-medium text-orange-100 dark:text-orange-200">
          {summaryLabel} · {cookerLabel} @ ~{smokerTemp}°F
        </p>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold tracking-tight">Cook Timeline</h2>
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
        {steps.map((step, index) => {
          const isFirst = index === 0;
          const isLast = index === steps.length - 1;

          const dotColor = step.isStall
            ? 'bg-amber-500 ring-amber-200 dark:ring-amber-900'
            : isFirst || isLast
              ? 'bg-orange-600 ring-orange-200 dark:ring-orange-900'
              : 'bg-stone-800 dark:bg-stone-300 ring-stone-200 dark:ring-stone-800';

          return (
            <li key={step.id} className="relative pl-6">
              <span
                className={`absolute -left-[9px] top-4 h-4 w-4 rounded-full ring-4 ${dotColor}`}
              />

              <div
                className={`rounded-2xl border-2 p-4 shadow-xs ${
                  step.isStall
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                    : 'border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-black tracking-tight text-orange-700 dark:text-orange-400">
                      {formatStepTime(step.time, serveDate)}
                    </span>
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

                <h3 className="mt-1.5 text-sm font-extrabold">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                  {step.detail}
                </p>

                {/* Hourly Internal Temp Checkpoints inside the card */}
                {step.hourlyTemps && step.hourlyTemps.length > 0 && (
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

                {step.isStall && (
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