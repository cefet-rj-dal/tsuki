import { create } from "zustand";
import CreateAxios from "../../utils/api";

const api = await CreateAxios.getAxiosInstance();

export const useMatchStore = create((set) => ({
    matches: [],
    loading: false,
    error: null,
    filter: "all", // 'all', 'won', 'lost', 'drawn'

    fetchMatches: async (result = "all") => {
        set({ loading: true, error: null });

        // padroniza filtro para backend
        const validResults = ["all", "won", "lost", "drawn"];
        const endpointResult = validResults.includes(result) ? result : "all";

        try {
            // sempre adiciona o resultado na URL
            const url = `/match/me/${endpointResult}`;
            const { data } = await api.get(url);
            set({ matches: data, loading: false, filter: endpointResult });
        } catch (err) {
            set({
                error: err.response?.data?.message || err.message || "Erro ao buscar partidas",
                loading: false,
            });
        }
    },

    setFilter: (newFilter) => set({ filter: newFilter }),
}));
