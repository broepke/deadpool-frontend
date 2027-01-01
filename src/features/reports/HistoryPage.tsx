import { useEffect, useState } from 'react';
import { getHistory } from '../../api/services/reporting';
import type { AgeBand, History } from '../../api/services/reporting';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useAnalytics } from '../../services/analytics/provider';

const CARD = 'bg-white dark:bg-gray-800 p-4 rounded-lg shadow';
const HEADING = 'text-xl font-semibold dark:text-gray-100';
const NOTE = 'text-sm text-gray-500 dark:text-gray-400';
const NUMBER_HEAD = 'px-2 py-2 text-right font-medium';
const NUMBER = 'px-2 py-2 text-right';

const getReturn = ({ points, picks }: AgeBand) => (picks ? points / picks : 0);

const AgeReturns = ({ history }: { history: History }) => {
  const { ages, current_year: year, unknown_age_picks: unknown } = history;
  const best = ages.reduce((a, b) => (getReturn(b) > getReturn(a) ? b : a));
  const highest = getReturn(best);
  const currentTotal = ages.reduce((sum, a) => sum + a.current_picks, 0);
  const currentShare = currentTotal ? Math.round((best.current_picks / currentTotal) * 100) : 0;

  return (
    <section className={`${CARD} mb-8`}>
      <h2 className={HEADING}>Which ages pay off</h2>
      <p className="mb-4 mt-1 text-gray-600 dark:text-gray-400">
        Picks aged {best.label} have been worth the most, at {highest.toFixed(1)} points each. They make up{' '}
        {currentShare}% of picks in {year}.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 dark:text-gray-400">
              <th className="py-2 pr-2 font-medium">Age</th>
              <th className="w-1/2 min-w-[9rem] px-2 py-2 font-medium">Points per pick</th>
              <th className={NUMBER_HEAD}>Died</th>
              <th className={NUMBER_HEAD}>Picked</th>
              <th className={NUMBER_HEAD}>Hit rate</th>
              <th className={NUMBER_HEAD}>{year} picks</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-gray-900 dark:text-gray-100">
            {ages.map((a) => (
              <tr key={a.label}>
                <th scope="row" className="whitespace-nowrap py-2 pr-2 text-left font-medium">{a.label}</th>
                <td className="px-2 py-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-4 rounded-r"
                      style={{
                        width: `${highest ? (getReturn(a) / highest) * 80 : 0}%`,
                        backgroundColor: 'var(--chart-1)'
                      }}
                    />
                    {getReturn(a).toFixed(1)}
                  </div>
                </td>
                <td className={NUMBER}>{a.deaths}</td>
                <td className={NUMBER}>{a.picks}</td>
                <td className={NUMBER}>{a.picks ? `${Math.round((a.deaths / a.picks) * 100)}%` : '–'}</td>
                <td className={NUMBER}>{a.current_picks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={`mt-3 ${NOTE}`}>
        Finished seasons only, by age when the season began. Someone picked in two seasons counts twice.
        {unknown > 0 && ` Leaves out ${unknown} picks with no birth date.`}
      </p>
    </section>
  );
};

const AllTimeStandings = ({ history }: { history: History }) => {
  const years = [...history.years].reverse();
  return (
    <section className={CARD}>
      <h2 className={HEADING}>All-time standings</h2>
      <p className={`mb-2 mt-1 ${NOTE}`}>
        Season winners are in bold. Average is points per finished season. A dash means they didn't play.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 dark:text-gray-400">
              <th className="py-2 pr-2 font-medium">Player</th>
              <th className={NUMBER_HEAD}>Points</th>
              <th className={NUMBER_HEAD}>Wins</th>
              <th className={NUMBER_HEAD}>Hits</th>
              <th className={NUMBER_HEAD}>Average</th>
              {years.map((year) => (
                <th key={year} className={NUMBER_HEAD}>{year}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 tabular-nums text-gray-900 dark:divide-gray-700 dark:text-gray-100">
            {history.players.map((p) => (
              <tr key={p.player_id}>
                <th scope="row" className="whitespace-nowrap py-2 pr-2 text-left font-medium">{p.player_name}</th>
                <td className={`${NUMBER} font-semibold`}>{p.points}</td>
                <td className={NUMBER}>{p.wins}</td>
                <td className={NUMBER}>{p.hits}</td>
                <td className={NUMBER}>{p.average ?? '–'}</td>
                {years.map((year) => {
                  const season = p.seasons.find((s) => s.year === year);
                  const isWin = season?.rank === 1 && season.score > 0 && year < history.current_year;
                  return (
                    <td
                      key={year}
                      className={`${NUMBER} ${isWin ? 'font-bold' : 'text-gray-500 dark:text-gray-400'}`}
                    >
                      {season ? season.score : '–'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const HistoryPage = () => {
  const analytics = useAnalytics();
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getHistory()
      .then((response) => setHistory(response.data))
      .catch((err) => {
        setError('Failed to load the history report');
        analytics.trackEvent('ERROR_OCCURRED', {
          error_type: 'api_error',
          error_message: err instanceof Error ? err.message : 'Failed to load the history report'
        });
      });
  }, [analytics]);

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold dark:text-gray-100">History</h1>
      {error ? (
        <div className="p-4 text-red-600">{error}</div>
      ) : history ? (
        <>
          <AgeReturns history={history} />
          <AllTimeStandings history={history} />
        </>
      ) : (
        <LoadingSpinner />
      )}
    </div>
  );
};

export default HistoryPage;
