import { Routes } from '@angular/router';
import { LandingComponent } from './features/landing/landing.component';
import { RecepcionComponent } from './features/recepcion/recepcion.component';
import { OrdenesComponent } from './features/ordenes/ordenes.component';
import { HistorialComponent } from './features/historial/historial.component';
import { MlTriajeComponent } from './features/ml-triaje/ml-triaje.component';
import { MlSegmentacionComponent } from './features/ml-segmentacion/ml-segmentacion.component';
import { AdminKpisComponent } from './features/admin-kpis/admin-kpis.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'recepcion', component: RecepcionComponent },
  { path: 'ordenes', component: OrdenesComponent },
  { path: 'historial', component: HistorialComponent },
  { path: 'ml-triaje', component: MlTriajeComponent },
  { path: 'ml-segmentacion', component: MlSegmentacionComponent },
  { path: 'admin-kpis', component: AdminKpisComponent },
  { path: '**', redirectTo: '' },
];
