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
import Chart, { Plugin } from 'chart.js/auto';
import { MlApiService } from '../../core/services/ml-api.service';
import {
  KMeansAnalyzeResponse,
  KMeansElbowResponse,
  NuevoClienteKMeans,
} from '../../core/models/motolibre.models';

@Component({
  selector: 'app-ml-segmentacion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold">Segmentación de Clientes con K-Means (OE5)</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Agrupamiento no supervisado para personalizar recordatorios y seguimiento sin exponer PII.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <label class="text-xs font-bold">Clústeres (K):</label>
          <select
            [(ngModel)]="kSeleccionado"
            (ngModelChange)="ejecutarAnalisis()"
            class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-700 text-sm font-bold"
          >
            @for (k of [2, 3, 4, 5, 6, 7, 8]; track k) {
              <option [value]="k">K = {{ k }}</option>
            }
          </select>

          <a
            [href]="mlApi.getExportCsvUrl(kSeleccionado)"
            target="_blank"
            class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
          >
            ⬇️ Exportar CSV Anónimo
          </a>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 class="font-bold text-sm mb-2">Método del Codo (Inercia vs. K)</h3>
          <div class="h-80">
            <canvas #elbowCanvas></canvas>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div class="flex flex-wrap justify-between items-center gap-2">
            <h3 class="font-bold text-sm">
              KMeans MotoLibre (K={{ kSeleccionado }})
              @if (analisis()?.evaluacion_nuevo_cliente; as ev) {
                <span> · {{ ev.placa }} en Cluster {{ ev.cluster_predicho }}</span>
              }
            </h3>
            @if (analisis(); as an) {
              <span class="text-xs font-bold text-[#1D63DC]">Silueta: {{ an.silhouette_score }}</span>
            }
          </div>

          @if (analisis(); as an) {
            <div class="flex flex-wrap gap-2 text-[11px] font-semibold">
              @for (item of an.conteo_clusters; track item.cluster) {
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                  <span
                    class="w-2.5 h-2.5 rounded-full inline-block"
                    [style.backgroundColor]="obtenerColorSolidoCluster(item.cluster)"
                  ></span>
                  Cluster {{ item.cluster }}: {{ item.cantidad }}
                </span>
              }
            </div>
          }

          <div class="h-72">
            <canvas #pcaCanvas></canvas>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 class="font-bold text-base">Clasificar Vehículo / Cliente en Segmento</h3>
          <div class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label class="block font-semibold mb-1">Placa del Vehículo</label>
              <input
                type="text"
                [(ngModel)]="nuevoCliente.Placa"
                placeholder="Ej. ABC-123"
                class="w-full px-3 py-2 rounded-lg border font-mono uppercase dark:bg-slate-800 dark:border-slate-700"
              />
            </div>
            <div>
              <label class="block font-semibold mb-1">Kilometraje (km)</label>
              <input type="number" [(ngModel)]="nuevoCliente.Kilometraje" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Antigüedad Moto (años)</label>
              <input type="number" [(ngModel)]="nuevoCliente.AntiguedadMoto" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Visitas Anuales</label>
              <input type="number" [(ngModel)]="nuevoCliente.VisitasAnuales" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Gasto Promedio (S/)</label>
              <input type="number" [(ngModel)]="nuevoCliente.GastoPromedio" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Días Última Visita</label>
              <input type="number" [(ngModel)]="nuevoCliente.DiasUltimaVisita" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
          </div>

          <button
            (click)="ejecutarAnalisis()"
            class="w-full py-2.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm"
          >
            Calcular Segmento y Acción
          </button>
        </div>

        <div class="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          @if (analisis()?.evaluacion_nuevo_cliente; as ev) {
            <div class="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-1">
              <div class="text-xs font-bold uppercase text-[#1D63DC]">
                Resultado ({{ ev.placa }}): Pertenece al Clúster {{ ev.cluster_predicho }} ({{ ev.etiqueta_segmento }})
              </div>
              <div class="text-base font-extrabold text-emerald-500">
                {{ ev.accion_recomendada }}
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span class="text-slate-400 block">Placa Evaluada</span>
                <strong class="font-mono uppercase text-[#1D63DC]">{{ ev.placa }}</strong>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span class="text-slate-400 block">Kilometraje Prom.</span>
                <strong>{{ ev.perfil_cluster['Kilometraje'] | number }} km</strong>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span class="text-slate-400 block">Antigüedad Prom.</span>
                <strong>{{ ev.perfil_cluster['AntiguedadMoto'] }} años</strong>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span class="text-slate-400 block">Visitas Anuales</span>
                <strong>{{ ev.perfil_cluster['VisitasAnuales'] }} / año</strong>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span class="text-slate-400 block">Gasto Promedio</span>
                <strong>S/ {{ ev.perfil_cluster['GastoPromedio'] }}</strong>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span class="text-slate-400 block">Días Última Visita</span>
                <strong>{{ ev.perfil_cluster['DiasUltimaVisita'] }} días</strong>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class MlSegmentacionComponent implements OnInit, AfterViewInit, OnDestroy {
  mlApi = inject(MlApiService);

  @ViewChild('elbowCanvas') elbowCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pcaCanvas') pcaCanvas!: ElementRef<HTMLCanvasElement>;

  private elbowChart: Chart | null = null;
  private pcaChart: Chart | null = null;

  kSeleccionado = 3;
  elbowData = signal<KMeansElbowResponse | null>(null);
  analisis = signal<KMeansAnalyzeResponse | null>(null);

  nuevoCliente: NuevoClienteKMeans = {
    Placa: 'ABC-123',
    Kilometraje: 18450,
    AntiguedadMoto: 4,
    VisitasAnuales: 4,
    GastoPromedio: 145,
    DiasUltimaVisita: 45,
  };

  private readonly paletaViridisRgba = [
    'rgba(88, 28, 135, 0.72)',   // Púrpura (Cluster 0)
    'rgba(20, 148, 140, 0.72)',  // Turquesa (Cluster 1)
    'rgba(250, 204, 21, 0.80)',  // Amarillo (Cluster 2)
    'rgba(37, 99, 235, 0.72)',   // Azul (Cluster 3)
    'rgba(234, 88, 12, 0.72)',   // Naranja (Cluster 4)
    'rgba(16, 185, 129, 0.72)',  // Esmeralda (Cluster 5)
    'rgba(219, 39, 119, 0.72)',  // Magenta (Cluster 6)
  ];

  private readonly paletaViridisSolida = [
    '#581C87',
    '#14948C',
    '#FACC15',
    '#2563EB',
    '#EA580C',
    '#10B981',
    '#DB2777',
  ];

  obtenerColorSolidoCluster(cluster: number): string {
    return this.paletaViridisSolida[cluster % this.paletaViridisSolida.length];
  }

  ngOnInit(): void {
    this.mlApi.getKMeansElbow().subscribe((res) => {
      this.elbowData.set(res);
      this.renderElbow();
    });
    this.ejecutarAnalisis();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.renderElbow();
      this.renderPca();
    }, 150);
  }

  ngOnDestroy(): void {
    this.elbowChart?.destroy();
    this.pcaChart?.destroy();
  }

  ejecutarAnalisis(): void {
    const payload: NuevoClienteKMeans = {
      ...this.nuevoCliente,
      Placa: (this.nuevoCliente.Placa || 'ABC-123').trim().toUpperCase(),
    };
    this.nuevoCliente.Placa = payload.Placa;

    this.mlApi.analyzeKMeans(Number(this.kSeleccionado), payload).subscribe((res) => {
      this.analisis.set(res);
      this.renderPca();
    });
  }

  private renderElbow(): void {
    const data = this.elbowData();
    if (!data || !this.elbowCanvas?.nativeElement) return;
    this.elbowChart?.destroy();

    this.elbowChart = new Chart(this.elbowCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: data.k.map((k) => `K=${k}`),
        datasets: [
          {
            label: 'Inercia (WCSS)',
            data: data.inercias,
            borderColor: '#1D63DC',
            backgroundColor: '#1D63DC',
            tension: 0.25,
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  }

  private renderPca(): void {
    const an = this.analisis();
    if (!an || !this.pcaCanvas?.nativeElement) return;
    this.pcaChart?.destroy();

    const datasets: any[] = [];

    // 1. Nuevo Cliente (order: 1 para que siempre se dibuje ENCIMA de los puntos y centroides)
    if (an.evaluacion_nuevo_cliente) {
      const nc = an.evaluacion_nuevo_cliente.coordenadas_pca_cliente;
      datasets.push({
        label: 'Nuevo Cliente',
        data: [{ x: nc.x, y: nc.y }],
        backgroundColor: '#0F172A',
        borderColor: '#0F172A',
        borderWidth: 4,
        pointStyle: 'crossRot',
        pointRadius: 12,
        pointHoverRadius: 14,
        order: 1,
      });
    }

    // 2. Centroides con estrellas rojas (order: 2 para que siempre se vean encima de los clústeres)
    datasets.push({
      label: 'Centroides',
      data: an.centroides_pca.map((c) => ({ x: c.x, y: c.y })),
      backgroundColor: '#EF4444',
      borderColor: '#0F172A',
      borderWidth: 2,
      pointStyle: 'star',
      pointRadius: 15,
      pointHoverRadius: 17,
      order: 2,
    });

    // 3. Puntos de cada clúster semitransparentes estilo viridis (order: 10 en el fondo)
    for (let c = 0; c < an.k; c++) {
      const pts = an.puntos_pca.filter((p) => p.cluster === c);
      datasets.push({
        label: `Cluster ${c}`,
        data: pts.map((p) => ({ x: p.x, y: p.y })),
        backgroundColor: this.paletaViridisRgba[c % this.paletaViridisRgba.length],
        borderColor: 'transparent',
        pointRadius: 5.5,
        pointHoverRadius: 7,
        order: 10,
      });
    }

    const ev = an.evaluacion_nuevo_cliente;
    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#F8FAFC' : '#0F172A';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.35)';

    const etiquetaNuevoClientePlugin: Plugin<'scatter'> = {
      id: 'etiquetaNuevoCliente',
      afterDatasetsDraw: (chart) => {
        if (!ev) return;
        const meta = chart.getDatasetMeta(0);
        const punto = meta?.data?.[0];
        if (!punto) return;

        const { ctx } = chart;
        ctx.save();
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = textColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(
          `${ev.placa} -> Cluster ${ev.cluster_predicho}`,
          punto.x + 12,
          punto.y - 8
        );
        ctx.restore();
      },
    };

    this.pcaChart = new Chart(this.pcaCanvas.nativeElement, {
      type: 'scatter',
      data: { datasets },
      plugins: [etiquetaNuevoClientePlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: ev
              ? `KMeans MotoLibre (K=${an.k}) - ${ev.placa} en Cluster ${ev.cluster_predicho}`
              : `KMeans MotoLibre (K=${an.k})`,
            color: textColor,
            font: { size: 13, weight: 'bold' },
          },
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              color: textColor,
              filter: (item) =>
                item.text === 'Centroides' || item.text === 'Nuevo Cliente',
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'Componente Principal 1', color: textColor },
            ticks: { color: textColor },
            grid: { color: gridColor },
          },
          y: {
            title: { display: true, text: 'Componente Principal 2', color: textColor },
            ticks: { color: textColor },
            grid: { color: gridColor },
          },
        },
      },
    });
  }
}