import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MapThemeService } from 'mapng';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex h-dvh flex-col' },
  template: `
    <header class="flex flex-wrap items-center gap-4 border-b border-border px-4 py-3">
      <h1 class="font-semibold">map4ng</h1>
      <nav aria-label="Ejemplos" class="flex flex-wrap gap-1">
        @for (link of links; track link.path) {
          <a
            [routerLink]="link.path"
            routerLinkActive="bg-accent text-accent-foreground"
            [routerLinkActiveOptions]="{ exact: true }"
            ariaCurrentWhenActive="page"
            class="rounded-md px-3 py-1.5 text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >{{ link.text }}</a
          >
        }
      </nav>
      <button
        type="button"
        (click)="theme.toggleTheme()"
        class="ml-auto cursor-pointer rounded-md border border-border px-3 py-1.5 text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        {{ toggleText() }}
      </button>
    </header>
    <main class="flex min-h-0 flex-1 flex-col">
      <router-outlet />
    </main>
  `,
})
export class AppComponent {
  protected readonly links = [
    { path: '/', text: 'Marcadores' },
    { path: '/lines', text: 'Rutas y arcos' },
    { path: '/data', text: 'Clusters y polígonos' },
  ];
  protected readonly theme = inject(MapThemeService);
  protected readonly toggleText = computed(() =>
    this.theme.theme() === 'dark' ? 'Tema claro' : 'Tema oscuro',
  );
}
