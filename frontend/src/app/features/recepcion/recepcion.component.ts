import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../core/services/supabase.service';
import { MlApiService } from '../../core/services/ml-api.service';
import { RfPredictResponse } from '../../core/models/motolibre.models';

@Component({
  selector: 'app-recepcion',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold">Recepción Digital de Unidad (OE1)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">
          Captura estandarizada separando síntomas relatados por el cliente del diagnóstico técnico.
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          [formGroup]="form"
          (ngSubmit)="guardarOrden()"
          class="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5"
        >
          <h2 class="font-bold text-base border-b border-slate-200 dark:border-slate-800 pb-2">
            1. Datos del Cliente y Vehículo
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold mb-1">Nombre del Cliente *</label>
              <input formControlName="nombre_completo" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Teléfono *</label>
              <input formControlName="telefono" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Edad *</label>
              <input type="number" formControlName="edad" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label class="block text-xs font-semibold mb-1">Placa *</label>
              <input formControlName="placa" placeholder="ABC-123" class="w-full px-3 py-2 rounded-lg border uppercase dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Tipo *</label>
              <select formControlName="tipo" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm">
                <option value="Moto">Motocicleta</option>
                <option value="Auto">Automóvil</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Marca / Modelo *</label>
              <input formControlName="marca_modelo" placeholder="Honda CB190R" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Kilometraje (km) *</label>
              <input type="number" formControlName="kilometraje_actual" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold mb-1">Año Fabricación *</label>
              <input type="number" formControlName="anio_fabricacion" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Días sin Mantenimiento</label>
              <input type="number" formControlName="dias_sin_mantenimiento" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Técnico Asignado *</label>
              <select formControlName="tecnico_nombre" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm">
                <option value="Luis Mendoza">Luis Mendoza</option>
                <option value="Marco Chávez">Marco Chávez</option>
                <option value="Carlos Ríos">Carlos Ríos</option>
              </select>
            </div>
          </div>

          <h2 class="font-bold text-base border-b border-slate-200 dark:border-slate-800 pb-2 pt-2">
            2. Motivo de Ingreso y Síntomas Relatados por el Cliente
          </h2>

          <div>
            <label class="block text-xs font-semibold mb-1">Motivo Principal de Ingreso *</label>
            <input formControlName="motivo_ingreso" placeholder="Ej. Ruido al frenar" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
            <label class="flex items-center gap-2 p-2.5 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" formControlName="RuidoFrenos" />
              <span>Ruido o chirrido al frenar</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" formControlName="VibracionMotor" />
              <span>Vibración anormal en motor / cadena</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" formControlName="HumoEscape" />
              <span>Humo excesivo en el escape</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" formControlName="FallaEncendido" />
              <span>Dificultad o falla al encender</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" formControlName="PerdidaPotencia" />
              <span>Pérdida de potencia / ahogo</span>
            </label>
          </div>

          <div>
            <label class="block text-xs font-semibold mb-1">Observaciones literales del cliente</label>
            <textarea formControlName="notas" rows="2" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm"></textarea>
          </div>

          @if (mensajeError()) {
            <div class="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 text-xs">
              {{ mensajeError() }}
            </div>
          }

          <div class="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              (click)="consultarTriajeIA()"
              [disabled]="cargandoIA()"
              class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm transition"
            >
              {{ cargandoIA() ? 'Analizando síntomas...' : '🤖 Asistir con Triaje IA' }}
            </button>

            <button
              type="submit"
              [disabled]="form.invalid || guardando()"
              class="px-6 py-2.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm transition"
            >
              {{ guardando() ? 'Registrando en Supabase...' : 'Guardar Orden de Servicio' }}
            </button>
          </div>
        </form>

        <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 class="font-bold text-base flex items-center gap-2">
            <span>🧠</span> Triaje Asistido (Random Forest)
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Evalúa los síntomas antes de abrir la orden para orientar el checklist inicial del técnico.
          </p>

          @if (resultadoIA(); as res) {
            <div class="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-2">
              <div class="text-xs uppercase font-semibold text-[#1D63DC]">Falla más probable</div>
              <div class="text-lg font-extrabold">{{ res.falla_mas_probable }}</div>
              <div class="text-xs font-semibold text-emerald-500">
                Confianza estimada: {{ res.confianza_porcentaje }}%
              </div>
            </div>

            <div>
              <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Checklist Sugerido para el Técnico
              </div>
              <ul class="space-y-1.5 text-xs">
                @for (paso of res.checklist_tecnico; track paso) {
                  <li class="p-2 rounded bg-slate-100 dark:bg-slate-800">• {{ paso }}</li>
                }
              </ul>
            </div>

            <p class="text-[11px] text-amber-500 italic">
              {{ res.aviso_supervision }}
            </p>
          } @else {
            <div class="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-400">
              Marca los síntomas del cliente y presiona <strong>"Asistir con Triaje IA"</strong> para obtener una orientación preliminar.
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class RecepcionComponent {
  private fb = inject(FormBuilder);
  private supabaseService = inject(SupabaseService);
  private mlApi = inject(MlApiService);
  private router = inject(Router);

  guardando = signal(false);
  cargandoIA = signal(false);
  mensajeError = signal('');
  resultadoIA = signal<RfPredictResponse | null>(null);

  form = this.fb.group({
    nombre_completo: ['María Fernanda Rojas', Validators.required],
    telefono: ['987654321', Validators.required],
    email: ['mf.rojas@email.com'],
    edad: [28, [Validators.required, Validators.min(18), Validators.max(90)]],
    placa: ['ABC-123', Validators.required],
    tipo: ['Moto' as 'Moto' | 'Auto', Validators.required],
    marca_modelo: ['Honda CB190R', Validators.required],
    anio_fabricacion: [2022, [Validators.required, Validators.min(1995), Validators.max(2026)]],
    kilometraje_actual: [18450, [Validators.required, Validators.min(0), Validators.max(90000)]],
    dias_sin_mantenimiento: [160, [Validators.required, Validators.min(1), Validators.max(365)]],
    tecnico_nombre: ['Luis Mendoza', Validators.required],
    motivo_ingreso: ['Ruido al frenar', Validators.required],
    RuidoFrenos: [true],
    VibracionMotor: [false],
    HumoEscape: [false],
    FallaEncendido: [false],
    PerdidaPotencia: [false],
    notas: ['Chirrido metálico en rueda delantera al frenar'],
  });

  consultarTriajeIA(): void {
    const v = this.form.getRawValue();
    const antiguedad = Math.max(0, Math.min(18, 2026 - Number(v.anio_fabricacion || 2022)));
    this.cargandoIA.set(true);

    this.mlApi
      .predictFalla({
        Kilometraje: Number(v.kilometraje_actual || 0),
        AntiguedadMoto: antiguedad,
        DiasSinMantenimiento: Number(v.dias_sin_mantenimiento || 90),
        RuidoFrenos: v.RuidoFrenos ? 1 : 0,
        VibracionMotor: v.VibracionMotor ? 1 : 0,
        HumoEscape: v.HumoEscape ? 1 : 0,
        FallaEncendido: v.FallaEncendido ? 1 : 0,
        PerdidaPotencia: v.PerdidaPotencia ? 1 : 0,
      })
      .subscribe({
        next: (res) => {
          this.resultadoIA.set(res);
          this.cargandoIA.set(false);
        },
        error: () => {
          this.mensajeError.set('No se pudo conectar con la API de Python (/api/rf/predict).');
          this.cargandoIA.set(false);
        },
      });
  }

  async guardarOrden(): Promise<void> {
    if (this.form.invalid) return;
    this.guardando.set(true);
    this.mensajeError.set('');

    try {
      const v = this.form.getRawValue();
      await this.supabaseService.registrarRecepcionCompleta({
        nombre_completo: v.nombre_completo!,
        telefono: v.telefono!,
        email: v.email || '',
        edad: Number(v.edad),
        placa: v.placa!,
        tipo: v.tipo!,
        marca_modelo: v.marca_modelo!,
        anio_fabricacion: Number(v.anio_fabricacion),
        kilometraje_actual: Number(v.kilometraje_actual),
        motivo_ingreso: v.motivo_ingreso!,
        tecnico_nombre: v.tecnico_nombre!,
        sintomas_cliente: {
          RuidoFrenos: v.RuidoFrenos ? 1 : 0,
          VibracionMotor: v.VibracionMotor ? 1 : 0,
          HumoEscape: v.HumoEscape ? 1 : 0,
          FallaEncendido: v.FallaEncendido ? 1 : 0,
          PerdidaPotencia: v.PerdidaPotencia ? 1 : 0,
          notas: v.notas || '',
        },
      });
      this.router.navigate(['/ordenes']);
    } catch (err: any) {
      this.mensajeError.set(err?.message || 'Error al registrar orden en Supabase.');
    } finally {
      this.guardando.set(false);
    }
  }
}
