import { Injectable, computed, signal } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { RolUsuario } from '../models/motolibre.models';

export interface DetalleItem {
  tipo: string;
  descripcion: string;
  monto: number;
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  rolActivo = signal<RolUsuario>('recepcion');
  operadorNombre = computed(() => {
    const rol = this.rolActivo();
    if (rol === 'tecnico') return 'Luis Mendoza (Técnico)';
    if (rol === 'jefe_taller') return 'Carlos Paredes (Jefe Taller)';
    return 'Recepción MotoLibre';
  });

  constructor() {
    const env: any = environment;
    const url = env.supabaseUrl || env.SUPABASE_URL || '';
    const key = env.supabaseAnonKey || env.SUPABASE_ANON_KEY || '';
    this.supabase = createClient(url, key);
  }

  cambiarRol(rol: RolUsuario): void {
    this.rolActivo.set(rol);
  }

  async guardarOrdenRecepcion(payload: {
    ordenIdExistente?: string | null;
    cliente: { nombre: string; telefono: string; correo?: string };
    vehiculo: {
      placa: string;
      tipo_unidad: string;
      kilometraje: number;
      marca: string;
      modelo: string;
      anio: number;
    };
    orden: {
      tipo_servicio: string;
      tecnico_asignado: string;
      dias_sin_mantenimiento: number;
      sintomas: string;
      observaciones?: string;
      diagnostico_ia: string;
      probabilidad_ia: number;
      monto_total: number;
      estado: string;
    };
    detalles: DetalleItem[];
  }) {
    const placaNorm = payload.vehiculo.placa.trim().toUpperCase();
    const telefonoNorm = payload.cliente.telefono.trim();
    const marcaModelo = `${payload.vehiculo.marca} ${payload.vehiculo.modelo}`.trim();

    // 1. Buscar o crear Cliente (columnas reales: nombre_completo, telefono, email, cliente_id_anonimo)
    const { data: clienteExistente } = await this.supabase
      .from('clientes')
      .select('id')
      .eq('telefono', telefonoNorm)
      .maybeSingle();

    let clienteId = clienteExistente?.id;
    if (!clienteId) {
      const idAnonimo = `CLI-ANON-${Date.now().toString().slice(-6)}`;
      const { data: nuevoCliente, error: errCli } = await this.supabase
        .from('clientes')
        .insert({
          cliente_id_anonimo: idAnonimo,
          nombre_completo: payload.cliente.nombre.trim(),
          telefono: telefonoNorm,
          email: payload.cliente.correo?.trim() || null
        })
        .select('id')
        .single();
      if (errCli) throw errCli;
      clienteId = nuevoCliente.id;
    } else {
      const { error: errUpdCli } = await this.supabase
        .from('clientes')
        .update({
          nombre_completo: payload.cliente.nombre.trim(),
          email: payload.cliente.correo?.trim() || null
        })
        .eq('id', clienteId);
      if (errUpdCli) throw errUpdCli;
    }

    // 2. Buscar o actualizar Vehículo (columnas reales: placa, tipo, marca_modelo, anio_fabricacion, kilometraje_actual)
    const { data: vehiculoExistente } = await this.supabase
      .from('vehiculos')
      .select('id')
      .eq('placa', placaNorm)
      .maybeSingle();

    let vehiculoId = vehiculoExistente?.id;
    if (!vehiculoId) {
      const { data: nuevoVehiculo, error: errVeh } = await this.supabase
        .from('vehiculos')
        .insert({
          cliente_id: clienteId,
          placa: placaNorm,
          tipo: payload.vehiculo.tipo_unidad || 'Moto lineal',
          marca_modelo: marcaModelo,
          anio_fabricacion: payload.vehiculo.anio,
          kilometraje_actual: payload.vehiculo.kilometraje
        })
        .select('id')
        .single();
      if (errVeh) throw errVeh;
      vehiculoId = nuevoVehiculo.id;
    } else {
      const { error: errUpdVeh } = await this.supabase
        .from('vehiculos')
        .update({
          cliente_id: clienteId,
          tipo: payload.vehiculo.tipo_unidad || 'Moto lineal',
          marca_modelo: marcaModelo,
          anio_fabricacion: payload.vehiculo.anio,
          kilometraje_actual: payload.vehiculo.kilometraje
        })
        .eq('id', vehiculoId);
      if (errUpdVeh) throw errUpdVeh;
    }

    // 3. Crear o actualizar Orden de Servicio (columnas reales de ordenes_servicio)
    const sintomasJson = {
      dias_sin_mantenimiento: payload.orden.dias_sin_mantenimiento,
      tipo_servicio: payload.orden.tipo_servicio,
      observaciones: payload.orden.observaciones || '',
      probabilidad_ia: payload.orden.probabilidad_ia,
      notas: payload.orden.sintomas
    };

    const datosOrden = {
      vehiculo_id: vehiculoId,
      tecnico_nombre: payload.orden.tecnico_asignado,
      operador_actual: this.operadorNombre(),
      rol_operador: this.rolActivo(),
      estado: payload.orden.estado,
      motivo_ingreso: payload.orden.sintomas,
      sintomas_cliente: sintomasJson,
      diagnostico_tecnico: payload.orden.diagnostico_ia,
      presupuesto_total: payload.orden.monto_total,
      detalles_json: payload.detalles
    };

    let ordenGuardada: any;
    if (payload.ordenIdExistente) {
      const { data, error } = await this.supabase
        .from('ordenes_servicio')
        .update(datosOrden)
        .eq('id', payload.ordenIdExistente)
        .select()
        .single();
      if (error) throw error;
      ordenGuardada = data;
    } else {
      const codigoOrden = `OS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const { data, error } = await this.supabase
        .from('ordenes_servicio')
        .insert({
          codigo_orden: codigoOrden,
          checklist_inspeccion: {
            luces: true,
            frenos: true,
            neumaticos: true,
            niveles: true,
            bateria: true
          },
          ...datosOrden
        })
        .select()
        .single();
      if (error) throw error;
      ordenGuardada = data;
    }

    // 4. Sincronizar orden_detalles
    try {
      await this.supabase.from('orden_detalles').delete().eq('orden_id', ordenGuardada.id);
      if (payload.detalles.length > 0) {
        await this.supabase.from('orden_detalles').insert(
          payload.detalles.map((d) => ({
            orden_id: ordenGuardada.id,
            tipo: d.tipo === 'Repuesto' ? 'Repuesto' : 'Trabajo',
            descripcion: d.descripcion,
            cantidad: 1,
            costo_unitario: d.monto
          }))
        );
      }
    } catch {
      // Respaldo garantizado en detalles_json
    }

    return { orden: ordenGuardada, clienteId, vehiculoId };
  }

  async buscarHistorialOrdenes(termino = '') {
    const { data, error } = await this.supabase
      .from('ordenes_servicio')
      .select(`
        *,
        vehiculos (
          *,
          clientes (*)
        ),
        orden_detalles (*)
      `)
      .order('fecha_ingreso', { ascending: false });

    if (error) throw error;

    const normalizados = (data || []).map((ord: any) => {
      const cli = ord.vehiculos?.clientes;
      const detalles =
        Array.isArray(ord.detalles_json) && ord.detalles_json.length > 0
          ? ord.detalles_json
          : (ord.orden_detalles || []).map((d: any) => ({
              tipo: d.tipo,
              descripcion: d.descripcion,
              monto: Number(d.costo_unitario || 0)
            }));

      return {
        ...ord,
        created_at: ord.fecha_ingreso,
        sintomas: ord.motivo_ingreso,
        tecnico_asignado: ord.tecnico_nombre,
        monto_total: Number(ord.presupuesto_total || 0),
        diagnostico_ia: ord.diagnostico_tecnico,
        probabilidad_ia: ord.sintomas_cliente?.probabilidad_ia ?? null,
        dias_sin_mantenimiento: ord.sintomas_cliente?.dias_sin_mantenimiento ?? 0,
        detalles_json: detalles,
        clientes: cli
          ? {
              ...cli,
              nombre: cli.nombre_completo,
              correo: cli.email
            }
          : null,
        vehiculos: ord.vehiculos
          ? {
              ...ord.vehiculos,
              marca: ord.vehiculos.marca_modelo,
              modelo: '',
              anio: ord.vehiculos.anio_fabricacion,
              kilometraje: ord.vehiculos.kilometraje_actual,
              tipo_unidad: ord.vehiculos.tipo
            }
          : null
      };
    });

    const q = termino.trim().toLowerCase();
    if (!q) return normalizados;

    return normalizados.filter(
      (item: any) =>
        (item.codigo_orden || '').toLowerCase().includes(q) ||
        (item.vehiculos?.placa || '').toLowerCase().includes(q) ||
        (item.clientes?.nombre || '').toLowerCase().includes(q)
    );
  }

  async actualizarEstadoOrden(ordenId: string, nuevoEstado: string) {
    const { data, error } = await this.supabase
      .from('ordenes_servicio')
      .update({
        estado: nuevoEstado,
        operador_actual: this.operadorNombre(),
        rol_operador: this.rolActivo(),
        fecha_entrega: nuevoEstado === 'Entregado' ? new Date().toISOString() : null
      })
      .eq('id', ordenId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async guardarPrediccionTriaje(
    ordenId: string,
    diagnostico: string,
    probabilidad: number,
    montoEstimado: number,
    detalles: DetalleItem[]
  ) {
    const { data: actual } = await this.supabase
      .from('ordenes_servicio')
      .select('sintomas_cliente')
      .eq('id', ordenId)
      .single();

    const sintomasActualizados = {
      ...(actual?.sintomas_cliente || {}),
      probabilidad_ia: probabilidad
    };

    const { data, error } = await this.supabase
      .from('ordenes_servicio')
      .update({
        diagnostico_tecnico: diagnostico,
        presupuesto_total: montoEstimado,
        sintomas_cliente: sintomasActualizados,
        detalles_json: detalles,
        operador_actual: this.operadorNombre(),
        rol_operador: this.rolActivo()
      })
      .eq('id', ordenId)
      .select()
      .single();
    if (error) throw error;

    try {
      await this.supabase.from('orden_detalles').delete().eq('orden_id', ordenId);
      if (detalles.length > 0) {
        await this.supabase.from('orden_detalles').insert(
          detalles.map((d) => ({
            orden_id: ordenId,
            tipo: d.tipo === 'Repuesto' ? 'Repuesto' : 'Trabajo',
            descripcion: d.descripcion,
            cantidad: 1,
            costo_unitario: d.monto
          }))
        );
      }
    } catch {
      // Respaldo en detalles_json
    }

    return data;
  }

  async obtenerMetricasClientesKMeans(termino = '') {
    const ordenes = await this.buscarHistorialOrdenes(termino);
    const mapa = new Map<string, any>();
    const anioActual = new Date().getFullYear();
    const ahora = Date.now();

    for (const ord of ordenes) {
      const placa = ord.vehiculos?.placa;
      if (!placa) continue;

      if (!mapa.has(placa)) {
        const fechaUltima = new Date(ord.created_at || ahora).getTime();
        const diasUltima = Math.max(0, Math.floor((ahora - fechaUltima) / (1000 * 60 * 60 * 24)));
        mapa.set(placa, {
          cliente_id: ord.clientes?.id || ord.vehiculos?.cliente_id,
          cliente_nombre: ord.clientes?.nombre || 'Cliente',
          placa,
          kilometraje: Number(ord.vehiculos?.kilometraje || 0),
          antiguedad: Math.max(0, anioActual - Number(ord.vehiculos?.anio || anioActual)),
          visitas_anuales: 0,
          suma_gasto: 0,
          dias_ultima_visita: diasUltima,
          segmento_actual: ord.clientes?.segmento_kmeans || null
        });
      }

      const reg = mapa.get(placa);
      reg.visitas_anuales += 1;
      reg.suma_gasto += Number(ord.monto_total || 0);
    }

    return Array.from(mapa.values()).map((r) => ({
      ...r,
      gasto_promedio: r.visitas_anuales > 0 ? Number((r.suma_gasto / r.visitas_anuales).toFixed(2)) : 0
    }));
  }

  async guardarSegmentoKMeans(clienteId: string, segmento: string, accion: string) {
    const { data, error } = await this.supabase
      .from('clientes')
      .update({
        segmento_kmeans: segmento,
        accion_recomendada: accion
      })
      .eq('id', clienteId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
}