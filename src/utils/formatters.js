// Utilidades de validacion, formateo y generacion inteligente de URLs para redes sociales.
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function esCorreoValido(valor) {
  return REGEX_CORREO.test(String(valor || '').trim());
}

// Reglas identicas al backend srv-autenticacion (src/utils/reglas.js)
export function evaluarPassword(valor) {
  const texto = String(valor || '');
  const reglas = [
    { id: 'largo', texto: 'Mínimo 8 caracteres', ok: texto.length >= 8 },
    { id: 'mayus', texto: 'Al menos una mayúscula (A-Z)', ok: /[A-Z]/.test(texto) },
    { id: 'minus', texto: 'Al menos una minúscula (a-z)', ok: /[a-z]/.test(texto) },
    { id: 'num', texto: 'Al menos un número (0-9)', ok: /\d/.test(texto) }
  ];
  const cumplidas = reglas.filter(r => r.ok).length;
  return { reglas, cumplidas, esValida: cumplidas === reglas.length };
}

// Convierte el nombre de una red social en su URL base por defecto: "TikTok" -> "https://tiktok.com"
export function generarUrlRedSocial(nombre) {
  const limpio = String(nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  if (!limpio) return 'https://';
  // Mantiene la URL dentro del limite de 45 caracteres del backend
  const dominio = limpio.slice(0, 32);
  return `https://${dominio}.com`;
}

// Si el usuario escribe solo el alias ("laura.gomez" o "@laura"), antepone la URL base de la red
export function armarUrlPerfil(urlBase, entrada) {
  const texto = String(entrada || '').trim();
  if (!texto) return '';
  if (/^https?:\/\//i.test(texto)) return texto;
  const baseLimpia = String(urlBase || 'https://').replace(/\/+$/, '');
  const usuarioLimpio = texto.replace(/^[@/]+/, '');
  return `${baseLimpia}/${usuarioLimpio}`;
}

export function inicialesDeNombre(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'GP';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}
