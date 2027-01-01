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

export interface DemographicsResponse {
  message: string;
  data: Array<{
    range: string;
    pick_count: number;
    death_count: number;
    success_rate: number;
    average_score: number;
  }>;
  metadata: {
    total_picks: number;
    total_deaths: number;
    overall_success_rate: number;
    most_popular_range: string;
    most_successful_range: string;
    year: number;
    updated_at: string;
  };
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

export const getDemographics = async (year?: number) => {
  return apiClient.get<DemographicsResponse>('/api/v1/deadpool/reporting/trends/demographics', {
    year: year ? Number(year) : undefined
  });
};

export const getPlayerAnalytics = async (playerId?: string, year?: number) => {
  return apiClient.get<PlayerAnalyticsResponse>('/api/v1/deadpool/reporting/player-analytics', {
    player_id: playerId,
    year: year ? Number(year) : undefined
  });
};