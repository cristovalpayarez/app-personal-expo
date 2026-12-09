import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Badge,
  Boton,
  Campo,
  Card,
  COLORES,
  EstadoVacio,
  ModalConfirmacion,
  ModalHoja,
  SelectorPills
} from '../components/Ui';
import { crearGestionApi } from '../services/gestionService';
import { armarUrlPerfil, inicialesDeNombre } from '../utils/formatters';

const FORM_PERSONA_VACIO = {
  id: null,
  primerNombre: '',
  segundoNombre: '',
  primerApellido: '',
  segundoApellido: '',
  fechaNacimiento: '1995-03-14',
  ciudadDomicilio: ''
};

const FORM_TEL_VACIO = { id: null, numeroTelefono: '', tipoTelefono: 'Celular', activo: '1' };

export default function PersonasScreen({ urls, token, redesCatalogo, onActualizarRedes, onActualizarTotal, onNotificar }) {
  const [personas, setPersonas] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [cargando, setCargando] = useState(false);

  const [modalPersona, setModalPersona] = useState(false);
  const [formPersona, setFormPersona] = useState(FORM_PERSONA_VACIO);

  const [personaActiva, setPersonaActiva] = useState(null);
  const [formTel, setFormTel] = useState(FORM_TEL_VACIO);
  const [mostrarFormTel, setMostrarFormTel] = useState(false);

  const [mostrarFormPerfil, setMostrarFormPerfil] = useState(false);
  const [perfilEditando, setPerfilEditando] = useState(false);
  const [perfilRedId, setPerfilRedId] = useState(null);
  const [perfilEntrada, setPerfilEntrada] = useState('');

  const [confirmacion, setConfirmacion] = useState(null);

  const api = crearGestionApi(urls.gestion, token);

  async function cargarTodo({ silencioso = false } = {}) {
    if (!silencioso) setCargando(true);
    try {
      const [resPersonas, resRedes] = await Promise.all([
        api.listarUsuariosCompleto(),
        api.listarRedes()
      ]);
      const lista = Array.isArray(resPersonas.data) ? resPersonas.data : [];
      const redes = Array.isArray(resRedes.data) ? resRedes.data : [];
      setPersonas(lista);
      if (onActualizarTotal) onActualizarTotal(lista.length);
      if (onActualizarRedes) onActualizarRedes(redes);
      if (redes.length > 0 && !perfilRedId) setPerfilRedId(redes[0].id);

      if (personaActiva) {
        const actualizada = lista.find(p => p.id === personaActiva.id) || null;
        setPersonaActiva(actualizada);
      }
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      if (!silencioso) setCargando(false);
    }
  }

  useEffect(() => {
    cargarTodo();
  }, []);

  async function abrirDetalle(persona) {
    setPersonaActiva(persona);
    setMostrarFormTel(false);
    setMostrarFormPerfil(false);
    setFormTel(FORM_TEL_VACIO);
    if (redesCatalogo.length > 0 && !perfilRedId) setPerfilRedId(redesCatalogo[0].id);
    try {
      const res = await api.obtenerUsuario(persona.id);
      if (res.data?.id) setPersonaActiva(res.data);
    } catch {}
  }

  function abrirNuevaPersona() {
    setFormPersona(FORM_PERSONA_VACIO);
    setModalPersona(true);
  }

  function abrirEditarPersona(p) {
    setFormPersona({
      id: p.id,
      primerNombre: p.primerNombre || '',
      segundoNombre: p.segundoNombre || '',
      primerApellido: p.primerApellido || '',
      segundoApellido: p.segundoApellido || '',
      fechaNacimiento: p.fechaNacimiento || '',
      ciudadDomicilio: p.ciudadDomicilio || ''
    });
    setModalPersona(true);
  }

  async function guardarPersona() {
    if (!formPersona.primerNombre.trim() || !formPersona.primerApellido.trim() || !formPersona.ciudadDomicilio.trim()) {
      return onNotificar('Primer nombre, primer apellido y ciudad son obligatorios.', 'error');
    }
    setCargando(true);
    try {
      const payload = {
        primerNombre: formPersona.primerNombre.trim(),
        segundoNombre: formPersona.segundoNombre.trim() || null,
        primerApellido: formPersona.primerApellido.trim(),
        segundoApellido: formPersona.segundoApellido.trim() || null,
        fechaNacimiento: formPersona.fechaNacimiento.trim(),
        ciudadDomicilio: formPersona.ciudadDomicilio.trim()
      };
      if (formPersona.id) {
        await api.actualizarUsuario(formPersona.id, payload);
        onNotificar('Datos personales actualizados.', 'ok');
      } else {
        await api.crearUsuario(payload);
        onNotificar('Persona registrada correctamente.', 'ok');
      }
      setModalPersona(false);
      await cargarTodo({ silencioso: true });
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  function darDeBajaPersona(persona) {
    setConfirmacion({
      titulo: 'Dar de baja persona',
      mensaje: `¿Desactivar a ${persona.nombreCompleto}? Se conservará en el historial (borrado lógico).`,
      textoConfirmar: 'Dar de baja',
      onConfirmar: async () => {
        setCargando(true);
        try {
          await api.eliminarUsuario(persona.id);
          setConfirmacion(null);
          setPersonaActiva(null);
          onNotificar(`${persona.nombreCompleto} fue dado de baja.`, 'ok');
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

  async function guardarTelefono() {
    if (!formTel.numeroTelefono.trim()) {
      return onNotificar('Ingresa el número de teléfono.', 'error');
    }
    setCargando(true);
    try {
      const payload = {
        numeroTelefono: formTel.numeroTelefono.trim(),
        tipoTelefono: formTel.tipoTelefono,
        usuarioId: personaActiva.id,
        activo: Number(formTel.activo)
      };
      if (formTel.id) {
        await api.actualizarTelefono(formTel.id, payload);
        onNotificar('Teléfono actualizado.', 'ok');
      } else {
        await api.crearTelefono(payload);
        onNotificar('Teléfono agregado.', 'ok');
      }
      setMostrarFormTel(false);
      setFormTel(FORM_TEL_VACIO);
      await cargarTodo({ silencioso: true });
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  function eliminarTelefono(tel) {
    setConfirmacion({
      titulo: 'Eliminar teléfono',
      mensaje: `¿Eliminar el número ${tel.numeroTelefono}?`,
      textoConfirmar: 'Eliminar',
      onConfirmar: async () => {
        setCargando(true);
        try {
          await api.eliminarTelefono(tel.id);
          setConfirmacion(null);
          onNotificar('Teléfono eliminado.', 'ok');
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

  const redSeleccionada = redesCatalogo.find(r => r.id === perfilRedId) || redesCatalogo[0] || null;
  const urlPerfilFinal = armarUrlPerfil(redSeleccionada?.url || 'https://', perfilEntrada);

  async function guardarPerfilSocial() {
    if (!redSeleccionada) {
      return onNotificar('Agrega primero una plataforma en la pestaña Redes.', 'error');
    }
    if (!perfilEntrada.trim()) {
      return onNotificar('Escribe el usuario o enlace del perfil.', 'error');
    }
    if (urlPerfilFinal.length > 45) {
      return onNotificar('El enlace supera los 45 caracteres permitidos por el servidor.', 'error');
    }
    setCargando(true);
    try {
      if (perfilEditando) {
        await api.actualizarPerfil(redSeleccionada.id, personaActiva.id, urlPerfilFinal);
        onNotificar('Perfil social actualizado.', 'ok');
      } else {
        await api.crearPerfil({
          redSocialId: redSeleccionada.id,
          usuarioId: personaActiva.id,
          urlPerfil: urlPerfilFinal
        });
        onNotificar('Perfil social vinculado.', 'ok');
      }
      setMostrarFormPerfil(false);
      setPerfilEditando(false);
      setPerfilEntrada('');
      await cargarTodo({ silencioso: true });
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  function desvincularPerfil(pf) {
    const redNombre = pf.redSocial?.nombre || `Red #${pf.redSocialId}`;
    setConfirmacion({
      titulo: 'Quitar perfil social',
      mensaje: `¿Desvincular ${redNombre} de ${personaActiva.nombreCompleto}?`,
      textoConfirmar: 'Quitar',
      onConfirmar: async () => {
        setCargando(true);
        try {
          await api.eliminarPerfil(pf.redSocialId, personaActiva.id);
          setConfirmacion(null);
          onNotificar('Perfil desvinculado.', 'ok');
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

  const termino = filtro.trim().toLowerCase();
  const filtradas = personas.filter(p => {
    if (!termino) return true;
    const texto = `${p.nombreCompleto} ${p.ciudadDomicilio}`.toLowerCase();
    return texto.includes(termino);
  });

  return (
    <View>
      <View style={styles.barraAccion}>
        <View style={{ flex: 1 }}>
          <Campo
            value={filtro}
            onChangeText={setFiltro}
            placeholder="Buscar persona o ciudad..."
            style={{ marginBottom: 0 }}
          />
        </View>
      </View>

      <View style={styles.resumenRow}>
        <Text style={styles.totalTexto}>
          {filtradas.length} {filtradas.length === 1 ? 'persona activa' : 'personas activas'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Boton titulo="Actualizar" variante="sec" compacto cargando={cargando} onPress={() => cargarTodo()} />
          <Boton titulo="+ Nueva" compacto onPress={abrirNuevaPersona} />
        </View>
      </View>

      {filtradas.length === 0 ? (
        <EstadoVacio
          titulo={termino ? 'Sin coincidencias' : 'No hay personas registradas'}
          subtitulo={termino ? 'Prueba con otro nombre o ciudad.' : 'Toca "+ Nueva" para registrar la primera persona.'}
        />
      ) : (
        filtradas.map(p => (
          <TouchableOpacity key={p.id} activeOpacity={0.82} onPress={() => abrirDetalle(p)}>
            <Card>
              <View style={styles.tarjetaFila}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarTexto}>{inicialesDeNombre(p.nombreCompleto)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombre}>{p.nombreCompleto}</Text>
                  <Text style={styles.meta}>
                    {p.edad} años · {p.ciudadDomicilio}
                  </Text>
                  <View style={styles.chipsRow}>
                    <Badge texto={`${p.telefonos?.length || 0} tel.`} />
                    <Badge texto={`${p.perfilesSociales?.length || 0} redes`} />
                  </View>
                </View>
                <Text style={styles.flecha}>›</Text>
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}

      <ModalHoja
        visible={modalPersona}
        titulo={formPersona.id ? 'Editar persona' : 'Nueva persona'}
        subtitulo="La edad se calcula automáticamente en el servidor"
        onCerrar={() => setModalPersona(false)}
      >
        <Campo
          label="Primer nombre *"
          autoCapitalize="words"
          value={formPersona.primerNombre}
          onChangeText={v => setFormPersona(f => ({ ...f, primerNombre: v }))}
          maxLength={45}
        />
        <Campo
          label="Segundo nombre"
          autoCapitalize="words"
          value={formPersona.segundoNombre}
          onChangeText={v => setFormPersona(f => ({ ...f, segundoNombre: v }))}
          maxLength={45}
        />
        <Campo
          label="Primer apellido *"
          autoCapitalize="words"
          value={formPersona.primerApellido}
          onChangeText={v => setFormPersona(f => ({ ...f, primerApellido: v }))}
          maxLength={45}
        />
        <Campo
          label="Segundo apellido"
          autoCapitalize="words"
          value={formPersona.segundoApellido}
          onChangeText={v => setFormPersona(f => ({ ...f, segundoApellido: v }))}
          maxLength={45}
        />
        <Campo
          label="Fecha de nacimiento (aaaa-mm-dd) *"
          value={formPersona.fechaNacimiento}
          onChangeText={v => setFormPersona(f => ({ ...f, fechaNacimiento: v }))}
          placeholder="1995-03-14"
        />
        <Campo
          label="Ciudad de domicilio *"
          autoCapitalize="words"
          value={formPersona.ciudadDomicilio}
          onChangeText={v => setFormPersona(f => ({ ...f, ciudadDomicilio: v }))}
          maxLength={45}
        />
        <Boton
          titulo={formPersona.id ? 'Guardar cambios' : 'Registrar persona'}
          variante="ok"
          cargando={cargando}
          onPress={guardarPersona}
        />
      </ModalHoja>

      <ModalHoja
        visible={Boolean(personaActiva)}
        titulo={personaActiva?.nombreCompleto || ''}
        subtitulo={
          personaActiva
            ? `${personaActiva.edad} años · Nacimiento ${personaActiva.fechaNacimiento} · ${personaActiva.ciudadDomicilio}`
            : ''
        }
        onCerrar={() => setPersonaActiva(null)}
      >
        {personaActiva ? (
          <View>
            <View style={[styles.accionesRow, { marginBottom: 14 }]}>
              <View style={{ flex: 1 }}>
                <Boton titulo="Editar datos" variante="sec" onPress={() => abrirEditarPersona(personaActiva)} />
              </View>
              <View style={{ flex: 1 }}>
                <Boton titulo="Dar de baja" variante="error" onPress={() => darDeBajaPersona(personaActiva)} />
              </View>
            </View>

            <Card
              titulo={`Teléfonos (${personaActiva.telefonos?.length || 0})`}
              derecha={
                <Boton
                  titulo={mostrarFormTel ? 'Cerrar' : '+ Agregar'}
                  variante="sec"
                  compacto
                  onPress={() => {
                    setFormTel(FORM_TEL_VACIO);
                    setMostrarFormTel(v => !v);
                  }}
                />
              }
            >
              {mostrarFormTel ? (
                <View style={styles.inlineForm}>
                  <Campo
                    label="Número *"
                    value={formTel.numeroTelefono}
                    onChangeText={v => setFormTel(t => ({ ...t, numeroTelefono: v }))}
                    placeholder="+573001234567"
                    maxLength={20}
                  />
                  <Text style={styles.miniLabel}>Tipo</Text>
                  <SelectorPills
                    seleccionado={formTel.tipoTelefono}
                    onSeleccionar={v => setFormTel(t => ({ ...t, tipoTelefono: v }))}
                    opciones={['Celular', 'Fijo', 'Trabajo', 'Otro']}
                  />
                  <Text style={styles.miniLabel}>Estado</Text>
                  <SelectorPills
                    seleccionado={formTel.activo}
                    onSeleccionar={v => setFormTel(t => ({ ...t, activo: v }))}
                    opciones={[
                      { value: '1', label: 'Activo' },
                      { value: '0', label: 'Inactivo' }
                    ]}
                  />
                  <Boton
                    titulo={formTel.id ? 'Actualizar teléfono' : 'Guardar teléfono'}
                    variante="ok"
                    cargando={cargando}
                    onPress={guardarTelefono}
                  />
                </View>
              ) : null}

              {!personaActiva.telefonos || personaActiva.telefonos.length === 0 ? (
                <Text style={styles.vacioTexto}>Sin teléfonos registrados</Text>
              ) : (
                personaActiva.telefonos.map(t => (
                  <View key={t.id} style={styles.itemFila}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitulo}>{t.numeroTelefono}</Text>
                      <Text style={styles.itemSub}>{t.tipoTelefono}</Text>
                    </View>
                    <Badge tipo={Number(t.activo) === 1 ? 'ok' : 'neutro'} texto={Number(t.activo) === 1 ? 'Activo' : 'Inactivo'} />
                    <Boton
                      titulo="Editar"
                      variante="sec"
                      compacto
                      onPress={() => {
                        setFormTel({
                          id: t.id,
                          numeroTelefono: t.numeroTelefono,
                          tipoTelefono: t.tipoTelefono,
                          activo: String(t.activo)
                        });
                        setMostrarFormTel(true);
                      }}
                    />
                    <Boton titulo="✕" variante="error" compacto onPress={() => eliminarTelefono(t)} />
                  </View>
                ))
              )}
            </Card>

            <Card
              titulo={`Perfiles sociales (${personaActiva.perfilesSociales?.length || 0})`}
              derecha={
                <Boton
                  titulo={mostrarFormPerfil ? 'Cerrar' : '+ Vincular'}
                  variante="sec"
                  compacto
                  onPress={() => {
                    setPerfilEditando(false);
                    setPerfilEntrada('');
                    if (redesCatalogo.length > 0 && !perfilRedId) setPerfilRedId(redesCatalogo[0].id);
                    setMostrarFormPerfil(v => !v);
                  }}
                />
              }
            >
              {mostrarFormPerfil ? (
                <View style={styles.inlineForm}>
                  {redesCatalogo.length === 0 ? (
                    <Text style={styles.vacioTexto}>Agrega primero una plataforma en la pestaña Redes.</Text>
                  ) : (
                    <>
                      <Text style={styles.miniLabel}>Red social</Text>
                      {perfilEditando ? (
                        <Text style={[styles.itemTitulo, { marginBottom: 10 }]}>
                          {redSeleccionada?.nombre}
                        </Text>
                      ) : (
                        <SelectorPills
                          seleccionado={redSeleccionada?.id}
                          onSeleccionar={setPerfilRedId}
                          opciones={redesCatalogo.map(r => ({ value: r.id, label: r.nombre }))}
                        />
                      )}
                      <Campo
                        label="Usuario o URL completa *"
                        value={perfilEntrada}
                        onChangeText={setPerfilEntrada}
                        placeholder="ej. laura.gomez"
                        ayuda={
                          perfilEntrada.trim()
                            ? `Se guardará: ${urlPerfilFinal} (${urlPerfilFinal.length}/45)`
                            : `Prefijo automático: ${redSeleccionada?.url || 'https://'}/`
                        }
                      />
                      <Boton
                        titulo={perfilEditando ? 'Actualizar enlace' : 'Vincular perfil'}
                        variante="ok"
                        cargando={cargando}
                        onPress={guardarPerfilSocial}
                      />
                    </>
                  )}
                </View>
              ) : null}

              {!personaActiva.perfilesSociales || personaActiva.perfilesSociales.length === 0 ? (
                <Text style={styles.vacioTexto}>Sin perfiles vinculados</Text>
              ) : (
                personaActiva.perfilesSociales.map((pf, idx) => (
                  <View key={`${pf.redSocialId}-${idx}`} style={styles.itemFila}>
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => pf.urlPerfil && Linking.openURL(pf.urlPerfil).catch(() => {})}
                    >
                      <Text style={styles.itemTitulo}>{pf.redSocial?.nombre || `Red #${pf.redSocialId}`}</Text>
                      <Text style={[styles.itemSub, { color: COLORES.acento }]} numberOfLines={1}>
                        {pf.urlPerfil || 'Sin URL'}
                      </Text>
                    </TouchableOpacity>
                    <Boton
                      titulo="Editar"
                      variante="sec"
                      compacto
                      onPress={() => {
                        setPerfilEditando(true);
                        setPerfilRedId(pf.redSocialId);
                        setPerfilEntrada(pf.urlPerfil || '');
                        setMostrarFormPerfil(true);
                      }}
                    />
                    <Boton titulo="✕" variante="error" compacto onPress={() => desvincularPerfil(pf)} />
                  </View>
                ))
              )}
            </Card>
          </View>
        ) : null}
      </ModalHoja>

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
  barraAccion: { marginBottom: 4 },
  resumenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  totalTexto: { fontSize: 13, fontWeight: '600', color: COLORES.tintaSecundaria },
  tarjetaFila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORES.superficieSuave,
    borderWidth: 1,
    borderColor: COLORES.borde,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarTexto: { fontSize: 14, fontWeight: '700', color: COLORES.tinta },
  nombre: { fontSize: 15, fontWeight: '700', color: COLORES.tinta },
  meta: { fontSize: 12, color: COLORES.tintaSecundaria, marginTop: 2 },
  chipsRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  flecha: { fontSize: 22, color: COLORES.tintaSecundaria, paddingHorizontal: 4 },
  accionesRow: { flexDirection: 'row', gap: 8 },
  inlineForm: {
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  miniLabel: { fontSize: 12, fontWeight: '600', color: COLORES.tinta, marginBottom: 5 },
  vacioTexto: { fontSize: 13, color: COLORES.tintaSecundaria, fontStyle: 'italic' },
  itemFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.superficieSuave
  },
  itemTitulo: { fontSize: 13, fontWeight: '600', color: COLORES.tinta },
  itemSub: { fontSize: 12, color: COLORES.tintaSecundaria }
});
