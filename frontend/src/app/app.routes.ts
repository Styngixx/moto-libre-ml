import { Routes } from '@angular/router';
import { LandingComponent } from './features/landing/landing.component';
import { RecepcionComponent } from './features/recepcion/recepcion.component';
import { HistorialComponent } from './features/historial/historial.component';
import { MlTriajeComponent } from './features/ml-triaje/ml-triaje.component';
import { MlSegmentacionComponent } from './features/ml-segmentacion/ml-segmentacion.component';
import { SeguridadAdminComponent } from './features/seguridad-admin/seguridad-admin.component';
import { adminGuard, authGuard } from './core/guards/security.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'recepcion', component: RecepcionComponent, canActivate: [authGuard] },
  { path: 'historial', component: HistorialComponent, canActivate: [authGuard] },
  { path: 'ml-triaje', component: MlTriajeComponent, canActivate: [authGuard] },
  { path: 'ml-segmentacion', component: MlSegmentacionComponent, canActivate: [authGuard] },
  { path: 'seguridad-admin', component: SeguridadAdminComponent, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' }
];