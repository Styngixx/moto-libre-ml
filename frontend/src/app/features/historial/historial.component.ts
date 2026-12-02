import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { SupabaseService } from '../../core/services/supabase.service';

const STORAGE_KEY_HISTORIAL = 'motolibre_estado_historial_v1';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-2 max-w-7xl mx-auto">
      <div class="mb-6">
        <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Historial Vehicular Indexado (OE2)
        </h1>
        <p class="text-sm text-slate-500 mt-1">
          Recuperación instantánea de antecedentes por placa, código de orden o cliente y control de estado en taller.
        </p>
      </div>

      <div class="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-3 mb-4">
        <input
          type="text"
          [(ngModel)]="searchQuery"
          (input)="buscar()"
          placeholder="Buscar por placa, código de orden o cliente (vacío = mostrar todo)..."
          class="flex-1 min-w-[240px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-sm focus:outline-none focus:border-blue-600"
        />
        <button
          type="button"
          (click)="buscar()"
          class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm"
        >
          Buscar Historial
        </button>
        <button
          type="button"
          (click)="imprimir()"
          class="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 font-bold text-sm"
        >
          Imprimir Constancia
        </button>
      </div>

      <p class="text-xs font-semibold text-emerald-600 mb-4">
        ⚡ {{ registros.length }} registros recuperados en {{ tiempoBusqueda }} segundos (Meta OE2: -50% tiempo de búsqueda).
      </p>

      <div *ngIf="!cargando && registros.length === 0" class="bg-white dark:bg-slate-900 p-10 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
        <p class="font-bold">No hay órdenes registradas con ese filtro.</p>
        <p class="text-xs text-slate-500 mt-1">
          Registra una unidad en <strong>Recepción Digital</strong> o limpia el buscador para ver todo el historial.
        </p>
      </div>

      <div class="space-y-4">
        <div
          *ngFor="let ord of registros"
          class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-3">
              <span class="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono font-bold text-xs">
                {{ ord.codigo_orden }}
              </span>
              <h2 class="text-lg font-black">
                {{ ord.vehiculos?.marca }} {{ ord.vehiculos?.modelo }} · {{ ord.vehiculos?.placa }}
              </h2>
            </div>

            <div class="flex items-center gap-2 text-xs">
              <span class="text-slate-500">Ingreso: {{ ord.created_at | date:'dd/MM/yyyy HH:mm' }}</span>
              <select
                [ngModel]="ord.estado"
                (ngModelChange)="cambiarEstado(ord, $event)"
                class="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 font-bold text-xs focus:outline-none"
              >
                <option value="Presupuesto pendiente">Presupuesto pendiente</option>
                <option value="Autorizado">Autorizado</option>
                <option value="En taller">En taller</option>
                <option value="Listo">Listo</option>
                <option value="Entregado">Entregado</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
            <div>
              <p class="text-slate-400 font-semibold">Cliente & Kilometraje</p>
              <p class="font-bold mt-0.5">
                {{ ord.clientes?.nombre }} ({{ ord.vehiculos?.kilometraje | number }} km)
              </p>
            </div>
            <div>
              <p class="text-slate-400 font-semibold">Motivo Reportado</p>
              <p class="font-bold mt-0.5">{{ ord.sintomas }}</p>
            </div>
            <div>
              <p class="text-slate-400 font-semibold">Técnico & Importe</p>
              <p class="font-bold mt-0.5">
                {{ ord.tecnico_asignado }} · S/ {{ ord.monto_total | number:'1.2-2' }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p>
              <strong>Diagnóstico Técnico / IA:</strong>
              {{ ord.diagnostico_ia || ord.tipo_servicio }}
              <span *ngIf="ord.probabilidad_ia"> ({{ ord.probabilidad_ia }}% confianza)</span>
            </p>
            <span *ngIf="ord.clientes?.segmento_kmeans" class="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
              Segmento: {{ ord.clientes.segmento_kmeans }}
            </span>
          </div>

          <div *ngIf="ord.detalles_json?.length > 0" class="pt-2 border-t border-slate-100 dark:border-slate-800">
            <p class="text-[11px] font-bold uppercase text-slate-400 mb-2">Trabajos y Repuestos Facturados</p>
            <div class="space-y-1">
              <div *ngFor="let item of ord.detalles_json" class="flex justify-between text-xs">
                <span>[{{ item.tipo }}] {{ item.descripcion }}</span>
                <span class="font-mono font-bold">S/ {{ item.monto | number:'1.2-2' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HistorialComponent implements OnInit, OnDestroy {
  searchQuery = '';
  registros: any[] = [];
  cargando = false;
  tiempoBusqueda = '0.000';
  private navSub?: Subscription;

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {}

  async ngOnInit() {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY_HISTORIAL);
      if (saved !== null) this.searchQuery = saved;
    } catch {
      // Ignorar
    }

    await this.buscar();

    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        if (e.urlAfterRedirects.startsWith('/historial')) {
          this.buscar();
        }
      });
  }

  ngOnDestroy(): void {
    this.navSub?.unsubscribe();
  }

  async buscar() {
    try {
      sessionStorage.setItem(STORAGE_KEY_HISTORIAL, this.searchQuery);
    } catch {
      // Ignorar
    }

    this.cargando = true;
    const inicio = performance.now();
    try {
      this.registros = await this.supabaseService.buscarHistorialOrdenes(this.searchQuery);
    } finally {
      const fin = performance.now();
      this.tiempoBusqueda = ((fin - inicio) / 1000).toFixed(3);
      this.cargando = false;
    }
  }

  async cambiarEstado(ord: any, nuevoEstado: string) {
    ord.estado = nuevoEstado;
    await this.supabaseService.actualizarEstadoOrden(ord.id, nuevoEstado);
  }

  imprimir() {
    window.print();
  }
}