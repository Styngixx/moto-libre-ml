import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="space-y-8">
      <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-[#1D63DC] text-white rounded-2xl p-8 md:p-12 shadow-xl">
        <div class="max-w-3xl space-y-4">
          <span class="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide">
            CLOUD COMPUTING · CIBERSEGURIDAD · MACHINE LEARNING
          </span>
          <h1 class="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
            Gestión Digital e Inteligencia Analítica para MotoLibre
          </h1>
          <p class="text-slate-200 text-base md:text-lg">
            Centraliza recepción, órdenes de servicio e historiales vehiculares en la nube, apoyando al equipo técnico con triaje asistido (Random Forest) y segmentación de clientes (K-Means).
          </p>
          <div class="pt-3 flex flex-wrap gap-3">
            <a
              routerLink="/recepcion"
              class="px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-slate-100 transition shadow"
            >
              + Nueva Recepción Digital
            </a>
            <a
              routerLink="/ml-triaje"
              class="px-5 py-3 rounded-xl bg-slate-900/60 border border-white/25 text-white font-semibold text-sm hover:bg-slate-900 transition"
            >
              Probar Triaje ML (Random Forest)
            </a>
            <a
              routerLink="/ml-segmentacion"
              class="px-5 py-3 rounded-xl bg-slate-900/60 border border-white/25 text-white font-semibold text-sm hover:bg-slate-900 transition"
            >
              Ver Segmentación K-Means
            </a>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div class="text-2xl mb-2">☁️</div>
          <h3 class="font-bold text-lg mb-1">Núcleo Cloud en Supabase</h3>
          <p class="text-sm text-slate-600 dark:text-slate-400">
            Registro estructurado de clientes, vehículos, órdenes, checklists y trazabilidad cronológica por placa.
          </p>
        </div>
        <div class="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div class="text-2xl mb-2">🛡️</div>
          <h3 class="font-bold text-lg mb-1">Ciberseguridad y Bitácora</h3>
          <p class="text-sm text-slate-600 dark:text-slate-400">
            Control de acceso por roles (Recepción, Técnico, Jefe), auditoría automática de cambios y exportación de respaldos.
          </p>
        </div>
        <div class="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div class="text-2xl mb-2">🤖</div>
          <h3 class="font-bold text-lg mb-1">Analítica Python Serverless</h3>
          <p class="text-sm text-slate-600 dark:text-slate-400">
            Endpoints FastAPI con Random Forest (curva ROC y matriz de confusión) y K-Means (PCA 2D y método del codo).
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LandingComponent {}
