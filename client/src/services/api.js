import axios from 'axios';
import { auth } from '../config/firebase';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor to attach Firebase ID Token to requests
api.interceptors.request.use(async (config) => {
  try {
    if (auth && auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // In demo mode or unauthenticated requests
      const demoToken = localStorage.getItem('demo_token') || 'dev-demo-token';
      config.headers.Authorization = `Bearer ${demoToken}`;
    }
  } catch (error) {
    console.error("Token attachment error:", error);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default api;
