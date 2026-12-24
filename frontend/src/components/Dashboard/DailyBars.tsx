import { barHeight, formatDay, formatMetric, type DailyPoint, type MetricKey } from "../../utils/analyticsUtils";

interface DailyBarsProps {
    title: string;
    metric: MetricKey;
    daily: DailyPoint[];
    barClass: string;
}

export default function DailyBars({ title, metric, daily, barClass }: DailyBarsProps) {
    const max = Math.max(0, ...daily.map((day) => day[metric] ?? 0));

    return (
        <figure className="bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200 dark:border-zinc-800 p-5">
            <figcaption className="text-sm font-semibold text-slate-900 dark:text-white mb-5">{title}</figcaption>
            <div className="flex items-end gap-2 h-36 border-b border-slate-200 dark:border-zinc-800" aria-hidden="true">
                {daily.map((day) => {
                    const height = barHeight(day[metric], max);
                    return (
                        <div key={day.date} className="group relative flex-1 h-full flex items-end justify-center">
                            {height !== null && (
                                <div
                                    className={`w-full max-w-6 rounded-t-sm ${barClass}`}
                                    style={{ height: `${height}%`, minHeight: 2 }}
                                />
                            )}
                            <div className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 dark:bg-zinc-800 px-2.5 py-1.5 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                {day[metric] === null ? "No data" : formatMetric(day[metric])}
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="flex gap-2 mt-2" aria-hidden="true">
                {daily.map((day) => (
                    <span key={day.date} className="flex-1 text-center text-xs text-slate-500 dark:text-zinc-400">
                        {formatDay(day.date)}
                    </span>
                ))}
            </div>
            <table className="sr-only">
                <caption>{title}</caption>
                <tbody>
                    {daily.map((day) => (
                        <tr key={day.date}>
                            <th scope="row">{formatDay(day.date, { month: "long", day: "numeric" })}</th>
                            <td>{day[metric] === null ? "No data" : formatMetric(day[metric])}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
}
