# Centinela: Navegación Táctica

Landing page profesional, responsive y estática para la app iOS **Centinela: Navegación Táctica**.

## Estructura

```text
.
├── index.html
├── especificaciones.html
├── styles.css
├── script.js
├── tutoriales.html
├── tutorials.js
├── tutorials.css
├── assets
│   ├── icons
│   │   └── apple-touch-icon.png
│   ├── images
│   │   ├── centinela-app-icon.png
│   │   └── og-centinela-placeholder.svg
│   └── videos
└── README.md
```

## Ejecutar en local

No requiere instalación ni build. Puedes abrir `index.html` directamente en el navegador.

También puedes servirlo con un servidor local:

```bash
python3 -m http.server 8080
```

Luego abre:

```text
http://localhost:8080
```

## Personalización

Busca los comentarios `TODO` en `index.html` para cambiar:

- Captura real del hero: guarda la segunda captura como `assets/images/hero-app-map.png`.
- Vídeo del hero: guarda el vídeo principal como `assets/videos/inicio.MP4`.
- Capturas reales de iPhone e iPad si quieres sustituir otros mockups CSS.
- Las demos de tutoriales se configuran en `tutorials.js` y se enlazan con `data-demo` en el HTML.
- Enlace real de App Store.
- Enlaces de privacidad y contacto.
- Imagen Open Graph en `assets/images`.
- Formatos y capacidades técnicas en `especificaciones.html`.

## Despliegue

### GitHub Pages

1. Sube estos archivos a un repositorio.
2. En GitHub, ve a `Settings > Pages`.
3. Selecciona la rama principal y la carpeta raíz.
4. Guarda los cambios.

### Vercel o Netlify

1. Importa el repositorio.
2. No configures comando de build.
3. Usa la raíz del proyecto como directorio de publicación.

## Notas técnicas

- HTML, CSS y JavaScript puro.
- Diseño blanco fijo, sin selector de modo claro/oscuro.
- 12 demos interactivas dentro de una maqueta de iPhone; 5 destacadas en la portada.
- Formularios, símbolos, capas, dibujo de polígonos y grabación de recorridos con pasos guiados.
- Mapa SVG ilustrativo propio, sin servicios externos, permisos de ubicación ni descargas reales.
- Las importaciones, el servidor, MEDEVAC y las misiones utilizan datos de ejemplo y acciones simuladas.
- Cada demo mantiene sus campos al cerrar la herramienta y puede reiniciarse; cambiar de demo restablece su estado.
- Textos disponibles en español, inglés, italiano, francés y portugués mediante `i18n.js`.
- Página independiente de especificaciones técnicas.
- Referencia al ecosistema TAK.
- SEO básico, Open Graph y favicon preparados.
- Animaciones con soporte para `prefers-reduced-motion`.
