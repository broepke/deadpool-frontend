import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { SeasonReport } from '../../api/services/reporting';
import { formatDateForChart, formatDateDetailed } from '../../utils/dateUtils';

interface PointsRaceChartProps {
  report: SeasonReport;
  /** Player id -> CSS color. Everyone else is drawn in the muted color. */
  highlights: Record<string, string>;
}

type RacePoint = { time: number; people: string[]; scores: Record<string, number> };

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** Everyone's score on January 1st, after each death, and at the season's end. */
const buildRace = (report: SeasonReport): RacePoint[] => {
  let scores = Object.fromEntries(report.standings.map((s) => [s.player_id, 0]));
  const race: RacePoint[] = [{ time: toTime(`${report.year}-01-01`), people: [], scores }];

  report.deaths.forEach((death) => {
    scores = { ...scores, [death.player_id]: death.total };
    const time = toTime(death.date);
    const last = race[race.length - 1];
    if (last.time === time) {
      last.scores = scores;
      last.people.push(death.person_name);
    } else {
      race.push({ time, people: [death.person_name], scores });
    }
  });

  const end = Math.min(Date.now(), toTime(`${report.year}-12-31`));
  if (end > race[race.length - 1].time) {
    race.push({ time: end, people: [], scores });
  }
  return race;
};

export const PointsRaceChart = ({ report, highlights }: PointsRaceChartProps) => {
  const race = buildRace(report);
  const scorers = report.standings.filter((s) => s.score > 0);
  // Highlighted lines are drawn last so they sit on top
  const lines = [...scorers].sort(
    (a, b) => Number(a.player_id in highlights) - Number(b.player_id in highlights)
  );
  const monthTicks = Array.from({ length: 12 }, (_, month) => Date.UTC(report.year, month, 1))
    .filter((time) => time <= race[race.length - 1].time);

  const topScore = Math.ceil(scorers[0].score / 100) * 100;
  const scoreTicks = Array.from({ length: topScore / 100 + 1 }, (_, i) => i * 100);

  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={race} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            ticks={monthTicks}
            tickFormatter={(time) =>
              new Date(time).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' })
            }
            stroke="var(--chart-grid)"
            tick={{ fill: 'var(--chart-text)', fontSize: 12 }}
          />
          <YAxis
            width={44}
            domain={[0, topScore]}
            ticks={scoreTicks}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--chart-text)', fontSize: 12 }}
          />
          <Tooltip
            cursor={{ stroke: 'var(--chart-text)', strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as RacePoint;
              const ranked = [...scorers]
                .sort((a, b) => point.scores[b.player_id] - point.scores[a.player_id])
                .filter((s) => point.scores[s.player_id] > 0);
              return (
                <div className="rounded border border-gray-200 bg-white p-3 text-sm shadow dark:border-gray-700 dark:bg-gray-800">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {formatDateDetailed(new Date(point.time).toISOString())}
                  </p>
                  {point.people.length > 0 && (
                    <p className="mb-1 text-gray-600 dark:text-gray-300">{point.people.join(', ')}</p>
                  )}
                  {ranked.map((s) => (
                    <p key={s.player_id} className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <span
                        className="h-0.5 w-3"
                        style={{ backgroundColor: highlights[s.player_id] ?? 'var(--chart-muted)' }}
                      />
                      <span className="flex-1">{s.player_name}</span>
                      <span className="pl-4 font-medium tabular-nums">{point.scores[s.player_id]}</span>
                    </p>
                  ))}
                </div>
              );
            }}
          />
          {lines.map((s) => {
            const color = highlights[s.player_id];
            return (
              <Line
                key={s.player_id}
                dataKey={(point: RacePoint) => point.scores[s.player_id]}
                name={s.player_name}
                type="stepAfter"
                stroke={color ?? 'var(--chart-muted)'}
                strokeWidth={2}
                dot={false}
                activeDot={color ? { r: 4, stroke: 'var(--chart-surface)', strokeWidth: 2 } : false}
                isAnimationActive={false}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
      <p className="sr-only">
        Cumulative points by player from {formatDateForChart(`${report.year}-01-01`)}. The standings
        table and list of deaths contain the same data.
      </p>
    </div>
  );
};
