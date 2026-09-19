# Centinela: Navegación Táctica

Web estática y adaptable a móvil para la app iOS **Centinela: Navegación Táctica**, con tutoriales interactivos basados en sus herramientas, menús e iconos.

## Estructura

```text
.
├── index.html
├── especificaciones.html
├── styles.css
├── script.js
├── tutoriales.html
├── tutorials.js
├── tutorials-extra.js
├── tutorials.css
├── demo-coordinates.js
├── app-icons.js
├── i18n.js
├── scripts
│   └── export-app-icons.py
├── tests
│   └── demo-coordinates.test.js
├── assets
│   ├── app-icons
│   │   ├── base
│   │   ├── iconsets
│   │   └── tools
│   ├── icons
│   │   └── apple-touch-icon.png
│   ├── images
│   │   ├── centinela-app-icon.png
│   │   ├── demo-terrain.svg
│   │   └── og-centinela-placeholder.svg
│   └── videos
└── README.md
```

## Ejecutar en local

No requiere dependencias de frontend ni proceso de compilación. Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Abre [la portada](http://localhost:8080/) o [los tutoriales](http://localhost:8080/tutoriales.html).

## Tutoriales interactivos

`tutoriales.html` presenta ocho categorías: **Waypoints, Dibujar, Rutas, Grabar, Mapas, Capas, MEDEVAC y Misiones Sync**. La portada destaca cinco: Waypoints, Dibujar, Rutas, Mapas y Capas. Las tarjetas usan `data-demo` para abrir la herramienta correspondiente.

Dentro del iPhone, el menú reproduce las 16 herramientas de la aplicación: Mapas, Capas, Grabar, Rutas, Waypoints, Dibujar, Geozonas, Medir, Video, Misiones Sync, Contactos, Chat, Paquete Datos, Medevac 9 Líneas, Ir y Georeferenciar. Las acciones de una herramienta permanecen dentro de sus paneles: por ejemplo, Waypoints reúne creación sobre mapa, coordenadas, archivos, listas, personalización de iconos y opciones de compartir.

La implementación se reparte entre `tutorials.js` y `tutorials-extra.js`. Waypoints, listas, dibujos, rutas y mapas comparten estado durante la sesión de la página: cambiar de herramienta conserva los elementos creados y permite verlos desde Capas o usarlos en otras herramientas. Reiniciar la demo o recargar la página restaura los datos de ejemplo.

- Configuración permite cambiar entre UTM, MGRS, grados decimales (DD) y grados, minutos y segundos (GMS). Las conversiones WGS84 se encuentran en `demo-coordinates.js`.
- Waypoints admite importación local de GPX y WPT; Rutas, de GPX y KML. Los archivos se procesan en el navegador, con un máximo de 2 MB y 2.000 puntos por archivo. También hay archivos de ejemplo para recorrer el flujo.
- Dibujar permite configurar círculos, cuadrados y polígonos, color, opacidad y trazado. Rutas permite colocar puntos y guardar el recorrido; Grabar reproduce un desplazamiento de ejemplo.
- El mapa es una ilustración SVG propia. Los datos importados se representan dentro de esa vista de demostración.

Es una **recreación web guiada con datos de ejemplo**; no ejecuta el motor iOS. La conexión TAK, los envíos, las misiones, MEDEVAC, la descarga de mapas, la cámara y las fuentes de vídeo se simulan. No hay conexión a servidores operativos, envíos reales ni acceso a cámara o ubicación. Las importaciones locales y las descargas de archivos generados por la demo sí se realizan en el navegador.

## Iconos de la aplicación

`app-icons.js` expone `window.CentinelaIcons`, utilizado por las tarjetas, el menú de herramientas y el selector de símbolos. El catálogo incluye **6.943 PNG originales de diez colecciones**, copiados byte por byte desde los recursos iOS, además de doce símbolos base —cuatro de acceso rápido—, los iconos de las 16 herramientas y sus controles nativos.

Los SF Symbols y las formas SwiftUI se exportan mediante `ImageRenderer` a partir de las fuentes de la aplicación. `scripts/export-app-icons.py` genera el manifiesto y `assets/app-icons/`, y verifica con SHA-256 que las copias de los iconos originales coincidan con sus fuentes.

Para regenerarlos se necesita macOS, Python 3 y `swiftc` con SwiftUI/AppKit disponibles. El origen predeterminado es `../Centinela/Centinela`:

```bash
python3 scripts/export-app-icons.py
```

Para usar otra ubicación del proyecto iOS:

```bash
python3 scripts/export-app-icons.py --ios-root /ruta/al/proyecto/Centinela
```

En las páginas, el orden de carga es `app-icons.js`, `demo-coordinates.js`, `tutorials-extra.js` y `tutorials.js`, después de los scripts generales e idiomas. Los recursos generados se incluyen en el repositorio; el despliegue no necesita ejecutar el exportador.

## Verificación

Las pruebas de coordenadas usan el ejecutor integrado de Node.js, sin instalar paquetes:

```bash
node --test tests/demo-coordinates.test.js
```

Cubren conversiones UTM/MGRS en ambos hemisferios, Madrid, Córdoba y Sydney, referencias de origen conocidas, límites de entrada, GMS y sus redondeos. Para comprobar sintaxis y formato de los cambios:

```bash
node --check tutorials.js
node --check tutorials-extra.js
node --check demo-coordinates.js
node --check app-icons.js
git diff --check
```

La revisión visual se realiza en el navegador: abrir las categorías y el menú de herramientas, crear y editar elementos, alternar capas y comprobar formularios y desplazamiento de paneles en escritorio y móvil.

## Personalización

- Contenido, enlaces y tarjetas: `index.html` y `tutoriales.html`.
- Apariencia general: `styles.css`; interfaz de las demos: `tutorials.css`.
- Comportamiento de las herramientas: `tutorials.js` y `tutorials-extra.js`.
- Catálogo de iconos: regenerar con el exportador; evitar editar el manifiesto generado a mano.
- Textos y traducciones: `i18n.js` y `i18n-extra.js`.
- Vídeo principal de la portada: `assets/videos/inicio.MP4`.
- Capacidades de la app: `especificaciones.html`; imágenes y metadatos sociales: `assets/images` y las cabeceras HTML.

## Despliegue

### GitHub Pages

1. Sube estos archivos a un repositorio.
2. En GitHub, ve a `Settings > Pages`.
3. Selecciona la rama `main` y la carpeta raíz.
4. Guarda los cambios.

### Vercel o Netlify

1. Importa el repositorio.
2. No configures comando de build.
3. Usa la raíz del proyecto como directorio de publicación.

## Notas técnicas

- HTML, CSS y JavaScript puro.
- Diseño blanco fijo, sin selector de modo claro/oscuro.
- Ocho categorías de tutoriales, cinco destacadas en portada y 16 herramientas dentro de la demo.
- Estado compartido en memoria, sin servicio backend para los tutoriales.
- Textos disponibles en español, inglés, italiano, francés y portugués mediante `i18n.js`.
- Página independiente de especificaciones técnicas.
- Referencia al ecosistema TAK.
- SEO básico, Open Graph y favicon preparados.
- Animaciones con soporte para `prefers-reduced-motion`.
