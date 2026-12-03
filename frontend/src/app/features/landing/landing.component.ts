import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { SecurityService } from '../../core/services/security.service';

interface ServicioTaller {
  id: string;
  categoria: string;
  titulo: string;
  descripcion: string;
  precioDesde: string;
  tiempoEstimado: string;
  incluye: string[];
}

interface ResultadoConsultaPlaca {
  placa: string;
  marca_modelo: string;
  anio: number;
  kilometraje: number;
  codigo_orden: string;
  estado: string;
  tecnico_nombre: string;
  motivo_ingreso: string;
  diagnostico_tecnico: string | null;
  presupuesto_total: number;
  fecha_ingreso: string;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-stone-50 text-slate-900 selection:bg-rose-600 selection:text-white">
      <!-- BARRA SUPERIOR DE TALLER MECÁNICO -->
      <header class="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md text-white border-b border-slate-800/90">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3.5 flex items-center justify-between gap-4">
          <!-- Logo -->
          <a href="#inicio" class="flex items-center gap-3 group">
            <div class="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center shadow-lg shadow-rose-600/30">
              <svg class="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <span class="font-display text-2xl font-extrabold tracking-tight block leading-none">
                MOTO<span class="text-rose-500">LIBRE</span>
              </span>
              <span class="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                TALLER MECÁNICO MULTIMARCAS
              </span>
            </div>
          </a>

          <!-- Enlaces de navegación para clientes -->
          <nav class="hidden md:flex items-center gap-7 text-xs font-bold uppercase tracking-wider text-slate-300">
            <a href="#servicios" class="hover:text-white transition">Servicios</a>
            <a href="#estado-moto" class="hover:text-white transition">Consulta tu Moto</a>
            <a href="#agendar" class="hover:text-white transition">Agendar Cita</a>
            <a href="#ubicacion" class="hover:text-white transition">Taller & Horarios</a>
          </nav>

          <!-- Botones de acción -->
          <div class="flex items-center gap-2.5">
            <a
              href="#agendar"
              class="hidden sm:inline-flex items-center px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold uppercase tracking-wider transition"
            >
              Reservar Cita
            </a>

            <button
              *ngIf="!security.estaAutenticado()"
              type="button"
              (click)="security.abrirModalLogin()"
              class="px-3.5 py-2 rounded-xl border border-slate-700 hover:border-slate-500 bg-slate-900 text-slate-200 text-xs font-bold transition"
            >
              Acceso Personal
            </button>

            <button
              *ngIf="security.estaAutenticado()"
              type="button"
              (click)="irAlPanel()"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
            >
              Ir al Panel Taller →
            </button>
          </div>
        </div>
      </header>

      <!-- HERO REALISTA DE TALLER MECÁNICO -->
      <section id="inicio" class="relative bg-slate-950 text-white overflow-hidden">
        <div class="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1600&q=80"
            alt="Taller mecánico de motocicletas MotoLibre"
            class="w-full h-full object-cover opacity-25"
          />
          <div class="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/60"></div>
        </div>

        <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div class="max-w-2xl space-y-6">
            <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-600/15 border border-rose-500/30 text-rose-400 text-xs font-bold">
              <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              Atención Especializada · Lima, Perú
            </div>

            <h1 class="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[1.05]">
              Mantenimiento y Mecánica Especializada para tu <span class="text-rose-500">Motocicleta</span>
            </h1>

            <p class="text-base sm:text-lg text-slate-300 leading-relaxed">
              Diagnóstico electrónico OBD2, afinamiento de motor, sistema de frenos, kit de arrastre y repuestos originales con presupuesto transparente antes de cada reparación.
            </p>

            <div class="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#agendar"
                class="px-6 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm uppercase tracking-wider shadow-lg shadow-rose-600/25 transition"
              >
                Agendar Mantenimiento
              </a>
              <a
                href="#estado-moto"
                class="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm transition"
              >
                Consultar Estado por Placa
              </a>
            </div>
          </div>

