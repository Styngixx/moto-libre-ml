import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupabaseService } from '../../core/services/supabase.service';
import { BitacoraAuditoria, KpisOperativos } from '../../core/models/motolibre.models';

@Component({
  selector: 'app-admin-kpis',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold">Panel Operativo (KPIs OE1–OE5) & Auditoría</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Monitoreo en tiempo real desde Supabase y controles transversales de ciberseguridad.
          </p>
        </div>

        <button
          (click)="descargarRespaldo()"
          class="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#1D63DC] text-white font-bold text-xs"
        >
          💾 Exportar Respaldo Completo (JSON)
        </button>
      </div>

      @if (kpis(); as k) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span class="text-[11px] font-bold text-slate-400">OE1 · COMPLETITUD</span>
            <div class="text-2xl font-extrabold text-emerald-500 mt-1">{{ k.oe1_completitud }}%</div>
            <span class="text-[11px] text-slate-500">Meta Piloto: ≥ 95%</span>
          </div>
          <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span class="text-[11px] font-bold text-slate-400">OE2 · BÚSQUEDA HISTORIAL</span>
            <div class="text-2xl font-extrabold text-[#1D63DC] mt-1">{{ k.oe2_mediana_busqueda_seg }}s</div>
            <span class="text-[11px] text-slate-500">Meta: -50% tiempo</span>
          </div>
          <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span class="text-[11px] font-bold text-slate-400">OE3 · USO CHECKLIST</span>
            <div class="text-2xl font-extrabold text-amber-500 mt-1">{{ k.oe3_checklist_pct }}%</div>
            <span class="text-[11px] text-slate-500">Meta Piloto: ≥ 90%</span>
          </div>
          <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span class="text-[11px] font-bold text-slate-400">OE4 · ESTADO Y RESPONSABLE</span>
            <div class="text-2xl font-extrabold text-emerald-500 mt-1">{{ k.oe4_estados_responsable_pct }}%</div>
            <span class="text-[11px] text-slate-500">Meta Piloto: ≥ 90%</span>
          </div>
          <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span class="text-[11px] font-bold text-slate-400">OE5 · CLARIDAD PERCIBIDA</span>
            <div class="text-2xl font-extrabold text-purple-500 mt-1">+15 pp</div>
            <span class="text-[11px] text-slate-500">Apoyado por K-Means</span>
          </div>
        </div>
      }

      <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-bold text-base">🛡️ Bitácora de Auditoría Inmutable (PostgreSQL Trigger)</h2>
          <span class="text-xs text-slate-400">Últimos {{ bitacora().length }} eventos</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-left">
            <thead class="bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase">
              <tr>
                <th class="p-3">Fecha / Hora</th>
                <th class="p-3">Operador</th>
                <th class="p-3">Rol</th>
                <th class="p-3">Acción</th>
                <th class="p-3">Orden</th>
                <th class="p-3">Detalle del Cambio</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
              @for (ev of bitacora(); track ev.id) {
                <tr>
                  <td class="p-3 font-mono">{{ ev.fecha | date:'dd/MM HH:mm:ss' }}</td>
                  <td class="p-3 font-semibold">{{ ev.usuario_nombre }}</td>
                  <td class="p-3">{{ ev.rol }}</td>
                  <td class="p-3">
                    <span class="px-2 py-0.5 rounded bg-blue-500/15 text-[#1D63DC] font-bold">{{ ev.accion }}</span>
                  </td>
                  <td class="p-3 font-mono font-bold">{{ ev.registro_id }}</td>
                  <td class="p-3 font-mono text-[11px] text-slate-500">{{ ev.detalle_cambio | json }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AdminKpisComponent implements OnInit {
  private supabaseService = inject(SupabaseService);

  kpis = signal<KpisOperativos | null>(null);
  bitacora = signal<BitacoraAuditoria[]>([]);

  async ngOnInit(): Promise<void> {
    const [ordenes, logs] = await Promise.all([
      this.supabaseService.obtenerOrdenes(),
      this.supabaseService.obtenerBitacora(),
    ]);
    this.kpis.set(this.supabaseService.calcularKpis(ordenes));
    this.bitacora.set(logs);
  }

  async descargarRespaldo(): Promise<void> {
    const json = await this.supabaseService.exportarRespaldoJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Respaldo_MotoLibre_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
