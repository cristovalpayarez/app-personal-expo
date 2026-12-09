import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Boton,
  Campo,
  Card,
  COLORES,
  EstadoVacio,
  ModalConfirmacion,
  SelectorPills
} from '../components/Ui';
import { crearGestionApi } from '../services/gestionService';
import { armarUrlPerfil, generarUrlRedSocial } from '../utils/formatters';

export default function RedesScreen({ urls, token, onNotificar, onCatalogoActualizado }) {
  const [vista, setVista] = useState('perfiles');
  const [cargando, setCargando] = useState(false);

  const [personas, setPersonas] = useState([]);
  const [redes, setRedes] = useState([]);
  const [perfiles, setPerfiles] = useState([]);

  // Formulario perfil social de una persona (principal)
  const [usuarioSel, setUsuarioSel] = useState(null);
  const [redSel, setRedSel] = useState(null);
  const [entradaPerfil, setEntradaPerfil] = useState('');
  const [editandoPerfil, setEditandoPerfil] = useState(false);

  // Formulario catalogo de plataformas (secundario)
  const [editRedId, setEditRedId] = useState(null);
  const [nombreRed, setNombreRed] = useState('');
  const [urlRedPersonalizada, setUrlRedPersonalizada] = useState('');
  const [editarUrlRed, setEditarUrlRed] = useState(false);

  // Dialogo de confirmacion propio (sin alert de navegador)
  const [confirmacion, setConfirmacion] = useState(null);

  const api = crearGestionApi(urls.gestion, token);

  async function cargarTodo({ silencioso = false } = {}) {
    if (!silencioso) setCargando(true);
    try {
      const [resUsuarios, resRedes, resPerfiles] = await Promise.all([
        api.listarUsuarios(),
        api.listarRedes(),
        api.listarPerfiles()
      ]);
      const listaPersonas = Array.isArray(resUsuarios.data) ? resUsuarios.data : [];
      const listaRedes = Array.isArray(resRedes.data) ? resRedes.data : [];
      const listaPerfiles = Array.isArray(resPerfiles.data) ? resPerfiles.data : [];

      setPersonas(listaPersonas);
      setRedes(listaRedes);
      setPerfiles(listaPerfiles);
      if (onCatalogoActualizado) onCatalogoActualizado(listaRedes);

      if (listaPersonas.length > 0 && !usuarioSel) setUsuarioSel(listaPersonas[0].id);
      if (listaRedes.length > 0 && !redSel) setRedSel(listaRedes[0].id);
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      if (!silencioso) setCargando(false);
    }
  }

  useEffect(() => {
    cargarTodo();
  }, []);

  const personaObj = personas.find(p => p.id === usuarioSel) || personas[0] || null;
  const redObj = redes.find(r => r.id === redSel) || redes[0] || null;
  const urlPerfilFinal = armarUrlPerfil(redObj?.url || 'https://', entradaPerfil);

  async function guardarPerfilPersona() {
    if (!personaObj || !redObj) {
      return onNotificar('Selecciona una persona y una plataforma.', 'error');
    }
    if (!entradaPerfil.trim()) {
      return onNotificar('Escribe el usuario o enlace del perfil.', 'error');
    }
    if (urlPerfilFinal.length > 45) {
      return onNotificar('El enlace supera los 45 caracteres permitidos por el servidor.', 'error');
    }

    setCargando(true);
    try {
      if (editandoPerfil) {
        await api.actualizarPerfil(redObj.id, personaObj.id, urlPerfilFinal);
        onNotificar('Red social de la persona actualizada.', 'ok');
      } else {
        await api.crearPerfil({
          redSocialId: redObj.id,
          usuarioId: personaObj.id,
          urlPerfil: urlPerfilFinal
        });
        onNotificar(`Red ${redObj.nombre} agregada a ${personaObj.nombreCompleto}.`, 'ok');
      }
      setEditandoPerfil(false);
      setEntradaPerfil('');
      await cargarTodo({ silencioso: true });
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  function solicitarEliminarPerfil(pf) {
    const redNombre = pf.redSocial?.nombre || `Red #${pf.redSocialId}`;
    const personaNombre = pf.usuario || `Persona #${pf.usuarioId}`;
    setConfirmacion({
      titulo: 'Quitar red social',
      mensaje: `¿Desvincular ${redNombre} de ${personaNombre}?`,
      textoConfirmar: 'Quitar',
      onConfirmar: async () => {
        setCargando(true);
        try {
          await api.eliminarPerfil(pf.redSocialId, pf.usuarioId);
          setConfirmacion(null);
          onNotificar('Red social desvinculada.', 'ok');
          await cargarTodo({ silencioso: true });
        } catch (err) {
          setConfirmacion(null);
          onNotificar(err.message, 'error');
        } finally {
          setCargando(false);
        }
      }
    });
  }

  const urlCatalogoFinal = editarUrlRed
    ? urlRedPersonalizada.trim()
    : generarUrlRedSocial(nombreRed);

  function limpiarFormCatalogo() {
    setEditRedId(null);
    setNombreRed('');
    setUrlRedPersonalizada('');
    setEditarUrlRed(false);
  }

  async function guardarPlataforma() {
    if (!nombreRed.trim()) {
      return onNotificar('Escribe el nombre de la plataforma.', 'error');
    }
    if (!urlCatalogoFinal || urlCatalogoFinal === 'https://') {
      return onNotificar('La URL base no puede quedar vacía.', 'error');
    }
    setCargando(true);
    try {
      const payload = { nombre: nombreRed.trim(), url: urlCatalogoFinal };
      if (editRedId) {
        await api.actualizarRed(editRedId, payload);
        onNotificar('Plataforma actualizada.', 'ok');
      } else {
        await api.crearRed(payload);
        onNotificar(`Plataforma "${nombreRed.trim()}" agregada.`, 'ok');
      }
      limpiarFormCatalogo();
      await cargarTodo({ silencioso: true });
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  function solicitarEliminarPlataforma(red) {
    setConfirmacion({
      titulo: 'Eliminar plataforma',
      mensaje: `¿Eliminar "${red.nombre}" del catálogo? Si hay personas con esta red vinculada, el sistema impedirá borrarla.`,
      textoConfirmar: 'Eliminar',
      onConfirmar: async () => {
        setCargando(true);
        try {
          await api.eliminarRed(red.id);
          setConfirmacion(null);
          onNotificar(`Plataforma "${red.nombre}" eliminada.`, 'ok');
          await cargarTodo({ silencioso: true });
        } catch (err) {
          setConfirmacion(null);
          onNotificar(err.message, 'error');
        } finally {
          setCargando(false);
        }
      }
    });
  }

  return (
    <View>
      <SelectorPills
        seleccionado={vista}
        onSeleccionar={setVista}
        opciones={[
          { value: 'perfiles', label: 'Redes de personas' },
          { value: 'catalogo', label: 'Catálogo de plataformas' }
        ]}
      />

      {vista === 'perfiles' && (
        <View>
          <Card
            titulo={editandoPerfil ? 'Editar red social de la persona' : 'Agregar red social a una persona'}
            subtitulo="Elige la persona, la red y escribe su usuario (ya incluye https:// por defecto)"
            derecha={
              editandoPerfil ? (
                <Boton
                  titulo="Cancelar"
                  variante="sec"
                  compacto
                  onPress={() => {
                    setEditandoPerfil(false);
                    setEntradaPerfil('');
                  }}
                />
              ) : null
            }
          >
            {personas.length === 0 || redes.length === 0 ? (
              <Text style={styles.vacioTexto}>
                Necesitas al menos una persona activa y una plataforma en el catálogo.
              </Text>
            ) : (
              <>
                <Text style={styles.label}>Persona</Text>
                {editandoPerfil ? (
                  <Text style={styles.valorFijo}>{personaObj?.nombreCompleto}</Text>
                ) : (
                  <SelectorPills
                    seleccionado={personaObj?.id}
                    onSeleccionar={setUsuarioSel}
                    opciones={personas.map(p => ({ value: p.id, label: p.nombreCompleto }))}
                  />
                )}

                <Text style={styles.label}>Red social</Text>
                {editandoPerfil ? (
                  <Text style={styles.valorFijo}>{redObj?.nombre}</Text>
                ) : (
                  <SelectorPills
                    seleccionado={redObj?.id}
                    onSeleccionar={setRedSel}
                    opciones={redes.map(r => ({ value: r.id, label: r.nombre }))}
                  />
                )}

                <Campo
                  label="Usuario o enlace *"
                  value={entradaPerfil}
                  onChangeText={setEntradaPerfil}
                  placeholder="ej. laura.gomez"
                  ayuda={
                    entradaPerfil.trim()
                      ? `Enlace final: ${urlPerfilFinal} (${urlPerfilFinal.length}/45)`
                      : `Por defecto se antepone ${redObj?.url || 'https://'}/`
                  }
                />

                <Boton
                  titulo={editandoPerfil ? 'Guardar cambios' : 'Agregar red social a la persona'}
                  variante="ok"
                  cargando={cargando}
                  onPress={guardarPerfilPersona}
                />
              </>
            )}
          </Card>

          <View style={styles.subHeader}>
            <Text style={styles.seccionTitulo}>Perfiles vinculados ({perfiles.length})</Text>
            <Boton titulo="Actualizar" variante="sec" compacto cargando={cargando} onPress={() => cargarTodo()} />
          </View>

          {perfiles.length === 0 ? (
            <EstadoVacio
              titulo="Sin redes vinculadas"
              subtitulo="Usa el formulario superior para asociar una red social a una persona."
            />
          ) : (
            perfiles.map((pf, idx) => (
              <Card
                key={`${pf.redSocialId}-${pf.usuarioId}-${idx}`}
                titulo={pf.usuario || `Persona #${pf.usuarioId}`}
                subtitulo={pf.redSocial?.nombre || `Red #${pf.redSocialId}`}
                derecha={
                  <View style={styles.acciones}>
                    <Boton
                      titulo="Editar"
                      variante="sec"
                      compacto
                      onPress={() => {
                        setEditandoPerfil(true);
                        setUsuarioSel(pf.usuarioId);
                        setRedSel(pf.redSocialId);
                        setEntradaPerfil(pf.urlPerfil || '');
                      }}
                    />
                    <Boton
                      titulo="Quitar"
                      variante="error"
                      compacto
                      onPress={() => solicitarEliminarPerfil(pf)}
                    />
                  </View>
                }
              >
                <TouchableOpacity
                  onPress={() => pf.urlPerfil && Linking.openURL(pf.urlPerfil).catch(() => {})}
                >
                  <Text style={styles.enlaceUrl}>{pf.urlPerfil || 'Sin enlace'}</Text>
                </TouchableOpacity>
              </Card>
            ))
          )}
        </View>
      )}

      {vista === 'catalogo' && (
        <View>
          <Card
            titulo={editRedId ? `Editar plataforma #${editRedId}` : 'Nueva plataforma al catálogo'}
            subtitulo="Solo escribe el nombre; el dominio https:// se arma automáticamente"
            derecha={
              editRedId ? <Boton titulo="Cancelar" variante="sec" compacto onPress={limpiarFormCatalogo} /> : null
            }
          >
            <Campo
              label="Nombre de la plataforma *"
              value={nombreRed}
              onChangeText={v => {
                setNombreRed(v);
                if (!editarUrlRed) setUrlRedPersonalizada(generarUrlRedSocial(v));
              }}
              autoCapitalize="words"
              placeholder="Ej. TikTok, YouTube, X"
              maxLength={45}
            />

            <View style={styles.previewBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.previewLabel}>Dominio por defecto</Text>
                <Text style={styles.previewUrl}>{urlCatalogoFinal}</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  if (!editarUrlRed) setUrlRedPersonalizada(generarUrlRedSocial(nombreRed));
                  setEditarUrlRed(v => !v);
                }}
              >
                <Text style={styles.enlace}>{editarUrlRed ? 'Usar automático' : 'Editar dominio'}</Text>
              </TouchableOpacity>
            </View>

            {editarUrlRed ? (
              <Campo
                label="Dominio personalizado (máx. 45 caracteres)"
                value={urlRedPersonalizada}
                onChangeText={setUrlRedPersonalizada}
                placeholder="https://redsocial.com"
                maxLength={45}
              />
            ) : null}

            <Boton
              titulo={editRedId ? 'Guardar plataforma' : 'Agregar plataforma'}
              variante="ok"
              cargando={cargando}
              onPress={guardarPlataforma}
            />
          </Card>

          <View style={styles.subHeader}>
            <Text style={styles.seccionTitulo}>Plataformas registradas ({redes.length})</Text>
            <Boton titulo="Actualizar" variante="sec" compacto cargando={cargando} onPress={() => cargarTodo()} />
          </View>

          {redes.map(r => (
            <Card
              key={r.id}
              titulo={r.nombre}
              subtitulo={r.url}
              derecha={
                <View style={styles.acciones}>
                  <Boton
                    titulo="Editar"
                    variante="sec"
                    compacto
                    onPress={() => {
                      setEditRedId(r.id);
                      setNombreRed(r.nombre);
                      const auto = generarUrlRedSocial(r.nombre);
                      setEditarUrlRed(r.url !== auto);
                      setUrlRedPersonalizada(r.url);
                    }}
                  />
                  <Boton
                    titulo="Eliminar"
                    variante="error"
                    compacto
                    onPress={() => solicitarEliminarPlataforma(r)}
                  />
                </View>
              }
            />
          ))}
        </View>
      )}

      <ModalConfirmacion
        visible={Boolean(confirmacion)}
        titulo={confirmacion?.titulo || ''}
        mensaje={confirmacion?.mensaje || ''}
        textoConfirmar={confirmacion?.textoConfirmar}
        cargando={cargando}
        onCancelar={() => setConfirmacion(null)}
        onConfirmar={() => confirmacion?.onConfirmar()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '600', color: COLORES.tinta, marginBottom: 6 },
  valorFijo: { fontSize: 14, fontWeight: '700', color: COLORES.tinta, marginBottom: 12 },
  vacioTexto: { fontSize: 13, color: COLORES.tintaSecundaria, fontStyle: 'italic' },
  enlaceUrl: { fontSize: 13, color: COLORES.acento, fontWeight: '500' },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORES.superficieSuave,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORES.borde
  },
  previewLabel: { fontSize: 11, color: COLORES.tintaSecundaria, fontWeight: '600' },
  previewUrl: { fontSize: 13, color: COLORES.tinta, fontWeight: '600', marginTop: 1 },
  enlace: { fontSize: 12, fontWeight: '600', color: COLORES.acento },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 10
  },
  seccionTitulo: { fontSize: 14, fontWeight: '700', color: COLORES.tinta },
  acciones: { flexDirection: 'row', gap: 6 }
});
