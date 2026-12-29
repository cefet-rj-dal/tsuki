import CreateAxios from "../../utils/api";

const api = await CreateAxios.getAxiosInstance();

export async function startMatch({ opponentId, opponentName, algorithmType, userId, balancedDeals } = {}) {
    const params = new URLSearchParams();

    if (opponentId != null) {
        params.set("opponentId", String(opponentId));
    }

    if (algorithmType) {
        params.set("algorithmType", algorithmType);
    }

    if (opponentName) {
        params.set("opponentName", opponentName);
    }

    if (userId) {
        params.set("userId", userId);
    }

    // Always send the choice: omission enables the server's legacy fixed deal.
    params.set("balancedDeals", String(balancedDeals === true));

    const query = params.toString();
    const { data } = await api.post(`/match/start${query ? `?${query}` : ""}`);
    return data;
}

export async function getAiState(matchId) {
    const { data } = await api.get(`/match/${matchId}/ai-state`);
    return data;
}

export async function getMatchState(matchId) {
    const { data } = await api.get(`/match/${matchId}/state`);
    return data;
}

export async function syncMatchState(matchId, payload) {
    const { data } = await api.post(`/match/${matchId}/state`, payload);
    return data;
}

export async function decideAiMove(payload) {
    const { data } = await api.post("/ai/decide", payload, { timeout: 10000 });
    return data;
}

export async function finishMatch(matchId) {
    const { data } = await api.post(`/match/${matchId}/finish`);
    return data;
}
