import React from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

export const COLORES = {
  fondo: '#fafafa',
  superficie: '#ffffff',
  superficieSuave: '#f4f4f5',
  tinta: '#18181b',
  tintaSecundaria: '#71717a',
  borde: '#e4e4e7',
  acento: '#2563eb',
  acentoSuave: '#eff6ff',
  ok: '#16a34a',
  okFondo: '#dcfce7',
  okTexto: '#166534',
  okBorde: '#86efac',
  error: '#dc2626',
  errorFondo: '#fee2e2',
  errorTexto: '#991b1b',
  alerta: '#d97706'
};

export function Card({ titulo, subtitulo, children, derecha, style }) {
  return (
    <View style={[styles.card, style]}>
      {titulo ? (
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{titulo}</Text>
            {subtitulo ? <Text style={styles.cardSub}>{subtitulo}</Text> : null}
          </View>
          {derecha || null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Campo({ label, derecha, valido = null, ayuda, ...props }) {
  const bordeColor =
    valido === true ? COLORES.ok : valido === false ? COLORES.error : COLORES.borde;

  return (
    <View style={styles.campoWrap}>
      {label || derecha ? (
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          {derecha || null}
        </View>
      ) : null}
      <TextInput
        style={[styles.input, { borderColor: bordeColor }, props.editable === false && styles.inputBloqueado]}
        placeholderTextColor="#a1a1aa"
        autoCapitalize="none"
        {...props}
      />
      {ayuda ? <Text style={styles.ayuda}>{ayuda}</Text> : null}
    </View>
  );
}

export function Boton({ titulo, onPress, variante = 'primario', cargando = false, compacto = false, deshabilitado = false }) {
  const estilo =
    variante === 'ok'
      ? { bg: COLORES.ok, texto: '#fff', borde: COLORES.ok }
      : variante === 'error'
        ? { bg: COLORES.error, texto: '#fff', borde: COLORES.error }
        : variante === 'sec'
          ? { bg: COLORES.superficieSuave, texto: COLORES.tinta, borde: COLORES.borde }
          : variante === 'ghost'
            ? { bg: 'transparent', texto: COLORES.acento, borde: COLORES.borde }
            : { bg: COLORES.tinta, texto: '#fff', borde: COLORES.tinta };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={cargando || deshabilitado}
      activeOpacity={0.78}
      style={[
        styles.boton,
        { backgroundColor: estilo.bg, borderColor: estilo.borde },
        compacto && styles.botonCompacto,
        (cargando || deshabilitado) && { opacity: 0.55 }
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={estilo.texto} size="small" />
      ) : (
        <Text style={[styles.botonTexto, { color: estilo.texto }, compacto && { fontSize: 12 }]}>
          {titulo}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function Badge({ texto, tipo = 'neutro' }) {
  const fondo =
    tipo === 'ok'
      ? COLORES.okFondo
      : tipo === 'error'
        ? COLORES.errorFondo
        : tipo === 'acento'
          ? COLORES.acentoSuave
          : COLORES.superficieSuave;
  const color =
    tipo === 'ok'
      ? COLORES.okTexto
      : tipo === 'error'
        ? COLORES.errorTexto
        : tipo === 'acento'
          ? COLORES.acento
          : COLORES.tintaSecundaria;

  return (
    <View style={[styles.badge, { backgroundColor: fondo }]}>
      <Text style={[styles.badgeTexto, { color }]}>{texto}</Text>
    </View>
  );
}

export function SelectorPills({ opciones, seleccionado, onSeleccionar }) {
  return (
    <View style={styles.pillsRow}>
      {opciones.map(op => {
        const valor = typeof op === 'string' ? op : op.value;
        const etiqueta = typeof op === 'string' ? op : op.label;
        const activo = valor === seleccionado;
        return (
          <TouchableOpacity
            key={String(valor)}
            onPress={() => onSeleccionar(valor)}
            activeOpacity={0.75}
            style={[styles.pill, activo && styles.pillActivo]}
          >
            <Text style={[styles.pillTexto, activo && styles.pillTextoActivo]}>{etiqueta}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function ToastBanner({ aviso, onCerrar }) {
  if (!aviso) return null;
  const esError = aviso.tipo === 'error';
  return (
    <View style={[styles.toast, esError ? styles.toastError : styles.toastOk]}>
      <View style={[styles.toastIcono, { backgroundColor: esError ? COLORES.error : COLORES.ok }]}>
        <Text style={styles.toastIconoTexto}>{esError ? '!' : '✓'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.toastTitulo, { color: esError ? COLORES.errorTexto : COLORES.okTexto }]}>
          {esError ? 'Revisa este detalle' : 'Operación exitosa'}
        </Text>
        <Text style={[styles.toastTexto, { color: esError ? COLORES.errorTexto : COLORES.okTexto }]}>
          {aviso.texto}
        </Text>
      </View>
      <TouchableOpacity onPress={onCerrar} hitSlop={10} style={styles.toastCerrarBtn}>
        <Text style={[styles.toastCerrar, { color: esError ? COLORES.errorTexto : COLORES.okTexto }]}>
          ✕
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export function EstadoVacio({ titulo, subtitulo, accion }) {
  return (
    <View style={styles.vacio}>
      <Text style={styles.vacioTitulo}>{titulo}</Text>
      {subtitulo ? <Text style={styles.vacioSub}>{subtitulo}</Text> : null}
      {accion ? <View style={{ marginTop: 12 }}>{accion}</View> : null}
    </View>
  );
}

export function ModalHoja({ visible, titulo, subtitulo, onCerrar, children }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCerrar}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCaja}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitulo}>{titulo}</Text>
              {subtitulo ? <Text style={styles.cardSub}>{subtitulo}</Text> : null}
            </View>
            <TouchableOpacity onPress={onCerrar} style={styles.modalCerrar}>
              <Text style={styles.modalCerrarTexto}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Dialogo de confirmacion propio (sin window.confirm de navegador ni textos de localhost)
export function ModalConfirmacion({
  visible,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  varianteConfirmar = 'error',
  cargando = false,
  onCancelar,
  onConfirmar
}) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onCancelar}>
      <View style={styles.dialogBackdrop}>
        <View style={styles.dialogCaja}>
          <Text style={styles.dialogTitulo}>{titulo}</Text>
          <Text style={styles.dialogMensaje}>{mensaje}</Text>
          <View style={styles.dialogBotones}>
            <View style={{ flex: 1 }}>
              <Boton titulo="Cancelar" variante="sec" onPress={onCancelar} deshabilitado={cargando} />
            </View>
            <View style={{ flex: 1 }}>
              <Boton
                titulo={textoConfirmar}
                variante={varianteConfirmar}
                cargando={cargando}
                onPress={onConfirmar}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORES.superficie,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORES.borde
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORES.tinta
  },
  cardSub: {
    fontSize: 12,
    color: COLORES.tintaSecundaria,
    marginTop: 2
  },
  campoWrap: { marginBottom: 12 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORES.tinta
  },
  input: {
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORES.tinta,
    backgroundColor: COLORES.superficie
  },
  inputBloqueado: {
    backgroundColor: COLORES.superficieSuave,
    color: COLORES.tintaSecundaria
  },
  ayuda: {
    fontSize: 11,
    color: COLORES.tintaSecundaria,
    marginTop: 4
  },
  boton: {
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  botonCompacto: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 8
  },
  botonTexto: {
    fontWeight: '600',
    fontSize: 14
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999
  },
  badgeTexto: {
    fontSize: 11,
    fontWeight: '600'
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie
  },
  pillActivo: {
    backgroundColor: COLORES.tinta,
    borderColor: COLORES.tinta
  },
  pillTexto: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORES.tintaSecundaria
  },
  pillTextoActivo: {
    color: '#fff'
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3
  },
  toastOk: {
    backgroundColor: '#f0fdf4',
    borderColor: COLORES.okBorde
  },
  toastError: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5'
  },
  toastIcono: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  toastIconoTexto: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800'
  },
  toastTitulo: {
    fontSize: 12,
    fontWeight: '700'
  },
  toastTexto: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 1
  },
  toastCerrarBtn: {
    padding: 4
  },
  toastCerrar: {
    fontSize: 14,
    fontWeight: '700'
  },
  vacio: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
    backgroundColor: COLORES.superficie,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORES.borde
  },
  vacioTitulo: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORES.tinta
  },
  vacioSub: {
    fontSize: 13,
    color: COLORES.tintaSecundaria,
    marginTop: 4,
    textAlign: 'center'
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 24, 27, 0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center'
  },
  modalCaja: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '90%',
    backgroundColor: COLORES.fondo,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  modalTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORES.tinta
  },
  modalCerrar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORES.superficieSuave,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalCerrarTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORES.tinta
  },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 24, 27, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  dialogCaja: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORES.superficie,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORES.borde,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6
  },
  dialogTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORES.tinta,
    marginBottom: 8
  },
  dialogMensaje: {
    fontSize: 14,
    color: COLORES.tintaSecundaria,
    lineHeight: 20,
    marginBottom: 18
  },
  dialogBotones: {
    flexDirection: 'row',
    gap: 10
  }
});