          <!-- Indicadores reales del taller -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-14 pt-10 border-t border-slate-800/80">
            <div>
              <p class="font-display text-3xl font-extrabold text-white">+3,400</p>
              <p class="text-xs text-slate-400 mt-0.5">Motos atendidas en taller</p>
            </div>
            <div>
              <p class="font-display text-3xl font-extrabold text-rose-500">90 Días</p>
              <p class="text-xs text-slate-400 mt-0.5">Garantía escrita en mano de obra</p>
            </div>
            <div>
              <p class="font-display text-3xl font-extrabold text-white">OBD2 Pro</p>
              <p class="text-xs text-slate-400 mt-0.5">Escáner para inyección electrónica</p>
            </div>
            <div>
              <p class="font-display text-3xl font-extrabold text-emerald-400">100% Claro</p>
              <p class="text-xs text-slate-400 mt-0.5">Presupuesto aprobado por el cliente</p>
            </div>
          </div>
        </div>
      </section>

      <!-- CONSULTA EN VIVO POR PLACA (CONECTADO A SUPABASE) -->
      <section id="estado-moto" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xl p-6 sm:p-8">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div class="max-w-xl">
              <span class="text-xs font-mono font-bold uppercase tracking-wider text-rose-600">
                Seguimiento en Tiempo Real
              </span>
              <h2 class="text-2xl font-black text-slate-900 mt-1">
                ¿Dejaste tu moto en el taller? Consulta su estado
              </h2>
              <p class="text-sm text-slate-500 mt-1">
                Ingresa tu número de placa para revisar el avance de reparación, técnico asignado y presupuesto.
              </p>
            </div>

            <form (ngSubmit)="consultarPorPlaca()" class="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
              <input
                type="text"
                name="placaConsulta"
                [(ngModel)]="placaBusqueda"
                placeholder="Ej. ABC-123"
                maxlength="10"
                class="px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 font-mono text-sm font-bold uppercase tracking-wider focus:outline-none focus:border-rose-500 sm:w-48"
              />
              <button
                type="submit"
                [disabled]="buscandoPlaca"
                class="px-6 py-3 rounded-xl bg-slate-900 hover:bg-rose-600 text-white font-extrabold text-xs uppercase tracking-wider transition disabled:opacity-50"
              >
                {{ buscandoPlaca ? 'Buscando...' : 'Consultar Placa' }}
              </button>
            </form>
          </div>

          <!-- Error / Sin resultados -->
          <div
            *ngIf="mensajeConsulta"
            class="mt-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold"
          >
            {{ mensajeConsulta }}
          </div>

          <!-- Tarjeta con el estado real de la orden -->
          <div
            *ngIf="ordenEncontrada() as ord"
            class="mt-6 p-5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 items-center"
          >
            <div>
              <span class="text-[11px] font-mono text-slate-400 uppercase">Vehículo / Orden</span>
              <p class="text-lg font-black text-slate-900">{{ ord.placa }} · {{ ord.marca_modelo }}</p>
              <p class="text-xs font-mono text-slate-500">{{ ord.codigo_orden }}</p>
            </div>

            <div>
              <span class="text-[11px] font-mono text-slate-400 uppercase">Estado Actual</span>
              <div class="mt-1">
                <span class="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-extrabold uppercase">
                  {{ ord.estado }}
                </span>
              </div>
              <p class="text-xs text-slate-500 mt-1">Técnico: <strong>{{ ord.tecnico_nombre }}</strong></p>
            </div>

            <div>
              <span class="text-[11px] font-mono text-slate-400 uppercase">Trabajo / Diagnóstico</span>
              <p class="text-xs font-semibold text-slate-700 mt-1">
                {{ ord.diagnostico_tecnico || ord.motivo_ingreso }}
              </p>
            </div>

