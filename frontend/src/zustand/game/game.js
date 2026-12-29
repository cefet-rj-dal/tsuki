import { create } from "zustand";
import { decideAiMove, getMatchState, startMatch, syncMatchState as persistMatchState } from "../../game/api/matchApi";

export const useGameStore = create((set, get) => ({
    match: null,
    matchState: null,
    aiState: null,
    aiDecision: null,
    loading: false,
    error: null,

    createMatch: async ({ opponentId, opponentName, algorithmType, userId, balancedDeals } = {}) => {
        set({ loading: true, error: null });

        try {
            const match = await startMatch({ opponentId, opponentName, algorithmType, userId, balancedDeals });
            set({ match, loading: false });
            return match;
        } catch (error) {
            set({
                error: error.response?.data?.message || error.message || "Erro ao iniciar partida",
                loading: false,
            });
            return null;
        }
    },

    fetchMatchState: async (matchId) => {
        if (!matchId) {
            set({ matchState: null, aiState: null });
            return null;
        }

        set({ loading: true, error: null });

        try {
            const matchState = await getMatchState(matchId);
            set({ matchState, aiState: matchState, loading: false });
            return matchState;
        } catch (error) {
            set({
                error: error.response?.data?.message || error.message || "Erro ao carregar estado da partida",
                loading: false,
            });
            return null;
        }
    },

    fetchAiState: async (matchId) => get().fetchMatchState(matchId),

    syncMatchState: async (matchId, payload) => {
        if (!matchId || !payload) {
            return null;
        }

        set({ loading: true, error: null });

        try {
            const matchState = await persistMatchState(matchId, payload);
            set({ matchState, aiState: matchState, loading: false });
            return matchState;
        } catch (error) {
            set({
                error: error.response?.data?.message || error.message || "Erro ao salvar estado da partida",
                loading: false,
            });
            return null;
        }
    },

    requestAiDecision: async (payload) => {
        if (!payload) {
            set({ aiDecision: null });
            return null;
        }

        set({ loading: true, error: null });

        try {
            const aiDecision = await decideAiMove(payload);
            set({ aiDecision, loading: false });
            return aiDecision;
        } catch (error) {
            set({
                error: error.response?.data?.message || error.message || "Erro ao solicitar decisão da IA",
                loading: false,
            });
            return null;
        }
    },

    resetGame: () => set({ match: null, matchState: null, aiState: null, aiDecision: null, loading: false, error: null }),
    clearAiDecision: () => set({ aiDecision: null }),
    currentMatchId: () => get().match?.matchId ?? null,
}));
