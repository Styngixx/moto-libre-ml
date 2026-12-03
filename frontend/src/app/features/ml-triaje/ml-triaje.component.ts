import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import Chart from 'chart.js/auto';
import { SupabaseService } from '../../core/services/supabase.service';
import { MlApiService, TriajeResultadoCompleto } from '../../core/services/ml-api.service';
import { RfMetricsResponse } from '../../core/models/motolibre.models';

const STORAGE_KEY_TRIAJE = 'motolibre_estado_triaje_v1';

@Component({
  selector: 'app-ml-triaje',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-2 pt-6 max-w-7xl mx-auto space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Triaje Asistido de Fallas (Random Forest)
          </h1>
          <p class="text-sm text-slate-500 mt-1">
            Modelo supervisado entrenado con 150 árboles para orientar al técnico sin reemplazar su criterio.
          </p>
        </div>

        <div *ngIf="metrics() as m" class="flex flex-wrap gap-2 text-xs font-bold">
          <span class="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600">
            Exactitud Test: {{ m.accuracy_porcentaje }}% ({{ m.umbral_aprobado ? 'APROBADO >= 80%' : 'AJUSTAR' }})
          </span>
          <span class="px-3 py-1.5 rounded-xl bg-blue-500/15 text-blue-600">
            AUC ROC Macro: {{ m.auc_macro }}
          </span>
        </div>
      </div>

      <!-- Buscador conectado a Supabase -->
      <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <label class="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-2">
          Buscar Unidad / Orden en Supabase (Autorrellenar Campos)
        </label>
        <input
          type="text"
          [(ngModel)]="busquedaBD"
          (focus)="mostrarListaBD = true"
          (input)="filtrarOrdenesBD()"
          placeholder="Buscar por placa, código de orden o cliente..."
          class="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-blue-600"
        />
        <div
          *ngIf="mostrarListaBD && ordenesFiltradas.length > 0"
          class="mt-2 border border-slate-200 dark:border-slate-700 rounded-xl divide-y max-h-48 overflow-y-auto bg-white dark:bg-slate-900"
        >
          <button
            type="button"
            *ngFor="let item of ordenesFiltradas"
            (click)="seleccionarOrden(item)"
            class="w-full px-4 py-2.5 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between"
          >
            <span>
              <strong>{{ item.vehiculos?.placa }}</strong> ·
              {{ item.vehiculos?.marca }} {{ item.vehiculos?.modelo }} — {{ item.clientes?.nombre }}
            </span>
            <span class="font-mono text-blue-600">{{ item.codigo_orden }}</span>
          </button>
        </div>
      </div>

      <div *ngIf="mensajeGuardado" class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
        {{ mensajeGuardado }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Panel izquierdo -->
        <div class="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-black">1. Datos y Síntomas de la Unidad (X)</h2>
            <button
              type="button"
              (click)="limpiarTriaje()"
              class="text-[11px] font-bold uppercase text-slate-400 hover:text-rose-600"
            >
              Limpiar
            </button>
          </div>

          <div class="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label class="block font-semibold mb-1">Kilometraje</label>
              <input type="number" [(ngModel)]="kilometraje" (ngModelChange)="guardarEstado()" placeholder="Ej. 18450" class="w-full px-2.5 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Antigüedad (años)</label>
              <input type="number" [(ngModel)]="antiguedad" (ngModelChange)="guardarEstado()" placeholder="Ej. 4" class="w-full px-2.5 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Días s/ Mant.</label>
              <input type="number" [(ngModel)]="dias_sin_mantenimiento" (ngModelChange)="guardarEstado()" placeholder="Ej. 90" class="w-full px-2.5 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
          </div>

          <div class="space-y-2 text-xs">
            <label class="flex items-center gap-2 p-2.5 rounded-xl border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [(ngModel)]="checks.ruido_frenos" (ngModelChange)="guardarEstado()" />
              <span>Ruido o chirrido al frenar</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [(ngModel)]="checks.vibracion_motor" (ngModelChange)="guardarEstado()" />
              <span>Vibración anormal en motor / cadena</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [(ngModel)]="checks.humo_escape" (ngModelChange)="guardarEstado()" />
              <span>Humo excesivo en el escape</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [(ngModel)]="checks.falla_encendido" (ngModelChange)="guardarEstado()" />
              <span>Dificultad o falla al encender</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [(ngModel)]="checks.perdida_potencia" (ngModelChange)="guardarEstado()" />
              <span>Pérdida de potencia / ahogo</span>
            </label>
          </div>

          <button
            type="button"
            (click)="ejecutarPrediccion()"
            class="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider transition"
          >
            PREDECIR FALLA (TRIAJE)
          </button>

          <div *ngIf="prediccion() as pred" class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2 border border-slate-200 dark:border-slate-700">
            <div class="flex justify-between items-center">
              <span class="text-xs font-bold text-blue-600">Falla Sugerida:</span>
              <span class="text-xs font-bold text-emerald-600">{{ pred.confianza_porcentaje }}% confianza</span>
            </div>
            <div class="text-base font-extrabold">{{ pred.falla_mas_probable }}</div>
            <div class="text-xs font-bold text-slate-600 dark:text-slate-300">
              Presupuesto estimado: S/ {{ pred.monto_estimado | number:'1.2-2' }}
            </div>
            <ul class="text-xs space-y-1 pt-1">
              <li *ngFor="let item of pred.checklist_tecnico">• {{ item }}</li>
            </ul>
          </div>
        </div>

        <!-- Panel derecho: Gráficas reales Chart.js + Matrices -->
        <div class="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="cambiarTab('probabilidades')"
              [ngClass]="tabActiva() === 'probabilidades' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700'"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border"
            >
              Probabilidades Triaje
            </button>
            <button
              type="button"
              (click)="cambiarTab('confusion')"
              [ngClass]="tabActiva() === 'confusion' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700'"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border"
            >
              Matriz de Confusión
            </button>
            <button
              type="button"
              (click)="cambiarTab('fpfn')"
              [ngClass]="tabActiva() === 'fpfn' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700'"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border"
            >
              Verdaderos y Falsos (VP/FP/FN/VN)
            </button>
            <button
              type="button"
              (click)="cambiarTab('roc')"
              [ngClass]="tabActiva() === 'roc' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700'"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border"
            >
              Curva ROC (AUC)
            </button>
            <button
              type="button"
              (click)="cambiarTab('importancia')"
              [ngClass]="tabActiva() === 'importancia' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700'"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border"
            >
              Importancia Vars.
            </button>
          </div>

          <div *ngIf="tabActiva() === 'probabilidades' && !prediccion()" class="py-24 text-center text-xs text-slate-400">
            Selecciona una unidad de la base de datos o ingresa los parámetros y presiona <strong>PREDECIR FALLA (TRIAJE)</strong>.
          </div>

          <!-- Matriz de Confusión -->
          <div *ngIf="tabActiva() === 'confusion' && metrics() as m" class="overflow-x-auto pt-2">
            <p class="text-xs font-bold mb-2">
              Matriz de Confusión (n = {{ m.total_test }} pruebas · Exactitud {{ m.accuracy_porcentaje }}%)
            </p>
            <table class="w-full text-xs text-center border-collapse">
              <thead>
                <tr>
                  <th class="p-2 border dark:border-slate-700 bg-slate-100 dark:bg-slate-800">Real \ Predicha</th>
                  <th *ngFor="let etq of m.etiquetas_cortas" class="p-2 border dark:border-slate-700 bg-slate-100 dark:bg-slate-800">{{ etq }}</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let fila of m.matriz_confusion; let i = index">
                  <td class="p-2 border dark:border-slate-700 font-bold text-left">{{ m.etiquetas_cortas[i] }}</td>
                  <td
                    *ngFor="let celda of fila; let j = index"
                    [ngClass]="{
                      'bg-blue-600 text-white': i === j && celda > 0,
                      'bg-amber-500/20': i !== j && celda > 0
                    }"
                    class="p-2.5 border dark:border-slate-700 font-mono font-bold"
                  >
                    {{ celda }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Cuadrantes VP/FP/FN/VN -->
          <div *ngIf="tabActiva() === 'fpfn' && metrics() as m" class="space-y-4 pt-1">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p class="text-xs font-bold text-slate-600 dark:text-slate-300">
                Matriz de Clasificación Binaria (One-vs-Rest · n = {{ m.total_test }} pruebas)
              </p>
              <select
                [ngModel]="claseSeleccionadaVpFn()"
                (ngModelChange)="cambiarClaseVpFn($event)"
                class="px-3 py-1.5 rounded-lg border bg-white dark:bg-slate-800 dark:border-slate-700 text-xs font-bold"
              >
                <option value="GLOBAL">Consolidado Todas las Clases</option>
                <option *ngFor="let c of m.metricas_clases" [value]="c.clase">{{ c.etiqueta_corta }} ({{ c.clase }})</option>
              </select>
            </div>

            <div *ngIf="cuadrantesVpFn() as q" class="grid grid-cols-2 gap-3 text-center max-w-lg mx-auto">
              <div class="bg-[#4D7C32] text-white p-5 rounded-xl">
                <span class="text-sm font-extrabold block">Verdaderos Positivos (VP)</span>
                <span class="text-2xl font-mono font-black mt-1 block">{{ q.vp }}</span>
              </div>
              <div class="bg-[#DC2626] text-white p-5 rounded-xl">
                <span class="text-sm font-extrabold block">Falsos Positivos (FP)</span>
                <span class="text-2xl font-mono font-black mt-1 block">{{ q.fp }}</span>
              </div>
              <div class="bg-[#DC2626] text-white p-5 rounded-xl">
                <span class="text-sm font-extrabold block">Falsos Negativos (FN)</span>
                <span class="text-2xl font-mono font-black mt-1 block">{{ q.fn }}</span>
              </div>
              <div class="bg-[#4D7C32] text-white p-5 rounded-xl">
                <span class="text-sm font-extrabold block">Verdaderos Negativos (VN)</span>
                <span class="text-2xl font-mono font-black mt-1 block">{{ q.vn }}</span>
              </div>
            </div>
          </div>

          <div
            [hidden]="tabActiva() === 'confusion' || tabActiva() === 'fpfn' || (tabActiva() === 'probabilidades' && !prediccion())"
            class="relative h-80 w-full"
          >
            <canvas #rfCanvas></canvas>
          </div>
        </div>
      </div>
    </div>
  `
})
export class MlTriajeComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('rfCanvas') rfCanvas!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;
  private navSub?: Subscription;

  metrics = signal<RfMetricsResponse | null>(null);
  prediccion = signal<TriajeResultadoCompleto | null>(null);
  tabActiva = signal<'probabilidades' | 'confusion' | 'fpfn' | 'roc' | 'importancia'>('probabilidades');
  claseSeleccionadaVpFn = signal<string>('GLOBAL');

  busquedaBD = '';
  mostrarListaBD = false;
  todasLasOrdenes: any[] = [];
  ordenesFiltradas: any[] = [];
  ordenSeleccionadaId: string | null = null;
  mensajeGuardado = '';

  kilometraje: number | null = null;
  antiguedad: number | null = null;
  dias_sin_mantenimiento: number | null = null;
  checks = {
    ruido_frenos: false,
    vibracion_motor: false,
    humo_escape: false,
    falla_encendido: false,
    perdida_potencia: false
  };

  cuadrantesVpFn = computed(() => {
    const m = this.metrics();
    if (!m) return null;
    const sel = this.claseSeleccionadaVpFn();
    if (sel === 'GLOBAL') {
      return m.metricas_clases.reduce(
        (acc, item) => ({
          vp: acc.vp + item.vp,
          fp: acc.fp + item.fp,
          fn: acc.fn + item.fn,
          vn: acc.vn + item.vn
        }),
        { vp: 0, fp: 0, fn: 0, vn: 0 }
      );
    }
    const encontrada = m.metricas_clases.find((c) => c.clase === sel);
    return encontrada ? { vp: encontrada.vp, fp: encontrada.fp, fn: encontrada.fn, vn: encontrada.vn } : null;
  });

  constructor(
    private supabaseService: SupabaseService,
    private mlApi: MlApiService,
    private router: Router
  ) {}

  async ngOnInit() {
    this.restaurarEstado();
    const [m, ordenes] = await Promise.all([
      this.mlApi.obtenerMetricasRf(),
      this.supabaseService.buscarHistorialOrdenes('')
    ]);
    this.metrics.set(m);
    this.todasLasOrdenes = ordenes;
    this.ordenesFiltradas = [...ordenes];
    setTimeout(() => this.renderizarGrafico(), 100);

    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(async (e) => {
        if (e.urlAfterRedirects.startsWith('/ml-triaje')) {
          const nuevas = await this.supabaseService.buscarHistorialOrdenes('');
          this.todasLasOrdenes = nuevas;
          if (!this.busquedaBD.trim()) {
            this.ordenesFiltradas = [...nuevas];
          }
          setTimeout(() => {
            this.renderizarGrafico();
            this.chart?.resize();
          }, 60);
        }
      });
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.renderizarGrafico(), 150);
  }

  ngOnDestroy(): void {
    this.navSub?.unsubscribe();
    this.chart?.destroy();
  }

  guardarEstado(): void {
    try {
      sessionStorage.setItem(
        STORAGE_KEY_TRIAJE,
        JSON.stringify({
          busquedaBD: this.busquedaBD,
          ordenSeleccionadaId: this.ordenSeleccionadaId,
          mensajeGuardado: this.mensajeGuardado,
          kilometraje: this.kilometraje,
          antiguedad: this.antiguedad,
          dias_sin_mantenimiento: this.dias_sin_mantenimiento,
          checks: this.checks,
          prediccion: this.prediccion(),
          tabActiva: this.tabActiva(),
          claseSeleccionadaVpFn: this.claseSeleccionadaVpFn()
        })
      );
    } catch {
      // Ignorar
    }
  }

  private restaurarEstado(): void {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_TRIAJE);
      if (!raw) return;
      const s = JSON.parse(raw);
      this.busquedaBD = s.busquedaBD ?? '';
      this.ordenSeleccionadaId = s.ordenSeleccionadaId ?? null;
      this.mensajeGuardado = s.mensajeGuardado ?? '';
      this.kilometraje = s.kilometraje ?? null;
      this.antiguedad = s.antiguedad ?? null;
      this.dias_sin_mantenimiento = s.dias_sin_mantenimiento ?? null;
      if (s.checks) this.checks = { ...this.checks, ...s.checks };
      if (s.prediccion) this.prediccion.set(s.prediccion);
      if (s.tabActiva) this.tabActiva.set(s.tabActiva);
      if (s.claseSeleccionadaVpFn) this.claseSeleccionadaVpFn.set(s.claseSeleccionadaVpFn);
    } catch {
      // Ignorar
    }
  }

  limpiarTriaje(): void {
    this.busquedaBD = '';
    this.ordenSeleccionadaId = null;
    this.mensajeGuardado = '';
    this.kilometraje = null;
    this.antiguedad = null;
    this.dias_sin_mantenimiento = null;
    this.checks = {
      ruido_frenos: false,
      vibracion_motor: false,
      humo_escape: false,
      falla_encendido: false,
      perdida_potencia: false
    };
    this.prediccion.set(null);
    this.chart?.destroy();
    try {
      sessionStorage.removeItem(STORAGE_KEY_TRIAJE);
    } catch {
      // Ignorar
    }
  }

  filtrarOrdenesBD() {
    this.mostrarListaBD = true;
    this.guardarEstado();
    const q = this.busquedaBD.trim().toLowerCase();
    if (!q) {
      this.ordenesFiltradas = [...this.todasLasOrdenes];
      return;
    }
    this.ordenesFiltradas = this.todasLasOrdenes.filter((o: any) =>
      (o.vehiculos?.placa || '').toLowerCase().includes(q) ||
      (o.codigo_orden || '').toLowerCase().includes(q) ||
      (o.clientes?.nombre || '').toLowerCase().includes(q)
    );
  }

  seleccionarOrden(item: any) {
    this.ordenSeleccionadaId = item.id;
    const anioActual = new Date().getFullYear();

    this.kilometraje = Number(item.vehiculos?.kilometraje ?? 0);
    this.antiguedad = Math.max(0, anioActual - Number(item.vehiculos?.anio ?? anioActual));
    this.dias_sin_mantenimiento = Number(item.dias_sin_mantenimiento ?? 0);

    const sint = (item.sintomas || '').toLowerCase();
    this.checks = {
      ruido_frenos: sint.includes('freno'),
      vibracion_motor: sint.includes('vibraci') || sint.includes('motor'),
      humo_escape: sint.includes('humo') || sint.includes('escape'),
      falla_encendido: sint.includes('encend') || sint.includes('arranque'),
      perdida_potencia: sint.includes('potencia') || sint.includes('ahogo')
    };

    this.busquedaBD = `${item.vehiculos?.placa} · ${item.clientes?.nombre} (${item.codigo_orden})`;
    this.mostrarListaBD = false;
    this.guardarEstado();
  }

  async ejecutarPrediccion() {
    if (this.kilometraje === null || this.antiguedad === null || this.dias_sin_mantenimiento === null) {
      return;
    }

    const res = await this.mlApi.predecirTriaje({
      Kilometraje: Number(this.kilometraje),
      AntiguedadMoto: Number(this.antiguedad),
      DiasSinMantenimiento: Number(this.dias_sin_mantenimiento),
      RuidoFrenos: this.checks.ruido_frenos ? 1 : 0,
      VibracionMotor: this.checks.vibracion_motor ? 1 : 0,
      HumoEscape: this.checks.humo_escape ? 1 : 0,
      FallaEncendido: this.checks.falla_encendido ? 1 : 0,
      PerdidaPotencia: this.checks.perdida_potencia ? 1 : 0
    });

    this.prediccion.set(res);
    setTimeout(() => this.renderizarGrafico(), 50);

    if (this.ordenSeleccionadaId) {
      await this.supabaseService.guardarPrediccionTriaje(
        this.ordenSeleccionadaId,
        res.falla_mas_probable,
        res.confianza_porcentaje,
        res.monto_estimado,
        res.detalles
      );
      this.mensajeGuardado = `Diagnóstico (${res.falla_mas_probable}) y monto S/ ${res.monto_estimado.toFixed(2)} actualizados en Supabase.`;
    }
    this.guardarEstado();
  }

  cambiarTab(tab: 'probabilidades' | 'confusion' | 'fpfn' | 'roc' | 'importancia') {
    this.tabActiva.set(tab);
    this.guardarEstado();
    if (tab !== 'confusion' && tab !== 'fpfn') {
      setTimeout(() => this.renderizarGrafico(), 50);
    }
  }

  cambiarClaseVpFn(clase: string): void {
    this.claseSeleccionadaVpFn.set(clase);
    this.guardarEstado();
  }

  private renderizarGrafico(): void {
    if (!this.rfCanvas?.nativeElement) return;
    this.chart?.destroy();
    const ctx = this.rfCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const tab = this.tabActiva();
    const m = this.metrics();
    const pred = this.prediccion();
    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#F8FAFC' : '#0F172A';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.35)';

    if (tab === 'probabilidades' && pred) {
      this.chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: pred.ranking_probabilidades.map((r) => r.falla),
          datasets: [
            {
              label: 'Probabilidad (%)',
              data: pred.ranking_probabilidades.map((r) => r.probabilidad),
              backgroundColor: pred.ranking_probabilidades.map((_, idx) => (idx === 0 ? '#1D63DC' : '#94A3B8')),
              borderRadius: 6
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          scales: { x: { max: 100 } }
        }
      });
    } else if (tab === 'roc' && m) {
      const colores = ['#1D63DC', '#DC2626', '#059669', '#D97706', '#7C3AED'];
      const datasets: any[] = m.curvas_roc.map((c, idx) => ({
        label: `${c.etiqueta_corta} (AUC = ${Number(c.auc).toFixed(3)})`,
        data: c.fpr.map((x, k) => ({ x, y: c.tpr[k] })),
        borderColor: colores[idx % colores.length],
        backgroundColor: colores[idx % colores.length],
        borderWidth: 2.3,
        stepped: 'after',
        fill: false,
        pointRadius: 0,
        pointHoverRadius: 4,
        tension: 0
      }));

      const micro = (m as any).micro_promedio;
      if (micro?.fpr && micro?.tpr) {
        datasets.push({
          label: `Micro-promedio (AUC = ${Number(micro.auc).toFixed(3)})`,
          data: micro.fpr.map((x: number, k: number) => ({ x, y: micro.tpr[k] })),
          borderColor: isDark ? '#F8FAFC' : '#0F172A',
          backgroundColor: isDark ? '#F8FAFC' : '#0F172A',
          borderWidth: 2.5,
          borderDash: [2, 4],
          stepped: 'after',
          fill: false,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0
        });
      }

      datasets.push({
        label: 'Azar (AUC = 0.500)',
        data: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
        borderColor: '#94A3B8',
        backgroundColor: '#94A3B8',
        borderWidth: 1.8,
        borderDash: [6, 5],
        fill: false,
        pointRadius: 0,
        tension: 0
      });

      this.chart = new Chart(ctx, {
        type: 'line',
        data: { datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: true,
              text: `Curva ROC Multiclase (One-vs-Rest) · AUC Macro = ${Number(m.auc_macro).toFixed(3)}`,
              color: textColor,
              font: { size: 13, weight: 'bold' }
            },
            legend: {
              position: 'top',
              labels: {
                usePointStyle: true,
                pointStyle: 'line',
                boxWidth: 26,
                color: textColor,
                font: { size: 11, weight: 'bold' }
              }
            }
          },
          scales: {
            x: {
              type: 'linear',
              min: 0,
              max: 1,
              title: {
                display: true,
                text: 'Tasa de Falsos Positivos (FPR)',
                color: textColor,
                font: { weight: 'bold' }
              },
              ticks: { color: textColor },
              grid: { color: gridColor }
            },
            y: {
              min: 0,
              max: 1.03,
              title: {
                display: true,
                text: 'Tasa de Verdaderos Positivos (TPR / Sensibilidad)',
                color: textColor,
                font: { weight: 'bold' }
              },
              ticks: { color: textColor },
              grid: { color: gridColor }
            }
          }
        }
      });
    } else if (tab === 'importancia' && m) {
      this.chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: m.importancia_variables.map((v) => v.variable),
          datasets: [
            {
              label: 'Peso Relativo (%)',
              data: m.importancia_variables.map((v) => v.importancia_porcentaje),
              backgroundColor: '#1D63DC',
              borderRadius: 6
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }
  }
}