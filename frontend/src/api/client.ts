import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:3000/";

export const apiClient = axios.create({
    baseURL,
    withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem("authToken");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default apiClient;