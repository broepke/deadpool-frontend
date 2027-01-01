import { authorize } from '../auth';
import { apiClient } from '../client';
import {
  ApiResponse,
  Player,
  PlayerUpdate,
  PickDetail,
  PhoneVerificationRequest,
  PhoneVerificationResponse,
  PhoneCodeVerificationRequest,
  PhoneCodeVerificationResponse
} from '../types';

const BASE_PATH = '/api/v1/deadpool/players';

export const playersApi = {
  // Get all players for a given year
  getAll: async (year?: number): Promise<ApiResponse<Player[]>> => {
    return apiClient.get<ApiResponse<Player[]>>(BASE_PATH, { year });
  },

  // Get the signed-in player, including their phone number
  getById: async (idToken: string | undefined, playerId: string, year?: number): Promise<ApiResponse<Player>> => {
    return apiClient.get<ApiResponse<Player>>(`${BASE_PATH}/${playerId}`, { year }, authorize(idToken));
  },

  // Update player profile
  update: async (idToken: string | undefined, playerId: string, data: PlayerUpdate): Promise<ApiResponse<void>> => {
    return apiClient.put<ApiResponse<void>>(`${BASE_PATH}/${playerId}/profile`, data, undefined, authorize(idToken));
  },

  // Get player's picks with their details
  getPlayerPicks: async (playerId: string, year?: number): Promise<ApiResponse<PickDetail[]>> => {
    return apiClient.get<ApiResponse<PickDetail[]>>(`/api/v1/deadpool/player-picks/${playerId}`, { year });
  },

  // Request phone verification code
  requestPhoneVerification: async (idToken: string | undefined, playerId: string, data: PhoneVerificationRequest): Promise<ApiResponse<PhoneVerificationResponse>> => {
    return apiClient.post<ApiResponse<PhoneVerificationResponse>>(
      `${BASE_PATH}/${playerId}/phone/request-verification`,
      data,
      authorize(idToken)
    );
  },

  // Verify phone number with code
  verifyPhoneCode: async (idToken: string | undefined, playerId: string, data: PhoneCodeVerificationRequest): Promise<ApiResponse<PhoneCodeVerificationResponse>> => {
    return apiClient.post<ApiResponse<PhoneCodeVerificationResponse>>(
      `${BASE_PATH}/${playerId}/phone/verify`,
      data,
      authorize(idToken)
    );
  },

  // End of phone verification methods
};