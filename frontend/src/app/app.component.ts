import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { SupabaseService } from './core/services/supabase.service';
import { RolUsuario } from './core/models/motolibre.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  template: `
    @if (esLanding()) {
      <router-outlet></router-outlet>
    } @else {
      <div class="min-h-screen flex flex-col lg:flex-row bg-stone-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 transition-colors">
        <aside class="w-full lg:w-64 bg-[#0F172A] text-white flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800">
          <div>
            <div class="p-5 flex items-center justify-between border-b border-slate-800/80">
              <a routerLink="/" class="flex items-center gap-3 group">
                <div class="w-9 h-9 rounded-lg bg-rose-600 flex items-center justify-center font-display font-extrabold text-lg text-white tracking-wider shadow-md group-hover:bg-rose-500 transition">
                  ML
                </div>
                <div>
                  <span class="font-display font-extrabold text-xl tracking-wide uppercase block leading-none">
                    MotoLibre
                  </span>
                  <span class="text-[11px] text-slate-400">Taller & Analítica</span>
                </div>
              </a>
              <button
                (click)="toggleDarkMode()"
                class="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
                title="Cambiar tema"
              >
                @if (darkMode()) {
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/>
                  </svg>
                } @else {
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                  </svg>
                }
              </button>
            </div>

            <nav class="p-3 space-y-1 text-sm">
              <a
                routerLink="/"
                class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800/70 hover:text-white transition"
              >
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z"/>
                </svg>
                Inicio Web
              </a>

              <div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Operación Taller
              </div>

              <a
                routerLink="/recepcion"
                routerLinkActive="bg-rose-600 text-white font-semibold"
                class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-white transition"
              >
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9l2 2 4-4"/>
                </svg>
                Recepción Digital
              </a>

              <a
                routerLink="/historial"
                routerLinkActive="bg-rose-600 text-white font-semibold"
                class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-white transition"
              >
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                Historial Vehicular
              </a>

              <div class="pt-4 pb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Modelos Machine Learning
              </div>

              <a
                routerLink="/ml-triaje"
                routerLinkActive="bg-rose-600 text-white font-semibold"
                class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-white transition"
              >
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3h-1v3a4 4 0 0 1-8 0v-3H7a3 3 0 0 1-3-3v-2a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4z"/>
                </svg>
                Triaje (Random Forest)
              </a>

              <a
                routerLink="/ml-segmentacion"
                routerLinkActive="bg-rose-600 text-white font-semibold"
                class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-white transition"
              >
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <circle cx="7" cy="17" r="2"/><circle cx="17" cy="7" r="2"/><circle cx="17" cy="17" r="2"/><circle cx="7" cy="7" r="2"/>
                </svg>
                Segmentación (K-Means)
              </a>
            </nav>
          </div>

          <div class="p-4 border-t border-slate-800/80 bg-slate-950/40">
            <label class="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
              Operador Activo
            </label>
            <select
              [ngModel]="supabaseService.rolActivo()"
              (ngModelChange)="onRoleChange($event)"
              class="w-full bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:border-rose-500"
            >
              <option value="recepcion">Recepción</option>
              <option value="tecnico">Técnico Mecánico</option>
              <option value="jefe_taller">Jefe de Taller</option>
            </select>
            <p class="text-[11px] text-emerald-400 mt-1.5 truncate font-medium">
              ● {{ supabaseService.operadorNombre() }}
            </p>
          </div>
        </aside>

        <main class="flex-1 overflow-y-auto bg-workshop-grid">
          <div class="max-w-7xl mx-auto p-5 md:p-8">
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>
    }
  `,
})
export class AppComponent implements OnInit {
  private router = inject(Router);
  supabaseService = inject(SupabaseService);

  darkMode = signal<boolean>(localStorage.getItem('motolibre_dark') === 'true');
  esLanding = signal<boolean>(true);

  ngOnInit(): void {
    this.aplicarTema();
    this.actualizarRuta(this.router.url);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.actualizarRuta(e.urlAfterRedirects));
  }

  private actualizarRuta(url: string): void {
    const limpio = url.split('?')[0];
    this.esLanding.set(limpio === '' || limpio === '/');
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