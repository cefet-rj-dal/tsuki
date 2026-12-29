import { create } from "zustand";
import CreateAxios from "../../utils/api";

const api = await CreateAxios.getAxiosInstance();

const useScoreStore = create((set ) => ({
    scores: [],
    victoryRanking: [],
    currentUserScore: null,
    loading: false,
    error: null,

    //buscando o ranking completo
    fetchRanking: async () => {
        set({ loading: true });
        try {
            const response = await api.get("/score");
            set({ scores: response.data });
        } catch (error) {
            set ({ error: error.response?.data?.message || error.message });
        } finally {
            set ({ loading: false});
        }
        
    },

    fetchVictoryRanking: async () => {
        set({ loading: true });
        try {
            const response = await api.get("/score/victories");
            set({ victoryRanking: response.data });
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },

    //buscando o score do user atual
    fetchUserScore: async () => {
        set({ loading: true });
        try {
            const response = await api.get(`/score/me`);
            set({ currentUserScore: response.data });
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },
}));

export default useScoreStore;
