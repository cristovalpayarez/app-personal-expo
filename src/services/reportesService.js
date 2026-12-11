import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { limpiarUrl, requestJson } from '../config/api';

export function crearReportesApi(baseUrl) {
  const base = limpiarUrl(baseUrl);

  return {
    estado: () => requestJson(`${base}/`),

    async descargarPdf(token) {
      const url = `${base}/api/reportes/personas`;
      const fecha = new Date().toISOString().slice(0, 10);
      const nombreArchivo = `reporte_personas_${fecha}.pdf`;
      const inicio = Date.now();

      if (Platform.OS === 'web') {
        const res = await fetch(url, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(`HTTP ${res.status}: ${err.error || 'Error generando el PDF'}`);
        }
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = nombreArchivo;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(blobUrl);
        return {
          status: res.status,
          duracionMs: Date.now() - inicio,
          endpoint: `GET ${url}`,
          data: { archivo: nombreArchivo, tamanoBytes: blob.size, plataforma: 'web' }
        };
      }

      const destino = `${FileSystem.documentDirectory}${nombreArchivo}`;
      const resultado = await FileSystem.downloadAsync(url, destino, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      if (resultado.status !== 200) {
        const texto = await FileSystem.readAsStringAsync(resultado.uri).catch(() => '');
        let errorMsg = `HTTP ${resultado.status}`;
        try {
          const json = JSON.parse(texto);
          if (json?.error) errorMsg = `HTTP ${resultado.status}: ${json.error}`;
        } catch {}
        throw new Error(errorMsg);
      }

      const puedeCompartir = await Sharing.isAvailableAsync();
      if (puedeCompartir) {
        await Sharing.shareAsync(resultado.uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Guardar o abrir reporte PDF'
        });
      }

      return {
        status: resultado.status,
        duracionMs: Date.now() - inicio,
        endpoint: `GET ${url}`,
        data: { archivo: nombreArchivo, uri: resultado.uri, compartido: puedeCompartir }
      };
    }
  };
}
