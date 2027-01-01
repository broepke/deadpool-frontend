import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Navigate } from 'react-router-dom';
import { adminApi } from '../../api/services/admin';
import type { DeathsOverview, LivingPick, RecordedDeath } from '../../api/services/admin';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { formatDateUTC } from '../../utils/dateUtils';
import { useAdmin } from './useAdmin';

const CARD = 'rounded-lg bg-white p-6 shadow dark:bg-gray-800';
const FIELD =
  'mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 sm:text-sm';
const LABEL = 'block text-sm font-medium text-gray-700 dark:text-gray-300';

const getErrorMessage = (err: unknown) => {
  const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
  return typeof detail === 'string' ? detail : 'Something went wrong. Please try again.';
};

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

const getAge = (birthDate: string, onDate: string) => {
  const years = Number(onDate.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return onDate.slice(5) < birthDate.slice(5) ? years - 1 : years;
};

interface RecordDeathFormProps {
  living: LivingPick[];
  onRecord: (person: LivingPick, deathDate: string, birthDate: string) => Promise<boolean>;
}

const RecordDeathForm = ({ living, onRecord }: RecordDeathFormProps) => {
  const [personId, setPersonId] = useState('');
  const [deathDate, setDeathDate] = useState('');
  const [enteredBirthDate, setEnteredBirthDate] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const person = living.find((p) => p.person_id === personId);
  const birthDate = person?.birth_date ?? enteredBirthDate;
  const isReady = Boolean(person && deathDate && birthDate && birthDate <= deathDate && deathDate <= today());
  const age = isReady ? getAge(birthDate, deathDate) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!person || !isReady) return;
    setIsSaving(true);
    const isSaved = await onRecord(person, deathDate, birthDate);
    setIsSaving(false);
    if (isSaved) {
      setPersonId('');
      setDeathDate('');
      setEnteredBirthDate('');
    }
  };

  const renderOptions = (people: LivingPick[]) =>
    people.map((p) => (
      <option key={p.person_id} value={p.person_id}>
        {p.name} ({p.player_name})
      </option>
    ));

  return (
    <form onSubmit={handleSubmit} className={CARD}>
      <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Record a death</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        Most deaths are found automatically once a day. Use this when one is missed or can't be tracked.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className={LABEL}>
          Person
          <select
            value={personId}
            onChange={(e) => {
              setPersonId(e.target.value);
              setEnteredBirthDate('');
            }}
            className={FIELD}
          >
            <option value="">Select a person</option>
            <optgroup label="Not tracked automatically">{renderOptions(living.filter((p) => !p.is_tracked))}</optgroup>
            <optgroup label="Everyone else">{renderOptions(living.filter((p) => p.is_tracked))}</optgroup>
          </select>
        </label>
        <label className={LABEL}>
          Date of death
          <input
            type="date"
            value={deathDate}
            max={today()}
            onChange={(e) => setDeathDate(e.target.value)}
            className={FIELD}
          />
        </label>
        {person && (
          <label className={LABEL}>
            Date of birth
            <input
              type="date"
              value={birthDate}
              max={deathDate || today()}
              disabled={Boolean(person.birth_date)}
              onChange={(e) => setEnteredBirthDate(e.target.value)}
              className={`${FIELD} disabled:opacity-60`}
            />
          </label>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={!isReady || isSaving} className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50">
          {isSaving ? 'Recording...' : 'Record death'}
        </button>
        {person && isReady && (
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {person.name} died at {age}. {person.player_name} gets{' '}
            <strong>{150 - age} points</strong> for {deathDate.slice(0, 4)}.
          </p>
        )}
      </div>
    </form>
  );
};

const AdminPage = () => {
  const { isAdmin, idToken } = useAdmin();
  const [overview, setOverview] = useState<DeathsOverview | null>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      setOverview(await adminApi.getDeaths(idToken));
    } catch (err) {
      setMessage({ text: getErrorMessage(err), isError: true });
    }
  }, [idToken]);

  useEffect(() => {
    if (isAdmin) loadOverview();
  }, [isAdmin, loadOverview]);

  const handleRecord = async (person: LivingPick, deathDate: string, birthDate: string) => {
    try {
      const { name, points } = await adminApi.recordDeath(idToken, person.person_id, deathDate, birthDate);
      setMessage({ text: `Recorded ${name}. ${person.player_name} gets ${points} points.`, isError: false });
      await loadOverview();
      return true;
    } catch (err) {
      setMessage({ text: getErrorMessage(err), isError: true });
      return false;
    }
  };

  const handleUndo = async (death: RecordedDeath) => {
    if (!window.confirm(`Undo the death of ${death.name}? Any points for it will be removed.`)) return;
    try {
      await adminApi.undoDeath(idToken, death.person_id);
      setMessage({ text: `${death.name} is marked as alive again.`, isError: false });
      await loadOverview();
    } catch (err) {
      setMessage({ text: getErrorMessage(err), isError: true });
    }
  };

  if (isAdmin === false) return <Navigate to="/draft" replace />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Admin</h1>

      {message && (
        <p
          role="status"
          className={`rounded-md p-4 text-sm ${
            message.isError
              ? 'bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-300'
              : 'bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300'
          }`}
        >
          {message.text}
        </p>
      )}

      {overview ? (
        <>
          <RecordDeathForm living={overview.living} onRecord={handleRecord} />

          <div className={CARD}>
            <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Recorded by hand</h2>
            {overview.recorded.length === 0 ? (
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Deaths you record appear here, where you can undo them.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-gray-200 dark:divide-gray-700">
                {overview.recorded.map((d) => (
                  <li key={d.person_id} className="flex items-center justify-between py-2 text-sm text-gray-900 dark:text-gray-100">
                    <span>
                      {d.name}, {formatDateUTC(d.death_date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUndo(d)}
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Undo
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : (
        !message && <LoadingSpinner />
      )}
    </div>
  );
};

export default AdminPage;
