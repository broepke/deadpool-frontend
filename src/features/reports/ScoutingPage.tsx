import { Fragment, useEffect, useState } from 'react';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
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
// Dropped on phones so an open pick list fits without scrolling sideways
const WIDE_ONLY = 'max-sm:hidden';

const formatChance = (chance: number) =>
  chance > 0 && chance < 0.01 ? '<1%' : `${Math.round(chance * 100)}%`;

const PickList = ({ player }: { player: ScoutedPlayer }) => {
  const unknown = player.picks.filter((p) => p.chance === null).length;
  return (
    <div className="border-gray-300 py-2 dark:border-gray-600 sm:border-l-2 sm:pl-4">
      <p className={`mb-1 ${NOTE}`}>
        Living picks. Value is the chance of dying this season times the points for it.
        {unknown > 0 && ` ${unknown} ${unknown === 1 ? 'has' : 'have'} no birth date, so can't be estimated.`}
      </p>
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
  );
};

interface ProjectionsProps {
  scouting: Scouting;
  /** The player whose picks are showing, if any */
  openId: string | null;
  onToggle: (playerId: string) => void;
}

const Projections = ({ scouting, openId, onToggle }: ProjectionsProps) => {
  const highest = Math.max(...scouting.players.map((p) => p.projected), 1);
  return (
    <section className={CARD}>
      <h2 className={HEADING}>Projected {scouting.year} finish</h2>
      <p className={`mb-2 mt-1 ${NOTE}`}>
        Points so far, plus what each player's living picks should add by December 31st. Select a player to see their
        picks.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className={HEAD_ROW}>
              <th className="py-2 pr-2 font-medium">Player</th>
              <th className="w-1/2 min-w-[6rem] px-2 py-2 font-medium">Projected points</th>
              <th className={`${NUMBER_HEAD} ${WIDE_ONLY}`}>So far</th>
              <th className={NUMBER_HEAD}>Chance of a hit</th>
              <th className={`${NUMBER_HEAD} ${WIDE_ONLY}`}>Average age</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-gray-900 dark:text-gray-100">
            {scouting.players.map((p) => {
              const isOpen = p.player_id === openId;
              return (
                <Fragment key={p.player_id}>
                  <tr
                    onClick={() => onToggle(p.player_id)}
                    className={`cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 ${
                      isOpen ? 'bg-gray-100 dark:bg-gray-700' : ''
                    }`}
                  >
                    <th scope="row" className="whitespace-nowrap py-2 pr-2 text-left font-medium">
                      {/* Lets the keyboard open the row; its click reaches the row's handler */}
                      <button type="button" aria-expanded={isOpen} className="flex items-center gap-1">
                        <ChevronRightIcon
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 text-gray-500 transition-transform dark:text-gray-400 ${
                            isOpen ? 'rotate-90' : ''
                          }`}
                        />
                        {p.player_name}
                      </button>
                    </th>
                    <td className="px-2 py-2">
                      <ValueBar
                        share={p.projected / highest}
                        label={String(Math.round(p.projected))}
                        color={isOpen ? 'var(--chart-1)' : 'var(--chart-muted)'}
                      />
                    </td>
                    <td className={`${NUMBER} ${WIDE_ONLY}`}>{p.score}</td>
                    <td className={NUMBER}>{formatChance(p.hit_chance)}</td>
                    <td className={`${NUMBER} ${WIDE_ONLY}`}>
                      {p.average_age === null ? '–' : Math.round(p.average_age)}
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={5} className="pb-4 pt-2 sm:pl-2">
                        <PickList player={p} />
                      </td>
                    </tr>
                  )}
                </Fragment>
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

const ScoutingPage = () => {
  const analytics = useAnalytics();
  const { user } = useAuth();
  const [scouting, setScouting] = useState<Scouting | null>(null);
  // Undefined until a row is clicked; null once the open one is closed
  const [chosenId, setChosenId] = useState<string | null>();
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

  // Start on the signed-in player's own picks
  const openId = chosenId === undefined ? user?.profile.sub ?? null : chosenId;

  return (
    <div className="sm:p-6">
      <h1 className="mb-6 text-2xl font-bold dark:text-gray-100">Scouting</h1>
      {error ? (
        <div className="p-4 text-red-600">{error}</div>
      ) : scouting ? (
        <Projections
          scouting={scouting}
          openId={openId}
          onToggle={(playerId) => setChosenId(playerId === openId ? null : playerId)}
        />
      ) : (
        <LoadingSpinner />
      )}
    </div>
  );
};

export default ScoutingPage;
