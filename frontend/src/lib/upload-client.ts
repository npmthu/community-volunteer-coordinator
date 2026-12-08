import axios from 'axios';

// This client is reserved for multipart upload requests; application data uses GraphQL.
export const uploadClient = axios.create({ baseURL: import.meta.env.VITE_UPLOAD_URL });
