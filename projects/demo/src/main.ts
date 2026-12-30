import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideMapLabels } from 'mapng';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

bootstrapApplication(AppComponent, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideMapLabels({
      map: 'Mapa',
      loadingMap: 'Cargando mapa',
      marker: 'Marcador',
      closePopup: 'Cerrar',
      zoomIn: 'Acercar',
      zoomOut: 'Alejar',
      resetBearing: 'Orientar al norte',
      locate: 'Buscar mi ubicación',
      fullscreen: 'Pantalla completa',
    }),
  ],
}).catch((error) => console.error(error));
