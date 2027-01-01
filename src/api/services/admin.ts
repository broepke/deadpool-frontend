import { apiClient } from '../client';
import type { ApiResponse, DraftRequest } from '../types';

const BASE_PATH = '/api/v1/deadpool/admin';

export interface LivingPick {
  person_id: string;
  name: string;
  birth_date: string | null;
  /** False when deaths can't be detected automatically */
  is_tracked: boolean;
  player_name: string;
}

export interface RecordedDeath {
  person_id: string;
  name: string;
  death_date: string;
}

export interface DeathsOverview {
  living: LivingPick[];
  recorded: RecordedDeath[];
}

// API Gateway checks the signed-in user's token on every one of these. Its
// Cognito authorizer takes the bare token.
const authorize = (idToken: string) => ({ Authorization: idToken });

export const adminApi = {
  isAdmin: async (idToken: string): Promise<boolean> => {
    const response = await apiClient.get<ApiResponse<{ is_admin: boolean }>>(
      `${BASE_PATH}/me`, undefined, authorize(idToken)
    );
    return response.data.is_admin;
  },

  draftForPlayer: (idToken: string, data: DraftRequest) =>
    apiClient.post<ApiResponse<unknown>>(`${BASE_PATH}/draft`, data, authorize(idToken)),

  getDeaths: async (idToken: string): Promise<DeathsOverview> => {
    const response = await apiClient.get<ApiResponse<DeathsOverview>>(
      `${BASE_PATH}/deaths`, undefined, authorize(idToken)
    );
    return response.data;
  },

  recordDeath: async (idToken: string, personId: string, deathDate: string, birthDate?: string) => {
    const response = await apiClient.post<ApiResponse<{ name: string; age: number; points: number }>>(
      `${BASE_PATH}/people/${encodeURIComponent(personId)}/death`,
      { death_date: deathDate, birth_date: birthDate },
      authorize(idToken)
    );
    return response.data;
  },

  undoDeath: (idToken: string, personId: string) =>
    apiClient.delete<ApiResponse<{ name: string }>>(
      `${BASE_PATH}/people/${encodeURIComponent(personId)}/death`, authorize(idToken)
    )
};
