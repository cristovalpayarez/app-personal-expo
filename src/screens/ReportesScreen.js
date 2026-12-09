import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Boton, Card, COLORES } from '../components/Ui';
import { crearReportesApi } from '../services/reportesService';

export default function ReportesScreen({ urls, token, cuenta, totalPersonas, onNotificar }) {
  const [cargando, setCargando] = useState(false);
  const [ultimoArchivo, setUltimoArchivo] = useState('');

  const api = crearReportesApi(urls.reportes);

  async function generarPdf() {
    setCargando(true);
    try {
      const res = await api.descargarPdf(token);
      setUltimoArchivo(res.data?.archivo || 'reporte_personas.pdf');
      onNotificar('Reporte PDF generado correctamente.', 'ok');
    } catch (err) {
      onNotificar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  }

  return (
    <View>
      <Card
        titulo="Reporte oficial de personal"
        subtitulo="Documento PDF generado en tiempo real por el microservicio de reportes"
        derecha={<Badge tipo="acento" texto="PDFKit" />}
      >
        <View style={styles.resumen}>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{totalPersonas}</Text>
            <Text style={styles.statLabel}>Personas activas</Text>
          </View>
          <View style={styles.statDiv} />
          <View style={{ flex: 1 }}>
            <Text style={styles.metaLabel}>Solicitante registrado en el PDF</Text>
            <Text style={styles.metaValor}>{cuenta?.correo || 'Usuario autenticado'}</Text>
          </View>
        </View>

        <View style={styles.listaIncluye}>
          <Text style={styles.incluyeTitulo}>El documento incluye:</Text>
          <Text style={styles.incluyeItem}>· Encabezado con fecha y hora de Colombia</Text>
          <Text style={styles.incluyeItem}>· Nombre completo, nacimiento, edad calculada y ciudad</Text>
          <Text style={styles.incluyeItem}>· Teléfonos con tipo y estado (Activo / Inactivo)</Text>
          <Text style={styles.incluyeItem}>· Perfiles sociales y paginación automática</Text>
        </View>

        <Boton
          titulo={cargando ? 'Generando PDF...' : 'Descargar Reporte PDF'}
          variante="ok"
          cargando={cargando}
          onPress={generarPdf}
        />

        {ultimoArchivo ? (
          <Text style={styles.confirmacion}>Último archivo generado: {ultimoArchivo}</Text>
        ) : null}
        <Text style={styles.nota}>
          Si el servicio gratuito de Render estaba en reposo, la descarga puede tardar hasta 45 segundos la primera vez.
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORES.superficieSuave,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14
  },
  stat: { alignItems: 'center', minWidth: 76 },
  statNum: { fontSize: 22, fontWeight: '700', color: COLORES.tinta },
  statLabel: { fontSize: 11, color: COLORES.tintaSecundaria },
  statDiv: { width: 1, height: 32, backgroundColor: COLORES.borde },
  metaLabel: { fontSize: 11, color: COLORES.tintaSecundaria, fontWeight: '600' },
  metaValor: { fontSize: 13, color: COLORES.tinta, fontWeight: '600', marginTop: 2 },
  listaIncluye: { marginBottom: 16, gap: 4 },
  incluyeTitulo: { fontSize: 12, fontWeight: '700', color: COLORES.tinta, marginBottom: 4 },
  incluyeItem: { fontSize: 12, color: COLORES.tintaSecundaria },
  confirmacion: { fontSize: 12, color: COLORES.okTexto, fontWeight: '600', marginTop: 10 },
  nota: { fontSize: 11, color: COLORES.tintaSecundaria, marginTop: 8, lineHeight: 16 }
});
