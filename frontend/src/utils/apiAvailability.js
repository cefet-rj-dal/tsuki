const pendingChecks = new WeakMap();
const lastReady = new WeakMap();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Repete somente o GET de saude, nunca o POST de login/cadastro.
export function waitForApi(api, { timeoutMs = 180000, retryDelayMs = 2000, requestTimeoutMs = 10000 } = {}) {
    if (Date.now() - (lastReady.get(api) ?? -Infinity) < 15000) return Promise.resolve();
    if (pendingChecks.has(api)) return pendingChecks.get(api);
    const check = (async () => {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            try {
                const response = await api.get('/actuator/health', {
                    timeout: Math.max(1, Math.min(requestTimeoutMs, deadline - Date.now())),
                });
                if (response.data?.status === 'UP') { lastReady.set(api, Date.now()); return; }
            } catch {
                // A hospedagem pode responder 502/503 enquanto inicia a API.
            }
            const remaining = deadline - Date.now();
            if (remaining > 0) await delay(Math.min(retryDelayMs, remaining));
        }
        const error = new Error('O servidor ainda não respondeu. Aguarde um pouco e tente entrar novamente.');
        error.code = 'API_UNAVAILABLE';
        throw error;
    })();
    const pending = check.finally(() => pendingChecks.delete(api));
    pendingChecks.set(api, pending);
    return pending;
}

export function getAuthErrorMessage(error, { passwordLogin = false } = {}) {
    if (error.code === 'API_UNAVAILABLE') return error.message;
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        return 'O servidor demorou para responder. Tente entrar novamente.';
    }
    if (error.code === 'ERR_NETWORK') {
        return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
    }
    const status = error.response?.status;
    if (status >= 500) return 'O servidor está temporariamente indisponível. Tente novamente em instantes.';
    if (status === 400 && typeof error.response?.data === 'string' && error.response.data.includes('Use login com Google')) return error.response.data;
    if (passwordLogin && (status === 400 || status === 401)) return 'E-mail ou senha incorretos.';
    const data = error.response?.data;
    if (typeof data?.message === 'string') return data.message;
    if (typeof data === 'string' && !data.includes('<') && data.length < 300) return data;
    return error.message || 'Não foi possível concluir o login. Tente novamente.';
}
