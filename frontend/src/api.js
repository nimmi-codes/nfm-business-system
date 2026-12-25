const BASE = `${import.meta.env.VITE_API_URL}/api`;
const TOKEN_KEY = 'nfm_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error("Can't reach the server. Check your connection and try again."), {
      status: 0,
    });
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // An old or wrong token: sign out and ask to sign in again.
    if (res.status === 401 && token && !path.startsWith('/auth/')) {
      clearToken();
      window.location.assign('/login');
    }
    throw Object.assign(new Error(data.message || 'Something went wrong. Please try again.'), {
      status: res.status,
      errors: data.errors,
    });
  }
  return data;
}
