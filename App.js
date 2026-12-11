import React, { useEffect, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { COLORES, ToastBanner } from './src/components/Ui';
import { DEFAULT_URLS, registrarManejadorSesionExpirada } from './src/config/api';
import AuthScreen from './src/screens/AuthScreen';
import PersonasScreen from './src/screens/PersonasScreen';
import RedesScreen from './src/screens/RedesScreen';
import ReportesScreen from './src/screens/ReportesScreen';
import CuentaScreen from './src/screens/CuentaScreen';

const TABS = [
  { id: 'personal', label: 'Personal' },
  { id: 'redes', label: 'Redes' },
  { id: 'reportes', label: 'Reportes' },
  { id: 'cuenta', label: 'Cuenta' }
];

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fafafa' }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#dc2626', marginBottom: 8 }}>
            Ocurrió un error al iniciar
          </Text>
          <Text style={{ fontSize: 13, color: '#18181b' }}>
            {String(this.state.error?.message || this.state.error)}
          </Text>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

function AppContenido() {
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [tab, setTab] = useState('personal');
  const [urls, setUrls] = useState(DEFAULT_URLS);
  const [token, setToken] = useState('');
  const [cuenta, setCuenta] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [redesCatalogo, setRedesCatalogo] = useState([]);
  const [totalPersonas, setTotalPersonas] = useState(0);

  function notificar(texto, tipo = 'ok') {
    setAviso({ texto, tipo });
  }

  useEffect(() => {
    if (!aviso) return undefined;
    const id = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(id);
  }, [aviso]);

  useEffect(() => {
    registrarManejadorSesionExpirada(() => {
      cerrarSesion();
      notificar('Tu sesión expiró. Inicia sesión nuevamente.', 'error');
    });

    (async () => {
      try {
        const [t, c] = await Promise.all([
          AsyncStorage.getItem('expo_jwt_token'),
          AsyncStorage.getItem('expo_jwt_cuenta')
        ]);
        if (t) setToken(t);
        if (c) setCuenta(JSON.parse(c));
      } catch {}
      setCargandoSesion(false);
    })();
  }, []);

  async function guardarSesion(nuevoToken, nuevaCuenta) {
    setToken(nuevoToken);
    setCuenta(nuevaCuenta || null);
    setTab('personal');
    await AsyncStorage.setItem('expo_jwt_token', nuevoToken);
    await AsyncStorage.setItem('expo_jwt_cuenta', JSON.stringify(nuevaCuenta || null));
  }

  async function cerrarSesion() {
    setToken('');
    setCuenta(null);
    await AsyncStorage.multiRemove(['expo_jwt_token', 'expo_jwt_cuenta']);
  }

  if (cargandoSesion) {
    return <SafeAreaView style={styles.root} />;
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />

      {token ? (
        <View style={styles.header}>
          <View style={styles.headerInner}>
            <View>
              <Text style={styles.headerTitulo}>Gestión de Personal</Text>
              <Text style={styles.headerSub}>{cuenta?.nombre || cuenta?.correo || 'Sesión activa'}</Text>
            </View>
            <TouchableOpacity onPress={() => setTab('cuenta')} style={styles.inicialesBtn}>
              <Text style={styles.inicialesTexto}>
                {(cuenta?.nombre || 'U').slice(0, 2).toUpperCase()}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {aviso ? (
        <View style={styles.toastFijoWrap}>
          <View style={styles.contenedor}>
            <ToastBanner aviso={aviso} onCerrar={() => setAviso(null)} />
          </View>
        </View>
      ) : null}

      <ScrollView style={styles.contenido} contentContainerStyle={styles.contenidoInner}>
        <View style={styles.contenedor}>
          {!token ? (
            <AuthScreen urls={urls} onGuardarSesion={guardarSesion} onNotificar={notificar} />
          ) : (
            <>
              {tab === 'personal' && (
                <PersonasScreen
                  urls={urls}
                  token={token}
                  redesCatalogo={redesCatalogo}
                  onActualizarRedes={setRedesCatalogo}
                  onActualizarTotal={setTotalPersonas}
                  onNotificar={notificar}
                />
              )}
              {tab === 'redes' && (
                <RedesScreen
                  urls={urls}
                  token={token}
                  onNotificar={notificar}
                  onCatalogoActualizado={setRedesCatalogo}
                />
              )}
              {tab === 'reportes' && (
                <ReportesScreen
                  urls={urls}
                  token={token}
                  cuenta={cuenta}
                  totalPersonas={totalPersonas}
                  onNotificar={notificar}
                />
              )}
              {tab === 'cuenta' && (
                <CuentaScreen
                  urls={urls}
                  setUrls={setUrls}
                  token={token}
                  cuenta={cuenta}
                  onCerrarSesion={cerrarSesion}
                  onNotificar={notificar}
                />
              )}
            </>
          )}
        </View>
      </ScrollView>

      {token ? (
        <View style={styles.tabBar}>
          <View style={styles.tabBarInner}>
            {TABS.map(item => {
              const activa = tab === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setTab(item.id)}
                  activeOpacity={0.75}
                  style={[styles.tabBtn, activa && styles.tabBtnActiva]}
                >
                  <Text style={[styles.tabTexto, activa && styles.tabTextoActiva]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContenido />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORES.fondo,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 24 : 0
  },
  header: {
    backgroundColor: COLORES.superficie,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  headerInner: {
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerTitulo: { fontSize: 17, fontWeight: '700', color: COLORES.tinta },
  headerSub: { fontSize: 12, color: COLORES.tintaSecundaria, marginTop: 1 },
  inicialesBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORES.tinta,
    alignItems: 'center',
    justifyContent: 'center'
  },
  inicialesTexto: { color: '#fff', fontSize: 12, fontWeight: '700' },
  toastFijoWrap: { paddingHorizontal: 16, paddingTop: 10 },
  contenido: { flex: 1 },
  contenidoInner: { padding: 16, paddingBottom: 32 },
  contenedor: { maxWidth: 760, width: '100%', alignSelf: 'center' },
  tabBar: {
    backgroundColor: COLORES.superficie,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  tabBarInner: {
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabBtnActiva: {
    backgroundColor: COLORES.superficieSuave
  },
  tabTexto: { fontSize: 13, fontWeight: '600', color: COLORES.tintaSecundaria },
  tabTextoActivo: { color: COLORES.tinta, fontWeight: '700' }
});
