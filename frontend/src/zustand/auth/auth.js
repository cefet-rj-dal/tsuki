import { create } from 'zustand';
import CreateAxios from '../../utils/api';
import useUserStore from '../../zustand/user/user';
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { getGoogleSignInConfig } from "../../utils/firebase";
import { waitForApi, getAuthErrorMessage } from "../../utils/apiAvailability";

const api = CreateAxios.getAxiosInstance();
let sessionCheck = null;
let authRevision = 0;

const useAuthStore = create((set, get) => ({
    user: null,
    loading: false,
    error: null,
    token: null,
    authStatus: 'idle',
    prepareAuth: () => waitForApi(api).catch(() => {}),
    sessionError: null,

    setAuth: (user, token) => {
        authRevision++;
        set({ user, token, authStatus: token ? 'authenticated' : 'anonymous', sessionError: null });
        if (token) {
            localStorage.setItem('token', token);
        }
        if (user) {
            localStorage.setItem('user', JSON.stringify(user));
        }
    },

    login: async (email, password) => {
        authRevision++;
        set({ loading: true, error: null, authStatus: 'anonymous', sessionError: null });
        try {
            await waitForApi(api);
            const response = await api.post('/auth/login', { email: email.trim(), password }, { timeout: 20000 });
            const { token, user } = response.data;

            useUserStore.getState().setUser(user);
            set({ user, token, authStatus: 'authenticated', sessionError: null });

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));

            return response.data;
        } catch (error) {
            const errorMessage = getAuthErrorMessage(error, { passwordLogin: true });
            set({ error: errorMessage });
            return null;
        } finally {
            set({ loading: false });
        }
    },

    loginWithGoogle: async () => {
        authRevision++;
        set({ loading: true, error: null, authStatus: 'anonymous', sessionError: null });
        try {
            const { auth, googleProvider } = getGoogleSignInConfig();
            waitForApi(api).catch(() => {});
            const result = await signInWithPopup(auth, googleProvider);
            const credential = GoogleAuthProvider.credentialFromResult(result);
            const idToken = credential?.idToken;
            if (!idToken) {
                throw new Error("Nao foi possivel obter o token do Google.");
            }

            const photoUrl = result.user?.photoURL || null;
            await waitForApi(api);
            const response = await api.post('/auth/google', { idToken, photoUrl }, { timeout: 20000 });
            const { token, user: backendUser } = response.data;
            const user = {
                ...backendUser,
                imgName: backendUser?.imgName || photoUrl || "",
            };

            useUserStore.getState().setUser(user);
            set({ user, token, authStatus: 'authenticated', sessionError: null });

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));

            return response.data;
        } catch (error) {
            const errorMessage = getAuthErrorMessage(error);
            set({ error: errorMessage });
            set({ user: null, token: null, authStatus: 'anonymous' });
            useUserStore.getState().setUser({});
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            return null;
        } finally {
            set({ loading: false });
        }
    },

    logout: () => {
        authRevision++;
        set({ user: null, token: null, authStatus: 'anonymous', sessionError: null });
        useUserStore.getState().setUser({});
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    },

    checkAuth: () => {
        const token = localStorage.getItem('token');
        if (!token) {
            set({ user: null, token: null, authStatus: 'anonymous', sessionError: null });
            return Promise.resolve();
        }
        if (get().authStatus === 'authenticated' && get().token === token) return Promise.resolve();
        if (sessionCheck?.token === token && sessionCheck.revision === authRevision) return sessionCheck.promise;
        const revision = authRevision;
        const controller = new AbortController();
        const isCurrent = () => revision === authRevision && localStorage.getItem('token') === token;
        set({ authStatus: 'checking', sessionError: null });
        const promise = (async () => {
            let timer;
            try {
                // A sessao nao deve bloquear a navegacao durante o despertar da API.
                const deadline = new Promise((_, reject) => {
                    timer = setTimeout(() => {
                        const error = new Error('O servidor demorou para responder. Tente novamente em instantes.');
                        error.code = 'ECONNABORTED';
                        reject(error);
                        controller.abort();
                    }, 20000);
                });
                const response = await Promise.race([
                    api.get('/auth/me', { timeout: 20000, signal: controller.signal }), deadline,
                ]);
                if (!isCurrent()) return;
                const user = response.data;
                set({ user, token, error: null, sessionError: null, authStatus: 'authenticated' });
                useUserStore.getState().setUser(user);
                localStorage.setItem('user', JSON.stringify(user));
            } catch (error) {
                if (!isCurrent()) return;
                const invalidSession = error.response?.status === 401 || error.response?.status === 403;
                set({ user: null, token: null, sessionError: getAuthErrorMessage(error),
                    authStatus: invalidSession ? 'anonymous' : 'unavailable' });
                useUserStore.getState().setUser({});
                if (invalidSession) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                }
            } finally {
                clearTimeout(timer);
                if (sessionCheck?.promise === promise) sessionCheck = null;
            }
        })();
        sessionCheck = { token, revision, promise };
        return promise;
    },

    updateUser: async (userData) => {
        set({ loading: true });
        try {
            const response = await api.put(`/user/me`, userData);

            const updatedUser = response.data; // backend retorna o user atualizado

            set({ user: updatedUser }); // atualiza estado global
            useUserStore.getState().setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));

            return updatedUser;
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
            throw error;
        } finally {
            set({ loading: false });
        }
    },

    changePassword: async (currentPassword, newPassword) => {
        set({ loading: true });
        try {
            const response = await api.put(`/user/me/password`, {
                currentPassword,
                newPassword,
            });
            return response.data;
        } catch (error) {
            const errorMessage =
                error.response?.data?.message ||
                (typeof error.response?.data === "string" ? error.response.data : null) ||
                error.message;
            set({ error: errorMessage });
            throw new Error(errorMessage);
        } finally {
            set({ loading: false });
        }
    },

}));

export default useAuthStore;
