import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SecurityService } from '../../../core/services/security.service';

@Component({
  selector: 'app-security-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      *ngIf="security.modalLoginAbierta()"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      (click)="cerrarSiFondo($event)"
    >
      <div
        class="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        (click)="$event.stopPropagation()"
      >
        <!-- Cabecera -->
        <div class="bg-slate-950 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-500">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <h2 class="text-lg font-extrabold tracking-tight leading-tight">
                Iniciar Sesión <span class="text-rose-500">MotoLibre</span>
              </h2>
              <p class="text-[11px] text-slate-400">
                Portal interno · Personal autorizado
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="cerrarModal()"
            aria-label="Cerrar"
            class="w-8 h-8 rounded-lg bg-slate-900 hover:bg-rose-600 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Alerta de error o bloqueo -->
        <div
          *ngIf="errorMsg"
          class="mx-6 mt-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-start gap-2.5"
        >
          <svg class="w-4 h-4 shrink-0 mt-0.5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>{{ errorMsg }}</span>
        </div>

        <!-- PASO 1: FORMULARIO TRADICIONAL POR TECLADO -->
        <form
          *ngIf="!security.usuarioPendiente2FA()"
          (ngSubmit)="enviarCredenciales()"
          autocomplete="off"
          class="p-6 space-y-4"
        >
          <div>
            <label for="secCorreo" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Correo electrónico
            </label>
            <input
              id="secCorreo"
              type="email"
              name="secCorreo"
              [(ngModel)]="correo"
              placeholder="Ingresa tu correo"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition"
            />
          </div>

          <div>
            <label for="secPass" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Contraseña
            </label>
            <div class="relative">
              <input
                id="secPass"
                [type]="verPassword ? 'text' : 'password'"
                name="secPass"
                [(ngModel)]="password"
                placeholder="Ingresa tu contraseña"
                required
                class="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition"
              />
              <button
                type="button"
                (click)="verPassword = !verPassword"
                aria-label="Mostrar u ocultar contraseña"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <svg *ngIf="!verPassword" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <svg *ngIf="verPassword" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              </button>
            </div>
          </div>

          <button
            type="submit"
            [disabled]="cargando"
            class="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-lg shadow-rose-600/20 transition disabled:opacity-50"
          >
            {{ cargando ? 'Verificando...' : 'Ingresar' }}
          </button>

          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span class="flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
              Protección SHA-256 + RBAC
            </span>
            <span>Sesión auditada</span>
          </div>
        </form>

        <!-- PASO 2: VERIFICACIÓN 2FA (SOLO PARA ADMIN) -->
        <form
          *ngIf="security.usuarioPendiente2FA() as user2fa"
          (ngSubmit)="enviarCodigo2FA()"
          autocomplete="off"
          class="p-6 space-y-4"
        >
          <div class="p-4 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                ● Verificación en 2 pasos
              </span>
              <span class="text-[11px] font-mono text-slate-400">OTP · 6 dígitos</span>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
              Ingresa el código de seguridad generado para <strong class="text-white">{{ user2fa.correo }}</strong>:
            </p>
            <div class="py-2 px-3 rounded-lg bg-slate-950 border border-slate-800 text-center font-mono text-base font-bold tracking-[0.35em] text-emerald-400">
              {{ security.codigoOtpGenerado() }}
            </div>
          </div>

          <div>
            <label for="otpInput" class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Código de verificación
            </label>
            <input
              id="otpInput"
              type="text"
              name="otpInput"
              maxlength="6"
              [(ngModel)]="codigoOtp"
              placeholder="000000"
              required
              class="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono text-lg font-bold tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div class="flex gap-2.5 pt-1">
            <button
              type="button"
              (click)="cancelar2FA()"
              class="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Volver
            </button>
            <button
              type="submit"
              [disabled]="cargando"
              class="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition disabled:opacity-50"
            >
              {{ cargando ? 'Validando...' : 'Confirmar Acceso' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class SecurityModalComponent {
  correo = '';
  password = '';
  codigoOtp = '';
  verPassword = false;
  cargando = false;
  errorMsg = '';

  constructor(
    public security: SecurityService,
    private router: Router
  ) {}

  cerrarSiFondo(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cerrarModal();
    }
  }

  cerrarModal(): void {
    this.errorMsg = '';
    this.correo = '';
    this.password = '';
    this.codigoOtp = '';
    this.verPassword = false;
    this.security.cerrarModalLogin();
  }

  cancelar2FA(): void {
    this.errorMsg = '';
    this.codigoOtp = '';
    this.security.usuarioPendiente2FA.set(null);
    this.security.codigoOtpGenerado.set('');
  }

  async enviarCredenciales(): Promise<void> {
    this.errorMsg = '';
    if (!this.correo.trim() || !this.password.trim()) {
      this.errorMsg = 'Ingresa tu correo y contraseña.';
      return;
    }

    this.cargando = true;
    try {
      const res = await this.security.autenticarCredenciales(this.correo, this.password);
      if (!res.ok) {
        this.errorMsg = res.mensaje;
        return;
      }

      if (!res.requiere2FA) {
        this.completarRedireccion();
      }
    } finally {
      this.cargando = false;
    }
  }

  async enviarCodigo2FA(): Promise<void> {
    this.errorMsg = '';
    if (this.codigoOtp.trim().length !== 6) {
      this.errorMsg = 'Ingresa los 6 dígitos del código de verificación.';
      return;
    }

    this.cargando = true;
    try {
      const res = await this.security.verificarCodigo2FA(this.codigoOtp);
      if (!res.ok) {
        this.errorMsg = res.mensaje;
        return;
      }

      this.completarRedireccion();
    } finally {
      this.cargando = false;
    }
  }

  private completarRedireccion(): void {
    const destino = this.security.rutaDestinoPendiente();
    this.correo = '';
    this.password = '';
    this.codigoOtp = '';
    this.verPassword = false;

    if (destino) {
      this.security.rutaDestinoPendiente.set(null);
      this.router.navigateByUrl(destino);
    } else if (this.security.esAdmin()) {
      this.router.navigateByUrl('/seguridad-admin');
    } else {
      this.router.navigateByUrl('/recepcion');
    }
  }
}