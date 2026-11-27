import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Chart from 'chart.js/auto';
import { MlApiService } from '../../core/services/ml-api.service';
import {
  RfMetricsResponse,
  RfPredictRequest,
  RfPredictResponse,
} from '../../core/models/motolibre.models';

@Component({
  selector: 'app-ml-triaje',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h1 class="text-2xl font-extrabold">Triaje Asistido de Fallas (Random Forest)</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Modelo supervisado entrenado con 150 árboles para orientar al técnico sin reemplazar su criterio.
          </p>
        </div>

        @if (metrics(); as m) {
          <div class="flex flex-wrap gap-2 text-xs font-bold">
            <span class="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-500">
              Exactitud Test: {{ m.accuracy_porcentaje }}% ({{ m.umbral_aprobado ? 'APROBADO >= 80%' : 'AJUSTAR' }})
            </span>
            <span class="px-3 py-1.5 rounded-xl bg-blue-500/15 text-[#1D63DC]">
              AUC ROC Macro: {{ m.auc_macro }}
            </span>
          </div>
        }
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h2 class="font-bold text-base">1. Datos y Síntomas de la Motocicleta (X)</h2>

          <div class="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label class="block font-semibold mb-1">Kilometraje</label>
              <input type="number" [(ngModel)]="inputData.Kilometraje" class="w-full px-2.5 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Antigüedad (años)</label>
              <input type="number" [(ngModel)]="inputData.AntiguedadMoto" class="w-full px-2.5 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Días s/ Mant.</label>
              <input type="number" [(ngModel)]="inputData.DiasSinMantenimiento" class="w-full px-2.5 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
          </div>

          <div class="space-y-2 text-xs">
            <label class="flex items-center gap-2 p-2 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [ngModel]="inputData.RuidoFrenos === 1" (ngModelChange)="inputData.RuidoFrenos = $event ? 1 : 0" />
              <span>Ruido o chirrido al frenar</span>
            </label>
            <label class="flex items-center gap-2 p-2 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [ngModel]="inputData.VibracionMotor === 1" (ngModelChange)="inputData.VibracionMotor = $event ? 1 : 0" />
              <span>Vibración anormal en motor / cadena</span>
            </label>
            <label class="flex items-center gap-2 p-2 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [ngModel]="inputData.HumoEscape === 1" (ngModelChange)="inputData.HumoEscape = $event ? 1 : 0" />
              <span>Humo excesivo en el escape</span>
            </label>
            <label class="flex items-center gap-2 p-2 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [ngModel]="inputData.FallaEncendido === 1" (ngModelChange)="inputData.FallaEncendido = $event ? 1 : 0" />
              <span>Dificultad o falla al encender</span>
            </label>
            <label class="flex items-center gap-2 p-2 rounded-lg border dark:border-slate-800 cursor-pointer">
              <input type="checkbox" [ngModel]="inputData.PerdidaPotencia === 1" (ngModelChange)="inputData.PerdidaPotencia = $event ? 1 : 0" />
              <span>Pérdida de potencia / ahogo</span>
            </label>
          </div>

          <button
            (click)="ejecutarPrediccion()"
            class="w-full py-2.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm transition"
          >
            PREDECIR FALLA (TRIAJE)
          </button>

          @if (prediccion(); as pred) {
            <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2 border border-slate-200 dark:border-slate-700">
              <div class="flex justify-between items-center">
                <span class="text-xs font-bold text-[#1D63DC]">Falla Sugerida:</span>
                <span class="text-xs font-bold text-emerald-500">{{ pred.confianza_porcentaje }}% confianza</span>
              </div>
              <div class="text-base font-extrabold">{{ pred.falla_mas_probable }}</div>
              <ul class="text-xs space-y-1 pt-1">
                @for (item of pred.checklist_tecnico; track item) {
                  <li>• {{ item }}</li>
                }
              </ul>
            </div>
          }
        </div>

        <div class="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div class="flex flex-wrap gap-2">
            <button
              (click)="cambiarTab('probabilidades')"
              [ngClass]="tabActiva() === 'probabilidades' ? 'bg-[#1D63DC] text-white' : ''"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border dark:border-slate-700"
            >
              Probabilidades Triaje
            </button>
            <button
              (click)="cambiarTab('confusion')"
              [ngClass]="tabActiva() === 'confusion' ? 'bg-[#1D63DC] text-white' : ''"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border dark:border-slate-700"
            >
              Matriz de Confusión
            </button>
            <button
              (click)="cambiarTab('fpfn')"
              [ngClass]="tabActiva() === 'fpfn' ? 'bg-[#1D63DC] text-white' : ''"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border dark:border-slate-700"
            >
              Falsos Pos. / Neg.
            </button>
            <button
              (click)="cambiarTab('roc')"
              [ngClass]="tabActiva() === 'roc' ? 'bg-[#1D63DC] text-white' : ''"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border dark:border-slate-700"
            >
              Curva ROC (AUC)
            </button>
            <button
              (click)="cambiarTab('importancia')"
              [ngClass]="tabActiva() === 'importancia' ? 'bg-[#1D63DC] text-white' : ''"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border dark:border-slate-700"
            >
              Importancia Vars.
            </button>
          </div>

          @if (tabActiva() === 'confusion' && metrics(); as m) {
            <div class="overflow-x-auto pt-2">
              <p class="text-xs font-bold mb-2">
                Matriz de Confusión (n = {{ m.total_test }} pruebas · Exactitud {{ m.accuracy_porcentaje }}%)
              </p>
              <table class="w-full text-xs text-center border-collapse">
                <thead>
                  <tr>
                    <th class="p-2 border dark:border-slate-700 bg-slate-100 dark:bg-slate-800">Real \ Predicha</th>
                    @for (etq of m.etiquetas_cortas; track etq) {
                      <th class="p-2 border dark:border-slate-700 bg-slate-100 dark:bg-slate-800">{{ etq }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (fila of m.matriz_confusion; track $index; let i =$index) {
                    <tr>
                      <td class="p-2 border dark:border-slate-700 font-bold text-left">{{ m.etiquetas_cortas[i] }}</td>
                      @for (celda of fila; track $index; let j =$index) {
                        <td
                          [ngClass]="{
                            'bg-[#1D63DC] text-white': i === j && celda > 0,
                            'bg-amber-500/20': i !== j && celda > 0
                          }"
                          class="p-2.5 border dark:border-slate-700 font-mono font-bold"
                        >
                          {{ celda }}
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <div [class.hidden]="tabActiva() === 'confusion'" class="relative h-80 w-full">
            <canvas #rfCanvas></canvas>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MlTriajeComponent implements OnInit, AfterViewInit, OnDestroy {
  private mlApi = inject(MlApiService);

  @ViewChild('rfCanvas') rfCanvas!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;

  metrics = signal<RfMetricsResponse | null>(null);
  prediccion = signal<RfPredictResponse | null>(null);
  tabActiva = signal<'probabilidades' | 'confusion' | 'fpfn' | 'roc' | 'importancia'>('probabilidades');

  inputData: RfPredictRequest = {
    Kilometraje: 18450,
    AntiguedadMoto: 4,
    DiasSinMantenimiento: 160,
    RuidoFrenos: 1,
    VibracionMotor: 0,
    HumoEscape: 0,
    FallaEncendido: 0,
    PerdidaPotencia: 0,
  };

  ngOnInit(): void {
    this.mlApi.getRfMetrics().subscribe((m) => this.metrics.set(m));
    this.ejecutarPrediccion();
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.renderizarGrafico(), 150);
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  ejecutarPrediccion(): void {
    this.mlApi.predictFalla(this.inputData).subscribe((res) => {
      this.prediccion.set(res);
      if (this.tabActiva() === 'probabilidades') {
        this.renderizarGrafico();
      }
    });
  }

  cambiarTab(tab: 'probabilidades' | 'confusion' | 'fpfn' | 'roc' | 'importancia'): void {
    this.tabActiva.set(tab);
    if (tab !== 'confusion') {
      setTimeout(() => this.renderizarGrafico(), 50);
    }
  }

  private renderizarGrafico(): void {
    if (!this.rfCanvas?.nativeElement) return;
    this.chart?.destroy();
    const ctx = this.rfCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const tab = this.tabActiva();
    const m = this.metrics();
    const pred = this.prediccion();

    if (tab === 'probabilidades' && pred) {
      this.chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: pred.ranking_probabilidades.map((r) => r.falla),
          datasets: [
            {
              label: 'Probabilidad (%)',
              data: pred.ranking_probabilidades.map((r) => r.probabilidad),
              backgroundColor: pred.ranking_probabilidades.map((_, idx) =>
                idx === 0 ? '#1D63DC' : '#94A3B8'
              ),
              borderRadius: 6,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          scales: { x: { max: 100 } },
        },
      });
    } else if (tab === 'fpfn' && m) {
      this.chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: m.metricas_clases.map((c) => c.etiqueta_corta),
          datasets: [
            {
              label: 'Falsos Positivos (FP)',
              data: m.metricas_clases.map((c) => c.fp),
              backgroundColor: '#F59E0B',
            },
            {
              label: 'Falsos Negativos (FN)',
              data: m.metricas_clases.map((c) => c.fn),
              backgroundColor: '#DC2626',
            },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false },
      });
    } else if (tab === 'roc' && m) {
      const colores = ['#1D63DC', '#DC2626', '#059669', '#D97706', '#7C3AED'];
      const datasets: any[] = m.curvas_roc.map((c, idx) => ({
        label: `${c.etiqueta_corta} (AUC=${c.auc})`,
        data: c.fpr.map((x, k) => ({ x, y: c.tpr[k] })),
        borderColor: colores[idx % colores.length],
        borderWidth: 2,
        fill: false,
        showLine: true,
        pointRadius: 2,
      }));
      datasets.push({
        label: 'Azar (AUC=0.50)',
        data: [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
        borderColor: '#94A3B8',
        borderDash: [5, 5],
        showLine: true,
        pointRadius: 0,
      });

      this.chart = new Chart(ctx, {
        type: 'scatter',
        data: { datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { min: 0, max: 1, title: { display: true, text: 'FPR' } },
            y: { min: 0, max: 1.05, title: { display: true, text: 'TPR' } },
          },
        },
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
              borderRadius: 6,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
        },
      });
    }
  }
}