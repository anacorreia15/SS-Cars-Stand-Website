/**
 * Serviço de API para comunicação com o backend
 * Configurável para usar backend vulnerável ou seguro
 */

import axios from 'axios';

// CONFIGURAÇÃO: Altere para usar backend vulnerável (porta 5002) ou seguro (porta 5001)
const USE_SECURE_BACKEND = true; // Altere para true para usar backend seguro

const API_BASE_URL = USE_SECURE_BACKEND
    ? 'http://localhost:5001/api'
    : 'http://localhost:5002/api';

// Criar instância do axios
const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor para adicionar token de autenticação
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// ========================================
// AUTENTICAÇÃO
// ========================================

export const login = async (username, password) => {
    const response = await api.post('/login', { username, password });
    return response.data;
};

export const logout = async () => {
    const response = await api.post('/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return response.data;
};

// ========================================
// VEÍCULOS
// ========================================

export const getVehicles = async (search = '') => {
    const response = await api.get('/vehicles', {
        params: { search },
    });
    return response.data;
};

export const getVehicle = async (id) => {
    const response = await api.get(`/vehicles/${id}`);
    return response.data;
};

export const createVehicle = async (vehicleData) => {
    const response = await api.post('/admin/vehicles', vehicleData);
    return response.data;
};

export const updateVehicle = async (id, vehicleData) => {
    const response = await api.put(`/admin/vehicles/${id}`, vehicleData);
    return response.data;
};

export const deleteVehicle = async (id) => {
    const response = await api.delete(`/admin/vehicles/${id}`);
    return response.data;
};

// ========================================
// COMENTÁRIOS
// ========================================

export const getComments = async (vehicleId) => {
    const response = await api.get(`/vehicles/${vehicleId}/comments`);
    return response.data;
};

export const addComment = async (vehicleId, commentData) => {
    const response = await api.post(`/vehicles/${vehicleId}/comments`, commentData);
    return response.data;
};

// ========================================
// UTILIZADORES
// ========================================

export const getProfile = async () => {
    const response = await api.get('/users/profile');
    return response.data;
};

export const getUsers = async () => {
    const response = await api.get('/users');
    return response.data;
};

export default api;
