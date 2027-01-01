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

export interface PlayerAnalyticsResponse {
  message: string;
  data: Array<{
    player_id: string;
    player_name: string;
    preferred_age_ranges: string[];
    pick_timing_pattern: string;
    success_rate: number;
    score_progression: Array<{
      score: number;
      date: string | null;
      person_name?: string;
    }>;
    points: {
      current: number;
      total_potential: number;
      remaining: number;
    };
  }>;
  metadata: {
    year: number;
    total_players: number;
    total_picks: number;
    total_deaths: number;
    overall_success_rate: number;
    updated_at: string;
  };
}

export const getSeasonReport = async (year: number) => {
  return apiClient.get<{ message: string; data: SeasonReport }>('/api/v1/deadpool/reporting/season', { year });
};

export const getHistory = async () => {
  return apiClient.get<{ message: string; data: History }>('/api/v1/deadpool/reporting/history');
};

export const getPlayerAnalytics = async (playerId?: string, year?: number) => {
  return apiClient.get<PlayerAnalyticsResponse>('/api/v1/deadpool/reporting/player-analytics', {
    player_id: playerId,
    year: year ? Number(year) : undefined
  });
};