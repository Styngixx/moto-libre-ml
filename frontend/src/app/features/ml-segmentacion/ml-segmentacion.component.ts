import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import Chart, { Plugin } from 'chart.js/auto';
import { SupabaseService } from '../../core/services/supabase.service';
import { MlApiService } from '../../core/services/ml-api.service';
import { KMeansAnalyzeResponse, KMeansElbowResponse } from '../../core/models/motolibre.models';

const STORAGE_KEY_KMEANS = 'motolibre_estado_kmeans_v1';

@Component({
  selector: 'app-ml-segmentacion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-2 pt-6 max-w-7xl mx-auto space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Segmentación de Clientes con K-Means (OE5)
          </h1>
          <p class="text-sm text-slate-500 mt-1">
            Agrupamiento no supervisado para personalizar recordatorios y seguimiento sin exponer PII.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <label class="text-xs font-bold">Clústeres (K):</label>
          <select
            [(ngModel)]="kSeleccionado"
            (ngModelChange)="recargarGraficaK()"
            class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-700 text-xs font-bold"
          >
            <option *ngFor="let k of [2, 3, 4, 5, 6]" [ngValue]="k">K = {{ k }}</option>
          </select>

          <button
            type="button"
            (click)="exportarCsvAnonimo()"
            class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
          >
            Exportar CSV Anónimo
          </button>
        </div>
      </div>

      <!-- Buscador conectado a Supabase -->
      <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <label class="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-2">
          Buscar Cliente / Vehículo en Supabase (Autorrellenar Métricas Reales)
        </label>
        <input
          type="text"
          [(ngModel)]="busquedaBD"
          (focus)="mostrarListaBD = true"
          (input)="filtrarClientesBD()"
          placeholder="Buscar por placa o nombre del cliente..."
          class="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-blue-600"
        />
        <div
          *ngIf="mostrarListaBD && clientesFiltrados.length > 0"
          class="mt-2 border border-slate-200 dark:border-slate-700 rounded-xl divide-y max-h-48 overflow-y-auto bg-white dark:bg-slate-900"
        >
          <button
            type="button"
            *ngFor="let c of clientesFiltrados"
            (click)="seleccionarCliente(c)"
            class="w-full px-4 py-2.5 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between"
          >
            <span>
              <strong>{{ c.placa }}</strong> · {{ c.cliente_nombre }}
            </span>
            <span class="text-slate-500">
              {{ c.visitas_anuales }} visitas · Gasto Prom. S/ {{ c.gasto_promedio | number:'1.2-2' }}
            </span>
          </button>
        </div>
      </div>

      <div *ngIf="mensajeGuardado" class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
        {{ mensajeGuardado }}
      </div>

      <!-- Gráficas reales Chart.js -->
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
              <span *ngIf="analisis()?.evaluacion_nuevo_cliente as ev"> · {{ ev.placa }} en Cluster {{ ev.cluster_predicho }}</span>
            </h3>
            <span *ngIf="analisis() as an" class="text-xs font-bold text-blue-600">Silueta: {{ an.silhouette_score }}</span>
          </div>

          <div *ngIf="analisis() as an" class="flex flex-wrap gap-2 text-[11px] font-semibold">
            <span
              *ngFor="let item of an.conteo_clusters"
              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <span
                class="w-2.5 h-2.5 rounded-full inline-block"
                [style.backgroundColor]="obtenerColorSolidoCluster(item.cluster)"
              ></span>
              Cluster {{ item.cluster }}: {{ item.cantidad }}
            </span>
          </div>

          <div class="h-72">
            <canvas #pcaCanvas></canvas>
          </div>
        </div>
      </div>

      <!-- Formulario y resultado -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-base">Clasificar Vehículo / Cliente en Segmento</h3>
            <button
              type="button"
              (click)="limpiarSegmentacion()"
              class="text-[11px] font-bold uppercase text-slate-400 hover:text-rose-600"
            >
              Limpiar
            </button>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label class="block font-semibold mb-1">Placa del Vehículo</label>
              <input type="text" [(ngModel)]="placa" (ngModelChange)="guardarEstado()" placeholder="Ej. ABC-123" class="w-full px-3 py-2 rounded-lg border font-mono uppercase dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Kilometraje (km)</label>
              <input type="number" [(ngModel)]="kilometraje" (ngModelChange)="guardarEstado()" placeholder="Ej. 18450" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Antigüedad Unidad (años)</label>
              <input type="number" [(ngModel)]="antiguedad" (ngModelChange)="guardarEstado()" placeholder="Ej. 4" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Visitas Anuales</label>
              <input type="number" [(ngModel)]="visitas_anuales" (ngModelChange)="guardarEstado()" placeholder="Ej. 3" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Gasto Promedio (S/)</label>
              <input type="number" [(ngModel)]="gasto_promedio" (ngModelChange)="guardarEstado()" placeholder="Ej. 145" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
            <div>
              <label class="block font-semibold mb-1">Días Última Visita</label>
              <input type="number" [(ngModel)]="dias_ultima_visita" (ngModelChange)="guardarEstado()" placeholder="Ej. 30" class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700" />
            </div>
          </div>

          <button
            type="button"
            (click)="calcularSegmento()"
            class="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider"
          >
            Calcular Segmento y Acción
          </button>
        </div>

        <div class="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-center">
          <div *ngIf="!analisis()?.evaluacion_nuevo_cliente" class="text-center text-xs text-slate-400 py-10">
            Busca un cliente de Supabase o ingresa sus métricas y presiona <strong>Calcular Segmento y Acción</strong>.
          </div>

          <div *ngIf="analisis()?.evaluacion_nuevo_cliente as ev" class="space-y-4">
            <div class="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-1">
              <div class="text-xs font-bold uppercase text-blue-600">
                Resultado ({{ ev.placa }}): Pertenece al Clúster {{ ev.cluster_predicho }} ({{ ev.etiqueta_segmento }})
              </div>
              <div class="text-base font-extrabold text-emerald-600">
                {{ ev.accion_recomendada }}
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span class="text-slate-400 block">Placa Evaluada</span>
                <strong class="font-mono uppercase text-blue-600">{{ ev.placa }}</strong>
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
          </div>
        </div>
      </div>
    </div>
  `
})
export class MlSegmentacionComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('elbowCanvas') elbowCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pcaCanvas') pcaCanvas!: ElementRef<HTMLCanvasElement>;

  private elbowChart: Chart | null = null;
  private pcaChart: Chart | null = null;
  private navSub?: Subscription;

  kSeleccionado = 3;
  elbowData = signal<KMeansElbowResponse | null>(null);
  analisis = signal<KMeansAnalyzeResponse | null>(null);

  busquedaBD = '';
  mostrarListaBD = false;
  todosLosClientes: any[] = [];
  clientesFiltrados: any[] = [];
  clienteSeleccionadoId: string | null = null;
  mensajeGuardado = '';

  placa = '';
  kilometraje: number | null = null;
  antiguedad: number | null = null;
  visitas_anuales: number | null = null;
  gasto_promedio: number | null = null;
  dias_ultima_visita: number | null = null;

  private readonly paletaViridisRgba = [
    'rgba(88, 28, 135, 0.72)',
    'rgba(20, 148, 140, 0.72)',
    'rgba(250, 204, 21, 0.80)',
    'rgba(37, 99, 235, 0.72)',
    'rgba(234, 88, 12, 0.72)',
    'rgba(16, 185, 129, 0.72)'
  ];

  private readonly paletaViridisSolida = ['#581C87', '#14948C', '#FACC15', '#2563EB', '#EA580C', '#10B981'];

  constructor(
    private supabaseService: SupabaseService,
    private mlApi: MlApiService,
    private router: Router
  ) {}

  obtenerColorSolidoCluster(cluster: number): string {
    return this.paletaViridisSolida[cluster % this.paletaViridisSolida.length];
  }

  async ngOnInit() {
    const tieneEstadoPrevio = this.restaurarEstado();
    const [elbow, clientes] = await Promise.all([
      this.mlApi.obtenerCodoKMeans(),
      this.supabaseService.obtenerMetricasClientesKMeans('')
    ]);
    this.elbowData.set(elbow);
    this.todosLosClientes = clientes;
    this.clientesFiltrados = [...clientes];

    if (!tieneEstadoPrevio || !this.analisis()) {
      const baseKmeans = await this.mlApi.analizarKMeans(this.kSeleccionado);
      this.analisis.set(baseKmeans);
    }

    this.renderElbow();
    this.renderPca();

    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(async (e) => {
        if (e.urlAfterRedirects.startsWith('/ml-segmentacion')) {
          const nuevosClientes = await this.supabaseService.obtenerMetricasClientesKMeans('');
          this.todosLosClientes = nuevosClientes;
          if (!this.busquedaBD.trim()) {
            this.clientesFiltrados = [...nuevosClientes];
          }
          setTimeout(() => {
            this.elbowChart?.resize();
            this.pcaChart?.resize();
          }, 60);
        }
      });
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.renderElbow();
      this.renderPca();
    }, 150);
  }

  ngOnDestroy(): void {
    this.navSub?.unsubscribe();
    this.elbowChart?.destroy();
    this.pcaChart?.destroy();
  }

  guardarEstado(): void {
    try {
      sessionStorage.setItem(
        STORAGE_KEY_KMEANS,
        JSON.stringify({
          kSeleccionado: this.kSeleccionado,
          busquedaBD: this.busquedaBD,
          clienteSeleccionadoId: this.clienteSeleccionadoId,
          mensajeGuardado: this.mensajeGuardado,
          placa: this.placa,
          kilometraje: this.kilometraje,
          antiguedad: this.antiguedad,
          visitas_anuales: this.visitas_anuales,
          gasto_promedio: this.gasto_promedio,
          dias_ultima_visita: this.dias_ultima_visita,
          analisis: this.analisis()
        })
      );
    } catch {
      // Ignorar
    }
  }

  private restaurarEstado(): boolean {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_KMEANS);
      if (!raw) return false;
      const s = JSON.parse(raw);
      this.kSeleccionado = s.kSeleccionado ?? 3;
      this.busquedaBD = s.busquedaBD ?? '';
      this.clienteSeleccionadoId = s.clienteSeleccionadoId ?? null;
      this.mensajeGuardado = s.mensajeGuardado ?? '';
      this.placa = s.placa ?? '';
      this.kilometraje = s.kilometraje ?? null;
      this.antiguedad = s.antiguedad ?? null;
      this.visitas_anuales = s.visitas_anuales ?? null;
      this.gasto_promedio = s.gasto_promedio ?? null;
      this.dias_ultima_visita = s.dias_ultima_visita ?? null;
      if (s.analisis) this.analisis.set(s.analisis);
      return true;
    } catch {
      return false;
    }
  }

  async limpiarSegmentacion(): Promise<void> {
    this.busquedaBD = '';
    this.clienteSeleccionadoId = null;
    this.mensajeGuardado = '';
    this.placa = '';
    this.kilometraje = null;
    this.antiguedad = null;
    this.visitas_anuales = null;
    this.gasto_promedio = null;
    this.dias_ultima_visita = null;
    try {
      sessionStorage.removeItem(STORAGE_KEY_KMEANS);
    } catch {
      // Ignorar
    }
    const baseKmeans = await this.mlApi.analizarKMeans(Number(this.kSeleccionado));
    this.analisis.set(baseKmeans);
    this.renderPca();
  }

  filtrarClientesBD() {
    this.mostrarListaBD = true;
    this.guardarEstado();
    const q = this.busquedaBD.trim().toLowerCase();
    if (!q) {
      this.clientesFiltrados = [...this.todosLosClientes];
      return;
    }
    this.clientesFiltrados = this.todosLosClientes.filter((c: any) =>
      (c.placa || '').toLowerCase().includes(q) ||
      (c.cliente_nombre || '').toLowerCase().includes(q)
    );
  }

  seleccionarCliente(c: any) {
    this.clienteSeleccionadoId = c.cliente_id;
    this.placa = c.placa;
    this.kilometraje = c.kilometraje;
    this.antiguedad = c.antiguedad;
    this.visitas_anuales = c.visitas_anuales;
    this.gasto_promedio = c.gasto_promedio;
    this.dias_ultima_visita = c.dias_ultima_visita;
    this.busquedaBD = `${c.placa} · ${c.cliente_nombre}`;
    this.mostrarListaBD = false;
    this.guardarEstado();
    void this.calcularSegmento();
  }

  async recargarGraficaK() {
    this.guardarEstado();
    if (this.placa.trim() && this.kilometraje !== null) {
      await this.calcularSegmento();
      return;
    }
    const base = await this.mlApi.analizarKMeans(Number(this.kSeleccionado));
    this.analisis.set(base);
    this.guardarEstado();
    this.renderPca();
  }

  async calcularSegmento() {
    if (
      !this.placa.trim() ||
      this.kilometraje === null ||
      this.antiguedad === null ||
      this.visitas_anuales === null ||
      this.gasto_promedio === null ||
      this.dias_ultima_visita === null
    ) {
      return;
    }

    const placaNorm = this.placa.trim().toUpperCase();
    this.placa = placaNorm;

    const res = await this.mlApi.analizarKMeans(Number(this.kSeleccionado), {
      placa: placaNorm,
      Kilometraje: Number(this.kilometraje),
      AntiguedadMoto: Number(this.antiguedad),
      VisitasAnuales: Number(this.visitas_anuales),
      GastoPromedio: Number(this.gasto_promedio),
      DiasUltimaVisita: Number(this.dias_ultima_visita)
    } as any);

    this.analisis.set(res);
    this.renderPca();

    if (this.clienteSeleccionadoId && res.evaluacion_nuevo_cliente) {
      const segmentoTexto = `Cluster ${res.evaluacion_nuevo_cliente.cluster_predicho} · ${res.evaluacion_nuevo_cliente.etiqueta_segmento}`;
      await this.supabaseService.guardarSegmentoKMeans(
        this.clienteSeleccionadoId,
        segmentoTexto,
        res.evaluacion_nuevo_cliente.accion_recomendada
      );
      this.mensajeGuardado = `Segmento (${segmentoTexto}) guardado en Supabase para el cliente seleccionado.`;
    }
    this.guardarEstado();
  }

  exportarCsvAnonimo() {
    if (this.todosLosClientes.length > 0) {
      const filas = [
        'id_anonimo;kilometraje;antiguedad;visitas_anuales;gasto_promedio;dias_ultima_visita;segmento',
        ...this.todosLosClientes.map(
          (c, idx) =>
            `CLI-ANON-${idx + 1};${c.kilometraje};${c.antiguedad};${c.visitas_anuales};${c.gasto_promedio};${c.dias_ultima_visita};"${c.segmento_actual || 'Sin clasificar'}"`
        )
      ];
      const blob = new Blob([filas.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Segmentacion_Anonima_K${this.kSeleccionado}_MotoLibre.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    window.open(this.mlApi.getExportCsvUrl(this.kSeleccionado), '_blank');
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
            tension: 0.25
          }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  private renderPca(): void {
    const an = this.analisis();
    if (!an || !this.pcaCanvas?.nativeElement) return;
    this.pcaChart?.destroy();

    const datasets: any[] = [];

    if (an.evaluacion_nuevo_cliente) {
      const nc = an.evaluacion_nuevo_cliente.coordenadas_pca_cliente;
      datasets.push({
        label: 'Nuevo Cliente',
        data: [{ x: nc.x, y: nc.y }],
        backgroundColor: '#DC2626',
        borderColor: '#DC2626',
        borderWidth: 4.5,
        pointStyle: 'crossRot',
        pointRadius: 12,
        pointHoverRadius: 14,
        order: 1
      });
    }

    datasets.push({
      label: 'Centroides',
      data: an.centroides_pca.map((c) => ({ x: c.x, y: c.y })),
      backgroundColor: '#EF4444',
      borderColor: '#0F172A',
      borderWidth: 2,
      pointStyle: 'star',
      pointRadius: 15,
      pointHoverRadius: 17,
      order: 2
    });

    for (let c = 0; c < an.k; c++) {
      const pts = an.puntos_pca.filter((p) => p.cluster === c);
      datasets.push({
        label: `Cluster ${c}`,
        data: pts.map((p) => ({ x: p.x, y: p.y })),
        backgroundColor: this.paletaViridisRgba[c % this.paletaViridisRgba.length],
        borderColor: 'transparent',
        pointRadius: 4.5,
        pointHoverRadius: 6.5,
        order: 10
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
        const texto = `${ev.placa} -> Cluster ${ev.cluster_predicho}`;
        ctx.save();
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = isDark ? '#0F172A' : '#FFFFFF';
        ctx.strokeText(texto, punto.x + 12, punto.y - 8);
        ctx.fillStyle = '#DC2626';
        ctx.fillText(texto, punto.x + 12, punto.y - 8);
        ctx.restore();
      }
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
            font: { size: 13, weight: 'bold' }
          },
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              color: textColor,
              filter: (item) => item.text === 'Centroides' || item.text === 'Nuevo Cliente'
            }
          }
        },
        scales: {
          x: {
            title: { display: true, text: 'Componente Principal 1', color: textColor },
            ticks: { color: textColor },
            grid: { color: gridColor }
          },
          y: {
            title: { display: true, text: 'Componente Principal 2', color: textColor },
            ticks: { color: textColor },
            grid: { color: gridColor }
          }
        }
      }
    });
  }
}