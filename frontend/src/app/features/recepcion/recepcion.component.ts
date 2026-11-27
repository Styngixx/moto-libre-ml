import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';
import { MlApiService } from '../../core/services/ml-api.service';
import { RfPredictResponse } from '../../core/models/motolibre.models';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-recepcion',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <span class="text-xs font-mono font-bold uppercase tracking-widest text-rose-600">
            // Orden de Ingreso
          </span>
          <h1 class="font-display font-extrabold text-4xl uppercase tracking-tight mt-0.5">
            Recepción Digital de Unidad
          </h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Registra los datos del propietario, placa del vehículo y síntomas reportados directamente en la base de datos.
          </p>
        </div>

        <button
          type="button"
          (click)="cargarEjemplo()"
          class="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-rose-500 text-xs font-bold uppercase tracking-wider transition"
        >
          Rellenar Caso Ejemplo
        </button>
      </div>

      @if (!supabaseConfigurado) {
        <div class="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs">
          <strong>Aviso de Base de Datos:</strong> Aún no has pegado tu <code class="font-mono">supabaseUrl</code> y <code class="font-mono">supabaseAnonKey</code> en <code class="font-mono">frontend/src/environments/environment.ts</code>. Configúralos para guardar en Supabase.
        </div>
      }

      @if (mensajeExito()) {
        <div class="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between gap-4">
          <span><strong>Orden Registrada:</strong> {{ mensajeExito() }}</span>
          <button
            type="button"
            (click)="mensajeExito.set(null)"
            class="font-mono text-[11px] uppercase underline hover:opacity-80"
          >
            Cerrar
          </button>
        </div>
      }

      @if (mensajeError()) {
        <div class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-4">
          <span><strong>Error:</strong> {{ mensajeError() }}</span>
          <button
            type="button"
            (click)="mensajeError.set(null)"
            class="font-mono text-[11px] uppercase underline hover:opacity-80"
          >
            Cerrar
          </button>
        </div>
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          [formGroup]="form"
          (ngSubmit)="guardarOrden()"
          class="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
        >
          <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <span class="font-display font-bold text-lg uppercase tracking-wide">01. Propietario y Ficha de la Unidad</span>
            <span class="font-mono text-[11px] text-slate-400">Campos * obligatorios</span>
          </div>

          <div class="p-6 space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Nombre del Cliente *</label>
                <input
                  formControlName="nombre_completo"
                  placeholder="Ej. María Fernanda Rojas"
                  class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Teléfono *</label>
                <input
                  formControlName="telefono"
                  placeholder="Ej. 987654321"
                  class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm font-mono focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Correo Electrónico</label>
                <input
                  type="email"
                  formControlName="email"
                  placeholder="Ej. maria.rojas@correo.com"
                  class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <hr class="border-slate-200 dark:border-slate-800" />

            <div>
              <h2 class="text-xs font-mono font-bold uppercase tracking-widest text-rose-600 mb-4">
                02. Especificaciones del Vehículo / Motocicleta
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Placa del Vehículo *</label>
                  <input
                    formControlName="placa"
                    placeholder="Ej. ABC-123"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm font-mono uppercase focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Tipo de Unidad *</label>
                  <select
                    formControlName="tipo"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                  >
                    <option value="Moto">Motocicleta</option>
                    <option value="Auto">Automóvil</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Kilometraje (km) *</label>
                  <input
                    type="number"
                    formControlName="kilometraje_actual"
                    placeholder="Ej. 24500"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm font-mono focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Marca *</label>
                  <input
                    formControlName="marca"
                    placeholder="Ej. Yamaha / Honda / Bajaj"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Modelo *</label>
                  <input
                    formControlName="modelo"
                    placeholder="Ej. FZ-S FI 3.0"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Año *</label>
                  <input
                    type="number"
                    formControlName="anio_fabricacion"
                    placeholder="Ej. 2022"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm font-mono focus:border-rose-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <hr class="border-slate-200 dark:border-slate-800" />

            <div class="space-y-4">
              <h2 class="text-xs font-mono font-bold uppercase tracking-widest text-rose-600">
                03. Motivo de Ingreso y Síntomas Reportados
              </h2>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Tipo de Servicio *</label>
                  <select
                    formControlName="tipo_servicio"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                  >
                    <option value="Diagnostico General">Diagnóstico General / Falla</option>
                    <option value="Mantenimiento Preventivo">Mantenimiento Preventivo</option>
                    <option value="Cambio de Aceite y Filtros">Cambio de Aceite y Filtros</option>
                    <option value="Sistema de Frenos y Arrastre">Sistema de Frenos y Arrastre</option>
                    <option value="Sistema Electrico">Sistema Eléctrico / Encendido</option>
                    <option value="Reparacion de Motor">Reparación de Motor / Transmisión</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Técnico Asignado *</label>
                  <select
                    formControlName="tecnico_nombre"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                  >
                    <option value="Luis Mendoza">Luis Mendoza</option>
                    <option value="Marco Chávez">Marco Chávez</option>
                    <option value="Carlos Ríos">Carlos Ríos</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Días sin Mantenimiento *</label>
                  <input
                    type="number"
                    formControlName="dias_sin_mantenimiento"
                    placeholder="Ej. 160"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm font-mono focus:border-rose-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Indicadores de Síntomas (Triaje ML)
                </label>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 cursor-pointer">
                    <input type="checkbox" formControlName="RuidoFrenos" class="accent-rose-600" />
                    <span>Ruido / chirrido en frenos</span>
                  </label>
                  <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 cursor-pointer">
                    <input type="checkbox" formControlName="VibracionMotor" class="accent-rose-600" />
                    <span>Vibración anormal de motor</span>
                  </label>
                  <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 cursor-pointer">
                    <input type="checkbox" formControlName="HumoEscape" class="accent-rose-600" />
                    <span>Humo excesivo en escape</span>
                  </label>
                  <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 cursor-pointer">
                    <input type="checkbox" formControlName="FallaEncendido" class="accent-rose-600" />
                    <span>Dificultad / falla al encender</span>
                  </label>
                  <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 cursor-pointer sm:col-span-2 lg:col-span-1">
                    <input type="checkbox" formControlName="PerdidaPotencia" class="accent-rose-600" />
                    <span>Pérdida de potencia / ahogo</span>
                  </label>
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Síntomas Reportados por el Cliente *
                </label>
                <textarea
                  rows="3"
                  formControlName="sintomas"
                  placeholder="Describe ruidos, pérdida de potencia, testigos encendidos, fallas de arranque, etc."
                  class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Inventario y Observaciones de Recepción
                </label>
                <input
                  formControlName="observaciones"
                  placeholder="Ej. Nivel de combustible 1/2, casco integral, sin rayones visibles en tanque."
                  class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div class="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              (click)="analizarConIA()"
              [disabled]="analizando()"
              class="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-rose-600 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-50"
            >
              {{ analizando() ? 'Analizando Síntomas...' : 'Predecir Falla con IA' }}
            </button>

            <div class="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="button"
                (click)="limpiarFormulario()"
                class="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold uppercase tracking-wider hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Limpiar
              </button>
              <button
                type="submit"
                [disabled]="form.invalid || guardando()"
                class="px-6 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase tracking-wider shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {{ guardando() ? 'Guardando Orden...' : 'Registrar Orden de Ingreso' }}
              </button>
            </div>
          </div>
        </form>

        <aside class="lg:col-span-4 space-y-6">
          <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div class="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <span class="font-display font-bold text-base uppercase tracking-wide">02. Predicción ML (RF)</span>
              <span class="px-2 py-0.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-400 font-mono text-[10px] uppercase">
                Random Forest
              </span>
            </div>

            <div class="p-5 space-y-4">
              @if (analizando()) {
                <div class="py-8 text-center space-y-2">
                  <div class="w-7 h-7 border-2 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p class="text-xs font-mono text-slate-500">Evaluando kilometraje y síntomas...</p>
                </div>
              } @else {
                @if (prediccion(); as pred) {
                  <div class="space-y-3">
                    <div class="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30">
                      <span class="block text-[10px] font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400">
                        Diagnóstico Preliminar Sugerido
                      </span>
                      <p class="font-display font-bold text-lg text-slate-900 dark:text-white mt-0.5">
                        {{ pred.falla_mas_probable }}
                      </p>
                    </div>

                    <div class="grid grid-cols-2 gap-3 text-xs">
                      <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                        <span class="block text-[10px] font-mono uppercase text-slate-500">Confianza</span>
                        <span class="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                          {{ pred.confianza_porcentaje | number:'1.0-1' }}%
                        </span>
                      </div>
                      <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                        <span class="block text-[10px] font-mono uppercase text-slate-500">Placa</span>
                        <span class="font-mono font-bold text-sm truncate block uppercase">
                          {{ form.value.placa || 'SIN PLACA' }}
                        </span>
                      </div>
                    </div>

                    @if (pred.checklist_tecnico.length) {
                      <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                        <span class="block text-[10px] font-mono uppercase text-slate-500">Checklist Sugerido</span>
                        <ul class="space-y-1 text-slate-700 dark:text-slate-300">
                          @for (paso of pred.checklist_tecnico; track paso) {
                            <li>• {{ paso }}</li>
                          }
                        </ul>
                      </div>
                    }

                    @if (pred.aviso_supervision) {
                      <p class="text-[11px] text-amber-600 dark:text-amber-400 italic leading-relaxed">
                        {{ pred.aviso_supervision }}
                      </p>
                    }
                  </div>
                } @else {
                  <div class="py-4 space-y-3 text-xs text-slate-500 dark:text-slate-400">
                    <p class="leading-relaxed">
                      Completa la <strong class="text-slate-700 dark:text-slate-200">placa</strong>, <strong class="text-slate-700 dark:text-slate-200">kilometraje</strong> y <strong class="text-slate-700 dark:text-slate-200">síntomas</strong> para obtener una clasificación preliminar automática antes de asignar técnico.
                    </p>
                    <button
                      type="button"
                      (click)="analizarConIA()"
                      class="w-full py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold uppercase tracking-wider text-[11px] transition"
                    >
                      Ejecutar Pre-Diagnóstico
                    </button>
                  </div>
                }
              }
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 class="text-xs font-mono font-bold uppercase tracking-widest text-slate-500">
              // Protocolo MotoLibre
            </h3>
            <ul class="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li class="flex items-start gap-2">
                <span class="font-mono font-bold text-rose-600">01.</span>
                <span>Verifica placa, kilometraje y estado visual exterior con el propietario.</span>
              </li>
              <li class="flex items-start gap-2">
                <span class="font-mono font-bold text-rose-600">02.</span>
                <span>Ejecuta el modelo predictivo para estimar tiempos y repuestos críticos.</span>
              </li>
              <li class="flex items-start gap-2">
                <span class="font-mono font-bold text-rose-600">03.</span>
                <span>Guarda la orden en Supabase para habilitar el seguimiento en taller.</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  `,
})
export class RecepcionComponent {
  private readonly fb = inject(FormBuilder);
  private readonly supabaseService = inject(SupabaseService);
  private readonly mlApiService = inject(MlApiService);

  guardando = signal(false);
  analizando = signal(false);
  prediccion = signal<RfPredictResponse | null>(null);
  mensajeExito = signal<string | null>(null);
  mensajeError = signal<string | null>(null);

  get supabaseConfigurado(): boolean {
    return (
      Boolean(environment.supabaseUrl) &&
      !environment.supabaseUrl.includes('tu-proyecto') &&
      Boolean(environment.supabaseAnonKey) &&
      !environment.supabaseAnonKey.includes('tu_anon_public_key')
    );
  }

  form = this.fb.group({
    nombre_completo: ['', [Validators.required, Validators.minLength(3)]],
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9]{9}$/)]],
    email: ['', [Validators.email]],
    placa: ['', [Validators.required, Validators.minLength(5)]],
    tipo: ['Moto' as 'Moto' | 'Auto', Validators.required],
    marca: ['', Validators.required],
    modelo: ['', Validators.required],
    anio_fabricacion: [2022, [Validators.required, Validators.min(1980), Validators.max(2027)]],
    kilometraje_actual: [null as number | null, [Validators.required, Validators.min(0)]],
    tipo_servicio: ['Diagnostico General', Validators.required],
    tecnico_nombre: ['Luis Mendoza', Validators.required],
    dias_sin_mantenimiento: [160, [Validators.required, Validators.min(1), Validators.max(365)]],
    RuidoFrenos: [false],
    VibracionMotor: [false],
    HumoEscape: [false],
    FallaEncendido: [false],
    PerdidaPotencia: [false],
    sintomas: ['', [Validators.required, Validators.minLength(10)]],
    observaciones: [''],
  });

  cargarEjemplo(): void {
    this.mensajeExito.set(null);
    this.mensajeError.set(null);
    this.prediccion.set(null);

    this.form.patchValue({
      nombre_completo: 'María Fernanda Rojas',
      telefono: '987654321',
      email: 'maria.rojas@correo.com',
      placa: 'ABC-123',
      tipo: 'Moto',
      marca: 'Yamaha',
      modelo: 'FZ-S FI 3.0',
      anio_fabricacion: 2022,
      kilometraje_actual: 24500,
      tipo_servicio: 'Diagnostico General',
      tecnico_nombre: 'Luis Mendoza',
      dias_sin_mantenimiento: 160,
      RuidoFrenos: false,
      VibracionMotor: true,
      HumoEscape: false,
      FallaEncendido: false,
      PerdidaPotencia: true,
      sintomas: 'Pérdida de potencia al subir pendientes, tironeos al acelerar en tercera marcha y sonido metálico leve en la zona de transmisión.',
      observaciones: 'Ingresa con casco integral, tarjeta de propiedad digital y 1/2 tanque de combustible.',
    });
  }

  limpiarFormulario(): void {
    this.form.reset({
      tipo: 'Moto',
      anio_fabricacion: 2022,
      tipo_servicio: 'Diagnostico General',
      tecnico_nombre: 'Luis Mendoza',
      dias_sin_mantenimiento: 160,
      RuidoFrenos: false,
      VibracionMotor: false,
      HumoEscape: false,
      FallaEncendido: false,
      PerdidaPotencia: false,
    });
    this.prediccion.set(null);
    this.mensajeExito.set(null);
    this.mensajeError.set(null);
  }

  analizarConIA(): void {
    const v = this.form.getRawValue();
    const antiguedad = Math.max(0, Math.min(18, 2026 - Number(v.anio_fabricacion || 2022)));

    this.mensajeError.set(null);
    this.analizando.set(true);

    this.mlApiService
      .predictFalla({
        Kilometraje: Number(v.kilometraje_actual) || 0,
        AntiguedadMoto: antiguedad,
        DiasSinMantenimiento: Number(v.dias_sin_mantenimiento) || 90,
        RuidoFrenos: v.RuidoFrenos ? 1 : 0,
        VibracionMotor: v.VibracionMotor ? 1 : 0,
        HumoEscape: v.HumoEscape ? 1 : 0,
        FallaEncendido: v.FallaEncendido ? 1 : 0,
        PerdidaPotencia: v.PerdidaPotencia ? 1 : 0,
      })
      .subscribe({
        next: (res: RfPredictResponse) => {
          this.prediccion.set(res);
          this.analizando.set(false);
        },
        error: (err: unknown) => {
          console.error('Error al consultar ML API:', err);
          this.mensajeError.set('No se pudo conectar con el servicio de predicción ML. Verifica que el backend Python esté activo.');
          this.analizando.set(false);
        },
      });
  }

  async guardarOrden(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.mensajeError.set('Completa todos los campos obligatorios marcados con *.');
      return;
    }

    if (!this.supabaseConfigurado) {
      this.mensajeError.set('Configura primero las credenciales de Supabase en environment.ts.');
      return;
    }

    this.guardando.set(true);
    this.mensajeError.set(null);
    this.mensajeExito.set(null);

    try {
      const raw = this.form.getRawValue();
      const placaFormateada = raw.placa?.toUpperCase().trim() ?? '';
      const clienteNombre = raw.nombre_completo?.trim() ?? '';
      const marcaModelo = `${raw.marca?.trim() ?? ''} ${raw.modelo?.trim() ?? ''}`.trim();
      const notasCompletas = [raw.sintomas?.trim(), raw.observaciones?.trim()]
        .filter(Boolean)
        .join(' | Obs: ');

      const ordenCreada = await this.supabaseService.registrarRecepcionCompleta({
        nombre_completo: clienteNombre,
        telefono: raw.telefono?.trim() ?? '',
        email: raw.email?.trim() ?? '',
        placa: placaFormateada,
        tipo: raw.tipo ?? 'Moto',
        marca_modelo: marcaModelo,
        anio_fabricacion: Number(raw.anio_fabricacion) || 2022,
        kilometraje_actual: Number(raw.kilometraje_actual) || 0,
        motivo_ingreso: `[${raw.tipo_servicio}] ${raw.sintomas?.trim() ?? ''}`,
        tecnico_nombre: raw.tecnico_nombre ?? 'Luis Mendoza',
        sintomas_cliente: {
          RuidoFrenos: raw.RuidoFrenos ? 1 : 0,
          VibracionMotor: raw.VibracionMotor ? 1 : 0,
          HumoEscape: raw.HumoEscape ? 1 : 0,
          FallaEncendido: raw.FallaEncendido ? 1 : 0,
          PerdidaPotencia: raw.PerdidaPotencia ? 1 : 0,
          dias_sin_mantenimiento: Number(raw.dias_sin_mantenimiento) || 0,
          notas: notasCompletas,
        },
      });

      this.limpiarFormulario();
      this.mensajeExito.set(
        `Orden ${ordenCreada.codigo_orden} (${placaFormateada}) registrada correctamente para ${clienteNombre}.`
      );
    } catch (error: unknown) {
      console.error('Error guardando orden en Supabase:', error);
      const mensaje =
        error instanceof Error
          ? error.message
          : typeof error === 'object' && error !== null && 'message' in error
            ? String((error as { message: unknown }).message)
            : 'Ocurrió un error al registrar la orden en Supabase.';
      this.mensajeError.set(mensaje);
    } finally {
      this.guardando.set(false);
    }
  }
}