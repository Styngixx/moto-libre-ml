export type RolUsuario = 'recepcion' | 'tecnico' | 'jefe_taller';

export type EstadoOrden =
  | 'Recibido'
  | 'En diagnostico'
  | 'Presupuesto pendiente'
  | 'Autorizado'
  | 'En reparacion'
  | 'Listo'
  | 'Entregado'
  | 'En espera';

export interface Cliente {
  id: string;
  cliente_id_anonimo: string;
  nombre_completo: string;
  telefono: string;
  email?: string;
  created_at?: string;
}

export interface Vehiculo {
  id: string;
  cliente_id: string;
  placa: string;
  tipo: 'Moto' | 'Auto';
  marca_modelo: string;
  anio_fabricacion: number;
  kilometraje_actual: number;
  clientes?: Cliente;
}

export interface OrdenDetalle {
  id?: string;
  orden_id?: string;
  tipo: 'Trabajo' | 'Repuesto';
  descripcion: string;
  cantidad: number;
  costo_unitario: number;
}

export interface SintomasCliente {
  RuidoFrenos: number;
  VibracionMotor: number;
  HumoEscape: number;
  FallaEncendido: number;
  PerdidaPotencia: number;
  notas?: string;
}

export interface ChecklistInspeccion {
  luces: boolean;
  frenos: boolean;
  neumaticos: boolean;
  niveles: boolean;
  bateria: boolean;
}

export interface OrdenServicio {
  id: string;
  codigo_orden: string;
  vehiculo_id: string;
  tecnico_nombre: string;
  operador_actual?: string;
  rol_operador?: string;
  estado: EstadoOrden;
  motivo_espera?: string | null;
  motivo_ingreso: string;
  sintomas_cliente: SintomasCliente;
  hallazgos_tecnico?: string | null;
  diagnostico_tecnico?: string | null;
  checklist_inspeccion: ChecklistInspeccion;
  presupuesto_total: number;
  aprobado_cliente: boolean;
  fecha_ingreso: string;
  fecha_entrega?: string | null;
  vehiculos?: Vehiculo;
  orden_detalles?: OrdenDetalle[];
}

export interface BitacoraAuditoria {
  id: string;
  usuario_nombre: string;
  rol: string;
  accion: string;
  tabla_afectada: string;
  registro_id: string;
  detalle_cambio: Record<string, unknown>;
  fecha: string;
}

export interface KpisOperativos {
  oe1_completitud: number;
  oe2_mediana_busqueda_seg: number;
  oe3_checklist_pct: number;
  oe4_estados_responsable_pct: number;
  oe5_claridad_score: number;
  total_ordenes: number;
  ordenes_activas: number;
}

export interface RfPredictRequest {
  Kilometraje: number;
  AntiguedadMoto: number;
  DiasSinMantenimiento: number;
  RuidoFrenos: number;
  VibracionMotor: number;
  HumoEscape: number;
  FallaEncendido: number;
  PerdidaPotencia: number;
}

export interface RfPredictResponse {
  falla_mas_probable: string;
  confianza_porcentaje: number;
  ranking_probabilidades: {
    falla: string;
    etiqueta_corta: string;
    probabilidad: number;
  }[];
  checklist_tecnico: string[];
  aviso_supervision: string;
}

export interface RfMetricsResponse {
  accuracy: number;
  accuracy_porcentaje: number;
  umbral_aprobado: boolean;
  auc_macro: number;
  auc_micro: number;
  total_registros: number;
  total_test: number;
  clases: string[];
  etiquetas_cortas: string[];
  matriz_confusion: number[][];
  metricas_clases: {
    clase: string;
    etiqueta_corta: string;
    vp: number;
    fp: number;
    fn: number;
    vn: number;
  }[];
  curvas_roc: {
    clase: string;
    etiqueta_corta: string;
    auc: number;
    fpr: number[];
    tpr: number[];
  }[];
  micro_promedio: {
    auc: number;
    fpr: number[];
    tpr: number[];
  };
  importancia_variables: {
    variable: string;
    importancia_porcentaje: number;
  }[];
}

export interface KMeansElbowResponse {
  total_clientes: number;
  k: number[];
  inercias: number[];
  siluetas: (number | null)[];
}

export interface NuevoClienteKMeans {
  Placa: string;
  Kilometraje: number;
  AntiguedadMoto: number;
  VisitasAnuales: number;
  GastoPromedio: number;
  DiasUltimaVisita: number;
}

export interface KMeansAnalyzeResponse {
  k: number;
  total_clientes: number;
  silhouette_score: number;
  varianza_explicada_pca: number[];
  conteo_clusters: { cluster: number; cantidad: number }[];
  promedios_clusters: Record<string, number>[];
  centroides_normalizados: number[][];
  centroides_reales: Record<string, number>[];
  puntos_pca: {
    x: number;
    y: number;
    cluster: number;
    cliente_id_anonimo: string;
  }[];
  centroides_pca: {
    x: number;
    y: number;
    cluster: number;
  }[];
  evaluacion_nuevo_cliente: {
    placa: string;
    cluster_predicho: number;
    etiqueta_segmento: string;
    coordenadas_pca_cliente: { x: number; y: number };
    distancias_centroides: {
      cluster: number;
      distancia: number;
      es_menor: boolean;
    }[];
    perfil_cluster: Record<string, number>;
    accion_recomendada: string;
  } | null;
}