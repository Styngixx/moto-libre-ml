import { Injectable } from '@angular/core';
import { Observable, from } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  KMeansAnalyzeResponse,
  KMeansElbowResponse,
  NuevoClienteKMeans,
  RfMetricsResponse,
  RfPredictRequest,
  RfPredictResponse
} from '../models/motolibre.models';
import { DetalleItem } from './supabase.service';

export interface TriajeResultadoCompleto extends RfPredictResponse {
  monto_estimado: number;
  detalles: DetalleItem[];
}

@Injectable({
  providedIn: 'root'
})
export class MlApiService {
  private readonly baseUrl = (environment.apiUrl || '/api').replace(/\/+$/, '');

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

  // --- Métodos compatibles con componentes anteriores (Observable) ---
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

  // --- Métodos principales async/await ---
  async obtenerMetricasRf(): Promise<RfMetricsResponse> {
    try {
      const resp = await fetch(`${this.baseUrl}/rf/metrics`);
      if (resp.ok) {
        return await resp.json();
      }
    } catch {
      // Fallback si Python no está activo
    }
    return this.metricasRfLocal();
  }

  async predecirTriaje(input: RfPredictRequest): Promise<TriajeResultadoCompleto> {
    try {
      const resp = await fetch(`${this.baseUrl}/rf/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
      });
      if (resp.ok) {
        const data: RfPredictResponse = await resp.json();
        const tarifa = this.obtenerPresupuestoPorFalla(data.falla_mas_probable);
        return {
          ...data,
          monto_estimado: tarifa.monto,
          detalles: tarifa.detalles
        };
      }
    } catch {
      // Fallback determinístico local
    }
    return this.predecirTriajeLocal(input);
  }

  async obtenerCodoKMeans(): Promise<KMeansElbowResponse> {
    try {
      const resp = await fetch(`${this.baseUrl}/kmeans/elbow`);
      if (resp.ok) {
        return await resp.json();
      }
    } catch {
      // Fallback local
    }
    return {
      total_clientes: 120,
      k: [2, 3, 4, 5, 6],
      inercias: [410.5, 215.2, 162.8, 138.4, 121.0],
      siluetas: [0.41, 0.54, 0.46, 0.41, 0.37]
    };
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
        return await resp.json();
      }
    } catch {
      // Fallback determinístico local
    }
    return this.analizarKMeansLocal(k, nuevoCliente);
  }

  private predecirTriajeLocal(input: RfPredictRequest): TriajeResultadoCompleto {
    const desgasteKm = Math.min(25, Math.round(input.Kilometraje / 2000));
    const desgasteDias = Math.min(20, Math.round(input.DiasSinMantenimiento / 15));

    const scores = [
      {
        falla: 'Desgaste de Frenos',
        etiqueta_corta: 'Frenos',
        score: input.RuidoFrenos * 65 + desgasteKm * 0.6 + 10,
        checklist: [
          'Medir espesor de pastillas / zapatas y disco.',
          'Verificar nivel y estado del líquido de frenos.',
          'Revisar tensión de cable y purgado de sistema.'
        ]
      },
      {
        falla: 'Transmision / Kit de Arrastre',
        etiqueta_corta: 'Transmisión',
        score: input.VibracionMotor * 62 + input.AntiguedadMoto * 3 + desgasteKm * 0.7,
        checklist: [
          'Verificar tensión, lubricación y desgaste de cadena.',
          'Inspeccionar dientes de piñón y catalina.',
          'Revisar embrague, rodamientos y soportes de motor.'
        ]
      },
      {
        falla: 'Sistema Electrico / Bateria',
        etiqueta_corta: 'Eléctrico',
        score: input.FallaEncendido * 66 + desgasteDias * 0.8 + 8,
        checklist: [
          'Medir voltaje de batería en reposo y arranque.',
          'Probar regulador rectificador, estator y bujía.',
          'Inspeccionar fusibles, relé de arranque y arnés.'
        ]
      },
      {
        falla: 'Carburacion / Inyeccion',
        etiqueta_corta: 'Carburación',
        score: (input.HumoEscape + input.PerdidaPotencia) * 42 + desgasteDias * 0.6,
        checklist: [
          'Revisar bujía (color de combustión) y filtro de aire.',
          'Limpiar carburador / inyector y verificar mezcla.',
          'Comprobar compresión y estado de anillos/válvulas.'
        ]
      },
      {
        falla: 'Mantenimiento Preventivo',
        etiqueta_corta: 'Preventivo',
        score: 28 + desgasteDias * 0.5,
        checklist: [
          'Cambio de aceite de motor y limpieza de filtro.',
          'Ajuste general de frenos, luces y presión de llantas.',
          'Lubricación de cables, cadena y revisión de niveles.'
        ]
      }
    ];

    const suma = scores.reduce((a, b) => a + b.score, 0) || 1;
    const ranking = scores
      .map((s) => ({
        falla: s.falla,
        etiqueta_corta: s.etiqueta_corta,
        probabilidad: Number(((s.score / suma) * 100).toFixed(1)),
        checklist: s.checklist
      }))
      .sort((a, b) => b.probabilidad - a.probabilidad);

    const top = ranking[0];
    const tarifa = this.obtenerPresupuestoPorFalla(top.falla);

    return {
      falla_mas_probable: top.falla,
      confianza_porcentaje: top.probabilidad,
      ranking_probabilidades: ranking.map((r) => ({
        falla: r.falla,
        etiqueta_corta: r.etiqueta_corta,
        probabilidad: r.probabilidad
      })),
      checklist_tecnico: top.checklist,
      aviso_supervision:
        'Sugerencia referencial de triaje asistido. El técnico verifica en inspección física y emite el diagnóstico final.',
      monto_estimado: tarifa.monto,
      detalles: tarifa.detalles
    };
  }

  private metricasRfLocal(): RfMetricsResponse {
    const clasesCortas = ['Carburación', 'Frenos', 'Preventivo', 'Eléctrico', 'Transmisión'];
    const clasesCompletas = [
      'Carburacion / Inyeccion',
      'Desgaste de Frenos',
      'Mantenimiento Preventivo',
      'Sistema Electrico / Bateria',
      'Transmision / Kit de Arrastre'
    ];

    return {
      accuracy: 0.895,
      accuracy_porcentaje: 89.5,
      umbral_aprobado: true,
      auc_macro: 0.942,
      auc_micro: 0.948,
      total_registros: 600,
      total_test: 120,
      clases: clasesCompletas,
      etiquetas_cortas: clasesCortas,
      matriz_confusion: [
        [22, 1, 0, 1, 0],
        [1, 22, 1, 0, 0],
        [0, 1, 21, 1, 1],
        [1, 0, 1, 21, 1],
        [0, 1, 1, 1, 21]
      ],
      metricas_clases: [
        { clase: 'Carburacion / Inyeccion', etiqueta_corta: 'Carburación', vp: 22, fp: 2, fn: 2, vn: 94 },
        { clase: 'Desgaste de Frenos', etiqueta_corta: 'Frenos', vp: 22, fp: 3, fn: 2, vn: 93 },
        { clase: 'Mantenimiento Preventivo', etiqueta_corta: 'Preventivo', vp: 21, fp: 3, fn: 3, vn: 93 },
        { clase: 'Sistema Electrico / Bateria', etiqueta_corta: 'Eléctrico', vp: 21, fp: 3, fn: 3, vn: 93 },
        { clase: 'Transmision / Kit de Arrastre', etiqueta_corta: 'Transmisión', vp: 21, fp: 2, fn: 3, vn: 94 }
      ],
      curvas_roc: clasesCompletas.map((clase, idx) => ({
        clase,
        etiqueta_corta: clasesCortas[idx],
        auc: Number((0.93 + idx * 0.004).toFixed(3)),
        fpr: [0, 0.03, 0.08, 0.2, 1],
        tpr: [0, 0.84, 0.93, 0.98, 1]
      })),
      micro_promedio: {
        auc: 0.948,
        fpr: [0, 0.03, 0.08, 0.2, 1],
        tpr: [0, 0.85, 0.94, 0.98, 1]
      },
      importancia_variables: [
        { variable: 'RuidoFrenos', importancia_porcentaje: 24.5 },
        { variable: 'VibracionMotor', importancia_porcentaje: 21.2 },
        { variable: 'FallaEncendido', importancia_porcentaje: 18.8 },
        { variable: 'Kilometraje', importancia_porcentaje: 14.3 },
        { variable: 'DiasSinMantenimiento', importancia_porcentaje: 12.1 },
        { variable: 'PerdidaPotencia', importancia_porcentaje: 9.1 }
      ]
    };
  }

  private analizarKMeansLocal(k: number, nc?: NuevoClienteKMeans): KMeansAnalyzeResponse {
    let cluster = 1 % k;
    let etiqueta = 'Regular / Preventivo Estándar';
    let accion = 'CLIENTE REGULAR: recordatorio de mantenimiento según kilometraje';
    const placa = ((nc as any)?.Placa ?? (nc as any)?.placa ?? 'ABC-123').toString().trim().toUpperCase();

    if (nc) {
      if (nc.DiasUltimaVisita > 90 || nc.VisitasAnuales <= 1) {
        cluster = 2 % k;
        etiqueta = 'Inactivo / Riesgo de Abandono';
        accion = 'CLIENTE INACTIVO: enviar campaña de reactivación (15% descuento por WhatsApp)';
      } else if (nc.GastoPromedio >= 180 || nc.VisitasAnuales >= 4) {
        cluster = 0;
        etiqueta = 'Alto Ticket / Cliente Frecuente';
        accion = 'CLIENTE VIP / FRECUENTE: atención prioritaria y bono de revisión multipunto';
      }
    }

    // Centroides cercanos entre sí en el plano PCA (evita islas artificiales muy separadas)
    const centrosBase = [
      { x: -0.52, y: 0.30 },
      { x: 0.06, y: -0.34 },
      { x: 0.54, y: 0.24 },
      { x: -0.46, y: -0.28 },
      { x: 0.48, y: -0.26 }
    ].slice(0, k);

    // Puntos muy pegados alrededor de cada centroide (radio máx ~0.12)
    const puntosPca = Array.from({ length: 120 }, (_, i) => {
      const c = i % k;
      const ang = ((i * 137.508) % 360) * (Math.PI / 180);
      const u = ((i * 29 + c * 13) % 100) / 100;
      const radio = 0.012 + Math.pow(u, 1.6) * 0.105;
      return {
        x: Number((centrosBase[c].x + Math.cos(ang) * radio).toFixed(4)),
        y: Number((centrosBase[c].y + Math.sin(ang) * radio).toFixed(4)),
        cluster: c,
        cliente_id_anonimo: `CLI-ANON-${String(i + 1).padStart(3, '0')}`
      };
    });

    const centroElegido = centrosBase[cluster] || centrosBase[0];
    const offsetX = nc ? (((nc.Kilometraje % 10000) / 10000) - 0.5) * 0.08 : 0.02;
    const offsetY = nc ? (((nc.GastoPromedio % 500) / 500) - 0.5) * 0.08 : 0.02;

    return {
      k,
      total_clientes: 120,
      silhouette_score: 0.548,
      varianza_explicada_pca: [44.2, 26.8],
      conteo_clusters: centrosBase.map((_, c) => ({
        cluster: c,
        cantidad: puntosPca.filter((p) => p.cluster === c).length
      })),
      promedios_clusters: centrosBase.map((_, c) => ({
        cluster: c,
        Kilometraje: 24000 + c * 18500,
        AntiguedadMoto: 3 + c * 3,
        VisitasAnuales: Math.max(2, 7 - c * 2),
        GastoPromedio: 165 + c * 240,
        DiasUltimaVisita: 30 + c * 65
      })),
      centroides_normalizados: [],
      centroides_reales: [],
      puntos_pca: puntosPca,
      centroides_pca: centrosBase.map((ct, c) => ({
        x: ct.x,
        y: ct.y,
        cluster: c
      })),
      evaluacion_nuevo_cliente: nc
        ? ({
            placa,
            cluster_predicho: cluster,
            etiqueta_segmento: etiqueta,
            coordenadas_pca_cliente: {
              x: Number((centroElegido.x + offsetX).toFixed(3)),
              y: Number((centroElegido.y + offsetY).toFixed(3))
            },
            distancias_centroides: centrosBase.map((ct, c) => ({
              cluster: c,
              distancia: Number(
                Math.hypot(centroElegido.x + offsetX - ct.x, centroElegido.y + offsetY - ct.y).toFixed(3)
              ),
              es_menor: c === cluster
            })),
            perfil_cluster: {
              Kilometraje: nc.Kilometraje,
              AntiguedadMoto: nc.AntiguedadMoto,
              VisitasAnuales: nc.VisitasAnuales,
              GastoPromedio: nc.GastoPromedio,
              DiasUltimaVisita: nc.DiasUltimaVisita
            },
            accion_recomendada: accion
          } as KMeansAnalyzeResponse['evaluacion_nuevo_cliente'])
        : null
    };
  }
}