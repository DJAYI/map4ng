import {
  Injectable,
  signal,
  Inject,
  PLATFORM_ID,
  OnDestroy,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Theme = 'light' | 'dark';

@Injectable({
  providedIn: 'root',
})
export class MapThemeService implements OnDestroy {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly theme = signal<Theme>('light');
  private observer: MutationObserver | null = null;
  private mediaQuery: MediaQueryList | null = null;

  constructor() {
    if (this.isBrowser) {
      this.initThemeDetection();
    }
  }

  toggleTheme() {
    if (!this.isBrowser) return;
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
  }

  setTheme(theme: Theme) {
    if (!this.isBrowser) return;
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    this.theme.set(theme);
  }

  private initThemeDetection() {
    const getDocumentTheme = (): Theme | null => {
      if (document.documentElement.classList.contains('dark')) return 'dark';
      if (document.documentElement.classList.contains('light')) return 'light';
      return null;
    };

    const getSystemTheme = (): Theme => {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    };

    const updateTheme = () => {
      const docTheme = getDocumentTheme();
      this.theme.set(docTheme ? docTheme : getSystemTheme());
    };

    updateTheme();

    this.observer = new MutationObserver(() => updateTheme());
    this.observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.mediaQuery.addEventListener('change', updateTheme);
  }

  ngOnDestroy() {
    if (this.isBrowser) {
      this.observer?.disconnect();
      // Note: In older browsers mediaQuery.removeEventListener might be needed
    }
  }
}
