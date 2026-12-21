import { BRAND } from '../config/brand';
import type { TimelineStep } from '../engine/bbqMath';

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function buildCookIcs(params: {
  summaryLabel: string;
  smokerTemp: number;
  cookerLabel: string;
  steps: TimelineStep[];
}): string {
  const { summaryLabel, smokerTemp, cookerLabel, steps } = params;
  const nowStamp = toIcsUtc(new Date());
  const prodId = `-//${BRAND.appName}//BBQ Timeline//EN`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${prodId}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const step of steps) {
    const start = toIcsUtc(step.time);
    const end = toIcsUtc(new Date(step.time.getTime() + 15 * 60_000));
    const uid = `${step.id}-${step.time.getTime()}@emberback.local`;

    const cutPrefix = step.cutName ? `[${step.cutName}] ` : '';
    const summary = `${BRAND.appName}: ${cutPrefix}${step.title}`;
    const tempLine = step.targetTempF ? `\nTarget Internal Temp: ${step.targetTempF}` : '';
    const description = `${step.detail}${tempLine}\n\nSetup: ${summaryLabel} on ${cookerLabel} @ ${smokerTemp}°F`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`In 10 min: ${cutPrefix}${step.title}`)}`,
      'TRIGGER:-PT10M',
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(filename: string, icsContent: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}