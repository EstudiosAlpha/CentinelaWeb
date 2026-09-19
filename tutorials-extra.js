/* Additional iOS tool panels. Their example data and actions stay in this page. */
(() => {
  'use strict';
  const supported = new Set(['geofences', 'measure', 'video', 'contacts', 'chat', 'package', 'go', 'georeference']);
  const contacts = [
    { name: 'Alpha', team: 'Verde', distance: '240 m', bearing: '42°', point: [38, 48] },
    { name: 'Bravo', team: 'Azul', distance: '680 m', bearing: '118°', point: [67, 62] },
    { name: 'Delta', team: 'Rojo', distance: '1,2 km', bearing: '265°', point: [23, 66] },
  ];
  const defaultCorners = [[21, 30], [77, 33], [72, 72], [25, 69]];
  const clamp = (value, low, high, fallback) => Number.isFinite(Number(value)) ? Math.max(low, Math.min(high, Number(value))) : fallback;
  const xy = (p) => [clamp(p?.[0], 6, 94, 50), clamp(p?.[1], 12, 84, 55)];
  const pointsString = (points) => points.map((p) => `${p[0] * 3.6},${p[1] * 7.6}`).join(' ');
  const titleOf = (item, fallback) => item?.name || item?.title || fallback;
  const note = (ctx, text) => `<p class="demo-note">${ctx.tr(text)}</p>`;
  const section = (ctx, text) => `<p class="demo-section-label">${ctx.tr(text)}</p>`;
  const submitButton = (ctx, title) => `<button class="demo-button" type="submit">${ctx.tr(title)}</button>`;
  const field = (ctx, label, name, value, extra = '') => ctx.field(label, `extra-${name}`, value, extra);
  const select = (ctx, label, name, options, value) => ctx.select(label, `extra-${name}`, options, value);
  const form = (tool, content) => `<form data-form="extra-${tool}">${content}</form>`;
  const back = (ctx) => ctx.button('Volver al listado', 'extra-back', true);
  const resultRow = (ctx, title, subtitle, symbol, action) => `<button type="button" class="demo-row" data-action="${action}">${ctx.icon(symbol)}<span><strong>${ctx.esc(title)}</strong><small>${ctx.esc(subtitle)}</small></span><span aria-hidden="true">›</span></button>`;
  const toggle = (ctx, label, action, enabled) => ctx.button(label, action, true, `role="switch" aria-checked="${enabled}"`) + `<small class="demo-note">${ctx.tr(enabled ? 'Activado' : 'Desactivado')}</small>`;
  const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  function initialize(tool, ctx) {
    const s = ctx.state;
    s.view ??= 'list';
    s.points ??= [];
    if (tool === 'geofences') {
      s.zones ??= []; s.name ??= ctx.t('Zona Alpha'); s.radius ??= '250';
      s.notifications ??= true; s.entry ??= true; s.exit ??= true; s.target ??= 'tak'; s.history ??= [];
    } else if (tool === 'measure') {
      s.measurements ??= []; s.name ??= ctx.t('Medición'); s.measuring ??= false;
    } else if (tool === 'video') {
      s.path ??= 'equipo-alpha'; s.protocol ??= 'RTSP'; s.added ??= false; s.playing ??= false; s.frame ??= 0;
    } else if (tool === 'contacts' || tool === 'chat') {
      const chat = ctx.world.extra.chat ||= {};
      chat.messages ??= [];
      s.room ??= tool === 'contacts' ? 'Alpha' : 'General'; s.messages = chat.messages; s.message ??= ''; s.focus ??= null;
    } else if (tool === 'package') {
      s.packages ??= []; s.name ??= ctx.t('Reconocimiento'); s.catalog ??= [];
    } else if (tool === 'go') {
      s.query ??= ''; s.results ??= []; s.searched ??= false; s.focus ??= null;
    } else if (tool === 'georeference') {
      s.loaded ??= false; s.name ??= ctx.t('Plano Alpha'); s.transparency ??= '35'; s.rotation ??= '0'; s.saved ??= false; s.adjusting ??= false;
    }
    return s;
  }

  function bearing(points) {
    if (points.length < 2) return '—';
    const a = points[0], b = points[points.length - 1];
    return `${Math.round((Math.atan2((b[0] - a[0]) * 3.6, (a[1] - b[1]) * 7.6) * 180 / Math.PI + 360) % 360)}°`;
  }

  function metric(ctx, points) {
    const meters = Math.max(0, Math.round(ctx.distance(points)));
    return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${meters} m`;
  }

  function catalog(ctx) {
    return [['waypoints', 'Waypoint'], ['routes', 'Ruta'], ['drawings', 'Dibujo']].flatMap(([key, label]) =>
      (ctx.world[key] || []).map((item, index) => ({ key: `${key}-${index}`, title: titleOf(item, ctx.t(label)), type: ctx.t(label), id: item.id })));
  }

  function chatPanel(tool, ctx) {
    const s = ctx.state;
    const messages = s.messages.filter((message) => message.room === s.room);
    const tabs = tool === 'chat' ? `<div class="demo-actions">${['General', 'Alpha', 'Bravo'].map((room) => ctx.button(room, `extra-room-${room}`, room !== s.room, `aria-pressed="${room === s.room}"`)).join('')}</div>` : '';
    return tabs + section(ctx, s.room) + note(ctx, 'Conversación de ejemplo · mensajes guardados solo en esta demo.') +
      `<div class="demo-chat-messages" role="log" aria-label="${ctx.tr('Mensajes de la demo')}">${ctx.row(s.room === 'General' ? 'Alpha' : s.room, ctx.t('Punto de reunión confirmado.'), 'chat')}${messages.map((message) => ctx.row(ctx.t('Tú · simulación'), message.text, 'chat')).join('')}</div>` +
      form(tool, field(ctx, 'Mensaje', 'message', s.message, 'required autocomplete="off"') + submitButton(ctx, 'Enviar en la demo')) +
      (tool === 'contacts' ? back(ctx) : '');
  }

  function videoPreview(ctx, s) {
    const frame = s.frame % 3;
    return `<div class="demo-video-preview"><svg viewBox="0 0 280 160" role="img" aria-label="${ctx.tr('Vista táctica de ejemplo')}"><rect width="280" height="160" fill="#172923"/><path d="M0 120L65 62 113 91 182 22 280 108V160H0Z" fill="#496554"/><path d="M0 143L84 100 162 130 280 69V160H0Z" fill="#2c493c"/><path d="M${125 + frame * 12} 0L${140 + frame * 10} 160" stroke="#d2bf8a" stroke-width="6" opacity=".6"/><path d="M115 80h50M140 55v50" stroke="#fff" fill="none"/><rect x="8" y="8" width="264" height="144" fill="none" stroke="#ffffff66"/><text x="15" y="27" fill="white" font-size="10">DEMO · ${ctx.esc(s.path)}</text></svg></div>` + note(ctx, 'Vista ilustrada de ejemplo. Sin cámara ni conexión de vídeo.') +
      ctx.button(s.playing ? 'Pausar vista de ejemplo' : 'Reproducir vista de ejemplo', 'extra-video-play') +
      (s.playing ? ctx.button('Siguiente fotograma', 'extra-video-frame', true) : '');
  }

  function render(tool, ctx) {
    if (!supported.has(tool)) return '';
    const s = initialize(tool, ctx);
    switch (tool) {
      case 'geofences': {
        if (s.view === 'configure') return form(tool,
          field(ctx, 'Nombre de geozona', 'name', s.name, 'required') +
          field(ctx, 'Radio de ejemplo (m)', 'radius', s.radius, 'type="number" min="50" max="2000" step="10" required') +
          select(ctx, 'Objetivo', 'target', [['tak', 'TAK'], ['enemies', 'Enemigos'], ['both', 'Ambos']], s.target) +
          toggle(ctx, 'Activar notificaciones', 'extra-geofence-notifications', s.notifications) +
          toggle(ctx, 'Avisar entrada', 'extra-geofence-entry', s.entry) +
          toggle(ctx, 'Avisar salida', 'extra-geofence-exit', s.exit) +
          ctx.button('Elegir centro en mapa', 'extra-geofence-center', true) + submitButton(ctx, 'Guardar geozona')) +
          ctx.button('Simular entrada de Alpha', 'extra-geofence-test-entry', true) + ctx.button('Simular salida de Alpha', 'extra-geofence-test-exit', true) +
          section(ctx, 'Historial') + (s.history.length ? s.history.map((entry) => ctx.row('Alpha', entry, 'geofences')).join('') : note(ctx, 'Sin entradas ni salidas')) + back(ctx);
        return section(ctx, 'Geozonas activas') + (s.zones.length ? s.zones.map((zone, index) => resultRow(ctx, zone.name, ctx.t(zone.notifications ? 'Activar notificaciones' : 'Notificaciones desactivadas'), 'geofences', `extra-geofence-open-${index}`)).join('') : note(ctx, 'Sin geozonas configuradas')) +
          section(ctx, 'Zonas dibujadas') + (ctx.world.drawings || []).map((drawing, index) => resultRow(ctx, titleOf(drawing, ctx.t('Zona dibujada')), ctx.t('Configurar'), 'draw', `extra-geofence-drawing-${index}`)).join('') +
          ctx.button('Configurar círculo de ejemplo', 'extra-geofence-new') + note(ctx, 'Las alertas se simulan localmente con un contacto de ejemplo.');
      }
      case 'measure':
        if (s.measuring) return ctx.row(ctx.t('Distancia'), metric(ctx, s.points), 'measure') + ctx.row(ctx.t('Rumbo'), bearing(s.points), 'compass') +
          note(ctx, `${s.points.length} ${ctx.t('puntos marcados')}`) + ctx.button('Continuar midiendo', 'extra-measure-continue', true) +
          ctx.button('Añadir punto de ejemplo', 'extra-measure-sample', true) +
          ctx.button('Deshacer último punto', 'extra-measure-undo', true, s.points.length ? '' : 'disabled') +
          form(tool, field(ctx, 'Nombre', 'name', s.name, 'required') + `<button class="demo-button" type="submit" ${s.points.length < 2 ? 'disabled' : ''}>${ctx.tr('Guardar medición')}</button>`) +
          ctx.button('Cancelar medición', 'extra-measure-cancel', true);
        return (s.measurements.length ? s.measurements.map((measurement, index) => ctx.row(measurement.name, `${metric(ctx, measurement.points)} · ${bearing(measurement.points)}`, 'measure') + ctx.button(measurement.visible ? 'Ocultar medición' : 'Mostrar medición', `extra-measure-toggle-${index}`, true) + ctx.button('Eliminar', `extra-measure-delete-${index}`, true)).join('') : note(ctx, 'Sin mediciones. Pulsa + y marca dos puntos.')) + ctx.button('＋ Añadir medición', 'extra-measure-start');
      case 'video':
        if (s.view === 'watch') return ctx.row(s.path, ctx.t('Retransmisión de ejemplo'), 'video') + videoPreview(ctx, s) + back(ctx);
        if (s.view === 'publish') return form(tool, select(ctx, 'Protocolo', 'protocol', [['RTSP', 'RTSP'], ['RTMP', 'RTMP']], s.protocol) + field(ctx, 'Path', 'path', s.path, 'required') + note(ctx, 'Publicación simulada. No se solicita acceso a la cámara.') + submitButton(ctx, 'Iniciar retransmisión de ejemplo')) + back(ctx);
        if (s.view === 'camera') return videoPreview(ctx, s) + ctx.row(ctx.t('Rumbo y coordenadas'), '042° · 37.909373, −4.777403', 'map') + ctx.button('Capturar imagen de ejemplo', 'extra-video-capture') + (s.captured ? note(ctx, 'Captura de ejemplo guardada en esta demo.') : '') + back(ctx);
        if (s.view === 'sources') return ctx.row('equipo-alpha', 'RTSP · ' + ctx.t('Servidor de demostración'), 'video') + ctx.button(s.added ? 'Ver' : 'Agregar', s.added ? 'extra-video-watch' : 'extra-video-add') + back(ctx);
        return (s.added ? resultRow(ctx, s.path, ctx.t('Retransmisiones guardadas'), 'video', 'extra-video-watch') : note(ctx, 'Sin retransmisiones')) +
          ctx.button('Retransmitir vídeo', 'extra-video-publish') + ctx.button('Retransmisiones del servidor', 'extra-video-sources', true) + ctx.button('Cámara táctica', 'extra-video-camera', true);
      case 'contacts':
        if (s.view === 'chat') return chatPanel(tool, ctx);
        if (s.view === 'detail') {
          const contact = contacts.find((entry) => entry.name === s.room) || contacts[0];
          return ctx.row(contact.name, `${ctx.t(contact.team)} · ${contact.distance} · ${contact.bearing}`, 'contacts') + note(ctx, 'Contacto de ejemplo · posición simulada') + ctx.button('Abrir chat', 'extra-contact-chat') + ctx.button('Ver en mapa', 'extra-contact-map', true) + back(ctx);
        }
        return note(ctx, '3 usuarios TAK · contactos de ejemplo') + contacts.map((contact, index) => resultRow(ctx, contact.name, `${contact.distance} · ${contact.bearing}`, 'contacts', `extra-contact-${index}`)).join('');
      case 'chat': return chatPanel(tool, ctx);
      case 'package':
        if (s.view === 'create') return form(tool, field(ctx, 'Nombre del paquete', 'name', s.name, 'required') + section(ctx, 'Elementos del mapa') + (s.catalog.length ? s.catalog.map((item) => `<label class="demo-switch"><span>${ctx.esc(item.title)}<small>${ctx.esc(item.type)}</small></span><input type="checkbox" name="extra-item-${item.key}" value="1" ${s[`item-${item.key}`] !== false ? 'checked' : ''}></label>`).join('') : note(ctx, 'Sin contenido. Agrega objetos del mapa o archivos.')) + note(ctx, 'Se crea una vista previa local del paquete.') + submitButton(ctx, 'Crear paquete')) + back(ctx);
        if (s.view === 'preview') {
          const pack = s.packages[s.selected] || s.packages[s.packages.length - 1];
          return ctx.row(pack.name, `${pack.items.length} ${ctx.t('elementos')}`, 'package') + (pack.items.length ? pack.items.map((item) => ctx.row(item.title, item.type, 'package')).join('') : note(ctx, 'Sin contenido.')) + ctx.button('Compartir paquete', 'extra-package-share', true) + (s.share ? note(ctx, 'Vista previa local. El paquete no se ha subido ni enviado.') : '') + back(ctx);
        }
        return s.packages.map((pack, index) => resultRow(ctx, pack.name, `${pack.items.length} ${ctx.t('elementos')}`, 'package', `extra-package-open-${index}`)).join('') + ctx.button('Crear paquete', 'extra-package-new') + ctx.button('Agregar paquete de ejemplo', 'extra-package-sample', true);
      case 'go':
        return form(tool, field(ctx, 'Dirección o lugar', 'query', s.query, 'autocomplete="off"') + submitButton(ctx, 'Buscar')) + note(ctx, 'Busca Alpha, Bravo o un waypoint guardado en esta demo.') +
          (s.searched ? s.results.length ? s.results.map((item, index) => resultRow(ctx, item.title, ctx.t('Lugar de ejemplo'), 'go', `extra-go-result-${index}`)).join('') : note(ctx, 'Sin resultados en los lugares de ejemplo.') : note(ctx, 'Sin búsqueda'));
      case 'georeference':
        if (!s.loaded) return note(ctx, 'Selecciona una imagen o PDF para colocarlo sobre el mapa.') + ctx.button('Seleccionar imagen o PDF', 'extra-georef-load') + note(ctx, 'Se abrirá un plano de ejemplo incluido en la demo.');
        return ctx.row(s.name, ctx.t('Archivo cargado · ejemplo'), 'georeference') + form(tool,
          field(ctx, 'Nombre', 'name', s.name, 'required') + field(ctx, 'Transparencia (%)', 'transparency', s.transparency, 'type="range" min="12" max="75" step="1"') +
          field(ctx, 'Rotación (°)', 'rotation', s.rotation, 'type="number" min="-180" max="180" step="1" required') + submitButton(ctx, 'Aplicar ajuste')) +
          ctx.button('Ajustar cuatro esquinas en mapa', 'extra-georef-corners', true) + ctx.button('Guardar KMZ en Mapas', 'extra-georef-save') +
          (s.saved ? note(ctx, 'KMZ de ejemplo guardado en esta demo.') : note(ctx, 'El plano ilustrado y sus coordenadas son de ejemplo.')) + ctx.button('Cambiar archivo', 'extra-georef-load', true);
      default: return '';
    }
  }

  function display(ctx) { ctx.render(); return true; }
  function openMap(ctx, mode, instruction) { ctx.setMapMode(mode); ctx.panel(false); ctx.hint(instruction); return display(ctx); }

  function action(tool, actionName, ctx) {
    if (!supported.has(tool) || !actionName.startsWith('extra-')) return false;
    const s = initialize(tool, ctx);
    if (actionName === 'extra-cancel-map') {
      if (tool === 'measure') { s.points = []; s.measuring = false; }
      if (tool === 'georeference' && s.adjusting) {
        s.points = (s.previousCorners || defaultCorners).map((point) => [...point]);
        s.saved = s.previouslySaved ?? false;
        s.adjusting = false;
      }
      ctx.setMapMode(null); ctx.panel(true); ctx.hint(''); return display(ctx);
    }
    if (actionName === 'extra-back') { s.view = 'list'; s.playing = false; ctx.setMapMode(null); return display(ctx); }
    if (tool === 'geofences') {
      if (actionName === 'extra-geofence-new') { s.view = 'configure'; s.editing = null; s.name = ctx.t('Zona Alpha'); s.points = [[49, 57]]; s.history = []; return display(ctx); }
      if (actionName.startsWith('extra-geofence-open-')) {
        const index = Number(actionName.slice(20)); const zone = s.zones[index];
        if (zone) Object.assign(s, JSON.parse(JSON.stringify(zone)), { view: 'configure', editing: index });
        return display(ctx);
      }
      if (actionName.startsWith('extra-geofence-drawing-')) {
        const drawing = ctx.world.drawings[Number(actionName.slice(23))];
        if (!drawing) return true;
        s.name = titleOf(drawing, ctx.t('Zona dibujada')); s.points = [[49, 57]]; s.view = 'configure'; s.editing = null; s.history = [];
        const usable = drawing.points?.filter((point) => Array.isArray(point) && point.length === 2);
        if (usable?.length) s.points = usable.map(xy);
        return display(ctx);
      }
      for (const key of ['notifications', 'entry', 'exit']) if (actionName === `extra-geofence-${key}`) { s[key] = !s[key]; return display(ctx); }
      if (actionName === 'extra-geofence-center') return openMap(ctx, 'extra-geofences', ctx.t('Toca el mapa para elegir el centro de la geozona.'));
      if (actionName === 'extra-geofences-sample') return mapClick(tool, [49, 57], ctx);
      if (actionName.startsWith('extra-geofence-test-')) {
        const entering = actionName.endsWith('entry');
        const enabled = s.notifications && s[entering ? 'entry' : 'exit'];
        const text = ctx.t(enabled ? entering ? 'Entrada simulada · notificación de ejemplo' : 'Salida simulada · notificación de ejemplo' : 'Cruce simulado · notificaciones desactivadas');
        s.history.unshift(text); s.history = s.history.slice(0, 6); ctx.notify(text); return display(ctx);
      }
    } else if (tool === 'measure') {
      if (actionName === 'extra-measure-start') { s.points = []; s.measuring = true; return openMap(ctx, 'extra-measure', ctx.t('Marca dos puntos sobre el mapa para medir la distancia.')); }
      if (actionName === 'extra-measure-continue') return openMap(ctx, 'extra-measure', ctx.t('Marca otro punto para ampliar la medición.'));
      if (actionName === 'extra-measure-sample') return mapClick(tool, [[28, 44], [65, 61], [73, 45]][s.points.length % 3], ctx);
      if (actionName === 'extra-measure-undo') { s.points.pop(); return display(ctx); }
      if (actionName === 'extra-measure-cancel') { s.points = []; s.measuring = false; ctx.setMapMode(null); return display(ctx); }
      if (actionName.startsWith('extra-measure-toggle-')) { const item = s.measurements[Number(actionName.slice(21))]; if (item) item.visible = !item.visible; return display(ctx); }
      if (actionName.startsWith('extra-measure-delete-')) { s.measurements.splice(Number(actionName.slice(21)), 1); return display(ctx); }
    } else if (tool === 'video') {
      for (const view of ['publish', 'sources', 'camera', 'watch']) if (actionName === `extra-video-${view}`) { s.view = view; return display(ctx); }
      if (actionName === 'extra-video-add') { s.added = true; ctx.notify(ctx.t('Retransmisión de ejemplo agregada')); return display(ctx); }
      if (actionName === 'extra-video-play') { s.playing = !s.playing; if (s.playing) s.frame++; return display(ctx); }
      if (actionName === 'extra-video-frame') { s.frame++; return display(ctx); }
      if (actionName === 'extra-video-capture') { s.captured = true; ctx.notify(ctx.t('Captura ilustrada guardada en la demo')); return display(ctx); }
    } else if (tool === 'contacts') {
      if (/^extra-contact-\d+$/.test(actionName)) { s.room = contacts[Number(actionName.slice(14))]?.name || 'Alpha'; s.view = 'detail'; return display(ctx); }
      if (actionName === 'extra-contact-chat') { s.view = 'chat'; return display(ctx); }
      if (actionName === 'extra-contact-map') { s.focus = contacts.find((contact) => contact.name === s.room); return openMap(ctx, null, ctx.t('La posición del contacto de ejemplo está marcada en el mapa.')); }
    } else if (tool === 'chat' && actionName.startsWith('extra-room-')) { s.room = actionName.slice(11); return display(ctx); }
    else if (tool === 'package') {
      if (actionName === 'extra-package-new') { s.view = 'create'; s.catalog = catalog(ctx); return display(ctx); }
      if (actionName === 'extra-package-sample') {
        s.packages.push({ id: newId('package'), name: ctx.t('Paquete de ejemplo'), items: [{ title: 'Alpha', type: 'Waypoint' }, { title: ctx.t('Plano de reconocimiento'), type: 'PDF · ' + ctx.t('Ejemplo') }] });
        s.selected = s.packages.length - 1; s.view = 'preview'; return display(ctx);
      }
      if (actionName.startsWith('extra-package-open-')) { s.selected = Number(actionName.slice(19)); s.view = 'preview'; s.share = false; return display(ctx); }
      if (actionName === 'extra-package-share') { s.share = true; ctx.notify(ctx.t('Vista previa de paquete · sin envío')); return display(ctx); }
    } else if (tool === 'go' && actionName.startsWith('extra-go-result-')) {
      s.focus = s.results[Number(actionName.slice(16))]; return openMap(ctx, null, ctx.t('El lugar de ejemplo está señalado sobre el mapa.'));
    } else if (tool === 'georeference') {
      if (actionName === 'extra-georef-load') { s.loaded = true; s.saved = false; s.points = defaultCorners.map((point) => [...point]); s.rotation = '0'; return display(ctx); }
      if (actionName === 'extra-georef-corners') { s.previousCorners = s.points.map((point) => [...point]); s.previouslySaved = s.saved; s.adjusting = true; s.points = []; return openMap(ctx, 'extra-georeference', ctx.t('Marca las cuatro esquinas del plano en orden alrededor de su borde.')); }
      if (actionName === 'extra-georeference-sample') return mapClick(tool, defaultCorners[s.points.length % 4], ctx);
      if (actionName === 'extra-georef-save') {
        if (s.points.length < 4) { ctx.notify(ctx.t('Marca primero las cuatro esquinas.')); return true; }
        s.mapId ??= newId('georeference');
        const map = { id: s.mapId, name: String(s.name).trim() || ctx.t('Plano Alpha'), type: 'KMZ', visible: true, source: 'georeference' };
        const index = ctx.world.maps.findIndex((item) => item.id === s.mapId);
        if (index < 0) ctx.world.maps.push(map); else Object.assign(ctx.world.maps[index], map);
        s.saved = true; ctx.notify(ctx.t('KMZ de ejemplo guardado')); ctx.hint(ctx.t('La imagen ajustada permanece como una capa sobre el mapa.')); return display(ctx);
      }
    }
    return false;
  }

  function submit(tool, formName, values, ctx) {
    if (!supported.has(tool) || formName.replace(/^extra-/, '') !== tool) return false;
    const s = initialize(tool, ctx);
    const clean = Object.fromEntries(Object.entries(values).map(([key, value]) => [key.replace(/^extra-/, ''), value]));
    Object.assign(s, clean);
    if (tool === 'geofences') {
      if (!String(s.name).trim()) return true;
      const zone = { name: String(s.name).trim(), points: s.points.length ? s.points.map(xy) : [[49, 57]], radius: clamp(s.radius, 50, 2000, 250), notifications: s.notifications, entry: s.entry, exit: s.exit, target: s.target, history: [...s.history] };
      if (s.editing != null && s.zones[s.editing]) s.zones[s.editing] = zone; else s.zones.push(zone);
      s.view = 'list'; ctx.setMapMode(null); ctx.notify(ctx.t('Geozona guardada'));
    } else if (tool === 'measure') {
      if (s.points.length < 2) return true;
      s.measurements.push({ name: String(s.name).trim() || ctx.t('Medición'), points: s.points.map(xy), visible: true });
      s.measuring = false; s.points = []; ctx.setMapMode(null); ctx.notify(ctx.t('Medición guardada'));
    } else if (tool === 'video') { s.added = true; s.view = 'watch'; s.playing = true; ctx.notify(ctx.t('Retransmisión simulada · sin conexión'));
    } else if (tool === 'chat' || tool === 'contacts') {
      const text = String(s.message || '').trim(); if (!text) return true;
      s.messages.push({ room: s.room, text }); s.message = ''; ctx.notify(ctx.t('Mensaje guardado solo en esta demo'));
    } else if (tool === 'package') {
      s.packages.push({ id: newId('package'), name: String(s.name).trim() || ctx.t('Paquete'), items: s.catalog.filter((item) => Object.hasOwn(clean, `item-${item.key}`)).map((item) => ({ ...item })) });
      s.selected = s.packages.length - 1; s.view = 'preview'; s.share = false; ctx.notify(ctx.t('Paquete local creado'));
    } else if (tool === 'go') {
      const query = String(s.query).trim().toLocaleLowerCase();
      const locations = (ctx.world.waypoints || []).map((item) => ({ title: titleOf(item, 'Waypoint'), point: xy([item.x ?? item.point?.[0], item.y ?? item.point?.[1]]) }));
      for (const contact of contacts) if (!locations.some((item) => item.title === contact.name)) locations.push({ title: contact.name, point: contact.point });
      s.results = locations.filter((item) => !query || item.title.toLocaleLowerCase().includes(query)); s.searched = true;
    } else if (tool === 'georeference') { s.rotation = String(clamp(s.rotation, -180, 180, 0)); s.transparency = String(clamp(s.transparency, 12, 75, 35)); s.saved = false; ctx.notify(ctx.t('Ajuste aplicado al plano de ejemplo')); }
    return display(ctx);
  }

  function mapClick(tool, point, ctx) {
    if (!['geofences', 'measure', 'georeference'].includes(tool)) return false;
    const s = initialize(tool, ctx); const p = xy(point);
    if (tool === 'geofences') { s.points = [p]; s.view = 'configure'; ctx.setMapMode(null); ctx.panel(true); ctx.hint(ctx.t('Configura el radio y las alertas de la geozona.'));
    } else if (tool === 'measure') {
      if (!s.measuring) return false;
      if (s.points.some((entry) => Math.hypot(entry[0] - p[0], entry[1] - p[1]) < 0.5)) { ctx.notify(ctx.t('Elige un punto distinto.')); return true; }
      s.points.push(p);
      if (s.points.length >= 2) { ctx.setMapMode(null); ctx.panel(true); ctx.hint(ctx.t('Revisa la distancia y guarda la medición.')); }
      else ctx.hint(ctx.t('Marca el segundo punto.'));
    } else {
      if (!s.adjusting) return false;
      s.points.push(p);
      if (s.points.length === 4) { s.adjusting = false; s.saved = false; ctx.setMapMode(null); ctx.panel(true); ctx.hint(ctx.t('Ajusta la transparencia y guarda el plano.')); }
      else ctx.hint(`${s.points.length}/4 · ${ctx.t('Marca la siguiente esquina.')}`);
    }
    return display(ctx);
  }

  function features(ctx) {
    const extras = ctx.world.extra || {}; let svg = '';
    const fences = extras.geofences;
    if (fences) {
      const zones = [...(fences.zones || [])];
      if (fences.view === 'configure' && fences.points?.length) zones.push(fences);
      for (const zone of zones) {
        const points = (zone.points || []).map(xy); if (!points.length) continue;
        const color = zone.notifications ? '#ef963b' : '#9ba5aa';
        if (points.length > 2) svg += `<polygon points="${pointsString(points)}" fill="${color}22" stroke="${color}" stroke-width="2" stroke-dasharray="7 4"/>`;
        else svg += `<circle cx="${points[0][0] * 3.6}" cy="${points[0][1] * 7.6}" r="${clamp(zone.radius, 50, 2000, 250) * .12}" fill="${color}22" stroke="${color}" stroke-width="2" stroke-dasharray="7 4"/>`;
      }
    }
    const measure = extras.measure;
    if (measure) for (const points of [...(measure.measurements || []).filter((item) => item.visible).map((item) => item.points), ...(measure.measuring ? [measure.points || []] : [])]) {
      if (!points.length) continue;
      svg += `<polyline points="${pointsString(points)}" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="6 4"/>`;
      svg += points.map((p) => `<circle cx="${p[0] * 3.6}" cy="${p[1] * 7.6}" r="4" fill="white" stroke="#ef4444" stroke-width="2"/>`).join('');
    }
    for (const tool of ['contacts', 'go']) {
      const focused = extras[tool]?.focus; if (!focused) continue;
      const p = xy(focused.point);
      svg += `<circle cx="${p[0] * 3.6}" cy="${p[1] * 7.6}" r="18" fill="none" stroke="#2cb965" stroke-width="3"/><circle cx="${p[0] * 3.6}" cy="${p[1] * 7.6}" r="5" fill="#2cb965" stroke="white" stroke-width="2"/><text x="${p[0] * 3.6}" y="${p[1] * 7.6 - 25}" fill="#fff" stroke="#18362c" stroke-width="3" paint-order="stroke" font-size="13" text-anchor="middle">${ctx.esc(focused.title || focused.name || '')}</text>`;
    }
    const geo = extras.georeference;
    const georeferencedMap = geo?.mapId ? ctx.world.maps.find((item) => item.id === geo.mapId) : null;
    if (geo?.loaded && geo.points?.length && (!geo.saved || (georeferencedMap && georeferencedMap.visible !== false))) {
      const points = geo.points.map(xy); const rotation = clamp(geo.rotation, -180, 180, 0); const opacity = 1 - clamp(geo.transparency, 12, 75, 35) / 100;
      const center = points.reduce((sum, point) => [sum[0] + point[0] / points.length, sum[1] + point[1] / points.length], [0, 0]);
      svg += `<g transform="rotate(${rotation} ${center[0] * 3.6} ${center[1] * 7.6})" opacity="${opacity}"><polygon points="${pointsString(points)}" fill="#eee3b5" stroke="#725b2b" stroke-width="2"/>`;
      if (points.length === 4) {
        const interpolate = (a, b, amount) => [a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount];
        for (let i = 1; i < 5; i++) {
          const a = interpolate(points[0], points[3], i / 5), b = interpolate(points[1], points[2], i / 5), c = interpolate(points[0], points[1], i / 5), d = interpolate(points[3], points[2], i / 5);
          svg += `<polyline points="${pointsString([a, b])}" fill="none" stroke="#947d45" stroke-width="1"/><polyline points="${pointsString([c, d])}" fill="none" stroke="#947d45" stroke-width="1"/>`;
        }
      }
      svg += points.map((p, index) => `<circle cx="${p[0] * 3.6}" cy="${p[1] * 7.6}" r="6" fill="white" stroke="#725b2b" stroke-width="2"/><text x="${p[0] * 3.6 + 10}" y="${p[1] * 7.6 - 8}" fill="#332b18" font-size="12">${index + 1}</text>`).join('') + '</g>';
    }
    return svg;
  }

  window.CentinelaExtraTools = { render, action, submit, mapClick, features };
})();
