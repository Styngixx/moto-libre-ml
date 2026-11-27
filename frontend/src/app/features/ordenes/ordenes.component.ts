import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';
import { EstadoOrden, OrdenServicio } from '../../core/models/motolibre.models';

@Component({
  selector: 'app-ordenes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold">Gestión de Órdenes y Diagnóstico (OE3 · OE4)</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Control de estados vigentes, responsable asignado, checklist técnico y presupuesto.
          </p>
        </div>

        <select
          [ngModel]="filtroEstado()"
          (ngModelChange)="filtroEstado.set($event)"
          class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-700 text-sm"
        >
          <option value="TODOS">Todos los estados ({{ ordenes().length }})</option>
          @for (est of estadosDisponibles; track est) {
            <option [value]="est">{{ est }}</option>
          }
        </select>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-1 space-y-3">
          @for (ord of ordenesFiltradas(); track ord.id) {
            <div
              (click)="seleccionarOrden(ord)"
              [class.ring-2]="ordenSeleccionada()?.id === ord.id"
              class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#1D63DC] ring-[#1D63DC] cursor-pointer transition shadow-sm"
            >
              <div class="flex items-center justify-between mb-1">
                <span class="font-mono font-bold text-xs text-[#1D63DC]">{{ ord.codigo_orden }}</span>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800">
                  {{ ord.estado }}
                </span>
              </div>
              <div class="font-bold text-sm">
                {{ ord.vehiculos?.marca_modelo }} · <span class="font-mono">{{ ord.vehiculos?.placa }}</span>
              </div>
              <div class="text-xs text-slate-500 truncate mt-0.5">{{ ord.motivo_ingreso }}</div>
              <div class="text-[11px] text-slate-400 mt-2 flex justify-between">
                <span>👤 {{ ord.tecnico_nombre }}</span>
                <span>S/ {{ ord.presupuesto_total | number:'1.2-2' }}</span>
              </div>
            </div>
          }
        </div>

        <div class="lg:col-span-2">
          @if (ordenSeleccionada(); as sel) {
            <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <span class="text-xs font-mono text-[#1D63DC] font-bold">{{ sel.codigo_orden }}</span>
                  <h2 class="text-xl font-extrabold">
                    {{ sel.vehiculos?.marca_modelo }} ({{ sel.vehiculos?.placa }})
                  </h2>
                  <p class="text-xs text-slate-500">
                    Cliente: {{ sel.vehiculos?.clientes?.nombre_completo }} · {{ sel.vehiculos?.kilometraje_actual | number }} km
                  </p>
                </div>
                <span class="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/15 text-[#1D63DC]">
                  {{ sel.estado }}
                </span>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold mb-1">Estado de la Orden</label>
                  <select
                    [(ngModel)]="sel.estado"
                    class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm"
                  >
                    @for (est of estadosDisponibles; track est) {
                      <option [value]="est">{{ est }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Técnico Responsable</label>
                  <input
                    [(ngModel)]="sel.tecnico_nombre"
                    class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              @if (sel.estado === 'En espera') {
                <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40">
                  <label class="block text-xs font-bold text-amber-600 dark:text-amber-400 mb-1">
                    Motivo de Espera Obligatorio (Trazabilidad) *
                  </label>
                  <input
                    [(ngModel)]="sel.motivo_espera"
                    placeholder="Ej. Esperando repuesto o autorización del cliente"
                    class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm"
                  />
                </div>
              }

              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Checklist de Inspección Técnica (OE3)
                </h3>
                <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <label class="flex items-center gap-2 p-2 rounded border dark:border-slate-800">
                    <input type="checkbox" [(ngModel)]="sel.checklist_inspeccion.luces" /> Luces
                  </label>
                  <label class="flex items-center gap-2 p-2 rounded border dark:border-slate-800">
                    <input type="checkbox" [(ngModel)]="sel.checklist_inspeccion.frenos" /> Frenos
                  </label>
                  <label class="flex items-center gap-2 p-2 rounded border dark:border-slate-800">
                    <input type="checkbox" [(ngModel)]="sel.checklist_inspeccion.neumaticos" /> Neumáticos
                  </label>
                  <label class="flex items-center gap-2 p-2 rounded border dark:border-slate-800">
                    <input type="checkbox" [(ngModel)]="sel.checklist_inspeccion.niveles" /> Niveles
                  </label>
                  <label class="flex items-center gap-2 p-2 rounded border dark:border-slate-800">
                    <input type="checkbox" [(ngModel)]="sel.checklist_inspeccion.bateria" /> Batería
                  </label>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold mb-1">Hallazgos de Inspección</label>
                  <textarea
                    [(ngModel)]="sel.hallazgos_tecnico"
                    rows="3"
                    class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm"
                  ></textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1">Diagnóstico Técnico Final</label>
                  <textarea
                    [(ngModel)]="sel.diagnostico_tecnico"
                    rows="3"
                    class="w-full px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 text-sm"
                  ></textarea>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div>
                  <label class="block text-xs font-semibold mb-1">Presupuesto Total (S/)</label>
                  <input
                    type="number"
                    [(ngModel)]="sel.presupuesto_total"
                    class="w-full px-3 py-2 rounded-lg border dark:bg-slate-900 dark:border-slate-700 text-sm font-bold"
                  />
                </div>
                <label class="flex items-center gap-2 text-sm font-semibold pt-4 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="sel.aprobado_cliente" />
                  <span>Presupuesto Autorizado por el Cliente</span>
                </label>
              </div>

              @if (feedback()) {
                <div class="p-3 rounded-lg bg-emerald-500/15 text-emerald-500 text-xs font-semibold">
                  {{ feedback() }}
                </div>
              }

              <button
                (click)="guardarCambiosOrden()"
                [disabled]="guardando()"
                class="px-6 py-2.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm transition"
              >
                {{ guardando() ? 'Guardando y Auditando...' : 'Actualizar Orden (Registra en Bitácora)' }}
              </button>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class OrdenesComponent implements OnInit {
  private supabaseService = inject(SupabaseService);

  ordenes = signal<OrdenServicio[]>([]);
  ordenSeleccionada = signal<OrdenServicio | null>(null);
  filtroEstado = signal<string>('TODOS');
  guardando = signal(false);
  feedback = signal('');

  estadosDisponibles: EstadoOrden[] = [
    'Recibido',
    'En diagnostico',
    'Presupuesto pendiente',
    'Autorizado',
    'En reparacion',
    'Listo',
    'Entregado',
    'En espera',
  ];

  async ngOnInit(): Promise<void> {
    await this.cargarOrdenes();
  }

  async cargarOrdenes(): Promise<void> {
    const lista = await this.supabaseService.obtenerOrdenes();
    this.ordenes.set(lista);
    if (lista.length > 0 && !this.ordenSeleccionada()) {
      this.ordenSeleccionada.set(structuredClone(lista[0]));
    }
  }

  ordenesFiltradas(): OrdenServicio[] {
    const f = this.filtroEstado();
    if (f === 'TODOS') return this.ordenes();
    return this.ordenes().filter((o) => o.estado === f);
  }

  seleccionarOrden(ord: OrdenServicio): void {
    this.feedback.set('');
    this.ordenSeleccionada.set(structuredClone(ord));
  }

  async guardarCambiosOrden(): Promise<void> {
    const sel = this.ordenSeleccionada();
    if (!sel) return;
    if (sel.estado === 'En espera' && !sel.motivo_espera?.trim()) {
      alert('Debe registrar el motivo de espera.');
      return;
    }

    this.guardando.set(true);
    try {
      await this.supabaseService.actualizarOrden(sel.id, {
        estado: sel.estado,
        motivo_espera: sel.estado === 'En espera' ? sel.motivo_espera : null,
        tecnico_nombre: sel.tecnico_nombre,
        hallazgos_tecnico: sel.hallazgos_tecnico,
        diagnostico_tecnico: sel.diagnostico_tecnico,
        checklist_inspeccion: sel.checklist_inspeccion,
        presupuesto_total: Number(sel.presupuesto_total),
        aprobado_cliente: sel.aprobado_cliente,
        fecha_entrega: sel.estado === 'Entregado' ? new Date().toISOString() : sel.fecha_entrega,
      });
      await this.cargarOrdenes();
      this.feedback.set('Orden actualizada y registrada automáticamente en la Bitácora de Auditoría.');
    } finally {
      this.guardando.set(false);
    }
  }
}
