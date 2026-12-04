import { Injectable } from '@angular/core';
import { Observable, from } from 'rxjs';
import {
  KMeansAnalyzeResponse,
  KMeansElbowResponse,
  NuevoClienteKMeans,
  RfMetricsResponse,
  RfPredictRequest,
  RfPredictResponse
} from '../models/motolibre.models';
import { DetalleItem } from './supabase.service';
import { MlChartsTsEngine } from './ml-charts-ts.engine';

export interface TriajeResultadoCompleto extends RfPredictResponse {
  monto_estimado: number;
  detalles: DetalleItem[];
}

@Injectable({
  providedIn: 'root'
})
export class MlApiService {
  private readonly baseUrl =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? 'http://localhost:8000/api'
      : '/api';

  private readonly tarifarioPorFalla: Record<string, { monto: number; detalles: DetalleItem[] }> = {
    'Desgaste de Frenos': {
      monto: 145,
      detalles: [
        { tipo: 'Repuesto', descripcion: 'Juego de pastillas / zapatas de freno', monto: 85 },
        { tipo: 'Trabajo', descripcion: 'Desmontaje, limpieza de cáliper y purga', monto: 60 }
      ]
    },
    'Transmision / Kit de Arrastre': {
      monto: 280,
      detalles: [
        { tipo: 'Repuesto', descripcion: 'Kit de arrastre / soportes de motor', monto: 160 },
        { tipo: 'Trabajo', descripcion: 'Calibración de válvulas y ajuste de transmisión', monto: 120 }
      ]
    },
    'Sistema Electrico / Bateria': {
      monto: 160,
      detalles: [
        { tipo: 'Repuesto', descripcion: 'Bujía Iridium + revisión bobina/batería', monto: 75 },
        { tipo: 'Trabajo', descripcion: 'Diagnóstico sistema de arranque y carga', monto: 85 }
      ]
    },
    'Carburacion / Inyeccion': {
      monto: 210,
      detalles: [
        { tipo: 'Repuesto', descripcion: 'Filtro de aire + kit limpieza inyector/carburador', monto: 95 },
        { tipo: 'Trabajo', descripcion: 'Afinamiento y sincronización de mezcla', monto: 115 }
      ]
    },
    'Mantenimiento Preventivo': {
      monto: 120,
      detalles: [
        { tipo: 'Repuesto', descripcion: 'Aceite sintético 10W-30 + filtro de aceite', monto: 70 },
        { tipo: 'Trabajo', descripcion: 'Mantenimiento preventivo y lubricación general', monto: 50 }
      ]
    }
  };

  private obtenerPresupuestoPorFalla(falla: string): { monto: number; detalles: DetalleItem[] } {
    const f = falla.toLowerCase();
    if (f.includes('freno')) return this.tarifarioPorFalla['Desgaste de Frenos'];
    if (f.includes('transmisi') || f.includes('motor') || f.includes('arrastre')) {
      return this.tarifarioPorFalla['Transmision / Kit de Arrastre'];
    }
    if (f.includes('electric') || f.includes('eléctric') || f.includes('bateria')) {
      return this.tarifarioPorFalla['Sistema Electrico / Bateria'];
    }
    if (f.includes('carburaci') || f.includes('inyecci')) {
      return this.tarifarioPorFalla['Carburacion / Inyeccion'];
    }
    return this.tarifarioPorFalla['Mantenimiento Preventivo'];
  }

  getExportCsvUrl(k: number): string {
    return `${this.baseUrl}/kmeans/export-csv?k=${k}`;
  }

  getRfMetrics(): Observable<RfMetricsResponse> {
    return from(this.obtenerMetricasRf());
  }

  predictFalla(payload: RfPredictRequest): Observable<TriajeResultadoCompleto> {
    return from(this.predecirTriaje(payload));
  }

  getKMeansElbow(): Observable<KMeansElbowResponse> {
    return from(this.obtenerCodoKMeans());
  }

  analyzeKMeans(k: number, nuevoCliente: NuevoClienteKMeans | null): Observable<KMeansAnalyzeResponse> {
    return from(this.analizarKMeans(k, nuevoCliente ?? undefined));
  }

  async obtenerMetricasRf(): Promise<RfMetricsResponse> {
    try {
      const resp = await fetch(`${this.baseUrl}/rf/metrics`);
      if (resp.ok) {
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          return await resp.json();
        }
      }
    } catch {
      // Usa el motor TypeScript si Python no responde
    }
    return MlChartsTsEngine.obtenerMetricasRf();
  }

  async predecirTriaje(input: RfPredictRequest): Promise<TriajeResultadoCompleto> {
    try {
      const resp = await fetch(`${this.baseUrl}/rf/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
      });
      if (resp.ok) {
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data: RfPredictResponse = await resp.json();
          const tarifa = this.obtenerPresupuestoPorFalla(data.falla_mas_probable);
          return {
            ...data,
            monto_estimado: tarifa.monto,
            detalles: tarifa.detalles
          };
        }
      }
    } catch {
      // Usa el motor TypeScript si Python no responde
    }
    return MlChartsTsEngine.predecirTriaje(input);
  }

  async obtenerCodoKMeans(): Promise<KMeansElbowResponse> {
    try {
      const resp = await fetch(`${this.baseUrl}/kmeans/elbow`);
      if (resp.ok) {
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          return await resp.json();
        }
      }
    } catch {
      // Usa el motor TypeScript si Python no responde
    }
    return MlChartsTsEngine.obtenerCodoKMeans();
  }

  async analizarKMeans(k: number, nuevoCliente?: NuevoClienteKMeans): Promise<KMeansAnalyzeResponse> {
    const clienteNormalizado = nuevoCliente
      ? {
          Placa: ((nuevoCliente as any).Placa ?? (nuevoCliente as any).placa ?? 'ABC-123')
            .toString()
            .trim()
            .toUpperCase(),
          Kilometraje: Number(nuevoCliente.Kilometraje),
          AntiguedadMoto: Number(nuevoCliente.AntiguedadMoto),
          VisitasAnuales: Number(nuevoCliente.VisitasAnuales),
          GastoPromedio: Number(nuevoCliente.GastoPromedio),
          DiasUltimaVisita: Number(nuevoCliente.DiasUltimaVisita)
        }
      : null;

    try {
      const resp = await fetch(`${this.baseUrl}/kmeans/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ k, nuevo_cliente: clienteNormalizado })
      });
      if (resp.ok) {
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          return await resp.json();
        }
      }
    } catch {
      // Usa el motor TypeScript si Python no responde
    }
    return MlChartsTsEngine.analizarKMeans(k, nuevoCliente);
  }
}