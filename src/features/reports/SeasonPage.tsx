import { useEffect, useState } from 'react';
import { getSeasonReport } from '../../api/services/reporting';
import type { SeasonDeath, SeasonReport } from '../../api/services/reporting';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { YearSelect } from '../../components/common/YearSelect';
import { useAnalytics } from '../../services/analytics/provider';
import { formatDateUTC, formatTimestampUTC } from '../../utils/dateUtils';
import { getCurrentSeason } from '../../utils/seasonUtils';
import { PointsRaceChart } from './PointsRaceChart';

const LEADER_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'];
const CARD = 'bg-white dark:bg-gray-800 p-4 rounded-lg shadow';

/** Color the top three scorers, or only the player picked in the standings. */
const getHighlights = (report: SeasonReport, selectedId: string | null) => {
  const leaders = Object.fromEntries(
    report.standings
      .filter((s) => s.score > 0)
      .slice(0, LEADER_COLORS.length)
      .map((s, i) => [s.player_id, LEADER_COLORS[i]])
  );
  if (!selectedId) return leaders;
  return { [selectedId]: leaders[selectedId] ?? 'var(--chart-1)' };
};

const StatCard = ({ label, value, detail }: { label: string; value: string; detail?: string }) => (
  <div className={CARD}>
    <h3 className="text-sm text-gray-600 dark:text-gray-400">{label}</h3>
    <p className="text-2xl font-bold dark:text-gray-100">{value}</p>
    {detail && <p className="text-sm text-gray-500 dark:text-gray-400">{detail}</p>}
  </div>
);

const describeRank = ({ rank, previous_rank }: SeasonDeath) =>
  rank < previous_rank ? `up from #${previous_rank} to #${rank}` : `stays #${rank}`;

const SummaryCards = ({ report }: { report: SeasonReport }) => {
  const { standings, deaths } = report;
  const leaders = standings.filter((s) => s.rank === 1);
  const runnerUp = standings[leaders.length];
  const latest = deaths[deaths.length - 1];
  const biggest = deaths.reduce((best, d) => (d.points > best.points ? d : best));
  const isOver = report.year < getCurrentSeason();

  return (
    <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label={isOver ? 'Winner' : 'Leader'}
        value={leaders.map((s) => s.player_name).join(' & ')}
        detail={
          leaders.length === 1 && runnerUp
            ? `${leaders[0].score} points, ahead by ${leaders[0].score - runnerUp.score}`
            : `${leaders[0].score} points, tied`
        }
      />
      <StatCard
        label="Scoring deaths"
        value={String(deaths.length)}
        detail={`${standings.filter((s) => s.hits > 0).length} of ${standings.length} players have scored`}
      />
      <StatCard
        label="Biggest hit"
        value={`${biggest.points} points`}
        detail={`${biggest.person_name}, ${biggest.player_name}`}
      />
      <StatCard
        label={isOver ? 'Last death' : 'Latest death'}
        value={latest.person_name}
        detail={`${formatDateUTC(latest.date)}, ${latest.player_name}`}
      />
    </div>
  );
};

const SeasonPage = () => {
  const analytics = useAnalytics();
  const [report, setReport] = useState<SeasonReport | null>(null);
  const [selectedYear, setSelectedYear] = useState(getCurrentSeason);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true; // ignore a slow response for a year no longer selected
    setReport(null);
    setError(null);
    setSelectedPlayerId(null);

    getSeasonReport(selectedYear)
      .then((response) => {
        if (isCurrent) setReport(response.data);
      })
      .catch((err) => {
        if (!isCurrent) return;
        setError('Failed to load the season report');
        analytics.trackEvent('ERROR_OCCURRED', {
          error_type: 'api_error',
          error_message: err instanceof Error ? err.message : 'Failed to load the season report',
          year: selectedYear
        });
      });

    return () => {
      isCurrent = false;
    };
  }, [selectedYear, analytics]);

  const renderReport = (report: SeasonReport) => {
    if (!report.deaths.length) {
      return (
        <div className={`${CARD} py-12 text-center`}>
          <p className="text-lg font-semibold dark:text-gray-100">No scoring deaths in {report.year} yet</p>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            All {report.standings.length} players are level. The points race starts with the first one.
          </p>
          {report.year > 2023 && (
            <button
              type="button"
              onClick={() => setSelectedYear(report.year - 1)}
              className="mt-4 text-indigo-600 hover:underline dark:text-indigo-400"
            >
              See how {report.year - 1} finished
            </button>
          )}
        </div>
      );
    }

    const highlights = getHighlights(report, selectedPlayerId);

    return (
      <>
        <SummaryCards report={report} />

        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className={`${CARD} lg:col-span-2`}>
            <h2 className="mb-4 text-xl font-semibold dark:text-gray-100">Points race</h2>
            <PointsRaceChart report={report} highlights={highlights} />
          </div>

          <div className={CARD}>
            <h2 className="text-xl font-semibold dark:text-gray-100">Standings</h2>
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">Select a player to highlight their line.</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400">
                  <th className="py-1 font-medium">#</th>
                  <th className="py-1 font-medium">Player</th>
                  <th className="py-1 text-right font-medium">Hits</th>
                  <th className="py-1 text-right font-medium">Points</th>
                </tr>
              </thead>
              <tbody className="tabular-nums text-gray-900 dark:text-gray-100">
                {report.standings.map((s) => {
                  const isSelected = s.player_id === selectedPlayerId;
                  return (
                    <tr key={s.player_id} className={isSelected ? 'bg-gray-100 dark:bg-gray-700' : undefined}>
                      <td className="py-1">{s.rank}</td>
                      <td className="py-1">
                        <button
                          type="button"
                          disabled={s.score === 0}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedPlayerId(isSelected ? null : s.player_id)}
                          className="flex items-center gap-2 text-left enabled:hover:underline"
                        >
                          <span
                            className="h-0.5 w-3 shrink-0"
                            style={{
                              backgroundColor:
                                s.score === 0 ? 'transparent' : highlights[s.player_id] ?? 'var(--chart-muted)'
                            }}
                          />
                          {s.player_name}
                        </button>
                      </td>
                      <td className="py-1 text-right">{s.hits}</td>
                      <td className="py-1 text-right font-medium">{s.score}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className={CARD}>
          <h2 className="mb-2 text-xl font-semibold dark:text-gray-100">Deaths</h2>
          <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {[...report.deaths].reverse().map((d) => (
              <li key={`${d.player_id}-${d.person_id}`} className="flex items-center gap-4 py-3">
                <span className="w-16 shrink-0 text-sm text-gray-500 dark:text-gray-400">{formatDateUTC(d.date)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {d.person_name}
                    {d.age !== null && (
                      <span className="font-normal text-gray-500 dark:text-gray-400">, {d.age}</span>
                    )}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {d.player_name}: {d.total} points, {describeRank(d)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-gray-900 dark:text-gray-100">+{d.points}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 text-sm text-gray-500 dark:text-gray-400">
          Last updated: {formatTimestampUTC(report.updated_at)}
        </div>
      </>
    );
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold dark:text-gray-100">Season</h1>
        <YearSelect selectedYear={selectedYear} onChange={setSelectedYear} analyticsEvent="REPORT_FILTER_CHANGED" />
      </div>
      {error ? (
        <div className="p-4 text-red-600">{error}</div>
      ) : report ? (
        renderReport(report)
      ) : (
        <LoadingSpinner />
      )}
    </div>
  );
};

export default SeasonPage;
