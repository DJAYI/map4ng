import { signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { MapLabels, provideMapLabels } from 'mapng';
import { HarnessComponent } from './harness.component';

declare global {
  interface Window {
    /** Lets the tests change inputs and read the map. */
    harness: HarnessComponent;
  }
}

const labels = signal<Partial<MapLabels>>({});

bootstrapApplication(HarnessComponent, {
  providers: [provideMapLabels(labels)],
})
  .then((app) => {
    window.harness = app.components[0].instance;
    window.harness.labels = labels;
  })
  .catch((error) => console.error(error));
