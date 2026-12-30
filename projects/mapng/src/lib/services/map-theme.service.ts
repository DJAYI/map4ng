import { DestroyRef, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Theme = 'light' | 'dark';

/** Follows the `light`/`dark` class of `<html>`, or the system preference when it has neither. */
@Injectable({ providedIn: 'root' })
export class MapThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly currentTheme = signal<Theme>('light');
  readonly theme = this.currentTheme.asReadonly();

  constructor() {
    if (this.isBrowser) this.watchTheme(inject(DestroyRef));
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: Theme): void {
    if (!this.isBrowser) return;
    const { classList } = document.documentElement;
    classList.remove('light', 'dark');
    classList.add(theme);
    this.currentTheme.set(theme);
  }

  private watchTheme(destroyRef: DestroyRef): void {
    const root = document.documentElement;
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

    const updateTheme = () => {
      if (root.classList.contains('dark')) this.currentTheme.set('dark');
      else if (root.classList.contains('light')) this.currentTheme.set('light');
      else this.currentTheme.set(systemDark.matches ? 'dark' : 'light');
    };

    const observer = new MutationObserver(updateTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    systemDark.addEventListener('change', updateTheme);
    destroyRef.onDestroy(() => {
      observer.disconnect();
      systemDark.removeEventListener('change', updateTheme);
    });

    updateTheme();
  }
}
