import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Badge, Boton, Campo, Card, COLORES, SelectorPills } from '../components/Ui';
import { crearAuthApi } from '../services/authService';
import { esCorreoValido, evaluarPassword } from '../utils/formatters';

function ReglasPasswordEnVivo({ password, confirmarPassword }) {
  const { reglas, cumplidas, esValida } = evaluarPassword(password);
  const coinciden = password.length > 0 && confirmarPassword.length > 0 && password === confirmarPassword;
  const todas = [
    ...reglas,
    { id: 'confirm', texto: 'Las contraseñas coinciden', ok: coinciden }
  ];
  const totalCumplidas = cumplidas + (coinciden ? 1 : 0);
  const todoListo = esValida && coinciden;

  return (
    <View style={[styles.cajaReglas, todoListo && styles.cajaReglasOk]}>
      <View style={styles.reglasHeader}>
        <Text style={[styles.reglasTitulo, todoListo && { color: COLORES.okTexto }]}>
          {todoListo ? 'Contraseña segura y confirmada' : 'Requisitos de seguridad'}
        </Text>
        <Badge tipo={todoListo ? 'ok' : 'neutro'} texto={`${totalCumplidas}/5`} />
      </View>

      <View style={styles.barraWrap}>
        {todas.map((r, idx) => (
          <View
            key={r.id}
            style={[
              styles.segmento,
              {
                backgroundColor:
                  idx < totalCumplidas ? (todoListo ? COLORES.ok : COLORES.alerta) : COLORES.borde
              }
            ]}
          />
        ))}
      </View>

      {todas.map(r => (
        <View key={r.id} style={[styles.reglaFila, r.ok && styles.reglaFilaOk]}>
          <View style={[styles.checkCirculo, r.ok && styles.checkCirculoOk]}>
            <Text style={styles.checkTexto}>{r.ok ? '✓' : '·'}</Text>
          </View>
          <Text style={[styles.reglaTexto, r.ok && styles.reglaTextoOk]}>{r.texto}</Text>
        </View>
      ))}
    </View>
  );
}

