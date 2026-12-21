const FAQS = [
  {
    q: 'When should I start a 14 lb brisket for 6:00 PM dinner?',
    a: 'At 250°F, a 14 lb packer brisket typically needs about 15 hours of active cook time plus a 2-hour rest buffer and preheat—meaning you should light your fire around 11:45 PM the night before.',
  },
  {
    q: 'Why does the timeline include a 1–2 hour rest buffer?',
    a: 'Every piece of meat cooks at its own pace, and wind or ambient temp can swing a cook by 2+ hours. Building in a mandatory cooler-hold rest protects dinner time if the meat runs long—and makes brisket and pork butt far juicier.',
  },
  {
    q: 'What is the BBQ stall and why does it happen?',
    a: 'Around 165°F internal temp, surface moisture evaporates and cools the meat as fast as the smoker heats it, causing the temp to plateau for 2–4 hours. Wrapping in butcher paper or foil once the bark is set helps push through it.',
  },
  {
    q: 'How does Multi-Meat Sync work?',
    a: 'Add up to 4 cuts (for example, ribs, turkey breast, and burnt ends) with one shared Target Serve Time. The planner calculates each cut backward and merges them into a single chronological schedule so everything lands hot together.',
  },
];

export function FaqSection() {
  return (
    <section className="rounded-2xl border-2 border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-3">
      <h2 className="text-sm font-extrabold uppercase tracking-wide text-stone-700 dark:text-stone-300">
        BBQ Timing FAQ
      </h2>
      <div className="divide-y divide-stone-200 dark:divide-stone-800">
        {FAQS.map((item) => (
          <details key={item.q} className="group py-2.5 first:pt-0 last:pb-0">
            <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-xs font-extrabold text-stone-900 dark:text-stone-100">
              <span>{item.q}</span>
              <span className="text-orange-600 dark:text-orange-400 group-open:rotate-45 transition-transform text-base leading-none">
                +
              </span>
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}