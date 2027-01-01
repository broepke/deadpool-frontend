import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { getScouting } from '../../api/services/reporting';
import type { ScoutedPlayer, Scouting } from '../../api/services/reporting';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useAnalytics } from '../../services/analytics/provider';
import { ValueBar } from './ValueBar';

const CARD = 'bg-white dark:bg-gray-800 p-4 rounded-lg shadow';
const HEADING = 'text-xl font-semibold dark:text-gray-100';
const NOTE = 'text-sm text-gray-500 dark:text-gray-400';
const HEAD_ROW = 'text-left text-gray-500 dark:text-gray-400';
const NUMBER_HEAD = 'px-2 py-2 text-right font-medium';
const NUMBER = 'px-2 py-2 text-right';

const formatChance = (chance: number) =>
  chance > 0 && chance < 0.01 ? '<1%' : `${Math.round(chance * 100)}%`;

interface ProjectionsProps {
  scouting: Scouting;
  selectedId: string;
  onSelect: (playerId: string) => void;
}

const Projections = ({ scouting, selectedId, onSelect }: ProjectionsProps) => {
  const highest = Math.max(...scouting.players.map((p) => p.projected), 1);
  return (
    <section className={`${CARD} mb-8`}>
      <h2 className={HEADING}>Projected {scouting.year} finish</h2>
      <p className={`mb-2 mt-1 ${NOTE}`}>
        Points so far, plus what each player's living picks should add by December 31st. Select a player to see their
        list.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className={HEAD_ROW}>
              <th className="py-2 pr-2 font-medium">Player</th>
              <th className="w-1/2 min-w-[9rem] px-2 py-2 font-medium">Projected points</th>
              <th className={NUMBER_HEAD}>So far</th>
              <th className={NUMBER_HEAD}>Chance of a hit</th>
              <th className={NUMBER_HEAD}>Average age</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-gray-900 dark:text-gray-100">
            {scouting.players.map((p) => {
              const isSelected = p.player_id === selectedId;
              return (
                <tr key={p.player_id} className={isSelected ? 'bg-gray-100 dark:bg-gray-700' : undefined}>
                  <th scope="row" className="whitespace-nowrap py-2 pr-2 text-left font-medium">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelect(p.player_id)}
                      className="hover:underline"
                    >
                      {p.player_name}
                    </button>
                  </th>
                  <td className="px-2 py-2">
                    <ValueBar
                      share={p.projected / highest}
                      label={String(Math.round(p.projected))}
                      color={isSelected ? 'var(--chart-1)' : 'var(--chart-muted)'}
                    />
                  </td>
                  <td className={NUMBER}>{p.score}</td>
                  <td className={NUMBER}>{formatChance(p.hit_chance)}</td>
                  <td className={NUMBER}>{p.average_age === null ? '–' : Math.round(p.average_age)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className={`mt-3 ${NOTE}`}>
        Estimates use US death rates by age. They don't know who is ill, so a younger pick in poor health is worth more
        than shown.
      </p>
    </section>
  );
};

const PickList = ({ player }: { player: ScoutedPlayer }) => {
  const unknown = player.picks.filter((p) => p.chance === null).length;
  return (
    <section className={CARD}>
      <h2 className={HEADING}>{player.player_name}'s living picks</h2>
      <p className={`mb-2 mt-1 ${NOTE}`}>
        Value is the chance of dying this season times the points for it.
        {unknown > 0 && ` ${unknown} ${unknown === 1 ? 'has' : 'have'} no birth date, so can't be estimated.`}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className={HEAD_ROW}>
              <th className="py-2 pr-2 font-medium">Pick</th>
              <th className={NUMBER_HEAD}>Age</th>
              <th className={NUMBER_HEAD}>Chance</th>
              <th className={NUMBER_HEAD}>Points</th>
              <th className={NUMBER_HEAD}>Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 tabular-nums text-gray-900 dark:divide-gray-700 dark:text-gray-100">
            {player.picks.map((p) => (
              <tr key={p.person_id}>
                <th scope="row" className="py-2 pr-2 text-left font-medium">{p.name}</th>
                <td className={NUMBER}>{p.age ?? '–'}</td>
                <td className={NUMBER}>{p.chance === null ? '–' : formatChance(p.chance)}</td>
                <td className={NUMBER}>{p.points ?? '–'}</td>
                <td className={`${NUMBER} font-semibold`}>{p.expected_points?.toFixed(1) ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const ScoutingPage = () => {
  const analytics = useAnalytics();
  const { user } = useAuth();
  const [scouting, setScouting] = useState<Scouting | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getScouting()
      .then((response) => setScouting(response.data))
      .catch((err) => {
        setError('Failed to load the scouting report');
        analytics.trackEvent('ERROR_OCCURRED', {
          error_type: 'api_error',
          error_message: err instanceof Error ? err.message : 'Failed to load the scouting report'
        });
      });
  }, [analytics]);

  const renderReport = (scouting: Scouting) => {
    // Start on the signed-in player's own list, or the leader's if they aren't playing
    const playerId = selectedId ?? user?.profile.sub;
    const selected = scouting.players.find((p) => p.player_id === playerId) ?? scouting.players[0];
    if (!selected) return <p className={CARD}>No players have joined {scouting.year} yet.</p>;
    return (
      <>
        <Projections scouting={scouting} selectedId={selected.player_id} onSelect={setSelectedId} />
        <PickList player={selected} />
      </>
    );
  };

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold dark:text-gray-100">Scouting</h1>
      {error ? (
        <div className="p-4 text-red-600">{error}</div>
      ) : scouting ? (
        renderReport(scouting)
      ) : (
        <LoadingSpinner />
      )}
    </div>
  );
};

export default ScoutingPage;
