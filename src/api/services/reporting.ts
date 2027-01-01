import { apiClient } from '../client';

export interface SeasonDeath {
  date: string;
  person_id: string;
  person_name: string;
  age: number | null;
  points: number;
  player_id: string;
  player_name: string;
  /** The player's score and rank once this death counted */
  total: number;
  rank: number;
  previous_rank: number;
}

export interface SeasonReport {
  year: number;
  standings: Array<{
    player_id: string;
    player_name: string;
    score: number;
    hits: number;
    rank: number;
  }>;
  /** Oldest first */
  deaths: SeasonDeath[];
  updated_at: string;
}

export interface PlayerHistory {
  player_id: string;
  player_name: string;
  points: number;
  hits: number;
  /** Wins and average leave out the season being played */
  wins: number;
  average: number | null;
  seasons: Array<{ year: number; score: number; rank: number }>;
}

/** Results from finished seasons for picks of one age */
export interface AgeBand {
  label: string;
  picks: number;
  deaths: number;
  points: number;
  /** Picks in the season being played */
  current_picks: number;
}

export interface History {
  years: number[];
  current_year: number;
  players: PlayerHistory[];
  ages: AgeBand[];
  unknown_age_picks: number;
}

/** A living pick's odds for the rest of the season. Null without a birth date. */
export interface ScoutedPick {
  person_id: string;
  name: string;
  age: number | null;
  chance: number | null;
  points: number | null;
  expected_points: number | null;
}

export interface ScoutedPlayer {
  player_id: string;
  player_name: string;
  score: number;
  /** Score so far plus the expected points from living picks */
  projected: number;
  hit_chance: number;
  average_age: number | null;
  /** Most valuable first */
  picks: ScoutedPick[];
}

export interface Scouting {
  year: number;
  /** Highest projection first */
  players: ScoutedPlayer[];
}

export const getSeasonReport = async (year: number) => {
  return apiClient.get<{ message: string; data: SeasonReport }>('/api/v1/deadpool/reporting/season', { year });
};

export const getHistory = async () => {
  return apiClient.get<{ message: string; data: History }>('/api/v1/deadpool/reporting/history');
};

export const getScouting = async () => {
  return apiClient.get<{ message: string; data: Scouting }>('/api/v1/deadpool/reporting/scouting');
};
