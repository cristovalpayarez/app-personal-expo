import { limpiarUrl, requestJson } from '../config/api';

export function crearAuthApi(baseUrl) {
  const base = limpiarUrl(baseUrl);
  return {
    estado: () => requestJson(`${base}/`),
    registro: payload => requestJson(`${base}/api/auth/registro`, { method: 'POST', body: payload }),
    verificar: payload => requestJson(`${base}/api/auth/verificar`, { method: 'POST', body: payload }),
    reenviarVerificacion: payload =>
      requestJson(`${base}/api/auth/reenviar-verificacion`, { method: 'POST', body: payload }),
    login: payload => requestJson(`${base}/api/auth/login`, { method: 'POST', body: payload }),
    perfil: token => requestJson(`${base}/api/auth/perfil`, { token }),
    canjearOAuth: codigo => requestJson(`${base}/api/auth/oauth/token`, { method: 'POST', body: { codigo } }),
    resultadoOAuth: codigo =>
      requestJson(`${base}/api/auth/oauth/resultado?codigo=${encodeURIComponent(codigo)}`),
    urlOAuth: proveedor => `${base}/api/auth/${proveedor}`
  };
}
