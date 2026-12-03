import { Injectable, signal } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

export type RolSeguridad = 'ADMIN' | 'RECEPCION' | 'TECNICO';
export type SeveridadEvento = 'INFO' | 'WARNING' | 'CRITICAL';

export interface UsuarioSistema {
  id: string;
  nombre: string;
  correo: string;
  password_hash?: string;
  salt?: string;
  rol: RolSeguridad;
  mfa_habilitado: boolean;
  intentos_fallidos: number;
  bloqueado_hasta: string | null;
  activo: boolean;
  ultimo_acceso: string | null;
  created_at?: string;
}

export interface EventoSeguridad {
  id: string;
  correo_usuario: string;
  rol: string | null;
  evento: string;
  severidad: SeveridadEvento;
  detalle: string;
  user_agent: string | null;
  created_at: string;
}

export interface SesionSegura {
  usuario: Omit<UsuarioSistema, 'password_hash' | 'salt'>;
  token_sesion: string;
  expira_en: number;
}

const STORAGE_SESION_KEY = 'motolibre_sec_session_v1';
const MAX_INTENTOS_FALLIDOS = 3;
const SEGUNDOS_BLOQUEO = 60;

@Injectable({
  providedIn: 'root'
})
export class SecurityService {
  private supabase: SupabaseClient;

  sesionActual = signal<SesionSegura | null>(null);
  modalLoginAbierta = signal<boolean>(false);
  rutaDestinoPendiente = signal<string | null>(null);

