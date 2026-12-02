import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService, DetalleItem } from '../../core/services/supabase.service';
import { MlApiService } from '../../core/services/ml-api.service';

const STORAGE_KEY_RECEPCION = 'motolibre_estado_recepcion_v1';

@Component({
  selector: 'app-recepcion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-2 max-w-7xl mx-auto">
      <div class="mb-6">
        <p class="text-xs font-mono font-bold tracking-widest text-rose-600 uppercase">
          // ORDEN DE INGRESO
        </p>
        <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          RECEPCIÓN DIGITAL DE UNIDAD
        </h1>
        <p class="text-sm text-slate-500 mt-1">
          Registra los datos del propietario, placa del vehículo y síntomas reportados directamente en Supabase.
        </p>
      </div>

      <div *ngIf="mensajeError" class="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
        {{ mensajeError }}
      </div>
      <div *ngIf="mensajeExito" class="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
        {{ mensajeExito }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div class="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
            <h2 class="text-sm font-black tracking-wider uppercase">
              01. PROPIETARIO Y FICHA DE LA UNIDAD
            </h2>
            <span class="text-xs font-mono text-slate-300">Campos * obligatorios</span>
          </div>

          <div class="p-6 space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Nombre del Cliente *</label>
                <input
                  type="text"
                  [(ngModel)]="form.nombre"
                  (ngModelChange)="guardarBorrador()"
                  placeholder="Ej. María Fernanda Rojas"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Teléfono *</label>
                <input
                  type="text"
                  [(ngModel)]="form.telefono"
                  (ngModelChange)="guardarBorrador()"
                  placeholder="Ej. 987654321"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  [(ngModel)]="form.correo"
                  (ngModelChange)="guardarBorrador()"
                  placeholder="Ej. maria.rojas@correo.com"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <hr class="border-slate-100 dark:border-slate-800" />

            <div>
              <p class="text-xs font-mono font-bold tracking-wider text-rose-600 uppercase mb-4">
                02. ESPECIFICACIONES DEL VEHÍCULO / MOTOCICLETA
              </p>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Placa del Vehículo *</label>
                  <input
                    type="text"
                    [(ngModel)]="form.placa"
                    (ngModelChange)="guardarBorrador()"
                    placeholder="Ej. ABC-123"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm uppercase focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Tipo de Unidad *</label>
                  <select
                    [(ngModel)]="form.tipo_unidad"
                    (ngModelChange)="guardarBorrador()"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  >
                    <option value="" disabled>Seleccionar tipo...</option>
                    <option value="Moto lineal">Moto lineal</option>
                    <option value="Mototaxi">Mototaxi</option>
                    <option value="Auto">Auto</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Kilometraje (KM) *</label>
                  <input
                    type="number"
                    [(ngModel)]="form.kilometraje"
                    (ngModelChange)="guardarBorrador()"
                    placeholder="Ej. 24500"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Marca *</label>
                  <input
                    type="text"
                    [(ngModel)]="form.marca"
                    (ngModelChange)="guardarBorrador()"
                    placeholder="Ej. Yamaha / Honda / Bajaj"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Modelo *</label>
                  <input
                    type="text"
                    [(ngModel)]="form.modelo"
                    (ngModelChange)="guardarBorrador()"
                    placeholder="Ej. FZ-S FI 3.0"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Año *</label>
                  <input
                    type="number"
                    [(ngModel)]="form.anio"
                    (ngModelChange)="guardarBorrador()"
                    placeholder="Ej. 2022"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>
            </div>

            <hr class="border-slate-100 dark:border-slate-800" />

            <div>
              <p class="text-xs font-mono font-bold tracking-wider text-rose-600 uppercase mb-4">
                03. MOTIVO DE INGRESO Y SÍNTOMAS REPORTADOS
              </p>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Tipo de Servicio *</label>
                  <select
                    [(ngModel)]="form.tipo_servicio"
                    (ngModelChange)="guardarBorrador()"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  >
                    <option value="" disabled>Seleccionar servicio...</option>
                    <option value="Diagnóstico General / Falla">Diagnóstico General / Falla</option>
                    <option value="Mantenimiento Preventivo">Mantenimiento Preventivo</option>
                    <option value="Sistema de Frenos">Sistema de Frenos</option>
                    <option value="Motor y Transmisión">Motor y Transmisión</option>
                    <option value="Sistema Eléctrico / Arranque">Sistema Eléctrico / Arranque</option>
                    <option value="Inyección / Carburación">Inyección / Carburación</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Técnico Asignado *</label>
                  <select
                    [(ngModel)]="form.tecnico_asignado"
                    (ngModelChange)="guardarBorrador()"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  >
                    <option value="" disabled>Seleccionar técnico...</option>
                    <option value="Luis Mendoza">Luis Mendoza</option>
                    <option value="Carlos Paredes">Carlos Paredes</option>
                    <option value="Jorge Ramírez">Jorge Ramírez</option>
                    <option value="Ana Gómez">Ana Gómez</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Días sin Mantenimiento *</label>
                  <input
                    type="number"
                    [(ngModel)]="form.dias_sin_mantenimiento"
                    (ngModelChange)="guardarBorrador()"
                    placeholder="Ej. 90"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-2">
                Indicadores de Síntomas (Triaje ML)
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
                <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                  <input type="checkbox" [(ngModel)]="sintomasChecks.ruido_frenos" (ngModelChange)="guardarBorrador()" class="rounded text-rose-600" />
                  Ruido / chirrido en frenos
                </label>
                <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                  <input type="checkbox" [(ngModel)]="sintomasChecks.vibracion_motor" (ngModelChange)="guardarBorrador()" class="rounded text-rose-600" />
                  Vibración anormal de motor
                </label>
                <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                  <input type="checkbox" [(ngModel)]="sintomasChecks.humo_escape" (ngModelChange)="guardarBorrador()" class="rounded text-rose-600" />
                  Humo excesivo en escape
                </label>
                <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                  <input type="checkbox" [(ngModel)]="sintomasChecks.falla_encendido" (ngModelChange)="guardarBorrador()" class="rounded text-rose-600" />
                  Dificultad / falla al encender
                </label>
                <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                  <input type="checkbox" [(ngModel)]="sintomasChecks.perdida_potencia" (ngModelChange)="guardarBorrador()" class="rounded text-rose-600" />
                  Pérdida de potencia / ahogo
                </label>
              </div>

              <div class="mb-4">
                <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                  Síntomas Reportados por el Cliente
                </label>
                <textarea
                  rows="3"
                  [(ngModel)]="form.sintomas_texto"
                  (ngModelChange)="guardarBorrador()"
                  placeholder="Describe ruidos, pérdida de potencia, testigos encendidos, fallas de arranque, etc."
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                  Inventario y Observaciones de Recepción
                </label>
                <input
                  type="text"
                  [(ngModel)]="form.observaciones"
                  (ngModelChange)="guardarBorrador()"
                  placeholder="Ej. Nivel de combustible 1/2, casco integral, sin rayones visibles en tanque."
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                [disabled]="procesando"
                (click)="procesarYGuardar('ia')"
                class="px-5 py-2.5 rounded-xl border-2 border-rose-500 text-rose-600 font-bold text-xs uppercase tracking-wider hover:bg-rose-50 disabled:opacity-50"
              >
                {{ procesando ? 'PROCESANDO...' : 'PREDECIR FALLA CON IA' }}
              </button>

              <div class="flex items-center gap-3">
                <button
                  type="button"
                  (click)="limpiarFormulario()"
                  class="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-xs uppercase tracking-wider hover:bg-slate-50"
                >
                  LIMPIAR
                </button>
                <button
                  type="button"
                  [disabled]="procesando"
                  (click)="procesarYGuardar('ingreso')"
                  class="px-6 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-rose-700 disabled:opacity-50"
                >
                  {{ procesando ? 'GUARDANDO...' : 'REGISTRAR ORDEN DE INGRESO' }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-6">
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <h3 class="text-sm font-black uppercase">02. PREDICCIÓN ML (RF)</h3>
              <span class="px-2 py-0.5 rounded bg-rose-950 border border-rose-700 text-rose-300 text-[10px] font-mono">
                RANDOM FOREST
              </span>
            </div>
            <div class="p-5">
              <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Completa los datos y presiona cualquier botón de acción para calcular el diagnóstico, el monto estimado y guardarlo directamente en Supabase.
              </p>
              <button
                type="button"
                [disabled]="procesando"
                (click)="procesarYGuardar('ia')"
                class="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs uppercase tracking-wider disabled:opacity-50"
              >
                {{ procesando ? 'EJECUTANDO...' : 'EJECUTAR PRE-DIAGNÓSTICO' }}
              </button>

              <div *ngIf="montoEstimado !== null" class="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-bold uppercase text-emerald-700">Monto Guardado en BD</span>
                  <span class="text-[11px] font-mono bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded">
                    {{ codigoOrdenGuardada }}
                  </span>
                </div>
                <p class="text-2xl font-black text-emerald-950">
                  S/ {{ montoEstimado | number:'1.2-2' }}
                </p>
                <p class="text-xs text-emerald-800">
                  Diagnóstico: <strong>{{ diagnosticoActual }}</strong> ({{ probabilidadActual }}%)
                </p>
                <div class="pt-2 border-t border-emerald-200 space-y-1">
                  <div *ngFor="let d of detallesActuales" class="flex justify-between text-xs text-emerald-900">
                    <span>[{{ d.tipo }}] {{ d.descripcion }}</span>
                    <span class="font-semibold">S/ {{ d.monto | number:'1.2-2' }}</span>
                  </div>
                </div>
                <div *ngIf="checklistSugerido.length > 0" class="pt-2 border-t border-emerald-200">
                  <p class="text-[11px] font-bold uppercase text-emerald-800 mb-1">Checklist Técnico Sugerido:</p>
                  <ul class="text-[11px] text-emerald-900 space-y-0.5">
                    <li *ngFor="let c of checklistSugerido">• {{ c }}</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5">
            <p class="text-xs font-mono font-bold text-slate-500 uppercase mb-3">// PROTOCOLO MOTOLIBRE</p>
            <ol class="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <li><strong class="text-rose-600 font-mono">01.</strong> Verifica placa, kilometraje y estado visual exterior con el propietario.</li>
              <li><strong class="text-rose-600 font-mono">02.</strong> Ejecuta el modelo predictivo para estimar monto y repuestos críticos.</li>
              <li><strong class="text-rose-600 font-mono">03.</strong> Guarda la orden en Supabase para habilitar el seguimiento en taller.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RecepcionComponent implements OnInit {
  form = {
    nombre: '',
    telefono: '',
    correo: '',
    placa: '',
    tipo_unidad: '',
    kilometraje: null as number | null,
    marca: '',
    modelo: '',
    anio: null as number | null,
    tipo_servicio: '',
    tecnico_asignado: '',
    dias_sin_mantenimiento: null as number | null,
    sintomas_texto: '',
    observaciones: ''
  };

  sintomasChecks = {
    ruido_frenos: false,
    vibracion_motor: false,
    humo_escape: false,
    falla_encendido: false,
    perdida_potencia: false
  };

  procesando = false;
  ordenGuardadaId: string | null = null;
  codigoOrdenGuardada = '';
  montoEstimado: number | null = null;
  diagnosticoActual = '';
  probabilidadActual = 0;
  detallesActuales: DetalleItem[] = [];
  checklistSugerido: string[] = [];
  mensajeExito = '';
  mensajeError = '';

  constructor(
    private supabaseService: SupabaseService,
    private mlApiService: MlApiService
  ) {}

  ngOnInit(): void {
    this.restaurarBorrador();
  }

  guardarBorrador(): void {
    try {
      sessionStorage.setItem(
        STORAGE_KEY_RECEPCION,
        JSON.stringify({
          form: this.form,
          sintomasChecks: this.sintomasChecks,
          ordenGuardadaId: this.ordenGuardadaId,
          codigoOrdenGuardada: this.codigoOrdenGuardada,
          montoEstimado: this.montoEstimado,
          diagnosticoActual: this.diagnosticoActual,
          probabilidadActual: this.probabilidadActual,
          detallesActuales: this.detallesActuales,
          checklistSugerido: this.checklistSugerido,
          mensajeExito: this.mensajeExito
        })
      );
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  }

  private restaurarBorrador(): void {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_RECEPCION);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.form) this.form = { ...this.form, ...saved.form };
      if (saved.sintomasChecks) this.sintomasChecks = { ...this.sintomasChecks, ...saved.sintomasChecks };
      this.ordenGuardadaId = saved.ordenGuardadaId ?? null;
      this.codigoOrdenGuardada = saved.codigoOrdenGuardada ?? '';
      this.montoEstimado = saved.montoEstimado ?? null;
      this.diagnosticoActual = saved.diagnosticoActual ?? '';
      this.probabilidadActual = saved.probabilidadActual ?? 0;
      this.detallesActuales = saved.detallesActuales ?? [];
      this.checklistSugerido = saved.checklistSugerido ?? [];
      this.mensajeExito = saved.mensajeExito ?? '';
    } catch {
      // Ignorar borrador corrupto
    }
  }

  limpiarFormulario() {
    this.form = {
      nombre: '',
      telefono: '',
      correo: '',
      placa: '',
      tipo_unidad: '',
      kilometraje: null,
      marca: '',
      modelo: '',
      anio: null,
      tipo_servicio: '',
      tecnico_asignado: '',
      dias_sin_mantenimiento: null,
      sintomas_texto: '',
      observaciones: ''
    };
    this.sintomasChecks = {
      ruido_frenos: false,
      vibracion_motor: false,
      humo_escape: false,
      falla_encendido: false,
      perdida_potencia: false
    };
    this.ordenGuardadaId = null;
    this.codigoOrdenGuardada = '';
    this.montoEstimado = null;
    this.diagnosticoActual = '';
    this.probabilidadActual = 0;
    this.detallesActuales = [];
    this.checklistSugerido = [];
    this.mensajeExito = '';
    this.mensajeError = '';
    try {
      sessionStorage.removeItem(STORAGE_KEY_RECEPCION);
    } catch {
      // Ignorar
    }
  }

  private validarObligatorios(): boolean {
    if (
      !this.form.nombre.trim() ||
      !this.form.telefono.trim() ||
      !this.form.placa.trim() ||
      !this.form.tipo_unidad.trim() ||
      this.form.kilometraje === null ||
      !this.form.marca.trim() ||
      !this.form.modelo.trim() ||
      this.form.anio === null ||
      this.form.dias_sin_mantenimiento === null
    ) {
      this.mensajeError = 'Completa los campos obligatorios (*) antes de predecir o registrar.';
      return false;
    }
    this.mensajeError = '';
    return true;
  }

  private construirResumenSintomas(): string {
    const lista: string[] = [];
    if (this.sintomasChecks.ruido_frenos) lista.push('Ruido en frenos');
    if (this.sintomasChecks.vibracion_motor) lista.push('Vibración de motor');
    if (this.sintomasChecks.humo_escape) lista.push('Humo en escape');
    if (this.sintomasChecks.falla_encendido) lista.push('Falla al encender');
    if (this.sintomasChecks.perdida_potencia) lista.push('Pérdida de potencia');
    if (this.form.sintomas_texto.trim()) lista.push(this.form.sintomas_texto.trim());
    return lista.join(' · ') || this.form.tipo_servicio || 'Revisión general';
  }

  async procesarYGuardar(modo: 'ia' | 'ingreso') {
    if (!this.validarObligatorios()) return;

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    try {
      const anioActual = new Date().getFullYear();
      const pred = await this.mlApiService.predecirTriaje({
        Kilometraje: Number(this.form.kilometraje),
        AntiguedadMoto: Math.max(0, anioActual - Number(this.form.anio)),
        DiasSinMantenimiento: Number(this.form.dias_sin_mantenimiento),
        RuidoFrenos: this.sintomasChecks.ruido_frenos ? 1 : 0,
        VibracionMotor: this.sintomasChecks.vibracion_motor ? 1 : 0,
        HumoEscape: this.sintomasChecks.humo_escape ? 1 : 0,
        FallaEncendido: this.sintomasChecks.falla_encendido ? 1 : 0,
        PerdidaPotencia: this.sintomasChecks.perdida_potencia ? 1 : 0
      });

      this.diagnosticoActual = pred.falla_mas_probable;
      this.probabilidadActual = pred.confianza_porcentaje;
      this.montoEstimado = pred.monto_estimado;
      this.detallesActuales = pred.detalles;
      this.checklistSugerido = pred.checklist_tecnico || [];

      const resBD = await this.supabaseService.guardarOrdenRecepcion({
        ordenIdExistente: this.ordenGuardadaId,
        cliente: {
          nombre: this.form.nombre,
          telefono: this.form.telefono,
          correo: this.form.correo
        },
        vehiculo: {
          placa: this.form.placa,
          tipo_unidad: this.form.tipo_unidad || 'Moto lineal',
          kilometraje: Number(this.form.kilometraje),
          marca: this.form.marca,
          modelo: this.form.modelo,
          anio: Number(this.form.anio)
        },
        orden: {
          tipo_servicio: this.form.tipo_servicio || pred.falla_mas_probable,
          tecnico_asignado: this.form.tecnico_asignado || 'Por asignar',
          dias_sin_mantenimiento: Number(this.form.dias_sin_mantenimiento),
          sintomas: this.construirResumenSintomas(),
          observaciones: this.form.observaciones,
          diagnostico_ia: pred.falla_mas_probable,
          probabilidad_ia: pred.confianza_porcentaje,
          monto_total: pred.monto_estimado,
          estado: modo === 'ingreso' ? 'En taller' : 'Presupuesto pendiente'
        },
        detalles: pred.detalles
      });

      this.ordenGuardadaId = resBD.orden.id;
      this.codigoOrdenGuardada = resBD.orden.codigo_orden;
      this.mensajeExito =
        modo === 'ingreso'
          ? `Orden ${this.codigoOrdenGuardada} registrada en Supabase · Monto: S/ ${pred.monto_estimado.toFixed(2)}.`
          : `Pre-diagnóstico IA (${pred.falla_mas_probable}) y monto S/ ${pred.monto_estimado.toFixed(2)} guardados en Supabase (${this.codigoOrdenGuardada}).`;
      this.guardarBorrador();
    } catch (err: any) {
      this.mensajeError = 'Error al guardar en Supabase: ' + (err?.message || err);
    } finally {
      this.procesando = false;
    }
  }
}