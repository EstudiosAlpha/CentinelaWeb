# Centinela: Navegación Táctica

Web estática de **Centinela: Navegación Táctica** para iPhone, iPad y Apple Watch. Presenta las funciones de la app, las novedades de cada versión, las especificaciones, la política de privacidad y los canales de soporte.

## Estructura

```text
.
├── index.html
├── especificaciones.html
├── noticias.html
├── noticias/
│   ├── posts.json
│   ├── news.css
│   ├── publisher-index.js
│   └── *.html
├── privacidad.html
├── soporte.html
├── styles.css
├── home.css
├── script.js
├── home-news.js
├── tutoriales.html   # redirección a la portada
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

Para servir los archivos estáticos desde la raíz del repositorio, ejecuta este comando.

```bash
python3 -m http.server 8080
```

Abre la [portada local](http://localhost:8080/) o el [archivo de noticias](http://localhost:8080/noticias.html).

## Recursos históricos de los tutoriales

La dirección `tutoriales.html` redirige a la portada para conservar los enlaces antiguos. El repositorio mantiene el código de las demostraciones (`tutorials.js`, `tutorials-extra.js`, `tutorials.css` y `demo-coordinates.js`), sus pruebas y el catálogo de símbolos (`app-icons.js` y `assets/app-icons/`). Estos recursos quedan fuera de la carga de la portada.

Los SF Symbols y las formas SwiftUI se exportan mediante `ImageRenderer` a partir de las fuentes de la aplicación. `scripts/export-app-icons.py` genera el manifiesto y `assets/app-icons/`, y verifica con SHA-256 que las copias de los iconos originales coincidan con sus fuentes.

Para regenerar los iconos históricos se necesita macOS, Python 3 y `swiftc` con SwiftUI/AppKit disponibles. El origen predeterminado es `../Centinela/Centinela`.

```bash
python3 scripts/export-app-icons.py
```

La opción `--ios-root` permite usar otra ubicación del proyecto iOS.

```bash
python3 scripts/export-app-icons.py --ios-root /ruta/al/proyecto/Centinela
```

## Verificación

Comprueba la sintaxis de los scripts del sitio y el formato de los cambios.

```bash
node --check script.js
node --check home-news.js
node --check noticias/publisher-index.js
git diff --check
```

En escritorio y móvil, abre una noticia desde la portada y vuelve al archivo de noticias. Revisa el menú, los enlaces a especificaciones, privacidad y soporte, y la redirección desde `tutoriales.html`.

## Personalización

- La portada se edita en `index.html`. Sus estilos están en `home.css` y los estilos comunes en `styles.css`.
- El índice de noticias está en `noticias.html`. Las fichas y su manifiesto se guardan en `noticias/`. La portada consulta `noticias/posts.json` mediante `home-news.js` para mostrar las entradas más recientes.
- Las traducciones se gestionan en `i18n.js`, `i18n-extra.js` y en los bloques por idioma de las noticias.
- Las especificaciones de la app están en `especificaciones.html`. Las imágenes se guardan en `assets/images/` y los metadatos sociales en las cabeceras HTML.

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
- Diseño adaptable a móvil y escritorio.
- Textos disponibles en español, inglés, italiano, francés y portugués mediante `i18n.js`.
- Página independiente de especificaciones técnicas.
- Referencia al ecosistema TAK.
- SEO básico, Open Graph y favicon preparados.
- Animaciones con soporte para `prefers-reduced-motion`.
