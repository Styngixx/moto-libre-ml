import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  EventoSeguridad,
  RolSeguridad,
  SecurityService,
  SeveridadEvento,
  UsuarioSistema
} from '../../core/services/security.service';

@Component({
  selector: 'app-seguridad-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-7xl mx-auto space-y-6">
      <!-- ENCABEZADO EJECUTIVO SOC / DEVSECOPS -->
      <div class="bg-slate-950 text-white rounded-2xl border border-slate-800 p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-md bg-rose-600/20 border border-rose-500/40 text-rose-400 text-[10px] font-mono font-bold uppercase tracking-wider">
              DEVSECOPS · RBAC · AUDITORÍA
            </span>
            <span class="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold">
              ● SHA-256 + SALT ACTIVO
            </span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-black tracking-tight">
            Centro de Ciberseguridad & Control de Acceso
          </h1>
          <p class="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Administración de identidades con cifrado unidireccional SHA-256, mitigación de fuerza bruta (máx. 3 intentos), autenticación multifactor (2FA) y registro forense en PostgreSQL.
          </p>
        </div>

        <div class="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            (click)="cargarDatos()"
            [disabled]="cargando()"
            class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-rose-600/20 transition disabled:opacity-50"
          >
            {{ cargando() ? 'Sincronizando...' : '↻ Sincronizar Supabase' }}
          </button>
        </div>
      </div>

      <!-- ALERTA DE ERROR DE CONEXIÓN O TABLAS FALTANTES -->
      <div
        *ngIf="errorConexion()"
        class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs space-y-1"
      >
        <p class="font-extrabold uppercase">No se pudo leer la base de datos de seguridad:</p>
        <p class="font-mono">{{ errorConexion() }}</p>
        <p class="text-rose-600 dark:text-rose-300 pt-1">
          Verifica que hayas ejecutado el script SQL de las tablas <strong>usuarios_sistema</strong> y <strong>bitacora_seguridad</strong> en Supabase.
        </p>
      </div>

      <!-- NOTIFICACIÓN DE ACCIÓN -->
      <div
        *ngIf="mensajeToast()"
        class="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-between"
      >
        <span>✓ {{ mensajeToast() }}</span>
        <button type="button" (click)="mensajeToast.set('')" class="text-emerald-600 hover:text-emerald-900 font-black">
          ✕
        </button>
      </div>

      <!-- TARJETAS KPI DE POSTURA DE SEGURIDAD -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Identidades RBAC</span>
            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
          </div>
          <p class="text-3xl font-black text-slate-900 dark:text-white mt-2">{{ usuarios().length }}</p>
          <p class="text-xs text-slate-500 mt-1">
            {{ contarActivos() }} activas · {{ contarCon2FA() }} con 2FA
          </p>
        </div>

        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Alertas Críticas</span>
            <span class="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-600 text-[10px] font-mono font-bold">
              IDS
            </span>
          </div>
          <p class="text-3xl font-black text-rose-600 mt-2">{{ contarCriticos() }}</p>
          <p class="text-xs text-slate-500 mt-1">
            {{ contarBloqueados() }} cuenta(s) bloqueada(s) ahora
          </p>
        </div>

        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Eventos Auditados</span>
            <span class="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-600 text-[10px] font-mono font-bold">
              LOG
            </span>
          </div>
          <p class="text-3xl font-black text-slate-900 dark:text-white mt-2">{{ bitacora().length }}</p>
          <p class="text-xs text-slate-500 mt-1">Trazabilidad inmutable en nube</p>
        </div>

        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Token de Sesión</span>
            <span class="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[10px] font-mono font-bold">
              VÁLIDO
            </span>
          </div>
          <p class="text-xs font-mono font-black text-slate-800 dark:text-slate-200 mt-3 truncate">
            {{ security.sesionActual()?.token_sesion || 'SIN TOKEN' }}
          </p>
          <p class="text-xs text-slate-500 mt-1.5">Expira en {{ minutosRestantesSesion() }} min · Rol ADMIN</p>
        </div>
      </div>

      <!-- SECCIÓN PRINCIPAL: GESTIÓN RBAC (IZQUIERDA FORMULARIO / DERECHA TABLA) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Formulario de Alta Segura -->
        <div class="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div class="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 class="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
              Alta de Usuario Seguro
            </h2>
            <p class="text-xs text-slate-500 mt-0.5">
              Genera un salt aleatorio de 96 bits y deriva la clave con SHA-256 antes de guardar.
            </p>
          </div>

          <div class="space-y-3 text-xs">
            <div>
              <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">Nombre completo *</label>
              <input
                type="text"
                [(ngModel)]="nuevoForm.nombre"
                placeholder="Ej. Carlos Paredes"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">Correo institucional *</label>
              <input
                type="email"
                [(ngModel)]="nuevoForm.correo"
                placeholder="carlos@motolibre.pe"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="font-bold text-slate-700 dark:text-slate-300">Contraseña (mín. 8) *</label>
                <span
                  [ngClass]="fortalezaPassword().colorTexto"
                  class="text-[10px] font-mono font-bold uppercase"
                >
                  {{ fortalezaPassword().etiqueta }}
                </span>
              </div>
              <input
                type="password"
                [(ngModel)]="nuevoForm.password"
                placeholder="Mínimo 8 caracteres"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
              />
              <!-- Barra visual de entropía -->
              <div class="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
                <div
                  [style.width.%]="fortalezaPassword().porcentaje"
                  [ngClass]="fortalezaPassword().colorBarra"
                  class="h-full transition-all duration-300"
                ></div>
              </div>
            </div>

            <div>
              <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">Rol asignado (RBAC)</label>
              <select
                [(ngModel)]="nuevoForm.rol"
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-rose-500"
              >
                <option value="RECEPCION">RECEPCION (Operación Taller)</option>
                <option value="TECNICO">TECNICO (Diagnóstico y Triaje)</option>
                <option value="ADMIN">ADMIN (Control Total + Auditoría)</option>
              </select>
            </div>

            <label class="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
              <div>
                <p class="font-bold text-slate-800 dark:text-slate-200">Autenticación 2FA (OTP)</p>
                <p class="text-[11px] text-slate-500">Exigir código de 6 dígitos al iniciar sesión</p>
              </div>
              <input type="checkbox" [(ngModel)]="nuevoForm.mfa_habilitado" class="w-4 h-4 accent-rose-600" />
            </label>
          </div>

          <button
            type="button"
            (click)="crearCuenta()"
            [disabled]="guardandoUsuario()"
            class="w-full py-3 rounded-xl bg-slate-900 hover:bg-rose-600 dark:bg-rose-600 dark:hover:bg-rose-700 text-white font-extrabold text-xs uppercase tracking-wider transition disabled:opacity-50"
          >
            {{ guardandoUsuario() ? 'Cifrando y guardando...' : '+ Registrar Credencial Segura' }}
          </button>
        </div>

        <!-- Tabla de Identidades en Supabase -->
        <div class="lg:col-span-8 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <div>
                <h2 class="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                  Directorio de Usuarios (usuarios_sistema)
                </h2>
                <p class="text-xs text-slate-500 mt-0.5">
                  Control de bloqueos por fuerza bruta, estado operativo y privilegios de rol.
                </p>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-xs text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                    <th class="py-2.5 px-2">Identidad</th>
                    <th class="py-2.5 px-2">Rol RBAC</th>
                    <th class="py-2.5 px-2">2FA</th>
                    <th class="py-2.5 px-2">Estado / Seguridad</th>
                    <th class="py-2.5 px-2 text-right">Controles</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
                  <tr *ngFor="let u of usuarios()" class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td class="py-3.5 px-2">
                      <p class="font-bold text-slate-900 dark:text-white">{{ u.nombre }}</p>
                      <p class="text-[11px] font-mono text-slate-500">{{ u.correo }}</p>
                    </td>
                    <td class="py-3.5 px-2">
                      <span
                        [ngClass]="{
                          'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-800': u.rol === 'ADMIN',
                          'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800': u.rol === 'RECEPCION',
                          'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800': u.rol === 'TECNICO'
                        }"
                        class="px-2.5 py-0.5 rounded-md border font-mono text-[10px] font-bold"
                      >
                        {{ u.rol }}
                      </span>
                    </td>
                    <td class="py-3.5 px-2">
                      <span
                        [ngClass]="u.mfa_habilitado ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'"
                        class="px-2 py-0.5 rounded font-mono text-[10px] font-bold"
                      >
                        {{ u.mfa_habilitado ? 'OTP ACTIVO' : 'ESTÁNDAR' }}
                      </span>
                    </td>
                    <td class="py-3.5 px-2">
                      <span *ngIf="estaBloqueado(u)" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                        BLOQUEADO ({{ u.intentos_fallidos }} fallos)
                      </span>
                      <span *ngIf="!estaBloqueado(u) && u.activo" class="text-emerald-600 dark:text-emerald-400 font-bold">
                        ● Operativo ({{ u.intentos_fallidos }}/3 fallos)
                      </span>
                      <span *ngIf="!u.activo" class="text-slate-400 font-bold">
                        ● Cuenta Suspendida
                      </span>
                    </td>
                    <td class="py-3.5 px-2 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        *ngIf="estaBloqueado(u) || u.intentos_fallidos > 0"
                        type="button"
                        (click)="desbloquear(u)"
                        class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] transition"
                      >
                        Desbloquear
                      </button>
                      <button
                        type="button"
                        (click)="toggleActivo(u)"
                        class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-rose-500 font-bold text-[11px] transition"
                      >
                        {{ u.activo ? 'Suspender' : 'Reactivar' }}
                      </button>
                    </td>
                  </tr>

                  <tr *ngIf="usuarios().length === 0 && !cargando()">
                    <td colspan="5" class="py-8 text-center text-slate-400">
                      No hay usuarios cargados todavía. Presiona "Sincronizar Supabase".
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Matriz de permisos resumida -->
          <div class="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
            <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p class="font-bold text-rose-600 font-mono">ADMIN</p>
              <p class="text-slate-500">Acceso total, auditoría forense, alta y desbloqueo de cuentas.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p class="font-bold text-blue-600 font-mono">RECEPCION</p>
              <p class="text-slate-500">Registro de órdenes, historial vehicular y consultas de clientes.</p>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p class="font-bold text-amber-600 font-mono">TECNICO</p>
              <p class="text-slate-500">Diagnóstico asistido Random Forest, checklists y órdenes asignadas.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- BITÁCORA FORENSE DE AUDITORÍA CON FILTROS -->
      <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 class="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
              Bitácora Forense de Seguridad (bitacora_seguridad)
            </h2>
            <p class="text-xs text-slate-500 mt-0.5">
              Registro cronológico de autenticaciones, bloqueos por fuerza bruta y cambios administrativos.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <!-- Filtros por severidad -->
            <div class="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-[11px] font-bold">
              <button
                *ngFor="let sev of filtrosSeveridad"
                type="button"
                (click)="filtroSeveridad.set(sev)"
                [ngClass]="filtroSeveridad() === sev ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-xs' : 'text-slate-500'"
                class="px-2.5 py-1 rounded-lg transition"
              >
                {{ sev }}
              </button>
            </div>

            <input
              type="text"
              [ngModel]="busquedaLog()"
              (ngModelChange)="busquedaLog.set($event)"
              placeholder="Filtrar correo o evento..."
              class="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                <th class="py-2.5 px-2">Timestamp</th>
                <th class="py-2.5 px-2">Severidad</th>
                <th class="py-2.5 px-2">Evento</th>
                <th class="py-2.5 px-2">Usuario</th>
                <th class="py-2.5 px-2">Detalle Forense</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
              <tr *ngFor="let ev of bitacoraFiltrada()" class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                <td class="py-2.5 px-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                  {{ ev.created_at | date:'dd/MM/yyyy HH:mm:ss' }}
                </td>
                <td class="py-2.5 px-2">
                  <span
                    [ngClass]="{
                      'bg-rose-600 text-white': ev.severidad === 'CRITICAL',
                      'bg-amber-500 text-white': ev.severidad === 'WARNING',
                      'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300': ev.severidad === 'INFO'
                    }"
                    class="px-2 py-0.5 rounded font-mono font-bold text-[10px]"
                  >
                    {{ ev.severidad }}
                  </span>
                </td>
                <td class="py-2.5 px-2 font-mono font-bold text-slate-800 dark:text-slate-200">
                  {{ ev.evento }}
                </td>
                <td class="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">
                  {{ ev.correo_usuario }}
                </td>
                <td class="py-2.5 px-2 text-slate-600 dark:text-slate-400">
                  {{ ev.detalle }}
                </td>
              </tr>

              <tr *ngIf="bitacoraFiltrada().length === 0">
                <td colspan="5" class="py-8 text-center text-slate-400">
                  No hay eventos que coincidan con el filtro seleccionado.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class SeguridadAdminComponent implements OnInit {
  usuarios = signal<UsuarioSistema[]>([]);
  bitacora = signal<EventoSeguridad[]>([]);
  cargando = signal<boolean>(false);
  guardandoUsuario = signal<boolean>(false);
  errorConexion = signal<string>('');
  mensajeToast = signal<string>('');

  filtrosSeveridad: Array<'TODOS' | SeveridadEvento> = ['TODOS', 'CRITICAL', 'WARNING', 'INFO'];
  filtroSeveridad = signal<'TODOS' | SeveridadEvento>('TODOS');
  busquedaLog = signal<string>('');

  nuevoForm = {
    nombre: '',
    correo: '',
    password: '',
    rol: 'RECEPCION' as RolSeguridad,
    mfa_habilitado: false
  };

  bitacoraFiltrada = computed(() => {
    const sev = this.filtroSeveridad();
    const q = this.busquedaLog().trim().toLowerCase();
    return this.bitacora().filter((ev) => {
      const coincideSev = sev === 'TODOS' || ev.severidad === sev;
      const coincideTexto =
        !q ||
        ev.correo_usuario.toLowerCase().includes(q) ||
        ev.evento.toLowerCase().includes(q) ||
        ev.detalle.toLowerCase().includes(q);
      return coincideSev && coincideTexto;
    });
  });

  constructor(public security: SecurityService) {}

  async ngOnInit(): Promise<void> {
    await this.cargarDatos();
  }

  async cargarDatos(): Promise<void> {
    this.cargando.set(true);
    this.errorConexion.set('');
    try {
      const [u, b] = await Promise.all([
        this.security.listarUsuarios(),
        this.security.listarBitacora(50)
      ]);
      this.usuarios.set(u);
      this.bitacora.set(b);
    } catch (err: any) {
      this.errorConexion.set(err?.message || 'Error inesperado al consultar Supabase.');
    } finally {
      this.cargando.set(false);
    }
  }

  contarActivos(): number {
    return this.usuarios().filter((u) => u.activo).length;
  }

  contarCon2FA(): number {
    return this.usuarios().filter((u) => u.mfa_habilitado).length;
  }

  contarCriticos(): number {
    return this.bitacora().filter((e) => e.severidad === 'CRITICAL').length;
  }

  contarBloqueados(): number {
    return this.usuarios().filter((u) => this.estaBloqueado(u)).length;
  }

  minutosRestantesSesion(): number {
    const exp = this.security.sesionActual()?.expira_en;
    if (!exp) return 0;
    return Math.max(0, Math.ceil((exp - Date.now()) / 60000));
  }

  estaBloqueado(u: UsuarioSistema): boolean {
    if (!u.bloqueado_hasta) return false;
    return new Date(u.bloqueado_hasta).getTime() > Date.now();
  }

  fortalezaPassword(): { porcentaje: number; etiqueta: string; colorBarra: string; colorTexto: string } {
    const p = this.nuevoForm.password || '';
    if (!p) {
      return { porcentaje: 0, etiqueta: 'Sin clave', colorBarra: 'bg-slate-300', colorTexto: 'text-slate-400' };
    }
    let puntos = 0;
    if (p.length >= 8) puntos += 35;
    if (/[A-Z]/.test(p)) puntos += 20;
    if (/[0-9]/.test(p)) puntos += 20;
    if (/[^A-Za-z0-9]/.test(p)) puntos += 25;

    if (puntos < 50) {
      return { porcentaje: Math.max(25, puntos), etiqueta: 'Débil', colorBarra: 'bg-rose-500', colorTexto: 'text-rose-500' };
    }
    if (puntos < 80) {
      return { porcentaje: puntos, etiqueta: 'Media', colorBarra: 'bg-amber-500', colorTexto: 'text-amber-500' };
    }
    return { porcentaje: 100, etiqueta: 'Robusta', colorBarra: 'bg-emerald-500', colorTexto: 'text-emerald-500' };
  }

  async crearCuenta(): Promise<void> {
    if (!this.nuevoForm.nombre.trim() || !this.nuevoForm.correo.trim() || this.nuevoForm.password.length < 8) {
      this.mensajeToast.set('Completa nombre, correo y una contraseña de mínimo 8 caracteres.');
      return;
    }

    this.guardandoUsuario.set(true);
    try {
      const res = await this.security.crearUsuarioSeguro(this.nuevoForm);
      this.mensajeToast.set(res.mensaje);
      if (res.ok) {
        this.nuevoForm = {
          nombre: '',
          correo: '',
          password: '',
          rol: 'RECEPCION',
          mfa_habilitado: false
        };
        await this.cargarDatos();
      }
    } finally {
      this.guardandoUsuario.set(false);
    }
  }

  async desbloquear(u: UsuarioSistema): Promise<void> {
    await this.security.desbloquearUsuario(u);
    this.mensajeToast.set(`Cuenta ${u.correo} desbloqueada y registrada en auditoría.`);
    await this.cargarDatos();
  }

  async toggleActivo(u: UsuarioSistema): Promise<void> {
    await this.security.alternarEstadoActivo(u);
    this.mensajeToast.set(`Estado actualizado para ${u.correo}.`);
    await this.cargarDatos();
  }
}