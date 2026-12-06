// Hardcoded on purpose — no env vars.
export const BACKEND_BASE_URL = "http://localhost:8000";
export const ADMIN_API_KEY = "raylab-admin-test-key";

// The API key decides the client, but chat/voice have always been sent this
// value, so it is kept for them.
export const CLIENT_ID = "raylab";

// Auth + users (needs USER_AUTH_ENABLED=true on the backend).
export const AUTH_LOGIN_ENDPOINT = `${BACKEND_BASE_URL}/api/auth/login`;
export const USERS_ENDPOINT = `${BACKEND_BASE_URL}/api/users`;

export const CHAT_ENDPOINT = `${BACKEND_BASE_URL}/api/whatsapp/chat`;

export const VOICE_ENDPOINT = `${BACKEND_BASE_URL}/api/whatsapp/voice`;
export const ASR_HEALTH_ENDPOINT = `${BACKEND_BASE_URL}/api/asr/health`;

// Chat history: list / open / rename / delete.
export const CHATS_ENDPOINT = `${BACKEND_BASE_URL}/api/chats`;

// Analytics: dashboard + one user's full history.
export const ANALYTICS_DASHBOARD_ENDPOINT = `${BACKEND_BASE_URL}/api/analytics/dashboard`;
export const ANALYTICS_USER_HISTORY_ENDPOINT = `${BACKEND_BASE_URL}/api/analytics/user-history`;

// ASSUMPTION: you never gave me the exact "update" path, so this mirrors the
// chat endpoint's shape. Change this if your real update endpoint differs.
export const UPDATE_ENDPOINT = `${BACKEND_BASE_URL}/api/sync`;