import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SecurityService } from './core/services/security.service';
import { SecurityModalComponent } from './shared/components/security-modal/security-modal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    SecurityModalComponent
  ],
  template: `
    <!-- MODO 1: VISTA PÚBLICA DE CLIENTE (Sin sidebar interno ni barras duplicadas) -->
    <ng-container *ngIf="!security.estaAutenticado(); else workspaceInterno">
      <router-outlet />
    </ng-container>

    <!-- MODO 2: ESPACIO DE TRABAJO INTERNO (Solo cuando el personal/admin inició sesión) -->
    <ng-template #workspaceInterno>
      <div class="min-h-screen flex bg-stone-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
        <div
          *ngIf="menuMovilAbierto"
          (click)="menuMovilAbierto = false"
          class="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        ></div>

        <!-- Sidebar operativo del personal -->
        <aside
          [ngClass]="menuMovilAbierto ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
          class="fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-950 text-white flex flex-col border-r border-slate-800 transition-transform duration-200 shrink-0"
        >
          <div class="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
            <a routerLink="/" (click)="menuMovilAbierto = false" class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-rose-600 flex items-center justify-center font-display font-extrabold text-lg">
                ML
              </div>
              <div>
                <span class="font-display text-xl font-extrabold tracking-tight block leading-none">
                  MOTO<span class="text-rose-500">LIBRE</span>
                </span>
                <span class="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                  GESTIÓN DE TALLER
                </span>
              </div>
            </a>

            <button
              type="button"
              (click)="menuMovilAbierto = false"
              class="lg:hidden text-slate-400 hover:text-white text-sm font-bold px-2 py-1"
            >
              ✕
            </button>
          </div>

          <nav class="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto text-xs font-bold">
            <p class="px-3 pb-1 text-[10px] font-mono uppercase tracking-widest text-slate-500">
              Operaciones
            </p>

            <a
              routerLink="/recepcion"
              routerLinkActive="bg-rose-600 text-white shadow-sm"
              (click)="menuMovilAbierto = false"
              class="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-slate-900 hover:text-white transition"
            >
              <span>Recepción Digital</span>
            </a>

            <a
              routerLink="/historial"
              routerLinkActive="bg-rose-600 text-white shadow-sm"
              (click)="menuMovilAbierto = false"
              class="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-slate-900 hover:text-white transition"
            >
              <span>Historial Vehicular</span>
            </a>

            <p class="px-3 pt-4 pb-1 text-[10px] font-mono uppercase tracking-widest text-slate-500">
              Diagnóstico & Datos
            </p>

            <a
              routerLink="/ml-triaje"
              routerLinkActive="bg-rose-600 text-white shadow-sm"
              (click)="menuMovilAbierto = false"
              class="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-slate-900 hover:text-white transition"
            >
              <span>Triaje (Random Forest)</span>
            </a>

            <a
              routerLink="/ml-segmentacion"
              routerLinkActive="bg-rose-600 text-white shadow-sm"
              (click)="menuMovilAbierto = false"
              class="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-slate-900 hover:text-white transition"
            >
              <span>Segmentación (K-Means)</span>
            </a>

            <ng-container *ngIf="security.esAdmin()">
              <p class="px-3 pt-4 pb-1 text-[10px] font-mono uppercase tracking-widest text-rose-400">
                Administración
              </p>

              <a
                routerLink="/seguridad-admin"
                routerLinkActive="bg-rose-600 text-white shadow-sm"
                (click)="menuMovilAbierto = false"
                class="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-900 hover:text-white transition"
              >
                <span>Ciberseguridad & RBAC</span>
                <span class="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-700 text-rose-300 text-[9px] font-mono">
                  ADMIN
                </span>
              </a>
            </ng-container>

            <div class="pt-4">
              <a
                routerLink="/"
                (click)="menuMovilAbierto = false"
                class="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-slate-400 hover:bg-slate-900 hover:text-white transition"
              >
                <span>← Ver Web Pública</span>
              </a>
            </div>
          </nav>

          <div *ngIf="security.sesionActual() as sesion" class="p-4 border-t border-slate-800">
            <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                  ● EN LÍNEA
                </span>
                <span class="px-1.5 py-0.5 rounded bg-rose-600 text-[9px] font-mono font-bold">
                  {{ sesion.usuario.rol }}
                </span>
              </div>
              <p class="text-xs font-extrabold truncate">{{ sesion.usuario.nombre }}</p>
              <p class="text-[10px] font-mono text-slate-400 truncate">{{ sesion.usuario.correo }}</p>
            </div>
          </div>
        </aside>

        <!-- Contenido interno -->
        <div class="flex-1 flex flex-col min-w-0">
          <header class="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 md:px-6 py-3 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <button
                type="button"
                (click)="menuMovilAbierto = !menuMovilAbierto"
                class="lg:hidden px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                ☰ Menú
              </button>
              <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
                Consola Operativa · Taller Mecánico MotoLibre
              </span>
            </div>

            <div *ngIf="security.sesionActual() as s" class="flex items-center gap-2.5">
              <button
                type="button"
                (click)="alternarTema()"
                class="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-rose-500 text-xs font-bold transition"
              >
                {{ darkMode ? '☀ Claro' : '☾ Oscuro' }}
              </button>

              <button
                type="button"
                (click)="cerrarSesionYRedirigir()"
                class="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-rose-600 text-white text-xs font-bold transition"
              >
                Cerrar Sesión
              </button>
            </div>
          </header>

          <main class="flex-1 p-4 md:p-6 bg-workshop-grid">
            <router-outlet />
          </main>
        </div>
      </div>
    </ng-template>

    <!-- MODAL GLOBAL DE ACCESO -->
    <app-security-modal />
  `
})
export class AppComponent implements OnInit {
  menuMovilAbierto = false;
  darkMode = false;

  constructor(
    public security: SecurityService,
    private router: Router
  ) {}

  ngOnInit(): void {
    try {
      const temaGuardado = localStorage.getItem('motolibre_theme');
      this.darkMode = temaGuardado === 'dark';
      document.documentElement.classList.toggle('dark', this.darkMode);
    } catch {
      // Ignorar
    }
  }

  alternarTema(): void {
    this.darkMode = !this.darkMode;
    document.documentElement.classList.toggle('dark', this.darkMode);
    try {
      localStorage.setItem('motolibre_theme', this.darkMode ? 'dark' : 'light');
    } catch {
      // Ignorar
    }
  }

  async cerrarSesionYRedirigir(): Promise<void> {
    await this.security.cerrarSesion();
    this.menuMovilAbierto = false;
    await this.router.navigateByUrl('/');
  }
}