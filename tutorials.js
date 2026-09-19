/* Local, guided recreations of the iOS tools. All data stays in this demo. */
(() => {
  'use strict';
  const screen = document.getElementById('tutorial-preview');
  const guide = document.getElementById('tutorial-guide');
  if (!screen || !guide) return;

  const t = (value) => window.centinelaI18n?.t(value) || value;
  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const tr = (value) => esc(t(value));
  const icon = (name) => `<span data-icon="${name}" aria-hidden="true"></span>`;
  const button = (label, action, secondary = false, extra = '') => `<button type="button" class="demo-button${secondary ? ' secondary' : ''}" data-action="${action}" ${extra}>${tr(label)}</button>`;
  const field = (label, name, value, extra = '') => `<label class="demo-field"><span>${tr(label)}</span><input name="${name}" value="${esc(value)}" maxlength="60" ${extra}></label>`;
  const select = (label, name, options, value) => `<label class="demo-field"><span>${tr(label)}</span><select name="${name}">${options.map(([key, text]) => `<option value="${key}" ${value === key ? 'selected' : ''}>${tr(text)}</option>`).join('')}</select></label>`;
  const row = (title, subtitle, symbol = 'waypoint') => `<div class="demo-row">${icon(symbol)}<div><strong>${esc(title)}</strong><small>${esc(subtitle)}</small></div></div>`;
  const check = (label, name, checked = true) => `<label class="demo-switch"><span>${tr(label)}</span><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}></label>`;
  const data = {
    waypoint: { title: 'Waypoint sobre el mapa', tool: 'Waypoints', subtitle: 'Guardar punto del mapa', icon: 'waypoint', steps: ['Elige un punto', 'Personaliza', 'Guarda'], hints: ['Toca el punto señalado o cualquier lugar del mapa.', 'Escribe un nombre, elige un símbolo y guarda tu waypoint.', 'Tu waypoint ya aparece en el mapa. Puedes repetir la demo.'] },
    coordinates: { title: 'Waypoint por coordenadas', tool: 'Waypoints', subtitle: 'Por coordenadas', icon: 'waypoint', steps: ['Introduce', 'Personaliza', 'Guarda'], hints: ['Introduce la latitud y la longitud en grados decimales.', 'Dale un nombre y elige el símbolo del waypoint.', 'Punto guardado con las coordenadas que has introducido.'] },
    import: { title: 'Waypoints por archivo', tool: 'Waypoints', subtitle: 'Con archivo · GPX o WPT', icon: 'package', steps: ['Elige archivo', 'Revisa puntos', 'Importa'], hints: ['Abre el archivo GPX de ejemplo para ver su contenido.', 'Revisa los tres puntos del archivo y confirma la importación.', 'Los tres waypoints importados ya están en el mapa.'] },
    lists: { title: 'Lista de waypoints', tool: 'Waypoints', subtitle: 'Puntos y listas', icon: 'grid', steps: ['Crea una lista', 'Añade puntos', 'Organiza'], hints: ['Crea una lista para organizar tus waypoints.', 'Ponle un nombre y selecciona los puntos que quieres agrupar.', 'Tu lista reúne los puntos seleccionados. Cierra el panel para verlos.'] },
    server: { title: 'Waypoint al servidor', tool: 'Waypoints', subtitle: 'Puntos y listas', icon: 'sync', steps: ['Elige punto', 'Comparte', 'Retransmite'], hints: ['Abre las opciones para compartir el waypoint Alpha.', 'Elige retransmitir al servidor TAK de demostración.', 'Retransmisión simulada completada. No se ha contactado con ningún servidor.'] },
    draw: { title: 'Dibujar en el mapa', tool: 'Dibujar', subtitle: 'Nuevo dibujo', icon: 'draw', steps: ['Prepara', 'Traza', 'Finaliza'], hints: ['Ponle un nombre al polígono y pulsa Empezar a dibujar.', 'Toca al menos tres lugares del mapa para trazar la zona.', 'El polígono se ha guardado sobre el mapa.'] },
    rmap: { title: 'Importar mapa RMAP', tool: 'Mapas', subtitle: 'Agregar mapa offline', icon: 'map', steps: ['Abre archivo', 'Revisa mapa', 'Importa'], hints: ['Selecciona el mapa RMAP de ejemplo.', 'Revisa el formato del mapa y añádelo a la colección.', 'Mapa añadido. Cierra el panel para ver la zona cubierta.'] },
    offline: { title: 'Descargar mapa offline', tool: 'Mapas', subtitle: 'Selecciona una zona', icon: 'map', steps: ['Prepara zona', 'Descarga', 'Sin conexión'], hints: ['Configura el nombre y el detalle de la zona señalada en el mapa.', 'La demo está simulando la descarga de las teselas.', 'La zona ya está disponible en esta simulación sin conexión.'] },
    layers: { title: 'Capas de mapa', tool: 'Capas', subtitle: 'Visibilidad del mapa', icon: 'layers', steps: ['Explora', 'Activa u oculta', 'Mira el mapa'], hints: ['Activa u oculta una capa con los interruptores.', 'El mapa cambia al instante. Prueba otra capa o cierra el panel.', 'Has cambiado la visibilidad del mapa. Vuelve a abrir Capas para seguir probando.'] },
    medevac: { title: 'Cómo usar MEDEVAC', tool: 'MEDEVAC', subtitle: 'Solicitud 9 líneas', icon: 'medevac', steps: ['Completa', 'Revisa', 'Simula envío'], hints: ['Explora las nueve líneas y completa el formulario de ejemplo.', 'Revisa el resumen de la solicitud antes de simular el envío.', 'Solicitud simulada. No se ha enviado ninguna petición de evacuación.'] },
    record: { title: 'Grabar una ruta', tool: 'Grabar', subtitle: 'Tracks grabados', icon: 'record', steps: ['Inicia', 'Recorre', 'Finaliza'], hints: ['Inicia la grabación para ver un recorrido de ejemplo.', 'Observa cómo aparecen los puntos del recorrido. Pulsa Finalizar para guardarlo.', 'Track guardado. El trazado de ejemplo permanece sobre el mapa.'] },
    mission: { title: 'Crear una misión', tool: 'Misiones Sync', subtitle: 'Mission API Marti', icon: 'sync', steps: ['Crea', 'Añade elementos', 'Revisa'], hints: ['Crea una misión en el servidor de demostración.', 'Asigna un nombre y elige qué elementos del mapa quieres incluir.', 'Tu misión de ejemplo contiene los elementos seleccionados.'] },
  };
  const samples = [{ name: 'Alpha', x: 30, y: 69 }, { name: 'Bravo', x: 61, y: 56 }, { name: 'Delta', x: 77, y: 73 }];
  const track = [[26, 72], [30, 66], [36, 60], [38, 53], [44, 47], [54, 43], [60, 36], [56, 30]];
  let state;
  let timer = null;

  function stopTimer() { clearInterval(timer); timer = null; }

  function start(id, focus = false) {
    if (!data[id]) return;
    stopTimer();
    state = { id, stage: 0, panel: id !== 'waypoint', view: 'tool', name: id === 'draw' ? t('Zona Alpha') : id === 'offline' ? t('Sierra offline') : ['lists', 'mission'].includes(id) ? t('Reconocimiento') : 'Alpha', symbol: 0, lat: '37.909373', lon: '-4.777403', x: 48, y: 59, points: [], selected: [true, true, true], layers: { waypoints: true, routes: true, drawings: true, grid: false }, base: 'topo', detail: 'normal', elapsed: 0, recording: false, progress: 0, done: false, frequency: '40.500 · ALPHA', patients: '1', priority: 'C', equipment: 'A', patientType: 'L', security: 'N', marking: 'D', nationality: 'A', contamination: 'O' };
    document.querySelectorAll('[data-demo]').forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.demo === id);
      card.setAttribute('aria-pressed', String(card.dataset.demo === id));
    });
    render(focus);
  }

  function symbols() {
    return `<span class="demo-section-label">${tr('Acceso rápido')}</span><div class="demo-symbols">${['Amigo', 'Neutral', 'Hostil', 'Desconocido'].map((label, i) => `<button class="demo-choice" type="button" aria-label="${tr(label)}" aria-pressed="${state.symbol === i}" data-symbol="${i}"><span class="demo-symbol symbol-${i}" aria-hidden="true"></span></button>`).join('')}</div>`;
  }

  function waypointForm() {
    return `<form data-form="waypoint">${field('Escribe nombre', 'name', state.name, 'required')}
      <div class="demo-row"><small>${esc(state.lat)}, ${esc(state.lon)}</small></div>
      ${select('Lista', 'list', [['none', 'Sin lista'], ['alpha', 'Reconocimiento']], state.list || 'none')}${symbols()}
      <div class="demo-actions"><button class="demo-button" type="submit">${tr('Guardar waypoint')}</button></div></form>`;
  }

  function selectionRows() {
    return samples.map((point, i) => check(point.name, `point-${i}`, state.selected[i])).join('');
  }

  function success(title, description) {
    return `<div class="demo-success"><span aria-hidden="true">✓</span><strong>${esc(title)}</strong><p>${esc(description)}</p></div>${button('Ver en el mapa', 'map')}`;
  }

  function medevacForm() {
    return `<form data-form="medevac"><div class="demo-medevac-banner">9-LINE MEDEVAC REQUEST</div>
      <p class="demo-note">${tr('Ejercicio de demostración')}</p>
      <div class="demo-section-label">${tr('1 · Ubicación')}</div><p class="demo-note">37.909373, -4.777403</p>
      ${field('2 · Frecuencia / indicativo', 'frequency', state.frequency, 'required')}
      ${field('3 · Número de pacientes', 'patients', state.patients, 'type="number" min="1" max="9" required')}
      ${select('Prioridad', 'priority', [['A', 'A · Urgente (quirúrgico)'], ['B', 'B · Prioridad'], ['C', 'C · Rutina'], ['D', 'D · Conveniencia']], state.priority)}
      ${select('4 · Equipo especial', 'equipment', [['A', 'A · Ninguno'], ['B', 'B · Grúa'], ['C', 'C · Extracción'], ['D', 'D · Ventilador']], state.equipment)}
      ${select('5 · Tipo de pacientes', 'patientType', [['L', 'L · Camilla'], ['A', 'A · Ambulatorio']], state.patientType)}
      ${select('6 · Seguridad', 'security', [['N', 'N · Sin fuerzas enemigas'], ['P', 'P · Posible presencia'], ['E', 'E · Presencia confirmada'], ['X', 'X · Escolta armada']], state.security)}
      ${select('7 · Marcado', 'marking', [['A', 'A · Paneles'], ['B', 'B · Pirotecnia'], ['C', 'C · Humo'], ['D', 'D · Ninguno'], ['E', 'E · Otro']], state.marking)}
      ${select('8 · Nacionalidad / estatus', 'nationality', [['A', 'A · Militar propio'], ['B', 'B · Civil propio'], ['C', 'C · Militar aliado'], ['D', 'D · Civil aliado'], ['E', 'E · Prisionero']], state.nationality)}
      ${select('9 · NBQ', 'contamination', [['O', 'Sin contaminación'], ['N', 'Nuclear'], ['B', 'Biológica'], ['C', 'Química']], state.contamination)}
      <button class="demo-button" type="submit">${tr('Revisar solicitud')}</button></form>`;
  }

  function panelContent() {
    if (state.view === 'tools') {
      return `<div class="demo-tool-grid">${Object.entries(data).map(([id, item]) => `<button type="button" class="demo-row" data-open-demo="${id}">${icon(item.icon)}<span>${tr(item.title)}</span><span aria-hidden="true">›</span></button>`).join('')}</div>`;
    }
    if (state.view === 'settings') {
      return `${row(t('Formato de coordenadas'), t('Grados decimales (DD)'), 'settings')}${row(t('Entorno'), t('Demo local · datos de ejemplo'), 'map')}${button('Reiniciar demo', 'reset')}`;
    }
    switch (state.id) {
      case 'waypoint':
      case 'coordinates':
        if (state.done) return success(state.savedName, `${state.lat}, ${state.lon}${state.list === 'alpha' ? ' · ' + t('Reconocimiento') : ''}`);
        if (state.id === 'coordinates' && state.stage === 0) return `<form data-form="coordinates"><p class="demo-note">${tr('Grados decimales (DD)')}</p>${field('Latitud', 'lat', state.lat, 'type="number" step="any" min="-90" max="90" required')}${field('Longitud', 'lon', state.lon, 'type="number" step="any" min="-180" max="180" required')}<button class="demo-button" type="submit">${tr('Continuar')}</button></form>`;
        return waypointForm();
      case 'import':
        if (state.done) return success(t('3 waypoints importados'), 'Alpha · Bravo · Delta');
        if (state.stage === 0) return `${row('reconocimiento.gpx', t('Archivo de ejemplo · 3 waypoints'), 'package')}${button('Abrir archivo de ejemplo', 'next')}`;
        return `${samples.map((point) => row(point.name, t('Listo para importar'))).join('')}${button('Importar 3 waypoints', 'complete')}`;
      case 'lists':
        if (state.done) return `${row(state.savedName, `${state.selected.filter(Boolean).length} waypoints`, 'grid')}${samples.filter((_, i) => state.selected[i]).map((point) => row(point.name, t('En esta lista'))).join('')}${button('Ver en el mapa', 'map')}`;
        if (state.stage === 0) return `${row(t('Waypoints sueltos'), 'Alpha · Bravo · Delta')}${button('Crear lista', 'next')}`;
        return `<form data-form="list">${field('Nombre de la lista', 'name', state.name, 'required')}${selectionRows()}<p class="demo-note" id="demo-form-error" role="alert"></p><button class="demo-button" type="submit">${tr('Guardar lista')}</button></form>`;
      case 'server':
        if (state.done) return success(t('Retransmisión simulada'), t('Alpha · Servidor de demostración'));
        if (state.stage === 0) return `${row('Alpha', '37.909373, -4.777403')}${button('Compartir waypoint', 'next')}`;
        return `<p class="demo-section-label">${tr('Compartir waypoint')}</p>${row(t('Servidor de demostración'), t('Conexión simulada'), 'sync')}${button('Retransmitir al servidor TAK', 'complete')}<p class="demo-note">${tr('El envío se simula dentro de esta página.')}</p>`;
      case 'draw':
        if (state.done) return success(state.savedName, `${state.points.length} ${t('vértices')}`);
        return `<form data-form="draw">${field('Nombre', 'name', state.name, 'required')}${row(t('Polígono'), t('Tres o más puntos sobre el mapa'), 'draw')}${select('Color', 'color', [['blue', 'Azul'], ['green', 'Verde'], ['red', 'Rojo']], state.color || 'blue')}<button class="demo-button" type="submit">${tr('Empezar a dibujar')}</button></form>`;
      case 'rmap':
        if (state.done) return `${row('Sierra-demo.rmap', t('RMAP · visible en mapa'), 'map')}${button('Ver en el mapa', 'map')}`;
        if (state.stage === 0) return `${row(t('Agregar mapa offline'), 'RMAP · GeoTIFF · MBTiles', 'map')}${button('Agregar mapa de ejemplo', 'next')}`;
        return `${row('Sierra-demo.rmap', t('Mapa de ejemplo · 12,4 MB'), 'map')}<p class="demo-note">${tr('La zona del mapa se representa con un recuadro. Esta demo no descarga archivos.')}</p>${button('Importar mapa', 'complete')}`;
      case 'offline':
        if (state.done) return success(state.savedName, `${t('Disponible sin conexión')} · ${t('Simulación')}`);
        if (state.stage === 1) return `<div class="demo-progress"><strong>${tr('Guardando el mapa')}</strong><progress max="100" value="${state.progress}" aria-label="${tr('Progreso de descarga')}"></progress><span id="demo-download-progress">${state.progress}%</span><p class="demo-note">${tr('Descarga simulada')}</p>${button('Cancelar descarga', 'reset', true)}</div>`;
        return `<form data-form="offline">${field('Nombre del mapa', 'name', state.name, 'required')}${select('Fuente', 'base', [['topo', 'Topográfico'], ['standard', 'Mapa']], state.base)}${select('Nivel de detalle', 'detail', [['basic', 'Básico'], ['normal', 'Normal'], ['high', 'Alto']], state.detail)}<div class="demo-row"><small id="demo-tile-estimate">${offlineEstimate()}</small></div><button class="demo-button" type="submit">${tr('Descargar y guardar mapa')}</button><p class="demo-note">${tr('Zona de ejemplo marcada en el mapa.')}</p></form>`;
      case 'layers':
        return `${select('Mapa base', 'base', [['topo', 'Topográfico'], ['standard', 'Mapa']], state.base)}${check('Rutas', 'layer-routes', state.layers.routes)}${check('Waypoints', 'layer-waypoints', state.layers.waypoints)}${check('Dibujos', 'layer-drawings', state.layers.drawings)}${check('Cuadrícula', 'layer-grid', state.layers.grid)}${button('Ver en el mapa', 'map')}<p class="demo-note">${tr('Los cambios se ven al instante sobre el mapa.')}</p>`;
      case 'medevac':
        if (state.done) return success(t('Solicitud simulada'), t('No se ha enviado ninguna petición real.'));
        if (state.stage === 1) return `<div class="demo-medevac-banner">9-LINE MEDEVAC REQUEST</div>${row(t('1 · Ubicación'), '37.909373, -4.777403', 'map')}${row(t('2 · Frecuencia / indicativo'), state.frequency, 'sync')}${row(t('3 · Número de pacientes'), `${state.patients} · ${t('Prioridad')} ${state.priority}`, 'medevac')}<div class="demo-note">${[t('4 · Equipo especial') + ': ' + state.equipment, t('5 · Tipo de pacientes') + ': ' + state.patientType, t('6 · Seguridad') + ': ' + state.security, t('7 · Marcado') + ': ' + state.marking, t('8 · Nacionalidad / estatus') + ': ' + state.nationality, t('9 · NBQ') + ': ' + (state.contamination === 'O' ? t('Sin contaminación') : state.contamination)].map(esc).join('<br>')}</div>${button('Simular envío MEDEVAC', 'complete')}${button('Editar solicitud', 'edit-medevac', true)}`;
        return medevacForm();
      case 'record':
        if (state.done) return `${row(t('Recorrido Alpha'), `${state.elapsed} s · ${recordDistance()} m`, 'record')}${success(t('Track guardado'), t('Recorrido de demostración'))}`;
        if (state.recording) return `<div class="demo-stat-grid"><div class="demo-stat"><strong id="demo-elapsed">${state.elapsed} s</strong><small>${tr('Tiempo')}</small></div><div class="demo-stat"><strong id="demo-distance">${recordDistance()} m</strong><small>${tr('Distancia')}</small></div></div>${button('Finalizar', 'stop-record')}`;
        return `${row(t('Grabar un track'), t('Guardar el recorrido como track'), 'record')}<p class="demo-note">${tr('El movimiento se simula con un recorrido de ejemplo.')}</p>${button('Iniciar grabación', 'start-record')}`;
      case 'mission':
        if (state.done) return `${row(state.savedName, t('Misión de demostración'), 'sync')}<div class="demo-tabs"><span class="demo-tab is-current">${tr('Mapa')}</span></div>${state.selected[0] ? row('Alpha · Bravo · Delta', '3 waypoints') : ''}${state.selected[1] ? row(t('Recorrido Alpha'), '1 track', 'record') : ''}${state.selected[2] ? row(t('Zona Alpha'), '1 ' + t('Polígono'), 'draw') : ''}${button('Ver en el mapa', 'map')}`;
        if (state.stage === 0) return `${row(t('Servidor de demostración'), t('Misiones suscritas'), 'sync')}${button('Crear misión', 'next')}`;
        return `<form data-form="mission">${field('Nombre de la misión', 'name', state.name, 'required')}<span class="demo-section-label">${tr('Agregar elementos del mapa')}</span>${check('Waypoints', 'point-0', state.selected[0])}${check('Rutas', 'point-1', state.selected[1])}${check('Dibujos', 'point-2', state.selected[2])}<button class="demo-button" type="submit">${tr('Crear')}</button></form>`;
      default: return '';
    }
  }

  function offlineEstimate() { return { basic: '48 ' + t('teselas') + ' · 2,1 MB', normal: '192 ' + t('teselas') + ' · 8,4 MB', high: '768 ' + t('teselas') + ' · 33,6 MB' }[state.detail]; }
  function recordDistance() { return Math.min(state.elapsed, 28) * 12; }
  function linePoints(points) { return points.map(([x, y]) => `${x * 3.6},${y * 7.6}`).join(' '); }
  function recordedPoints() {
    const progress = Math.min(state.elapsed / 4, track.length - 1);
    const index = Math.floor(progress);
    const points = track.slice(0, index + 1);
    if (index < track.length - 1) points.push(track[index].map((v, i) => v + (track[index + 1][i] - v) * (progress - index)));
    return points;
  }

  function mapFeatures() {
    const isLayer = state.id === 'layers';
    const isMission = state.id === 'mission' && state.done;
    const showSamples = ['import', 'lists', 'server'].includes(state.id) || (isLayer && state.layers.waypoints) || (isMission && state.selected[0]);
    let markers = showSamples ? samples.filter((_, i) => state.id !== 'lists' || !state.done || state.selected[i]) : [];
    if (['waypoint', 'coordinates'].includes(state.id) && (state.stage > 0 || state.done)) markers = [{ name: state.done ? state.savedName : t('Nuevo punto'), x: state.x, y: state.y, symbol: state.symbol }];
    if (state.id === 'import' && !state.done) markers = [];
    let svg = '';
    if ((isLayer && state.layers.grid)) svg += '<defs><pattern id="demo-coordinate-grid" width="45" height="76" patternUnits="userSpaceOnUse"><path d="M45 0H0V76" fill="none" stroke="#4f7466" stroke-width="1" stroke-dasharray="3 3"/></pattern></defs><rect width="360" height="760" fill="url(#demo-coordinate-grid)"/>';
    if ((isLayer && state.layers.routes) || (isMission && state.selected[1])) svg += `<polyline class="demo-map-path" points="${linePoints(track)}" fill="none" stroke="#338dc4" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (state.id === 'record' && state.elapsed > 0) svg += `<polyline points="${linePoints(recordedPoints())}" fill="none" stroke="#e84545" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
    if ((isLayer && state.layers.drawings) || (isMission && state.selected[2])) svg += '<polygon points="65,360 175,385 135,505 54,464" fill="#338dc433" stroke="#338dc4" stroke-width="3"/>';
    if (state.id === 'draw' && state.points.length) {
      const color = { blue: '#338dc4', green: '#249556', red: '#d94b52' }[state.color || 'blue'];
      svg += `<${state.done ? 'polygon' : 'polyline'} points="${linePoints(state.points)}" fill="${state.points.length >= 3 ? color + '33' : 'none'}" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>`;
      svg += state.points.map(([x, y]) => `<circle cx="${x * 3.6}" cy="${y * 7.6}" r="5" fill="white" stroke="${color}" stroke-width="2"/>`).join('');
    }
    if (state.id === 'offline' || (state.id === 'rmap' && state.stage > 0)) svg += `<rect x="44" y="110" width="272" height="500" rx="4" fill="${state.done ? '#27986620' : '#ffffff08'}" stroke="#279866" stroke-width="2.5" stroke-dasharray="${state.done ? '0' : '7 5'}"/>`;
    return `<svg class="demo-map-features" viewBox="0 0 360 760" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${markers.map((p) => `<div class="demo-marker" style="left:${p.x}%;top:${p.y}%"><span class="demo-symbol symbol-${p.symbol ?? 1}"></span><small>${esc(p.name)}</small></div>`).join('')}`;
  }

  function renderMap() {
    screen.querySelector('#demo-features').innerHTML = mapFeatures();
    screen.querySelector('.demo-map').classList.toggle('is-standard', state.base === 'standard');
  }

  function renderGuide() {
    const item = data[state.id];
    if (!guide.querySelector('#demo-instruction')) {
      guide.innerHTML = `<div class="demo-guide-heading"><strong></strong><button type="button" data-reset-demo aria-label="${tr('Reiniciar demo')}">↻ ${tr('Reiniciar')}</button></div><div class="demo-steps" aria-label="${tr('Pasos del tutorial')}"></div><p id="demo-instruction" role="status" aria-live="polite"></p><small class="demo-disclaimer">${tr('Demo interactiva · datos de ejemplo · sin envíos reales')}</small>`;
      guide.querySelector('[data-reset-demo]').addEventListener('click', () => start(state.id, true));
    }
    guide.querySelector('.demo-guide-heading strong').textContent = t(item.title);
    guide.querySelector('.demo-steps').innerHTML = item.steps.map((step, i) => `<span class="${i === state.stage ? 'is-current' : i < state.stage ? 'is-complete' : ''}" ${i === state.stage ? 'aria-current="step"' : ''}><b>${i < state.stage || state.done ? '✓' : i + 1}</b>${tr(step)}</span>`).join('');
    guide.querySelector('#demo-instruction').textContent = t(item.hints[state.stage]);
  }

  function render(focus = false) {
    const item = data[state.id];
    const drawing = state.id === 'draw' && state.stage === 1 && !state.done;
    screen.innerHTML = `<div class="demo-app">
      <div class="demo-map${state.base === 'standard' ? ' is-standard' : ''}" aria-hidden="true"></div>
      <div id="demo-features">${mapFeatures()}</div>
      <div class="demo-status" aria-hidden="true"><span>9:41</span><span>▮▮▮ &nbsp;◔ &nbsp;▰</span></div>
      <div class="demo-connection"><strong>${tr(state.id === 'offline' && state.done ? 'Sin conexión' : 'Modo demo')}</strong><span>iPhone</span><small>37.909373, -4.777403</small></div>
      <div class="demo-compass" aria-hidden="true"><span>▲</span>N</div>
      <span class="demo-location-dot" aria-hidden="true"></span>
      <span class="demo-map-scale" aria-hidden="true">200 m</span>
      ${state.id === 'waypoint' && state.stage === 0 ? `<button class="demo-map-target" type="button" data-action="place-waypoint" aria-label="${tr('Crear waypoint aquí')}"><span aria-hidden="true">＋</span><small>${tr('Toca el mapa')}</small></button>` : ''}
      ${drawing ? `<button class="demo-draw-target" type="button" data-action="draw-point" aria-label="${tr('Añadir punto al polígono')} (${state.points.length} ${tr('vértices')})">${tr('Añadir punto')}</button>` : ''}
      ${state.panel ? `<section class="demo-panel" aria-label="${tr(state.view === 'tools' ? 'Herramientas' : state.view === 'settings' ? 'Configuración' : item.tool)}"><header class="demo-panel-header">${icon(state.view === 'tools' ? 'grid' : state.view === 'settings' ? 'settings' : item.icon)}<div class="demo-panel-title"><strong tabindex="-1" id="demo-panel-title">${tr(state.view === 'tools' ? 'Herramientas' : state.view === 'settings' ? 'Configuración' : item.tool)}</strong><small>${tr(state.view === 'tool' ? item.subtitle : 'Centinela')}</small></div><button type="button" class="demo-close" data-action="map" aria-label="${tr('Cerrar herramienta')}">×</button></header><div class="demo-panel-body">${panelContent()}</div></section>` : ''}
      ${drawing ? `<div class="demo-draw-controls"><span id="demo-vertex-count">${state.points.length} ${tr('vértices')}</span>${button('Deshacer', 'undo', true, state.points.length ? '' : 'disabled')}${button('Finalizar', 'finish-draw', false, state.points.length >= 3 ? '' : 'disabled')}</div>` : ''}
      ${state.recording && !state.panel ? `<div class="demo-record-controls"><span><strong>${tr('Grabando track')}</strong><small><span id="demo-elapsed">${state.elapsed} s</span> · <span id="demo-distance">${recordDistance()} m</span></small></span>${button('Finalizar', 'stop-record')}</div>` : ''}
      ${!state.panel && !drawing && !state.recording && !(state.id === 'waypoint' && state.stage === 0) ? `<button type="button" class="demo-reopen" data-action="open-tool">${icon(item.icon)}${tr(item.tool)} <span aria-hidden="true">↑</span></button>` : ''}
      ${state.done && !state.panel ? `<div class="demo-toast" role="status">✓ ${tr('Demo completada')}</div>` : ''}
      <nav class="demo-bottom-bar" aria-label="${tr('Navegación de la demo')}"><button type="button" data-action="map" class="${!state.panel ? 'is-active' : ''}">${icon('map')}<span>${tr('Mapa')}</span></button><button type="button" data-action="tools" class="${state.panel && state.view !== 'settings' ? 'is-active' : ''}">${icon('grid')}<span>${tr('Herramientas')}</span></button><button type="button" data-action="settings" class="${state.view === 'settings' && state.panel ? 'is-active' : ''}">${icon('settings')}<span>${tr('Configuración')}</span></button></nav>
      <div class="demo-home-indicator" aria-hidden="true"></div>
    </div>`;
    renderGuide();
    if (focus) (screen.querySelector('#demo-panel-title') || screen.querySelector('.demo-map-target') || screen.querySelector('.demo-draw-target') || screen.querySelector('.demo-reopen') || screen.querySelector('[data-action="stop-record"]') || screen.querySelector('[data-action="open-tool"]') || screen.querySelector('[data-action="tools"]'))?.focus({ preventScroll: true });
  }

  function complete() {
    stopTimer();
    state.done = true;
    state.stage = 2;
    state.savedName = state.name.trim() || 'Alpha';
    state.panel = true;
    render(true);
  }

  function placePoint(event) {
    const rect = screen.getBoundingClientRect();
    const x = event ? Math.max(8, Math.min(92, (event.clientX - rect.left) / rect.width * 100)) : 48;
    const y = event ? Math.max(15, Math.min(82, (event.clientY - rect.top) / rect.height * 100)) : 59;
    if (state.id === 'waypoint' && state.stage === 0) {
      Object.assign(state, { x, y, lat: (37.915273 - y * .0001).toFixed(6), lon: (-4.782203 + x * .0001).toFixed(6), stage: 1, panel: true, view: 'tool' });
      render(true);
    } else if (state.id === 'draw' && state.stage === 1 && !state.done) {
      state.points.push(event ? [x, y] : [[25, 45], [72, 49], [58, 70], [24, 66]][state.points.length % 4]);
      render(true);
    }
  }

  function tickRecording() {
    if (document.hidden) return;
    state.elapsed++;
    renderMap();
    const elapsed = screen.querySelector('#demo-elapsed');
    const distance = screen.querySelector('#demo-distance');
    if (elapsed) elapsed.textContent = `${state.elapsed} s`;
    if (distance) distance.textContent = `${recordDistance()} m`;
  }

  function tickDownload() {
    state.progress = Math.min(state.progress + 10, 100);
    const progress = screen.querySelector('progress');
    const label = screen.querySelector('#demo-download-progress');
    if (progress) progress.value = state.progress;
    if (label) label.textContent = `${state.progress}%`;
    if (state.progress === 100) { state.view = 'tool'; complete(); }
  }

  function act(action) {
    switch (action) {
      case 'reset': start(state.id, true); return;
      case 'next': state.stage = 1; render(true); return;
      case 'complete': complete(); return;
      case 'edit-medevac': state.stage = 0; render(true); return;
      case 'place-waypoint': case 'draw-point': placePoint(); return;
      case 'map':
        state.panel = false;
        if (state.id === 'layers' && state.stage > 0) { state.stage = 2; state.done = true; }
        render(true); return;
      case 'tools': state.view = 'tools'; state.panel = true; render(true); return;
      case 'settings': state.view = 'settings'; state.panel = true; render(true); return;
      case 'open-tool': state.view = 'tool'; state.panel = true; render(true); return;
      case 'undo': state.points.pop(); render(true); return;
      case 'finish-draw': if (state.points.length >= 3) { complete(); state.panel = false; render(true); } return;
      case 'start-record':
        if (state.recording) return;
        state.stage = 1; state.recording = true; state.panel = false; state.elapsed = 1;
        render();
        screen.querySelector('[data-action="stop-record"]')?.focus({ preventScroll: true });
        timer = setInterval(tickRecording, 1000); return;
      case 'stop-record': state.recording = false; complete(); return;
    }
  }

  screen.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (action) { act(action.dataset.action); return; }
    const choice = event.target.closest('[data-symbol]');
    if (choice) {
      state.symbol = Number(choice.dataset.symbol);
      screen.querySelectorAll('[data-symbol]').forEach((el) => el.setAttribute('aria-pressed', String(el === choice)));
      renderMap(); return;
    }
    const tool = event.target.closest('[data-open-demo]');
    if (tool) {
      if (tool.dataset.openDemo === state.id) { state.view = 'tool'; state.panel = !(state.id === 'waypoint' && state.stage === 0); render(true); }
      else start(tool.dataset.openDemo, true);
      return;
    }
    if (!event.target.closest('.demo-panel, .demo-bottom-bar, .demo-draw-controls, .demo-record-controls, button, input, select')) placePoint(event);
  });

  screen.addEventListener('input', (event) => {
    const input = event.target;
    if (!input.name) return;
    if (input.name.startsWith('point-')) state.selected[Number(input.name.slice(6))] = input.checked;
    else if (!input.name.startsWith('layer-')) state[input.name] = input.value;
  });

  screen.addEventListener('change', (event) => {
    const input = event.target;
    if (input.name.startsWith('layer-')) {
      state.layers[input.name.slice(6)] = input.checked;
      state.stage = 1; state.done = false;
      renderMap(); renderGuide();
    }
    if (input.name === 'base') {
      state.base = input.value;
      if (state.id === 'layers') { state.stage = 1; state.done = false; renderGuide(); }
      renderMap();
    }
    if (input.name === 'detail') screen.querySelector('#demo-tile-estimate').textContent = offlineEstimate();
  });

  screen.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    if (!form.reportValidity()) return;
    new FormData(form).forEach((value, key) => { if (!key.startsWith('point-')) state[key] = value; });
    const name = form.querySelector('[name="name"]');
    if (name && !name.value.trim()) { name.value = ''; name.reportValidity(); return; }
    switch (form.dataset.form) {
      case 'coordinates':
        state.lat = Number(state.lat).toFixed(6); state.lon = Number(state.lon).toFixed(6);
        state.stage = 1; render(true); break;
      case 'waypoint': complete(); state.panel = false; render(true); break;
      case 'list':
        if (!state.selected.some(Boolean)) { screen.querySelector('#demo-form-error').textContent = t('Selecciona al menos un waypoint.'); return; }
        complete(); break;
      case 'mission': complete(); break;
      case 'draw': state.stage = 1; state.panel = false; render(true); break;
      case 'medevac': state.stage = 1; render(true); break;
      case 'offline':
        state.stage = 1; render(true);
        timer = setInterval(tickDownload, 220); break;
    }
  });

  screen.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.panel) { event.preventDefault(); act('map'); }
  });
  document.querySelectorAll('[data-demo]').forEach((card) => card.addEventListener('click', () => {
    start(card.dataset.demo, true);
    if (matchMedia('(max-width: 980px)').matches) screen.closest('.tutorial-player').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }));
  window.addEventListener('pagehide', stopTimer);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || timer) return;
    if (state.recording) timer = setInterval(tickRecording, 1000);
    else if (state.id === 'offline' && state.stage === 1 && !state.done) timer = setInterval(tickDownload, 220);
  });
  start(document.querySelector('[data-demo]')?.dataset.demo || 'waypoint');
})();
