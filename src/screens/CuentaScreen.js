import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Badge, Boton, Campo, Card, COLORES } from '../components/Ui';
import { DEFAULT_URLS } from '../config/api';
import { crearAuthApi } from '../services/authService';
import { crearGestionApi } from '../services/gestionService';
import { crearReportesApi } from '../services/reportesService';

export default function CuentaScreen({ urls, setUrls, token, cuenta, onCerrarSesion, onNotificar }) {
  const [perfil, setPerfil] = useState(cuenta);
  const [cargando, setCargando] = useState(false);
  const [editarUrls, setEditarUrls] = useState(false);
  const [estados, setEstados] = useState({ auth: null, gestion: null, reportes: null });

  async function cargarPerfil() {
    try {
      const res = await crearAuthApi(urls.auth).perfil(token);
      setPerfil(res.data);
    } catch {}
  }

  async function verificarServicios() {
    setCargando(true);
    const probar = async (clave, promesa) => {
      try {
        const res = await promesa;
        return [clave, { ok: true, ms: res.duracionMs }];
      } catch {
        return [clave, { ok: false }];
      }
    };
    const resultados = await Promise.all([
      probar('auth', crearAuthApi(urls.auth).estado()),
      probar('gestion', crearGestionApi(urls.gestion, token).estado()),
      probar('reportes', crearReportesApi(urls.reportes).estado())
    ]);
    setEstados(Object.fromEntries(resultados));
    setCargando(false);
  }

  useEffect(() => {
    cargarPerfil();
    verificarServicios();
  }, []);

  const badgeDe = item => {
    if (!item) return <Badge texto="Verificando..." />;
    return item.ok ? <Badge tipo="ok" texto={`En línea · ${item.ms}ms`} /> : <Badge tipo="error" texto="Sin respuesta" />;
  };

  return (
    <View>
      <Card
        titulo="Mi cuenta"
        subtitulo="Sesión autenticada con JWT HS256"
        derecha={<Badge tipo={perfil?.verificada ? 'ok' : 'neutro'} texto={perfil?.verificada ? 'Verificada' : 'Activa'} />}
      >
        <View style={styles.dato}><Text style={styles.clave}>Nombre</Text><Text style={styles.valor}>{perfil?.nombre || '-'}</Text></View>
        <View style={styles.dato}><Text style={styles.clave}>Correo</Text><Text style={styles.valor}>{perfil?.correo || '-'}</Text></View>
        <View style={styles.dato}><Text style={styles.clave}>ID de cuenta</Text><Text style={styles.valor}>#{perfil?.id || '-'}</Text></View>

        <View style={{ marginTop: 12 }}>
          <Boton titulo="Cerrar sesión" variante="error" onPress={onCerrarSesion} />
        </View>
      </Card>

      <Card
        titulo="Estado de microservicios"
        subtitulo="Conexión en vivo con la infraestructura en Render"
        derecha={<Boton titulo="Reintentar" variante="sec" compacto cargando={cargando} onPress={verificarServicios} />}
      >
        <View style={styles.filaServicio}>
          <Text style={styles.servNombre}>Autenticación</Text>
          {badgeDe(estados.auth)}
        </View>
        <View style={styles.filaServicio}>
          <Text style={styles.servNombre}>Gestión de personal</Text>
          {badgeDe(estados.gestion)}
        </View>
        <View style={styles.filaServicio}>
          <Text style={styles.servNombre}>Reportes PDF</Text>
          {badgeDe(estados.reportes)}
        </View>

        <TouchableOpacity onPress={() => setEditarUrls(v => !v)} style={{ marginTop: 10 }}>
          <Text style={styles.enlace}>
            {editarUrls ? 'Ocultar configuración de servidores' : 'Configurar URLs de servidores'}
          </Text>
        </TouchableOpacity>

        {editarUrls ? (
          <View style={styles.urlsBox}>
            <Campo label="URL Autenticación" value={urls.auth} onChangeText={v => setUrls(p => ({ ...p, auth: v }))} />
            <Campo label="URL Gestión" value={urls.gestion} onChangeText={v => setUrls(p => ({ ...p, gestion: v }))} />
            <Campo label="URL Reportes" value={urls.reportes} onChangeText={v => setUrls(p => ({ ...p, reportes: v }))} />
            <Boton
              titulo="Restaurar URLs de producción"
              variante="sec"
              compacto
              onPress={() => {
                setUrls(DEFAULT_URLS);
                onNotificar('URLs de Render restauradas.', 'ok');
              }}
            />
          </View>
        ) : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  dato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.superficieSuave
  },
  clave: { fontSize: 13, color: COLORES.tintaSecundaria },
  valor: { fontSize: 13, fontWeight: '600', color: COLORES.tinta },
  filaServicio: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.superficieSuave
  },
  servNombre: { fontSize: 13, fontWeight: '600', color: COLORES.tinta },
  enlace: { fontSize: 12, fontWeight: '600', color: COLORES.acento },
  urlsBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde
  }
});
