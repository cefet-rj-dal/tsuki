import axios from "axios";

class CreateAxios {
    static instance = null;

    static getAxiosInstance() {
        if (!this.instance) {
            this.instance = axios.create({
                baseURL: process.env.REACT_APP_API_URL || "http://localhost:8080",
            });

            // Interceptor para inserir o token automaticamente
            this.instance.interceptors.request.use(
                (config) => {
                    const token = localStorage.getItem("token");
                    if (token) {
                        config.headers.Authorization = `Bearer ${token}`;
                    }
                    return config;
                },
                (error) => Promise.reject(error)
            );
        }
        return this.instance;
    }
}

export default CreateAxios;
