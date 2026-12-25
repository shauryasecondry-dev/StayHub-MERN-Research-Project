const API = import.meta.env.VITE_API_URL || "";
export async function api(path, { token, ...options } = {}) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = { ...(isFormData ? {} : { "Content-Type": "application/json" }), ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const response = await fetch(`${API}/api${path}`, { ...options, headers });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (response.status === 401 && token) { // expired or invalid session
    localStorage.removeItem("stayhub-user");
    window.location.assign("/login");
  }
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data;
}
