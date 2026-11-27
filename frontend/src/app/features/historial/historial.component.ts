import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';
import { OrdenServicio } from '../../core/models/motolibre.models';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold">Historial Vehicular Indexado (OE2)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">
          Recuperación instantánea de antecedentes por placa, código de orden o cliente.
        </p>
      </div>

      <div class="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
        <input
          [(ngModel)]="terminoBusqueda"
          (keyup.enter)="buscar()"
          placeholder="Buscar por Placa (ej. ABC-123) o Código (OS-2026-0048)..."
          class="flex-1 px-4 py-2.5 rounded-xl border dark:bg-slate-800 dark:border-slate-700 text-sm"
        />
        <button
          (click)="buscar()"
          class="px-6 py-2.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm"
        >
          Buscar Historial
        </button>
        <button
          (click)="imprimirConstancia()"
          class="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
        >
          🖨️ Imprimir Constancia
        </button>
      </div>

      @if (tiempoSeg() !== null) {
        <div class="text-xs text-emerald-500 font-semibold">
          ⚡ {{ resultados().length }} registros recuperados en {{ tiempoSeg() }} segundos (Meta OE2: -50% tiempo de búsqueda).
        </div>
      }

      <div class="space-y-4">
        @for (ord of resultados(); track ord.id) {
          <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-3">
                <span class="px-2.5 py-1 rounded-lg bg-[#1D63DC]/15 text-[#1D63DC] font-mono font-bold text-xs">
                  {{ ord.codigo_orden }}
                </span>
                <span class="font-bold text-base">
                  {{ ord.vehiculos?.marca_modelo }} · {{ ord.vehiculos?.placa }}
                </span>
              </div>
              <div class="text-xs text-slate-400">
                Ingreso: {{ ord.fecha_ingreso | date:'dd/MM/yyyy HH:mm' }} · Estado: <strong>{{ ord.estado }}</strong>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl">
              <div>
                <span class="text-slate-400 block">Cliente & Kilometraje</span>
                <strong>{{ ord.vehiculos?.clientes?.nombre_completo }}</strong> ({{ ord.vehiculos?.kilometraje_actual | number }} km)
              </div>
              <div>
                <span class="text-slate-400 block">Motivo Reportado</span>
                <strong>{{ ord.motivo_ingreso }}</strong>
              </div>
              <div>
                <span class="text-slate-400 block">Técnico & Importe</span>
                <strong>{{ ord.tecnico_nombre }}</strong> · S/ {{ ord.presupuesto_total | number:'1.2-2' }}
              </div>
            </div>

            @if (ord.diagnostico_tecnico) {
              <p class="text-xs text-slate-600 dark:text-slate-300">
                <strong>Diagnóstico Técnico:</strong> {{ ord.diagnostico_tecnico }}
              </p>
            }

            @if (ord.orden_detalles && ord.orden_detalles.length > 0) {
              <div class="border-t border-slate-200 dark:border-slate-800 pt-2">
                <div class="text-[11px] font-bold uppercase text-slate-400 mb-1">Trabajos y Repuestos Facturados</div>
                <div class="space-y-1 text-xs">
                  @for (det of ord.orden_detalles; track det.id) {
                    <div class="flex justify-between">
                      <span>[{{ det.tipo }}] {{ det.descripcion }} (x{{ det.cantidad }})</span>
                      <span class="font-mono">S/ {{ det.cantidad * det.costo_unitario | number:'1.2-2' }}</span>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class HistorialComponent implements OnInit {
  private supabaseService = inject(SupabaseService);

  terminoBusqueda = 'ABC-123';
  resultados = signal<OrdenServicio[]>([]);
  tiempoSeg = signal<number | null>(null);

  async ngOnInit(): Promise<void> {
    await this.buscar();
  }

  async buscar(): Promise<void> {
    const res = await this.supabaseService.buscarHistorialPorPlacaOCodigo(this.terminoBusqueda);
    this.resultados.set(res.ordenes);
    this.tiempoSeg.set(res.tiempoBusquedaSeg);
  }

  imprimirConstancia(): void {
    window.print();
  }
}
