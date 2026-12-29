import { create } from "zustand";
import useAuthStore from "../auth/auth";
import CreateAxios from "../../utils/api";

import { waitForApi, getAuthErrorMessage } from "../../utils/apiAvailability";

const api = CreateAxios.getAxiosInstance();

const useUserStore = create((set) => ({
    users: [],
    user: {},
    setUser: (userData) => set({ user: userData }),
    loading: false,
    error: null,

    // Buscar usuario autenticado
    fetchUserById: async () => {
        set({ loading: true });
        try {
            const response = await api.get(`/user/me`);
            set({ user: response.data });
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },

    // Criar usuario
    createUser: async (formData) => {
        set({ loading: true, error: null });
        try {
            await waitForApi(api);
            const response = await api.post("/auth/register", formData, {
                timeout: 30000,
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            const { token, user } = response.data;
            set((state) => ({
                users: [...state.users, user],
                user,
            }));

            const authStore = useAuthStore.getState();
            authStore.setAuth(user, token);
            return response.data;
        } catch (error) {
            const message = getAuthErrorMessage(error);
            set({ error: message });
            throw new Error(message);
        } finally {
            set({ loading: false });
        }
    },

    // Atualizar usuario autenticado
    updateUser: async (user) => {
        set({ loading: true });
        try {
            const response = await api.put(`/user/me`, user);
            const updatedUser = response.data;
            set((state) => ({
                users: state.users.map((u) => (u.userName === updatedUser.userName ? updatedUser : u)),
                user: updatedUser
            }));

            const authStore = useAuthStore.getState();
            authStore.setAuth(updatedUser, authStore.token);
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },

    updateUserImage: async (file) => {
        set({ loading: true, error: null });
        const { token } = useAuthStore.getState();

        try {
            const formData = new FormData();
            formData.append("image", file);

            const response = await api.put(
                `/user/me/image`,
                formData,
                { timeout: 30000 }
            );

            const updatedUser = response.data;

            const authStore = useAuthStore.getState();
            if (authStore.token === token) {
                set({ user: updatedUser });
                authStore.setAuth(updatedUser, token);
            }

            return updatedUser;

        } catch (error) {
            const message = getAuthErrorMessage(error);
            set({ error: message });
            throw new Error(message);
        } finally {
            set({ loading: false });
        }
    },

    // Deletar usuario autenticado
    deleteUser: async () => {
        set({ loading: true });
        try {
            await api.delete(`/user/me`);
            set((state) => ({
                users: state.users,
                user: {}
            }));
        } catch (error) {
            set({ error: error.response?.data?.message || error.message });
        } finally {
            set({ loading: false });
        }
    },
}));

export default useUserStore;
