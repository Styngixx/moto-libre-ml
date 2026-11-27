import { Routes } from '@angular/router';
import { LandingComponent } from './features/landing/landing.component';
import { RecepcionComponent } from './features/recepcion/recepcion.component';
import { HistorialComponent } from './features/historial/historial.component';
import { MlTriajeComponent } from './features/ml-triaje/ml-triaje.component';
import { MlSegmentacionComponent } from './features/ml-segmentacion/ml-segmentacion.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'recepcion', component: RecepcionComponent },
  { path: 'historial', component: HistorialComponent },
  { path: 'ml-triaje', component: MlTriajeComponent },
  { path: 'ml-segmentacion', component: MlSegmentacionComponent },
  { path: '**', redirectTo: '' },
];