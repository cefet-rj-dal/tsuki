import { create } from 'zustand';
import CreateAxios from '../../utils/api';

const api = await CreateAxios.getAxiosInstance();

const useAdminStore = create((set) => ({
    dashboard: null,
    overview: null,
    aiPerformance: [],
    aiInsights: [],
    modeStats: [],
    recentMatches: [],
    simulationResult: null,
    simulationLoading: false,
    simulationError: null,
    loading: false,
    error: null,

    fetchDashboard: async (limit = 50) => {
        set({ loading: true, error: null });
        try {
            const response = await api.get(`/admin/dashboard?limit=${limit}`, { timeout: 20000 });
            const dashboard = response.data;
            set({
                dashboard,
                overview: dashboard?.overview ?? null,
                aiInsights: dashboard?.aiInsights ?? [],
                modeStats: dashboard?.modeStats ?? [],
                recentMatches: dashboard?.recentMatches ?? [],
            });
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },

    fetchOverview: async () => {
        set({ loading: true, error: null });
        try {
            const response = await api.get('/admin/overview');
            set({ overview: response.data });
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },

    fetchAiPerformance: async () => {
        set({ loading: true, error: null });
        try {
            const response = await api.get('/admin/ai-performance');
            set({ aiPerformance: response.data });
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },

    fetchRecentMatches: async (limit = 20) => {
        set({ loading: true, error: null });
        try {
            const response = await api.get(`/admin/recent-matches?limit=${limit}`);
            set({ recentMatches: response.data });
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },

    runAiVsAiSimulation: async (payload) => {
        set({ simulationLoading: true, simulationError: null, simulationResult: null });
        try {
            const response = await api.post('/simulations/ai-vs-ai', payload);
            set({ simulationResult: response.data });
            return response.data;
        } catch (error) {
            const message = error.response?.data?.message || error.message || 'Falha ao executar simulacao.';
            set({ simulationError: message });
            throw new Error(message);
        } finally {
            set({ simulationLoading: false });
        }
    },

    clearSimulationResult: () => set({ simulationResult: null, simulationError: null }),
}));

export default useAdminStore;