  // Estado para paso 2FA
  usuarioPendiente2FA = signal<UsuarioSistema | null>(null);
  codigoOtpGenerado = signal<string>('');

  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    this.restaurarSesion();
  }

  private restaurarSesion(): void {
    try {
      const raw = sessionStorage.getItem(STORAGE_SESION_KEY);
      if (!raw) return;
      const parsed: SesionSegura = JSON.parse(raw);
      if (parsed.expira_en && Date.now() < parsed.expira_en) {
        this.sesionActual.set(parsed);
      } else {
        sessionStorage.removeItem(STORAGE_SESION_KEY);
      }
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  }

  estaAutenticado(): boolean {
    const s = this.sesionActual();
    if (!s) return false;
    if (Date.now() >= s.expira_en) {
      this.cerrarSesion('Expiración automática de token de sesión');
      return false;
    }
    return true;
  }

  esAdmin(): boolean {
    return this.estaAutenticado() && this.sesionActual()?.usuario.rol === 'ADMIN';
  }

  abrirModalLogin(rutaDestino: string | null = null): void {
    this.rutaDestinoPendiente.set(rutaDestino);
    this.usuarioPendiente2FA.set(null);
    this.codigoOtpGenerado.set('');
    this.modalLoginAbierta.set(true);
  }

  cerrarModalLogin(): void {
    this.modalLoginAbierta.set(false);
    this.usuarioPendiente2FA.set(null);
    this.codigoOtpGenerado.set('');
  }

  // Derivación criptográfica SHA-256 con Web Crypto API
  async generarHashSha256(texto: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(texto);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  private generarSaltAleatorio(): string {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return 'ml_' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async registrarEventoAuditoria(
    correo: string,
    rol: string | null,
    evento: string,
    severidad: SeveridadEvento,
    detalle: string
  ): Promise<void> {
    try {
      await this.supabase.from('bitacora_seguridad').insert({
        correo_usuario: correo,
        rol,
        evento,
        severidad,
        detalle,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 140) : 'WebClient'
      });
    } catch {
      // Evitar interrumpir flujo si hay latencia de red
    }
  }

  async autenticarCredenciales(
    correo: string,
    password: string
  ): Promise<{ ok: boolean; requiere2FA?: boolean; mensaje: string }> {
    const correoNorm = correo.trim().toLowerCase();

    const { data: user, error } = await this.supabase
      .from('usuarios_sistema')
      .select('*')
      .eq('correo', correoNorm)
      .maybeSingle();

    if (error) {
      return { ok: false, mensaje: 'Error de conexión con Supabase: ' + error.message };
    }

    if (!user) {
      await this.registrarEventoAuditoria(
        correoNorm,
        null,
        'LOGIN_USUARIO_INEXISTENTE',
        'WARNING',
        'Intento de acceso con cuenta no registrada en usuarios_sistema.'
      );
      return { ok: false, mensaje: 'Credenciales inválidas.' };
    }

    if (!user.activo) {
      await this.registrarEventoAuditoria(
        correoNorm,
        user.rol,
        'ACCESO_CUENTA_DESACTIVADA',
        'CRITICAL',
        'Intento de acceso sobre una cuenta deshabilitada por administración.'
      );
      return { ok: false, mensaje: 'Esta cuenta se encuentra desactivada. Contacta al Administrador.' };
    }

    // Verificar bloqueo activo por fuerza bruta
    if (user.bloqueado_hasta) {
      const finBloqueo = new Date(user.bloqueado_hasta).getTime();
      if (Date.now() < finBloqueo) {
        const segRestantes = Math.ceil((finBloqueo - Date.now()) / 1000);
        return {
          ok: false,
          mensaje: `Cuenta bloqueada por protección anti-fuerza bruta. Intenta en ${segRestantes}s o solicita desbloqueo Admin.`
        };
      }
    }

    // Verificar hash SHA-256(salt + password)
    const hashCalculado = await this.generarHashSha256(`${user.salt}${password}`);
    if (hashCalculado !== user.password_hash) {
      const nuevosIntentos = (user.intentos_fallidos || 0) + 1;
      const debeBloquear = nuevosIntentos >= MAX_INTENTOS_FALLIDOS;
      const bloqueadoHasta = debeBloquear
        ? new Date(Date.now() + SEGUNDOS_BLOQUEO * 1000).toISOString()
        : null;

      await this.supabase
        .from('usuarios_sistema')
        .update({
          intentos_fallidos: nuevosIntentos,
          bloqueado_hasta: bloqueadoHasta
        })
        .eq('id', user.id);

      if (debeBloquear) {
        await this.registrarEventoAuditoria(
          correoNorm,
          user.rol,
          'BLOQUEO_FUERZA_BRUTA',
          'CRITICAL',
          `Cuenta bloqueada ${SEGUNDOS_BLOQUEO}s tras alcanzar ${nuevosIntentos} intentos fallidos.`
        );
        return {
          ok: false,
          mensaje: `Alerta de seguridad: 3 intentos fallidos. Cuenta bloqueada por ${SEGUNDOS_BLOQUEO} segundos.`
        };
      }

      await this.registrarEventoAuditoria(
        correoNorm,
        user.rol,
        'LOGIN_FALLIDO',
        'WARNING',
        `Hash SHA-256 no coincide (Intento ${nuevosIntentos}/${MAX_INTENTOS_FALLIDOS}).`
      );
      return {
        ok: false,
        mensaje: `Contraseña incorrecta. Intento ${nuevosIntentos} de ${MAX_INTENTOS_FALLIDOS} antes de bloqueo.`
      };
    }

    // Contraseña válida: resetear contador de intentos
    await this.supabase
      .from('usuarios_sistema')
      .update({ intentos_fallidos: 0, bloqueado_hasta: null })
      .eq('id', user.id);

    // Si tiene 2FA habilitado (ej. ADMIN), exigir código OTP de 6 dígitos
    if (user.mfa_habilitado) {
      const arrayOtp = new Uint32Array(1);
      crypto.getRandomValues(arrayOtp);
      const otp = String(100000 + (arrayOtp[0] % 900000));

      this.usuarioPendiente2FA.set(user);
      this.codigoOtpGenerado.set(otp);

      await this.registrarEventoAuditoria(
        correoNorm,
        user.rol,
        'DESAFIO_2FA_EMITIDO',
        'INFO',
        'Factor 1 (SHA-256) validado. Código OTP de 6 dígitos emitido.'
      );

      return {
        ok: true,
        requiere2FA: true,
        mensaje: 'Factor 1 verificado. Ingresa el código de seguridad 2FA.'
      };
    }

    await this.finalizarInicioSesion(user, 'LOGIN_EXITOSO', 'Acceso autenticado mediante SHA-256.');
    return { ok: true, requiere2FA: false, mensaje: `Bienvenido, ${user.nombre}` };
  }

  async verificarCodigo2FA(codigoIngresado: string): Promise<{ ok: boolean; mensaje: string }> {
    const user = this.usuarioPendiente2FA();
    if (!user) {
      return { ok: false, mensaje: 'No hay verificación 2FA pendiente.' };
    }

    if (codigoIngresado.trim() !== this.codigoOtpGenerado()) {
      await this.registrarEventoAuditoria(
        user.correo,
        user.rol,
        '2FA_CODIGO_INVALIDO',
        'WARNING',
        'Código OTP de 6 dígitos incorrecto durante autenticación Admin.'
      );
      return { ok: false, mensaje: 'Código 2FA incorrecto. Verifica los 6 dígitos.' };
    }

    await this.finalizarInicioSesion(
      user,
      '2FA_VERIFICADO',
      'Autenticación multifactor (SHA-256 + OTP 2FA) completada con éxito.'
    );
    return { ok: true, mensaje: `Acceso Administrativo concedido a ${user.nombre}` };
  }

  private async finalizarInicioSesion(
    user: UsuarioSistema,
    evento: string,
    detalle: string
  ): Promise<void> {
    const ahoraIso = new Date().toISOString();
    await this.supabase
      .from('usuarios_sistema')
      .update({ ultimo_acceso: ahoraIso })
      .eq('id', user.id);

    const tokenRaw = await this.generarHashSha256(`${user.id}:${ahoraIso}:${crypto.randomUUID()}`);
    const sesion: SesionSegura = {
      usuario: {
        id: user.id,
        nombre: user.nombre,
        correo: user.correo,
        rol: user.rol,
        mfa_habilitado: user.mfa_habilitado,
        intentos_fallidos: 0,
        bloqueado_hasta: null,
        activo: user.activo,
        ultimo_acceso: ahoraIso
      },
      token_sesion: `ML-${tokenRaw.slice(0, 24).toUpperCase()}`,
      expira_en: Date.now() + 2 * 60 * 60 * 1000 // 2 horas
    };

    this.sesionActual.set(sesion);
    try {
      sessionStorage.setItem(STORAGE_SESION_KEY, JSON.stringify(sesion));
    } catch {
      // Ignorar
    }

    await this.registrarEventoAuditoria(user.correo, user.rol, evento, 'INFO', detalle);
    this.cerrarModalLogin();
  }

  async cerrarSesion(motivo = 'Cierre de sesión manual por el usuario'): Promise<void> {
    const actual = this.sesionActual();
    if (actual) {
      await this.registrarEventoAuditoria(
        actual.usuario.correo,
        actual.usuario.rol,
        'CIERRE_SESION',
        'INFO',
        motivo
      );
    }
    this.sesionActual.set(null);
    try {
      sessionStorage.removeItem(STORAGE_SESION_KEY);
    } catch {
      // Ignorar
    }
  }

  // --- Métodos para Administración y Auditoría en Supabase ---

  async listarUsuarios(): Promise<UsuarioSistema[]> {
    const { data, error } = await this.supabase
      .from('usuarios_sistema')
      .select('id, nombre, correo, rol, mfa_habilitado, intentos_fallidos, bloqueado_hasta, activo, ultimo_acceso, created_at')
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data || []) as UsuarioSistema[];
  }

  async listarBitacora(limite = 40): Promise<EventoSeguridad[]> {
    const { data, error } = await this.supabase
      .from('bitacora_seguridad')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limite);

    if (error) throw error;
    return (data || []) as EventoSeguridad[];
  }

  async crearUsuarioSeguro(datos: {
    nombre: string;
    correo: string;
    password: string;
    rol: RolSeguridad;
    mfa_habilitado: boolean;
  }): Promise<{ ok: boolean; mensaje: string }> {
    const correoNorm = datos.correo.trim().toLowerCase();
    const salt = this.generarSaltAleatorio();
    const password_hash = await this.generarHashSha256(`${salt}${datos.password}`);

    const { error } = await this.supabase.from('usuarios_sistema').insert({
      nombre: datos.nombre.trim(),
      correo: correoNorm,
      password_hash,
      salt,
      rol: datos.rol,
      mfa_habilitado: datos.mfa_habilitado,
      activo: true
    });

    if (error) {
      if (error.code === '23505') {
        return { ok: false, mensaje: 'Ese correo ya existe en usuarios_sistema.' };
      }
      return { ok: false, mensaje: error.message };
    }

    const adminCorreo = this.sesionActual()?.usuario.correo || 'sistema@motolibre.pe';
    await this.registrarEventoAuditoria(
      adminCorreo,
      'ADMIN',
      'CREACION_USUARIO_RBAC',
      'INFO',
      `Alta de cuenta ${correoNorm} con rol ${datos.rol} y salt criptográfico.`
    );

    return { ok: true, mensaje: `Usuario ${correoNorm} registrado con hash SHA-256.` };
  }

  async desbloquearUsuario(usuario: UsuarioSistema): Promise<void> {
    await this.supabase
      .from('usuarios_sistema')
      .update({ intentos_fallidos: 0, bloqueado_hasta: null })
      .eq('id', usuario.id);

    const adminCorreo = this.sesionActual()?.usuario.correo || 'admin@motolibre.pe';
    await this.registrarEventoAuditoria(
      adminCorreo,
      'ADMIN',
      'DESBLOQUEO_ADMIN',
      'WARNING',
      `Desbloqueo manual de cuenta ${usuario.correo}.`
    );
  }

  async alternarEstadoActivo(usuario: UsuarioSistema): Promise<void> {
    const nuevoEstado = !usuario.activo;
    await this.supabase
      .from('usuarios_sistema')
      .update({ activo: nuevoEstado })
      .eq('id', usuario.id);

    const adminCorreo = this.sesionActual()?.usuario.correo || 'admin@motolibre.pe';
    await this.registrarEventoAuditoria(
      adminCorreo,
      'ADMIN',
      nuevoEstado ? 'CUENTA_ACTIVADA' : 'CUENTA_SUSPENDIDA',
      nuevoEstado ? 'INFO' : 'CRITICAL',
      `Cuenta ${usuario.correo} cambiada a estado ${nuevoEstado ? 'ACTIVO' : 'SUSPENDIDO'}.`
    );
  }
}