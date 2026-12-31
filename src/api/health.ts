const API_URL = import.meta.env.VITE_API_URL;

/** Returns true when the API proxy answers its health check. */
export async function isApiAvailable(signal?: AbortSignal): Promise<boolean> {
  if (!API_URL) return false;
  try {
    const response = await fetch(`${API_URL}/health`, { signal });
    return response.ok;
  } catch {
    return false;
  }
}
