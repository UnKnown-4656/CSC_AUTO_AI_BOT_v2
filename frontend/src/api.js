import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
});

// Request Interceptor: Attach Token (Goal 6)
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

// Response Interceptor: Global Error Handling (Goal 1 & 6)
api.interceptors.response.use(
    (response) => {
        // Return only the inner data if it follows the standard format
        if (response.data && Object.prototype.hasOwnProperty.call(response.data, 'success')) {
            return response.data;
        }
        return response;
    },
    (error) => {
        if (error.response) {
            // Auto-logout on 401 (Goal 6)
            if (error.response.status === 401) {
                localStorage.removeItem('token');
                window.location.href = '/login';
            }
            
            // Return structured error
            const backendError = error.response.data;
            return Promise.reject({
                message: backendError.message || "An unexpected error occurred",
                error: backendError.error || error.message,
                status: error.response.status
            });
        }
        return Promise.reject({
            message: "Cannot connect to server. Please ensure the backend is running.",
            error: error.message
        });
    }
);

export default api;
