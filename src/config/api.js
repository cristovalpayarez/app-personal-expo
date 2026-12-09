// Configuracion centralizada de endpoints y cliente HTTP resistente a arranque en frio de Render.
export const DEFAULT_URLS = {
  auth: process.env.EXPO_PUBLIC_AUTH_URL || 'https://srv-autenticacion-bd1s.onrender.com',
  gestion: process.env.EXPO_PUBLIC_GESTION_URL || 'https://taller-final-node-srnb.onrender.com',
  reportes: process.env.EXPO_PUBLIC_REPORTES_URL || 'https://srv-reportes-31zx.onrender.com'
};

export function limpiarUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

let manejadorNoAutorizado = null;
export function registrarManejadorSesionExpirada(fn) {
  manejadorNoAutorizado = fn;
}

export async function requestJson(url, { method = 'GET', token = '', body = undefined, timeoutMs = 60000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const inicio = Date.now();
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
    const duracionMs = Date.now() - inicio;
    const texto = await res.text();

    let data = {};
    try {
      data = texto ? JSON.parse(texto) : {};
    } catch {
      data = {};
    }

    if (!res.ok) {
      if (res.status === 401 && token && manejadorNoAutorizado) {
        manejadorNoAutorizado();
      }
      const detalles = Array.isArray(data?.detalles) && data.detalles.length
        ? ' · ' + data.detalles.map(d => `${d.campo || 'dato'}: ${d.mensaje || d}`).join(', ')
        : '';
      const err = new Error(`${data?.error || `Error HTTP ${res.status}`}${detalles}`);
      err.status = res.status;
      err.data = data;
      err.endpoint = `${method} ${url}`;
      err.duracionMs = duracionMs;
      throw err;
    }

    return { status: res.status, data, duracionMs, endpoint: `${method} ${url}` };
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('El servidor tardó demasiado en responder. Intenta de nuevo en unos segundos.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