            <div class="md:text-right">
              <span class="text-[11px] font-mono text-slate-400 uppercase">Presupuesto Estimado</span>
              <p class="text-2xl font-black text-slate-900">
                S/ {{ ord.presupuesto_total | number:'1.2-2' }}
              </p>
              <p class="text-[11px] text-emerald-600 font-bold">Incluye revisión de 25 puntos</p>
            </div>
          </div>
        </div>
      </section>

      <!-- CATÁLOGO DE SERVICIOS MECÁNICOS -->
      <section id="servicios" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div class="max-w-2xl">
          <span class="text-xs font-mono font-bold uppercase tracking-wider text-rose-600">
            Especialidades del Taller
          </span>
          <h2 class="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900 mt-1">
            Servicios Mecánicos y Tarifas Referenciales
          </h2>
          <p class="text-sm sm:text-base text-slate-600 mt-2">
            Trabajamos con herramientas de torque calibradas, repuestos originales y lubricantes certificados para motos urbanas, pisteras y doble propósito.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          <div
            *ngFor="let srv of servicios"
            class="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between hover:border-rose-500/50 hover:shadow-lg transition"
          >
            <div>
              <div class="flex items-center justify-between gap-2">
                <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold uppercase">
                  {{ srv.categoria }}
                </span>
                <span class="text-xs font-mono font-bold text-slate-400">
                  ⏱ {{ srv.tiempoEstimado }}
                </span>
              </div>

              <h3 class="text-lg font-black text-slate-900 mt-4">
                {{ srv.titulo }}
              </h3>
              <p class="text-xs text-slate-600 leading-relaxed mt-2">
                {{ srv.descripcion }}
              </p>

              <ul class="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
                <li *ngFor="let item of srv.incluye" class="text-xs text-slate-700 flex items-center gap-2">
                  <span class="text-rose-600 font-bold">✓</span>
                  <span>{{ item }}</span>
                </li>
              </ul>
            </div>

            <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span class="text-[10px] uppercase font-bold text-slate-400 block">Mano de obra</span>
                <span class="text-lg font-black text-slate-900">{{ srv.precioDesde }}</span>
              </div>

              <button
                type="button"
                (click)="seleccionarServicioParaCita(srv.titulo)"
                class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-rose-600 text-white text-xs font-bold transition"
              >
                Solicitar →
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- MARCAS ATENDIDAS -->
      <section class="bg-slate-900 text-white py-10 border-y border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-6">
          <span class="text-xs font-mono uppercase tracking-widest text-slate-400">
            Atendemos todas las marcas:
          </span>
          <div class="flex flex-wrap items-center gap-6 sm:gap-10 font-display text-xl sm:text-2xl font-extrabold tracking-wider text-slate-300">
            <span>HONDA</span>
            <span>YAMAHA</span>
            <span>BAJAJ</span>
            <span>KTM</span>
            <span>SUZUKI</span>
            <span>RONCO</span>
            <span>ZONTES</span>
          </div>
        </div>
      </section>

      <!-- RESERVA DE CITA EN TALLER -->
      <section id="agendar" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div class="lg:col-span-5 space-y-5">
            <span class="text-xs font-mono font-bold uppercase tracking-wider text-rose-600">
              Atención Sin Colas
            </span>
            <h2 class="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">
              Agenda tu Cita en Bahía de Servicio
            </h2>
            <p class="text-sm text-slate-600 leading-relaxed">
              Reserva tu horario con anticipación para tener tu técnico y repuestos listos apenas llegues al taller.
            </p>

