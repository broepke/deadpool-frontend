/** The first season with data. */
const FIRST_SEASON = 2023;

/**
 * The season currently being played. Seasons flip at midnight Eastern for
 * everyone, matching the API (deadpool-api/src/utils/season.py).
 */
export const getCurrentSeason = (): number =>
  Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric'
    }).format(new Date())
  );

/** Every season that can be selected, newest first. */
export const getAvailableSeasons = (): number[] =>
  Array.from(
    { length: getCurrentSeason() - FIRST_SEASON + 1 },
    (_, i) => getCurrentSeason() - i
  );