export default function AuthScreen({ urls, onGuardarSesion, onNotificar }) {
  const [modo, setModo] = useState('login');
  const [cargando, setCargando] = useState(false);
  const [mostrarClave, setMostrarClave] = useState(false);
  const [mostrarCanjeOAuth, setMostrarCanjeOAuth] = useState(false);

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [codigoVerif, setCodigoVerif] = useState('');
  const [codigoOAuth, setCodigoOAuth] = useState('');

  const api = crearAuthApi(urls.auth);
  const correoOk = correo.length === 0 ? null : esCorreoValido(correo);
  const nombreOk = nombre.length === 0 ? null : nombre.trim().length > 0 && nombre.trim().length <= 100;
  const evalPass = evaluarPassword(password);
  const confirmOk =
    confirmarPassword.length === 0 ? null : password.length > 0 && password === confirmarPassword;

  async function iniciarSesion() {
    if (!esCorreoValido(correo) || !password) {
      return onNotificar('Ingresa un correo válido y tu contraseña.', 'error');
    }
    setCargando(true);
    try {
      const res = await api.login({ correo: correo.trim(), password });
      await onGuardarSesion(res.data.token, res.data.cuenta);
      onNotificar(`Bienvenido, ${res.data.cuenta.nombre}.`, 'ok');
    } catch (err) {
      if (err.status === 403) {
        setModo('verificar');
      }
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  async function registrarCuenta() {
    if (!nombreOk) {
      return onNotificar('Ingresa tu nombre completo (máximo 100 caracteres).', 'error');
    }
    if (!correoOk) {
      return onNotificar('Ingresa un correo electrónico válido.', 'error');
    }
    if (!evalPass.esValida) {
      return onNotificar('Tu contraseña aún no cumple todos los requisitos de seguridad.', 'error');
    }
    if (password !== confirmarPassword) {
      return onNotificar('La confirmación de contraseña no coincide.', 'error');
    }

    setCargando(true);
    try {
      const res = await api.registro({
        nombre: nombre.trim(),
        correo: correo.trim(),
        password
      });
      setPassword('');
      setConfirmarPassword('');
      setModo('verificar');
      onNotificar(
        res.data.correoEnviado
          ? 'Cuenta creada. Revisa tu correo e ingresa el código de 6 dígitos.'
          : 'Cuenta creada, pero falló el envío. Usa "Reenviar código".',
        res.data.correoEnviado ? 'ok' : 'error'
      );
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  async function verificarCuenta() {
    if (!esCorreoValido(correo) || !/^\d{6}$/.test(codigoVerif.trim())) {
      return onNotificar('Ingresa el correo y el código numérico de 6 dígitos.', 'error');
    }
    setCargando(true);
    try {
      await api.verificar({ correo: correo.trim(), codigo: codigoVerif.trim() });
      setModo('login');
      setCodigoVerif('');
      onNotificar('Correo verificado. Ya puedes iniciar sesión.', 'ok');
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  async function reenviarCodigo() {
    if (!esCorreoValido(correo)) {
      return onNotificar('Escribe primero tu correo electrónico.', 'error');
    }
    setCargando(true);
    try {
      const res = await api.reenviarVerificacion({ correo: correo.trim() });
      onNotificar(res.data?.mensaje || 'Código reenviado. Revisa tu bandeja.', 'ok');
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  async function abrirGoogleOAuth() {
    try {
      setMostrarCanjeOAuth(true);
      await WebBrowser.openBrowserAsync(api.urlOAuth('google'));
    } catch (err) {
      onNotificar(err.message, 'error');
    }
  }

  async function canjearCodigoOAuth() {
    if (codigoOAuth.trim().length < 16) {
      return onNotificar('Pega el código completo que entregó Google.', 'error');
    }
    setCargando(true);
    try {
      const res = await api.canjearOAuth(codigoOAuth.trim());
      await onGuardarSesion(res.data.token, res.data.cuenta);
      onNotificar(`Sesión iniciada con Google (${res.data.cuenta.correo}).`, 'ok');
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  const toggleVer = (
    <TouchableOpacity onPress={() => setMostrarClave(v => !v)}>
      <Text style={styles.enlace}>{mostrarClave ? 'Ocultar' : 'Mostrar'}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.marca}>
        <View style={styles.logo}><Text style={styles.logoTexto}>GP</Text></View>
        <Text style={styles.titulo}>Gestión de Personal</Text>
        <Text style={styles.subtitulo}>Directorio, contactos y reportes institucionales</Text>
      </View>

      <SelectorPills
        seleccionado={modo}
        onSeleccionar={setModo}
        opciones={[
          { value: 'login', label: 'Ingresar' },
          { value: 'registro', label: 'Crear cuenta' },
          { value: 'verificar', label: 'Verificar correo' }
        ]}
      />

      {modo === 'login' && (
        <Card>
          <Campo
            label="Correo electrónico"
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            placeholder="nombre@correo.com"
            valido={correoOk}
          />
          <Campo
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!mostrarClave}
            placeholder="••••••••"
            derecha={toggleVer}
          />
          <Boton titulo="Ingresar" onPress={iniciarSesion} cargando={cargando} />

          <View style={styles.divisorRow}>
            <View style={styles.divisorLinea} />
            <Text style={styles.divisorTexto}>o continúa con</Text>
            <View style={styles.divisorLinea} />
          </View>

          <Boton
            titulo="Continuar con Google"
            variante="sec"
            onPress={abrirGoogleOAuth}
          />

          {mostrarCanjeOAuth ? (
            <View style={styles.cajaOAuth}>
              <Text style={styles.oauthAyuda}>
                Tras autorizar en Google, copia el valor de "codigo" mostrado en pantalla y pégalo aquí:
              </Text>
              <Campo
                label="Código recibido"
                value={codigoOAuth}
                onChangeText={setCodigoOAuth}
                placeholder="Pega el código aquí"
              />
              <Boton
                titulo="Confirmar ingreso con Google"
                variante="ok"
                cargando={cargando}
                onPress={canjearCodigoOAuth}
              />
            </View>
          ) : null}
        </Card>
      )}

      {modo === 'registro' && (
        <Card>
          <Campo
            label="Nombre completo"
            value={nombre}
            onChangeText={setNombre}
            autoCapitalize="words"
            placeholder="Laura Gómez"
            valido={nombreOk}
            derecha={nombreOk ? <Badge tipo="ok" texto="✓" /> : null}
          />
          <Campo
            label="Correo electrónico"
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            placeholder="nombre@correo.com"
            valido={correoOk}
            derecha={correoOk === true ? <Badge tipo="ok" texto="✓ Válido" /> : null}
          />
          <Campo
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!mostrarClave}
            placeholder="Crea una contraseña segura"
            valido={password.length === 0 ? null : evalPass.esValida}
            derecha={toggleVer}
          />
          <Campo
            label="Confirmar contraseña"
            value={confirmarPassword}
            onChangeText={setConfirmarPassword}
            secureTextEntry={!mostrarClave}
            placeholder="Repite la contraseña"
            valido={confirmOk}
            derecha={
              confirmOk === true ? (
                <Badge tipo="ok" texto="✓ Coinciden" />
              ) : confirmOk === false ? (
                <Badge tipo="error" texto="No coinciden" />
              ) : null
            }
          />

          <ReglasPasswordEnVivo password={password} confirmarPassword={confirmarPassword} />

          <Boton
            titulo="Crear cuenta"
            variante={evalPass.esValida && confirmOk && correoOk && nombreOk ? 'ok' : 'primario'}
            cargando={cargando}
            onPress={registrarCuenta}
          />
        </Card>
      )}

      {modo === 'verificar' && (
        <Card subtitulo="Ingresa el código de 6 dígitos enviado a tu correo">
          <Campo
            label="Correo electrónico"
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            placeholder="nombre@correo.com"
            valido={correoOk}
          />
          <Campo
            label="Código de verificación"
            value={codigoVerif}
            onChangeText={setCodigoVerif}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="000000"
            valido={codigoVerif.length === 0 ? null : /^\d{6}$/.test(codigoVerif.trim())}
          />
          <View style={styles.fila}>
            <View style={{ flex: 1 }}>
              <Boton titulo="Verificar cuenta" variante="ok" cargando={cargando} onPress={verificarCuenta} />
            </View>
            <View style={{ flex: 1 }}>
              <Boton titulo="Reenviar código" variante="sec" cargando={cargando} onPress={reenviarCodigo} />
            </View>
          </View>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 440, width: '100%', alignSelf: 'center', paddingTop: 12 },
  marca: { alignItems: 'center', marginBottom: 20 },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORES.tinta,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  logoTexto: { color: '#fff', fontWeight: '700', fontSize: 16 },
  titulo: { fontSize: 20, fontWeight: '700', color: COLORES.tinta },
  subtitulo: { fontSize: 13, color: COLORES.tintaSecundaria, marginTop: 3, textAlign: 'center' },
  enlace: { fontSize: 12, fontWeight: '600', color: COLORES.acento },
  fila: { flexDirection: 'row', gap: 8 },
  divisorRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
  divisorLinea: { flex: 1, height: 1, backgroundColor: COLORES.borde },
  divisorTexto: { fontSize: 12, color: COLORES.tintaSecundaria },
  cajaOAuth: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde
  },
  oauthAyuda: { fontSize: 12, color: COLORES.tintaSecundaria, marginBottom: 10, lineHeight: 17 },
  cajaReglas: {
    backgroundColor: COLORES.superficieSuave,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORES.borde
  },
  cajaReglasOk: {
    backgroundColor: '#f0fdf4',
    borderColor: COLORES.okBorde
  },
  reglasHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  reglasTitulo: { fontSize: 12, fontWeight: '600', color: COLORES.tinta },
  barraWrap: { flexDirection: 'row', gap: 4, marginBottom: 10 },
  segmento: { flex: 1, height: 4, borderRadius: 999 },
  reglaFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 8,
    marginBottom: 2
  },
  reglaFilaOk: { backgroundColor: COLORES.okFondo },
  checkCirculo: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#d4d4d8',
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkCirculoOk: { backgroundColor: COLORES.ok },
  checkTexto: { color: '#fff', fontSize: 10, fontWeight: '700' },
  reglaTexto: { fontSize: 12, color: COLORES.tintaSecundaria },
  reglaTextoOk: { color: COLORES.okTexto, fontWeight: '600' }
});
