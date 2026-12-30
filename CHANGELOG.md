# Cambios

## 2.0.0

### Cambios incompatibles

- Se necesita `maplibre-gl` 5.24.1 o superior: las versiones anteriores tienen un [fallo de seguridad](https://github.com/advisories/GHSA-jrc7-96c5-q579).
- `rxjs` pasa a ser una dependencia peer. Angular ya la necesita, así que no hay que instalar nada.
- El doble binding `[( )]` solo funciona con `center`, `zoom`, `bearing` y `pitch` de `<map-gl>`.
- `MapThemeService.theme` es de solo lectura. Usa `setTheme()` o `toggleTheme()`.
- `injectMap()` devuelve signals de solo lectura.
- Varios inputs y outputs que aceptaban `any` ahora tienen su tipo real.
- `onClose` ya no emite cuando se destruye el popup, solo cuando se cierra.
- La clase `dark` cambia también los colores de los controles y popups.
- Los arcos toman siempre el camino más corto, aunque crucen el antimeridiano.
- Los marcadores con click, popup o tooltip se alcanzan con el tabulador.

### Novedades

- `provideMapLabels()` traduce los textos para lectores de pantalla.
- Los marcadores aceptan `ariaLabel`, y se activan con `Enter` o espacio.
- `<map-controls>` avisa con `onLocateError` cuando no puede obtener la ubicación.
- `<map-cluster-layer>` permite elegir la fuente con `textFont`.
- `ng add map4ng --project` elige la aplicación que se configura.

### Correcciones

- Las rutas, arcos y polígonos se dibujan en la primera carga y después de cambiar de tema.
- Los clicks en clusters y en puntos vuelven a emitir.
- `interactive`, `dashArray` y el `maxWidth` de los popups responden a los cambios.
- El indicador de carga ya no se queda fijo si un estilo falla o es igual al anterior.
- Los controles siguen visibles en pantalla completa y no envían el formulario que contiene el mapa.
- Los componentes liberan sus eventos al destruirse.
- La librería ya no oculta errores de la aplicación.
- El tooltip aparece también al enfocar el marcador con el teclado.
- Los tipos ya no importan `geojson`, que la librería no declaraba como dependencia.
- El CSS publicado ocupa un 24 % menos.
- `ng add` vuelve a configurar los estilos y las dependencias: en las versiones anteriores solo instalaba el paquete.
- `ng add` respeta las dependencias que ya tiene el proyecto, en lugar de duplicarlas.
- `ng add` escribe las rutas correctas en proyectos anidados.