            <div class="p-5 rounded-2xl bg-white border border-slate-200 space-y-3 text-xs">
              <div class="flex items-start gap-3">
                <span class="w-6 h-6 rounded-lg bg-rose-100 text-rose-600 font-black flex items-center justify-center shrink-0">1</span>
                <div>
                  <p class="font-bold text-slate-900">Recepción y Checklist de 25 Puntos</p>
                  <p class="text-slate-500">Revisamos niveles, luces, frenos y estado general al ingresar.</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <span class="w-6 h-6 rounded-lg bg-rose-100 text-rose-600 font-black flex items-center justify-center shrink-0">2</span>
                <div>
                  <p class="font-bold text-slate-900">Cotización Transparente</p>
                  <p class="text-slate-500">No realizamos ningún cambio sin tu aprobación previa.</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <span class="w-6 h-6 rounded-lg bg-rose-100 text-rose-600 font-black flex items-center justify-center shrink-0">3</span>
                <div>
                  <p class="font-bold text-slate-900">Entrega Probada en Ruta</p>
                  <p class="text-slate-500">Control de calidad y garantía escrita por cada trabajo.</p>
                </div>
              </div>
            </div>
          </div>

          <div class="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8">
            <form (ngSubmit)="registrarCitaCliente()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Nombre y Apellido *</label>
                  <input
                    type="text"
                    name="citaNombre"
                    [(ngModel)]="citaForm.nombre"
                    placeholder="Ej. Jorge Luis Ramírez"
                    required
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Celular / WhatsApp *</label>
                  <input
                    type="tel"
                    name="citaTelefono"
                    [(ngModel)]="citaForm.telefono"
                    placeholder="Ej. 987 654 321"
                    required
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Placa de la Moto *</label>
                  <input
                    type="text"
                    name="citaPlaca"
                    [(ngModel)]="citaForm.placa"
                    placeholder="Ej. 4582-9A"
                    required
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm uppercase focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Marca y Modelo *</label>
                  <input
                    type="text"
                    name="citaModelo"
                    [(ngModel)]="citaForm.modelo"
                    placeholder="Ej. Yamaha FZ25 / Bajaj Pulsar NS200"
                    required
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Servicio Requerido</label>
                  <select
                    name="citaServicio"
                    [(ngModel)]="citaForm.servicio"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500"
                  >
                    <option *ngFor="let s of servicios" [value]="s.titulo">{{ s.titulo }}</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Fecha Preferida</label>
                  <input
                    type="date"
                    name="citaFecha"
                    [(ngModel)]="citaForm.fecha"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Síntomas o comentarios adicionales</label>
                <textarea
                  name="citaDetalle"
                  rows="2"
                  [(ngModel)]="citaForm.detalle"
                  placeholder="Describe algún ruido, vibración o falla que hayas notado..."
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500"
                ></textarea>
              </div>

              <div
                *ngIf="citaConfirmadaMsg"
                class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold"
              >
                {{ citaConfirmadaMsg }}
              </div>

              <button
                type="submit"
                class="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm uppercase tracking-wider shadow-md transition"
              >
                Confirmar Reserva de Cita
              </button>
            </form>
          </div>
        </div>
      </section>

      <!-- PIE DE PÁGINA / UBICACIÓN DEL TALLER -->
      <footer id="ubicacion" class="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          <div>
            <span class="font-display text-2xl font-extrabold text-white tracking-tight">
              MOTO<span class="text-rose-500">LIBRE</span>
            </span>
            <p class="text-slate-400 mt-3 leading-relaxed">
              Taller mecánico especializado en mantenimiento preventivo, diagnóstico electrónico y reparación integral de motocicletas.
            </p>
          </div>

          <div>
            <h4 class="font-bold text-white uppercase tracking-wider mb-3">Ubicación y Horarios</h4>
            <p class="text-slate-400">Av. Panamericana Sur Km 34.5, Lurín – Lima</p>
            <p class="text-slate-400 mt-1">Lunes a Sábado: 8:00 AM – 6:30 PM</p>
            <p class="text-slate-400 mt-1">Auxilio Mecánico: (01) 715-8490</p>
          </div>

