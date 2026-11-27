import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from './core/services/supabase.service';
import { RolUsuario } from './core/models/motolibre.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  template: `
    <div class="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      <!-- SIDEBAR -->
      <aside class="w-full md:w-64 bg-slate-900 text-white flex flex-col justify-between shrink-0 border-b md:border-b-0 md:border-r border-slate-800">
        <div>
          <div class="p-5 flex items-center justify-between border-b border-slate-800">
            <a routerLink="/" class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-[#1D63DC] flex items-center justify-center font-extrabold text-white shadow">
                ML
              </div>
              <div>
                <span class="font-bold text-lg tracking-tight block leading-none">MotoLibre</span>
                <span class="text-[11px] text-slate-400">Cloud + ML Taller</span>
              </div>
            </a>
            <button
              (click)="toggleDarkMode()"
              class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs"
              title="Alternar Modo Oscuro"
            >
              {{ darkMode() ? '☀️' : '🌙' }}
            </button>
          </div>

          <nav class="p-3 space-y-1 text-sm">
            <a
              routerLink="/admin-kpis"
              routerLinkActive="bg-[#1D63DC] text-white"
              class="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <span>📊</span> Panel KPIs & Auditoría
            </a>
            <a
              routerLink="/recepcion"
              routerLinkActive="bg-[#1D63DC] text-white"
              class="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <span>📝</span> Recepción Digital (OE1)
            </a>
            <a
              routerLink="/ordenes"
              routerLinkActive="bg-[#1D63DC] text-white"
              class="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <span>🔧</span> Órdenes & Diagnóstico
            </a>
            <a
              routerLink="/historial"
              routerLinkActive="bg-[#1D63DC] text-white"
              class="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <span>🔍</span> Historial Vehicular (OE2)
            </a>

            <div class="pt-3 pb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Inteligencia Artificial (Python)
            </div>

            <a
              routerLink="/ml-triaje"
              routerLinkActive="bg-[#1D63DC] text-white"
              class="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <span>🧠</span> Triaje Fallas (Random Forest)
            </a>
            <a
              routerLink="/ml-segmentacion"
              routerLinkActive="bg-[#1D63DC] text-white"
              class="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <span>📈</span> Segmentación (K-Means)
            </a>
          </nav>
        </div>

        <div class="p-4 border-t border-slate-800 bg-slate-900/80">
          <label class="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
            Rol Activo (Ciberseguridad)
          </label>
          <select
            [ngModel]="supabaseService.rolActivo()"
            (ngModelChange)="onRoleChange($event)"
            class="w-full bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-[#1D63DC]"
          >
            <option value="recepcion">Recepción</option>
            <option value="tecnico">Técnico Mecánico</option>
            <option value="jefe_taller">Jefe de Taller (Admin)</option>
          </select>
          <p class="text-[11px] text-emerald-400 mt-1.5 truncate">
            ● {{ supabaseService.operadorNombre() }}
          </p>
        </div>
      </aside>

      <!-- MAIN CONTENT -->
      <main class="flex-1 overflow-y-auto">
        <div class="max-w-7xl mx-auto p-4 md:p-8">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `,
})
export class AppComponent implements OnInit {
  supabaseService = inject(SupabaseService);
  darkMode = signal<boolean>(localStorage.getItem('motolibre_dark') === 'true');

  ngOnInit(): void {
    this.aplicarTema();
  }

  toggleDarkMode(): void {
    this.darkMode.update((v) => !v);
    localStorage.setItem('motolibre_dark', String(this.darkMode()));
    this.aplicarTema();
  }

  private aplicarTema(): void {
    if (this.darkMode()) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  onRoleChange(rol: RolUsuario): void {
    this.supabaseService.cambiarRol(rol);
  }
}
