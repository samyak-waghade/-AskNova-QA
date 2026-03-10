import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 120000, // 2 min timeout for model inference
});

// ─── Document APIs ────────────────────────────────────────────────────────────

export const uploadDocument = (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
            if (onProgress && e.total) {
                onProgress(Math.round((e.loaded / e.total) * 100));
            }
        },
    });
};

export const getDocuments = () => api.get('/documents');
export const clearDocuments = () => api.delete('/documents');

// ─── QA APIs ─────────────────────────────────────────────────────────────────

export const askQuestion = (question, sessionId = null, topK = 5) =>
    api.post('/ask', { question, session_id: sessionId, top_k: topK });

export const askMultipleQuestions = (questions, sessionId = null, topK = 5) =>
    api.post('/ask/multi', { questions, session_id: sessionId, top_k: topK });

// ─── History APIs ─────────────────────────────────────────────────────────────

export const getHistory = () => api.get('/history');
export const getSession = (sessionId) => api.get(`/history/${sessionId}`);
export const deleteSession = (sessionId) => api.delete(`/history/${sessionId}`);

// ─── Analytics APIs ───────────────────────────────────────────────────────────

export const getAnalytics = () => api.get('/analytics');

// ─── Evaluation APIs ──────────────────────────────────────────────────────────

export const runEvaluation = (numExamples = 100) =>
    api.post(`/evaluate?num_examples=${numExamples}`, {}, { timeout: 600000 });

// ─── Health ───────────────────────────────────────────────────────────────────

export const checkHealth = () => api.get('/health');

export default api;
