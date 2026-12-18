import axios from 'axios';
import { getStoredAuthToken, store } from '@/app/store';

const graphqlUrl = import.meta.env.VITE_GRAPHQL_URL ?? 'http://localhost:3000/graphql';
const uploadUrl = import.meta.env.VITE_UPLOAD_URL ?? new URL('/upload', graphqlUrl).toString();

export const uploadClient = axios.create({ baseURL: uploadUrl });

uploadClient.interceptors.request.use((config) => {
  const token = store.getState().auth.token ?? getStoredAuthToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
