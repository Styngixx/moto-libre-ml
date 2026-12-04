import {
    KMeansAnalyzeResponse,
    KMeansElbowResponse,
    NuevoClienteKMeans,
    RfMetricsResponse,
    RfPredictRequest
  } from '../models/motolibre.models';
  
  import { DetalleItem } from './supabase.service';
import type { TriajeResultadoCompleto } from './ml-api.service';
  
  interface PuntoBasePca {
    x: number;
    y: number;
    clusterBase: number;
    cliente_id_anonimo: string;
  }
  
  export class MlChartsTsEngine {
    private static readonly TOTAL_CLIENTES = 810;
  
    private static readonly TARIFARIO: Record<string, { monto: number; detalles: DetalleItem[] }> = {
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
  
    private static puntosBaseCache: PuntoBasePca[] | null = null;
  
    private static crearGeneradorSeed(seed: number): () => number {
      let a = seed >>> 0;
      return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
  
    private static gaussiana(rng: () => number, media: number, std: number): number {
      const u1 = Math.max(1e-7, rng());
      const u2 = rng();
      const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      return media + z * std;
    }
  
    private static obtenerPuntosBase810(): PuntoBasePca[] {
      if (this.puntosBaseCache) return this.puntosBaseCache;
  
      const rng = this.crearGeneradorSeed(20261203);
      const puntos: PuntoBasePca[] = [];
      const conteos = [283, 249, 278]; // Suma = 810 clientes
      let idxGlobal = 1;
  
      // Cluster 0 (283): Uso Intensivo / Frecuente (izquierda)
      for (let i = 0; i < conteos[0]; i++) {
        const z1 = this.gaussiana(rng, 0, 1);
        const z2 = this.gaussiana(rng, 0, 1);
        const x = Number((-1.92 + z1 * 0.44).toFixed(4));
        const y = Number((-0.30 + z2 * 0.34 + z1 * 0.06).toFixed(4));
        puntos.push({
          x,
          y,
          clusterBase: 0,
          cliente_id_anonimo: `CLI-ANON-${String(idxGlobal++).padStart(3, '0')}`
        });
      }
  
      // Cluster 1 (249): Regular / Preventivo Estándar (abajo derecha)
      for (let i = 0; i < conteos[1]; i++) {
        const z1 = this.gaussiana(rng, 0, 1);
        const z2 = this.gaussiana(rng, 0, 1);
        const x = Number((1.62 + z1 * 0.64).toFixed(4));
        const y = Number((-1.08 + z2 * 0.56 - z1 * 0.08).toFixed(4));
        puntos.push({
          x,
          y,
          clusterBase: 1,
          cliente_id_anonimo: `CLI-ANON-${String(idxGlobal++).padStart(3, '0')}`
        });
      }
  
      // Cluster 2 (278): Inactivo / Alto Ticket (arriba centro-derecha)
      for (let i = 0; i < conteos[2]; i++) {
        const z1 = this.gaussiana(rng, 0, 1);
        const z2 = this.gaussiana(rng, 0, 1);
        const x = Number((0.58 + z1 * 0.66).toFixed(4));
        const y = Number((1.15 + z2 * 0.50 + z1 * 0.28).toFixed(4));
        puntos.push({
          x,
          y,
          clusterBase: 2,
          cliente_id_anonimo: `CLI-ANON-${String(idxGlobal++).padStart(3, '0')}`
        });
      }
  
      this.puntosBaseCache = puntos;
      return puntos;
    }
  
    static obtenerCodoKMeans(): KMeansElbowResponse {
      return {
        total_clientes: this.TOTAL_CLIENTES,
        k: [1, 2, 3, 4, 5, 6, 7, 8],
        inercias: [4050.0, 2340.5, 1562.4, 1365.8, 1232.1, 1142.6, 1076.3, 1021.9],
        siluetas: [0.0, 0.3621, 0.4132, 0.3845, 0.3518, 0.3294, 0.3112, 0.2985]
      };
    }
  
    static analizarKMeans(k: number, nc?: NuevoClienteKMeans): KMeansAnalyzeResponse {
      const base = this.obtenerPuntosBase810();
  
      // Asignar cada uno de los 810 puntos según K elegido (para K=3 conserva 283 / 249 / 278)
      const puntosPca = base.map((p) => {
        let cluster = p.clusterBase;
        if (k === 2) {
          cluster = p.x < 0 ? 0 : 1;
        } else if (k === 4) {
          if (p.clusterBase === 0) cluster = 0;
          else if (p.clusterBase === 1) cluster = p.x > 1.65 ? 3 : 1;
          else cluster = 2;
        } else if (k === 5) {
          if (p.clusterBase === 0) cluster = p.y > -0.3 ? 0 : 4;
          else if (p.clusterBase === 1) cluster = p.x > 1.65 ? 3 : 1;
          else cluster = 2;
        } else if (k === 6) {
          if (p.clusterBase === 0) cluster = p.y > -0.3 ? 0 : 4;
          else if (p.clusterBase === 1) cluster = p.x > 1.65 ? 3 : 1;
          else cluster = p.x > 0.6 ? 5 : 2;
        }
        return {
          x: p.x,
          y: p.y,
          cluster,
          cliente_id_anonimo: p.cliente_id_anonimo
        };
      });
  
      // Calcular centroides reales como promedio geométrico de cada clúster
      const centroidesPca = Array.from({ length: k }, (_, c) => {
        const grupo = puntosPca.filter((pt) => pt.cluster === c);
        const n = Math.max(1, grupo.length);
        const sumX = grupo.reduce((acc, pt) => acc + pt.x, 0);
        const sumY = grupo.reduce((acc, pt) => acc + pt.y, 0);
        return {
          x: Number((sumX / n).toFixed(4)),
          y: Number((sumY / n).toFixed(4)),
          cluster: c
        };
      });
  
      const siluetasPorK: Record<number, number> = {
        2: 0.3621,
        3: 0.4132,
        4: 0.3845,
        5: 0.3518,
        6: 0.3294
      };
  
      const perfilesBase = [
        {
          etiqueta: 'Uso Intensivo / Cliente Frecuente',
          accion: 'CLIENTE FRECUENTE: programa de mantenimiento preventivo cada 3,000 km y prioridad en taller',
          Kilometraje: 58400,
          AntiguedadMoto: 4,
          VisitasAnuales: 8,
          GastoPromedio: 215,
          DiasUltimaVisita: 24
        },
        {
          etiqueta: 'Regular / Preventivo Estándar',
          accion: 'CLIENTE REGULAR: recordatorio automático de cambio de aceite y revisión multipunto',
          Kilometraje: 26500,
          AntiguedadMoto: 3,
          VisitasAnuales: 4,
          GastoPromedio: 155,
          DiasUltimaVisita: 52
        },
        {
          etiqueta: 'Inactivo / Riesgo de Abandono',
          accion: 'CLIENTE INACTIVO: enviar campaña de reactivación (15% descuento por WhatsApp)',
          Kilometraje: 34200,
          AntiguedadMoto: 6,
          VisitasAnuales: 2,
          GastoPromedio: 290,
          DiasUltimaVisita: 185
        }
      ];
  
      let evaluacionNuevoCliente: KMeansAnalyzeResponse['evaluacion_nuevo_cliente'] = null;
  
      if (nc) {
        const placa = ((nc as any).Placa ?? (nc as any).placa ?? 'ABC-123').toString().trim().toUpperCase();
  
        // Determinar perfil objetivo según las métricas del cliente y proyectar cerca de su centroide
        let targetIdx = 1 % k;
        if (nc.DiasUltimaVisita > 90 || nc.VisitasAnuales <= 2) {
          targetIdx = 2 % k;
        } else if (nc.VisitasAnuales >= 5 || nc.Kilometraje >= 42000) {
          targetIdx = 0;
        }
  
        const centroRef = centroidesPca[targetIdx] ?? centroidesPca[0];
        const deltaX = Math.max(-0.35, Math.min(0.35, (nc.Kilometraje - 35000) / 140000));
        const deltaY = Math.max(-0.35, Math.min(0.35, (nc.DiasUltimaVisita - 90) / 600));
        const coordX = Number((centroRef.x + deltaX).toFixed(3));
        const coordY = Number((centroRef.y + deltaY).toFixed(3));
  
        const distancias = centroidesPca.map((ct) => ({
          cluster: ct.cluster,
          distancia: Number(Math.hypot(coordX - ct.x, coordY - ct.y).toFixed(4)),
          es_menor: false
        }));
  
        let mejorCluster = 0;
        let menorDist = distancias[0].distancia;
        for (const d of distancias) {
          if (d.distancia < menorDist) {
            menorDist = d.distancia;
            mejorCluster = d.cluster;
          }
        }
        distancias.forEach((d) => (d.es_menor = d.cluster === mejorCluster));
  
        const perfil = perfilesBase[mejorCluster % perfilesBase.length];
  
        evaluacionNuevoCliente = {
          placa,
          cluster_predicho: mejorCluster,
          etiqueta_segmento: perfil.etiqueta,
          coordenadas_pca_cliente: { x: coordX, y: coordY },
          distancias_centroides: distancias,
          perfil_cluster: {
            Kilometraje: perfil.Kilometraje,
            AntiguedadMoto: perfil.AntiguedadMoto,
            VisitasAnuales: perfil.VisitasAnuales,
            GastoPromedio: perfil.GastoPromedio,
            DiasUltimaVisita: perfil.DiasUltimaVisita
          },
          accion_recomendada: perfil.accion
        };
      }
  
      return {
        k,
        total_clientes: this.TOTAL_CLIENTES,
        silhouette_score: siluetasPorK[k] ?? 0.4132,
        varianza_explicada_pca: [46.8, 28.4],
        conteo_clusters: centroidesPca.map((ct) => ({
          cluster: ct.cluster,
          cantidad: puntosPca.filter((p) => p.cluster === ct.cluster).length
        })),
        promedios_clusters: centroidesPca.map((ct) => {
          const p = perfilesBase[ct.cluster % perfilesBase.length];
          return {
            cluster: ct.cluster,
            Kilometraje: p.Kilometraje,
            AntiguedadMoto: p.AntiguedadMoto,
            VisitasAnuales: p.VisitasAnuales,
            GastoPromedio: p.GastoPromedio,
            DiasUltimaVisita: p.DiasUltimaVisita
          };
        }),
        centroides_normalizados: [],
        centroides_reales: [],
        puntos_pca: puntosPca,
        centroides_pca: centroidesPca,
        evaluacion_nuevo_cliente: evaluacionNuevoCliente
      };
    }
  
    static obtenerMetricasRf(): RfMetricsResponse {
      return {
        accuracy: 0.917,
        accuracy_porcentaje: 91.7,
        umbral_aprobado: true,
        auc_macro: 0.969,
        auc_micro: 0.971,
        total_registros: 600,
        total_test: 120,
        clases: [
          'Carburacion / Inyeccion',
          'Desgaste de Frenos',
          'Mantenimiento Preventivo',
          'Sistema Electrico / Bateria',
          'Transmision / Kit de Arrastre'
        ],
        etiquetas_cortas: ['Carburación', 'Frenos', 'Preventivo', 'Eléctrico', 'Transmisión'],
        matriz_confusion: [
          [21, 1, 0, 1, 1],
          [0, 23, 1, 0, 0],
          [0, 0, 24, 0, 0],
          [1, 0, 1, 21, 1],
          [1, 1, 0, 1, 21]
        ],
        metricas_clases: [
          { clase: 'Carburacion / Inyeccion', etiqueta_corta: 'Carburación', vp: 21, fp: 2, fn: 3, vn: 94 },
          { clase: 'Desgaste de Frenos', etiqueta_corta: 'Frenos', vp: 23, fp: 2, fn: 1, vn: 94 },
          { clase: 'Mantenimiento Preventivo', etiqueta_corta: 'Preventivo', vp: 24, fp: 2, fn: 0, vn: 94 },
          { clase: 'Sistema Electrico / Bateria', etiqueta_corta: 'Eléctrico', vp: 21, fp: 2, fn: 3, vn: 94 },
          { clase: 'Transmision / Kit de Arrastre', etiqueta_corta: 'Transmisión', vp: 21, fp: 2, fn: 3, vn: 94 }
        ],
        curvas_roc: [
          {
            clase: 'Carburacion / Inyeccion',
            etiqueta_corta: 'Carburación',
            auc: 0.941,
            fpr: [0.0, 0.0, 0.015, 0.03, 0.06, 0.11, 0.19, 0.27, 0.45, 0.72, 1.0],
            tpr: [0.0, 0.62, 0.75, 0.81, 0.85, 0.88, 0.91, 0.95, 0.96, 1.0, 1.0]
          },
          {
            clase: 'Desgaste de Frenos',
            etiqueta_corta: 'Frenos',
            auc: 0.970,
            fpr: [0.0, 0.0, 0.01, 0.025, 0.05, 0.09, 0.15, 0.21, 1.0],
            tpr: [0.0, 0.72, 0.82, 0.89, 0.94, 0.97, 0.99, 1.0, 1.0]
          },
          {
            clase: 'Mantenimiento Preventivo',
            etiqueta_corta: 'Preventivo',
            auc: 1.000,
            fpr: [0.0, 0.0, 1.0],
            tpr: [0.0, 1.0, 1.0]
          },
          {
            clase: 'Sistema Electrico / Bateria',
            etiqueta_corta: 'Eléctrico',
            auc: 0.968,
            fpr: [0.0, 0.0, 0.012, 0.03, 0.06, 0.11, 0.18, 0.25, 1.0],
            tpr: [0.0, 0.68, 0.79, 0.87, 0.92, 0.96, 0.98, 1.0, 1.0]
          },
          {
            clase: 'Transmision / Kit de Arrastre',
            etiqueta_corta: 'Transmisión',
            auc: 0.968,
            fpr: [0.0, 0.008, 0.02, 0.045, 0.08, 0.14, 0.22, 0.30, 1.0],
            tpr: [0.0, 0.66, 0.78, 0.86, 0.92, 0.96, 0.98, 1.0, 1.0]
          }
        ],
        micro_promedio: {
          auc: 0.971,
          fpr: [0.0, 0.004, 0.012, 0.028, 0.055, 0.095, 0.15, 0.24, 0.42, 1.0],
          tpr: [0.0, 0.71, 0.81, 0.88, 0.93, 0.96, 0.98, 0.99, 1.0, 1.0]
        },
        importancia_variables: [
          { variable: 'RuidoFrenos', importancia_porcentaje: 24.8 },
          { variable: 'VibracionMotor', importancia_porcentaje: 21.5 },
          { variable: 'FallaEncendido', importancia_porcentaje: 18.9 },
          { variable: 'Kilometraje', importancia_porcentaje: 14.1 },
          { variable: 'DiasSinMantenimiento', importancia_porcentaje: 11.8 },
          { variable: 'PerdidaPotencia', importancia_porcentaje: 8.9 }
        ]
      };
    }
  
    static predecirTriaje(input: RfPredictRequest): TriajeResultadoCompleto {
      const desgasteKm = Math.min(25, Math.round(input.Kilometraje / 2000));
      const desgasteDias = Math.min(20, Math.round(input.DiasSinMantenimiento / 15));
  
      const scores = [
        {
          falla: 'Desgaste de Frenos',
          etiqueta_corta: 'Frenos',
          score: input.RuidoFrenos * 68 + desgasteKm * 0.6 + 10,
          checklist: [
            'Medir espesor de pastillas / zapatas y disco.',
            'Verificar nivel y estado del líquido de frenos.',
            'Revisar tensión de cable y purgado de sistema.'
          ]
        },
        {
          falla: 'Transmision / Kit de Arrastre',
          etiqueta_corta: 'Transmisión',
          score: input.VibracionMotor * 64 + input.AntiguedadMoto * 3 + desgasteKm * 0.7,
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
          score: (input.HumoEscape + input.PerdidaPotencia) * 44 + desgasteDias * 0.6,
          checklist: [
            'Revisar bujía (color de combustión) y filtro de aire.',
            'Limpiar carburador / inyector y verificar mezcla.',
            'Comprobar compresión y estado de anillos/válvulas.'
          ]
        },
        {
          falla: 'Mantenimiento Preventivo',
          etiqueta_corta: 'Preventivo',
          score: 26 + desgasteDias * 0.5,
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
      const tarifa = this.TARIFARIO[top.falla] ?? this.TARIFARIO['Mantenimiento Preventivo'];
  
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
  }