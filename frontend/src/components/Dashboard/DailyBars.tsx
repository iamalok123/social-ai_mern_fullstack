import { useState } from "react";
import { barHeight, formatDay, formatMetric, type DailyPoint, type MetricKey } from "../../utils/analyticsUtils";

interface DailyBarsProps {
    title: string;
    metric: MetricKey;
    daily: DailyPoint[];
}

const MAX_LABELS = 7;

export default function DailyBars({ title, metric, daily }: DailyBarsProps) {
    const [active, setActive] = useState<number | null>(null);
    const max = Math.max(0, ...daily.map((day) => day[metric] ?? 0));
    const every = Math.ceil(daily.length / MAX_LABELS);
    const hasValues = daily.some((day) => day[metric] !== null);
    const point = active === null ? null : daily[active];

    if (!hasValues) return <p className="py-14 text-center text-[15px] text-muted">Your networks did not report this number.</p>;

    return (
        <figure>
            <figcaption className="sr-only">{title}</figcaption>
            <div className="relative" onPointerLeave={() => setActive(null)} aria-hidden="true">
                {point && (
                    <div
                        className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-xl bg-night px-3 py-1.5 text-sm text-paper dark:border dark:border-line"
                        style={{ left: `${((active! + 0.5) / daily.length) * 100}%`, transform: `translateX(${active! < daily.length * 0.15 ? "-10%" : active! > daily.length * 0.85 ? "-90%" : "-50%"})` }}
                    >
                        <span className="font-semibold tabular-nums">{point[metric] === null ? "Not reported" : formatMetric(point[metric])}</span>{" "}
                        <span className="opacity-75">{formatDay(point.date, { weekday: "short", month: "short", day: "numeric" })}</span>
                    </div>
                )}
                <div className="flex h-52 items-end border-b border-line">
                    {daily.map((day, index) => {
                        const height = barHeight(day[metric], max);
                        return (
                            <div key={day.date} onPointerEnter={() => setActive(index)} className={`flex h-full min-w-0 flex-1 items-end justify-center px-px ${active === index ? "bg-ink/6" : ""}`}>
                                {height !== null && <div className="w-full max-w-8 rounded-t bg-sky-600 dark:bg-sky-500" style={{ height: `${height}%`, minHeight: 2 }} />}
                            </div>
                        );
                    })}
                </div>
                <div className="mt-2 flex">
                    {daily.map((day, index) => (
                        <span key={day.date} className="relative h-5 min-w-0 flex-1">
                            {index % every === 0 && (
                                <span className={`absolute top-0 whitespace-nowrap text-sm text-muted ${index === 0 && every > 1 ? "left-0" : "left-1/2 -translate-x-1/2"}`}>
                                    {formatDay(day.date, every === 1 ? { weekday: "short" } : { month: "short", day: "numeric" })}
                                </span>
                            )}
                        </span>
                    ))}
                </div>
            </div>
            <table className="sr-only">
                <caption>{title}</caption>
                <tbody>
                    {daily.map((day) => (
                        <tr key={day.date}>
                            <th scope="row">{formatDay(day.date, { month: "long", day: "numeric" })}</th>
                            <td>{day[metric] === null ? "Not reported" : formatMetric(day[metric])}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
}
