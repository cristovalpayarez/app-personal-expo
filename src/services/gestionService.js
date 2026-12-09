import { limpiarUrl, requestJson } from '../config/api';

export function crearGestionApi(baseUrl, token) {
  const base = limpiarUrl(baseUrl);
  return {
    estado: () => requestJson(`${base}/`),

    // Personas (/api/usuarios)
    listarUsuarios: () => requestJson(`${base}/api/usuarios`, { token }),
    listarUsuariosCompleto: () => requestJson(`${base}/api/usuarios/completo`, { token }),
    obtenerUsuario: id => requestJson(`${base}/api/usuarios/${id}`, { token }),
    crearUsuario: body => requestJson(`${base}/api/usuarios`, { method: 'POST', token, body }),
    actualizarUsuario: (id, body) => requestJson(`${base}/api/usuarios/${id}`, { method: 'PUT', token, body }),
    eliminarUsuario: id => requestJson(`${base}/api/usuarios/${id}`, { method: 'DELETE', token }),

    // Telefonos (/api/telefonos)
    listarTelefonos: () => requestJson(`${base}/api/telefonos`, { token }),
    listarTelefonosPorUsuario: usuarioId =>
      requestJson(`${base}/api/telefonos/usuario/${usuarioId}`, { token }),
    crearTelefono: body => requestJson(`${base}/api/telefonos`, { method: 'POST', token, body }),
    actualizarTelefono: (id, body) =>
      requestJson(`${base}/api/telefonos/${id}`, { method: 'PUT', token, body }),
    eliminarTelefono: id => requestJson(`${base}/api/telefonos/${id}`, { method: 'DELETE', token }),

    // Redes sociales (/api/redes-sociales)
    listarRedes: () => requestJson(`${base}/api/redes-sociales`, { token }),
    crearRed: body => requestJson(`${base}/api/redes-sociales`, { method: 'POST', token, body }),
    actualizarRed: (id, body) =>
      requestJson(`${base}/api/redes-sociales/${id}`, { method: 'PUT', token, body }),
    eliminarRed: id => requestJson(`${base}/api/redes-sociales/${id}`, { method: 'DELETE', token }),

    // Perfiles sociales (/api/perfiles-sociales)
    listarPerfiles: () => requestJson(`${base}/api/perfiles-sociales`, { token }),
    listarPerfilesPorUsuario: usuarioId =>
      requestJson(`${base}/api/perfiles-sociales/usuario/${usuarioId}`, { token }),
    crearPerfil: body => requestJson(`${base}/api/perfiles-sociales`, { method: 'POST', token, body }),
    actualizarPerfil: (redSocialId, usuarioId, urlPerfil) =>
      requestJson(`${base}/api/perfiles-sociales/${redSocialId}/${usuarioId}`, {
        method: 'PUT',
        token,
        body: { urlPerfil }
      }),
    eliminarPerfil: (redSocialId, usuarioId) =>
      requestJson(`${base}/api/perfiles-sociales/${redSocialId}/${usuarioId}`, {
        method: 'DELETE',
        token
      })
  };
}
