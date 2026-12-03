import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SecurityService } from '../services/security.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const security = inject(SecurityService);
  if (security.estaAutenticado()) {
    return true;
  }
  security.abrirModalLogin(state.url);
  return false;
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const security = inject(SecurityService);
  const router = inject(Router);

  if (!security.estaAutenticado()) {
    security.abrirModalLogin(state.url);
    return false;
  }

  if (!security.esAdmin()) {
    security.registrarEventoAuditoria(
      security.sesionActual()?.usuario.correo || 'desconocido',
      security.sesionActual()?.usuario.rol || null,
      'INTENTO_ESCALADA_PRIVILEGIOS',
      'CRITICAL',
      `Acceso denegado a ruta administrativa ${state.url}.`
    );
    router.navigateByUrl('/');
    return false;
  }

  return true;
};