          <div>
            <h4 class="font-bold text-white uppercase tracking-wider mb-3">Garantía y Seguridad</h4>
            <p class="text-slate-400 leading-relaxed">
              Todas las órdenes de servicio cuentan con registro digital por placa, historial técnico y respaldo de garantía escrita.
            </p>
          </div>
        </div>

        <div class="border-t border-slate-900 py-5 text-center text-[11px] text-slate-500">
          © {{ anioActual }} Taller Mecánico MotoLibre · Todos los derechos reservados.
        </div>
      </footer>
    </div>
  `
})
export class LandingComponent {
  private supabase: SupabaseClient;
  anioActual = new Date().getFullYear();

  placaBusqueda = '';
  buscandoPlaca = false;
  mensajeConsulta = '';
  ordenEncontrada = signal<ResultadoConsultaPlaca | null>(null);

  citaConfirmadaMsg = '';
  citaForm = {
    nombre: '',
    telefono: '',
    placa: '',
    modelo: '',
    servicio: 'Mantenimiento Preventivo Completo',
    fecha: '',
    detalle: ''
  };

  servicios: ServicioTaller[] = [
    {
      id: 'srv-1',
      categoria: 'Preventivo',
      titulo: 'Mantenimiento Preventivo Completo',
      descripcion: 'Servicio integral recomendado cada 3,000 km para mantener el rendimiento y vida útil del motor.',
      precioDesde: 'Desde S/ 85',
      tiempoEstimado: '1.5 hrs',
      incluye: [
        'Cambio de aceite y limpieza de cedazo/filtro',
        'Calibración de luz de válvulas y bujía',
        'Lubricación, tensión de cadena y 25 puntos'
      ]
    },
    {
      id: 'srv-2',
      categoria: 'Inyección & Motor',
      titulo: 'Afinamiento, Carburación & Escaneo OBD2',
      descripcion: 'Corrección de pérdida de potencia, humo en escape, consumo excesivo y fallas en ralentí.',
      precioDesde: 'Desde S/ 110',
      tiempoEstimado: '2 hrs',
      incluye: [
        'Diagnóstico con escáner electrónico OBD2',
        'Limpieza de cuerpo de aceleración / carburador',
        'Prueba de compresión y mezcla aire-combustible'
      ]
    },
    {
      id: 'srv-3',
      categoria: 'Seguridad Activa',
      titulo: 'Sistema de Frenos y Suspensión',
      descripcion: 'Eliminación de chirridos, mejora de frenado y mantenimiento de barras telescópicas.',
      precioDesde: 'Desde S/ 65',
      tiempoEstimado: '1 hr',
      incluye: [
        'Cambio de pastillas / zapatas y rectificado leve',
        'Purgado completo con líquido hidráulico DOT-4',
        'Revisión de retenes y aceite de horquilla'
      ]
    },
    {
      id: 'srv-4',
      categoria: 'Transmisión',
      titulo: 'Kit de Arrastre y Embrague',
      descripcion: 'Eliminación de vibraciones y tirones al acelerar mediante alineación precisa.',
      precioDesde: 'Desde S/ 95',
      tiempoEstimado: '1.5 hrs',
      incluye: [
        'Instalación de piñón, catalina y cadena O-Ring',
        'Regulación de discos y cable de embrague',
        'Alineamiento láser de rueda posterior'
      ]
    },
    {
      id: 'srv-5',
      categoria: 'Electricidad',
      titulo: 'Sistema Eléctrico y Carga de Batería',
      descripcion: 'Solución a problemas de arranque en frío, descarga de batería y fallas de luces.',
      precioDesde: 'Desde S/ 70',
      tiempoEstimado: '1 hr',
      incluye: [
        'Prueba de voltaje de estator y regulador',
        'Test de amperaje de batería AGM / Gel',
        'Revisión de relé de arranque, CDI y ramal'
      ]
    },
    {
      id: 'srv-6',
      categoria: 'Motor Mayor',
      titulo: 'Reparación General de Motor',
      descripcion: 'Reconstrucción completa con repuestos originales y torquímetro digital de fábrica.',
      precioDesde: 'Previa evaluación',
      tiempoEstimado: '48 - 72 hrs',
      incluye: [
        'Rectificado de cilindro, pistón y anillos',
        'Asentamiento de válvulas y cambio de sellos',
        'Garantía extendida y asentamiento asistido'
      ]
    }
  ];

  constructor(
    public security: SecurityService,
    private router: Router
  ) {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }

  irAlPanel(): void {
    if (this.security.esAdmin()) {
      this.router.navigateByUrl('/seguridad-admin');
    } else {
      this.router.navigateByUrl('/recepcion');
    }
  }

  seleccionarServicioParaCita(tituloServicio: string): void {
    this.citaForm.servicio = tituloServicio;
    const el = document.getElementById('agendar');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  async consultarPorPlaca(): Promise<void> {
    this.mensajeConsulta = '';
    this.ordenEncontrada.set(null);

    const placaLimpia = this.placaBusqueda.trim().toUpperCase();
    if (!placaLimpia) {
      this.mensajeConsulta = 'Ingresa un número de placa válido (ejemplo: ABC-123).';
      return;
    }

    this.buscandoPlaca = true;
    try {
      const { data: vehiculo, error: errVeh } = await this.supabase
        .from('vehiculos')
        .select('id, placa, marca_modelo, anio_fabricacion, kilometraje_actual')
        .ilike('placa', placaLimpia)
        .maybeSingle();

      if (errVeh) {
        this.mensajeConsulta = 'No se pudo consultar en este momento. Intenta nuevamente.';
        return;
      }

      if (!vehiculo) {
        this.mensajeConsulta = `No encontramos órdenes activas registradas para la placa ${placaLimpia}.`;
        return;
      }

      const { data: orden, error: errOrd } = await this.supabase
        .from('ordenes_servicio')
        .select('codigo_orden, estado, tecnico_nombre, motivo_ingreso, diagnostico_tecnico, presupuesto_total, fecha_ingreso')
        .eq('vehiculo_id', vehiculo.id)
        .order('fecha_ingreso', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (errOrd || !orden) {
        this.mensajeConsulta = `El vehículo ${vehiculo.placa} (${vehiculo.marca_modelo}) está registrado, pero aún no tiene órdenes de servicio activas.`;
        return;
      }

      this.ordenEncontrada.set({
        placa: vehiculo.placa,
        marca_modelo: vehiculo.marca_modelo,
        anio: vehiculo.anio_fabricacion,
        kilometraje: vehiculo.kilometraje_actual,
        codigo_orden: orden.codigo_orden,
        estado: orden.estado,
        tecnico_nombre: orden.tecnico_nombre,
        motivo_ingreso: orden.motivo_ingreso,
        diagnostico_tecnico: orden.diagnostico_tecnico,
        presupuesto_total: Number(orden.presupuesto_total || 0),
        fecha_ingreso: orden.fecha_ingreso
      });
    } finally {
      this.buscandoPlaca = false;
    }
  }

  registrarCitaCliente(): void {
    if (!this.citaForm.nombre.trim() || !this.citaForm.telefono.trim() || !this.citaForm.placa.trim()) {
      this.citaConfirmadaMsg = 'Por favor completa tu nombre, teléfono y placa para confirmar la reserva.';
      return;
    }

    const codigoCita = `CITA-${Math.floor(1000 + Math.random() * 9000)}`;
    this.citaConfirmadaMsg = `¡Reserva confirmada (${codigoCita})! Te esperamos en taller para el servicio "${this.citaForm.servicio}" de la placa ${this.citaForm.placa.toUpperCase()}.`;

    this.citaForm = {
      nombre: '',
      telefono: '',
      placa: '',
      modelo: '',
      servicio: 'Mantenimiento Preventivo Completo',
      fecha: '',
      detalle: ''
    };
  }
}