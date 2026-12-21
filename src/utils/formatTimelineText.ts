import { BRAND } from '../config/brand';
import type { TimelineStep } from '../engine/bbqMath';

export function formatStepTime(date: Date, serveDate: Date): string {
  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const isSameDay =
    date.getFullYear() === serveDate.getFullYear() &&
    date.getMonth() === serveDate.getMonth() &&
    date.getDate() === serveDate.getDate();

  if (isSameDay) return timeStr;
  const dayStr = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  return `${dayStr} · ${timeStr}`;
}

export function formatTimelineAsText(params: {
  summaryLabel: string;
  smokerTemp: number;
  cookerLabel: string;
  serveDate: Date;
  steps: TimelineStep[];
}): string {
  const { summaryLabel, smokerTemp, cookerLabel, serveDate, steps } = params;

  const header = [
    `${BRAND.appName} — ${summaryLabel}`,
    `${cookerLabel} @ ${smokerTemp}°F`,
    `Target Dinner: ${serveDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} at ${serveDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`,
    '----------------------------------------',
  ];

  const body = steps.map((step) => {
    const time = formatStepTime(step.time, serveDate);
    const cutTag = step.cutName ? `[${step.cutName}] ` : '';
    const temp = step.targetTempF ? ` (Target: ${step.targetTempF})` : '';
    return `• ${time} — ${cutTag}${step.title}${temp}`;
  });

  return [...header, ...body].join('\n');
}