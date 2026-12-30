import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Marcadores · map4ng',
    loadComponent: () => import('./pages/markers.page').then((m) => m.MarkersPage),
  },
  {
    path: 'lines',
    title: 'Rutas y arcos · map4ng',
    loadComponent: () => import('./pages/lines.page').then((m) => m.LinesPage),
  },
  {
    path: 'data',
    title: 'Clusters y polígonos · map4ng',
    loadComponent: () => import('./pages/data.page').then((m) => m.DataPage),
  },
  { path: '**', redirectTo: '' },
];
