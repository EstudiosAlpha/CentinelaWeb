/* Interactive web recreation of the official iOS tool panels; no server traffic. */
(() => {
  'use strict';
  const screen = document.getElementById('tutorial-preview'), guide = document.getElementById('tutorial-guide');
  if (!screen || !guide) return;
  const catalog = window.CentinelaIcons, coordinates = window.CentinelaCoordinates;
  const t = (text) => window.centinelaI18n?.t(text) || text;
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const tr = text => esc(t(text));
  const icon = name => `<img class="app-tool-icon" src="${esc(catalog.tools[name] || catalog.tools.tools)}" alt="" aria-hidden="true">`;
  const symbol = (id, cls = '') => { const item = iconIndex.get(id) || catalog.quick[0]; return `<img class="demo-waypoint-icon ${cls}" src="${esc(item.src)}" alt="${tr(item.name)}" loading="lazy" decoding="async">`; };
  const button = (label, action, secondary = false, extra = '') => `<button type="button" class="demo-button${secondary ? ' secondary' : ''}" data-action="${action}" ${extra}>${tr(label)}</button>`;
  const field = (label, name, value, extra = '') => `<label class="demo-field"><span>${tr(label)}</span><input name="${name}" value="${esc(value)}" maxlength="120" ${extra}></label>`;
  const select = (label,name,options,value) => `<label class="demo-field"><span>${tr(label)}</span><select name="${name}">${options.map(([key,label]) => `<option value="${esc(key)}" ${String(value)===String(key)?'selected':''}>${tr(label)}</option>`).join('')}</select></label>`;
  const row = (title,subtitle,name='waypoint') => `<div class="demo-row">${icon(name)}<div><strong>${esc(title)}</strong><small>${esc(subtitle)}</small></div></div>`;
  const actionRow = (label,subtitle,action,name='waypoint') => `<button type="button" class="demo-action-row" data-action="${action}">${icon(name)}<span><strong>${tr(label)}</strong><small>${tr(subtitle)}</small></span>${icon('chevron')}</button>`;
  const check = (label,name,checked) => `<label class="demo-switch"><span>${tr(label)}</span><input name="${name}" type="checkbox" ${checked?'checked':''}></label>`;
  const allIcons = [...catalog.base, ...catalog.sets.flatMap(set => set.groups.flatMap(group => group.icons))];
  const iconIndex = new Map(allIcons.map(item => [item.id,item]));
  const tools = [
    ['maps','Mapas','Mapas cargados','map'], ['layers','Capas','Visibilidad del mapa','layers'], ['record','Grabar','Tracks grabados','record'],
    ['routes','Rutas','Rutas cargadas','route'], ['waypoint','Waypoints','Puntos y listas','waypoint'], ['draw','Dibujar','Dibujos guardados','draw'],
    ['geofences','Geozonas','Zonas y avisos','geofences'], ['measure','Medir','Mediciones guardadas','measure'], ['video','Video','Fuentes de vídeo','video'],
    ['mission','Misiones Sync','Mission API Marti','sync'], ['contacts','Contactos','Usuarios TAK','contacts'], ['chat','Chat','Conversaciones','chat'],
    ['package','Paquete Datos','Paquetes de datos','package'], ['medevac','Medevac\n9 Lineas','Solicitud 9 líneas','medevac'], ['go','Ir','Buscar ubicación','go'], ['georeference','Georeferenciar','Imagen sobre mapa','georeference']
  ];
  const colors = ['#FF3342','#FF8A24','#FFCC00','#34C759','#18B89B','#148DEA','#17BFCB','#C62DD9','#5E52F3','#FF2D55'];
  const routeColors = [['#35C46A','Verde'],['#FFD84D','Amarillo'],['#FF9D2E','Naranja'],['#FF4D4F','Rojo'],['#3A8DFF','Azul'],['#9B6CFF','Morado']];
  const exampleTrack = [[26,72],[30,66],[36,60],[38,53],[44,47],[54,43],[60,36],[56,30]];
  let serial = 10, ui, world;
  function uid(prefix) { return `${prefix}-${++serial}`; }
  function mapCoordinate([x,y]) { return {lat:37.915273-y*.0001,lon:-4.782203+x*.0001}; }
  function mapPoint({lat,lon}) { return [Math.max(10,Math.min(90,(lon+4.782203)/.0001)),Math.max(18,Math.min(80,(37.915273-lat)/.0001))]; }
  function coordinateText(point) {
    const decimal=`${Number(point.lat).toFixed(6)}, ${Number(point.lon).toFixed(6)}`;
    try {
      if(world.format==='dd')return decimal;
      if(world.format==='mgrs')return coordinates.mgrs(point.lat,point.lon);
      if(world.format==='dms')return [point.lat,point.lon].map((value,index)=>{const [d,m,s]=coordinates.dms(value);return `${d}° ${m}′ ${s}″ ${index?(value<0?'W':'E'):(value<0?'S':'N')}`;}).join(' · ');
      const u=coordinates.utm(point.lat,point.lon);return `${u.zone}${u.band} ${u.x} ${u.y}`;
    }catch{return decimal;}
  }
  function distance(points) { return Math.round(points.slice(1).reduce((sum,p,i)=>sum+Math.hypot((p[0]-points[i][0])*8.77,(p[1]-points[i][1])*11.1),0)); }
  function stopTimer() { clearInterval(recordTimer); clearInterval(downloadTimer); recordTimer=downloadTimer=null; }
  function reset() {
    stopTimer();
    world={waypoints:[['Alpha',30,69],['Bravo',61,56],['Delta',77,73]].map(([name,x,y],i)=>({id:`wp-${i}`,name,x,y,...mapCoordinate([x,y]),iconId:catalog.quick[i===2?3:1].id,listId:'',visible:true,description:''})),lists:[],drawings:[],routes:[],maps:[{id:'base',name:'Mapa',type:'Apple Maps',source:'topo',visible:true}],missions:[],extra:{},layers:{waypoints:true,routes:true,drawings:true,maps:true},format:'utm',base:'topo'};
    ui={tool:null,view:'list',panel:true,menu:false,settings:false,mapMode:null,draft:{},points:[],picker:false,iconSet:'',iconQuery:'',iconLimit:48,actionsId:null,toast:'',hint:'',layerGroup:null,recording:false,elapsed:0,download:0};
    openTool(document.querySelector('[data-demo]')?.dataset.demo || 'waypoint');
  }
  function openTool(id) {
    if (!tools.some(tool=>tool[0]===id)) return;
    if(ui.tool===id){ui.panel=!ui.mapMode;ui.menu=false;ui.settings=false;ui.toast='';render(true);return;}
    if(ui.mapMode?.startsWith('extra-'))window.CentinelaExtraTools.action(ui.tool,'extra-cancel-map',extraContext());
    ui.tool=id; ui.view='list'; ui.panel=true; ui.menu=false; ui.settings=false; ui.mapMode=null; ui.points=[]; ui.actionsId=null; ui.hint=''; ui.toast='';
    if (id==='medevac') ui.draft={frequency:'40.500 · ALPHA',patients:'1',priority:'C',equipment:'A',patientType:'L',security:'N',marking:'D',nationality:'A',contamination:'O'};
    render(true);
  }
  function show(view,panel=true) { ui.view=view; ui.panel=panel; ui.menu=false; ui.settings=false; ui.toast=''; render(true); }
  function notify(message) { ui.toast=t(message); }
  function extraContext() {
    const state=world.extra[ui.tool] ||= {};
    return {state,world,t,esc,tr,icon,button,field,select,row,points:state.points ||= [],distance,panel:value=>{ui.panel=value;},render:()=>render(true),hint:text=>{ui.hint=text;},notify,setMapMode:mode=>{ui.mapMode=mode;}};
  }
  function empty(label) { return `<div class="demo-list-empty">${icon(tools.find(tool=>tool[0]===ui.tool)?.[3])}<p>${tr(label)}</p></div>`; }
  function recordRow(item,collection) {
    const art=collection==='waypoints'?symbol(item.iconId):icon(collection==='drawings'?'draw':collection==='maps'?'map':collection==='routes'?'route':'sync');
    const subtitle=collection==='waypoints'?coordinateText(item):collection==='drawings'?t({circle:'Círculo',square:'Cuadrado',polygon:'Polígono'}[item.shape]):collection==='routes'?`${item.points.length} ${t('puntos')} · ${distance(item.points)} m`:item.type || t('Misión de demostración');
    return `<div class="demo-record-row" data-record="${esc(item.id)}" data-collection="${collection}" ${collection==='waypoints'?'draggable="true"':''}><div class="demo-record-main"><button class="demo-record-focus" type="button" data-focus="${esc(item.id)}" data-collection="${collection}">${art}<span><strong>${esc(item.name)}</strong><small>${esc(subtitle)}</small></span></button><button type="button" class="demo-row-eye" data-toggle="${esc(item.id)}" data-collection="${collection}" aria-label="${tr(item.visible?'Ocultar':'Mostrar')} ${esc(item.name)}" aria-pressed="${Boolean(item.visible)}">${icon(item.visible?'eye':'eye-off')}</button><button type="button" class="demo-row-more" data-more="${esc(item.id)}" data-collection="${collection}" aria-label="${tr('Acciones')} ${esc(item.name)}">${icon('more')}</button></div>${ui.actionsId===item.id?`<div class="demo-row-actions">${button('Compartir',`share:${collection}:${item.id}`,true)}${['waypoints','routes'].includes(collection)?button('Editar',`edit:${collection}:${item.id}`,true):''}${button('Eliminar',`delete:${collection}:${item.id}`,true)}</div>`:''}</div>`;
  }
  function waypointList() {
    const folder=(name,items,listId='')=>`<section class="demo-waypoint-group" data-list-id="${esc(listId)}"><div class="demo-section-label">${esc(name)} <small>${items.length}</small></div>${items.map(item=>recordRow(item,'waypoints')).join('') || `<p class="demo-note">${tr('Arrastra un waypoint a esta lista o asígnala al editarlo.')}</p>`}</section>`;
    return `<form data-form="create-list" class="demo-create-list">${field('Nombre','listName',ui.listName??t('Nueva lista'),'required')}<button class="demo-button secondary" type="submit">${tr('Crear lista')}</button></form>${folder(t('Waypoints sueltos'),world.waypoints.filter(p=>!p.listId))}${world.lists.map(list=>folder(list.name,world.waypoints.filter(p=>p.listId===list.id),list.id)).join('')}`;
  }
  function newWaypoint(onMap=false,point=[48,59]) {
    const coord=mapCoordinate(point), u=coordinates.utm(coord.lat,coord.lon), latD=coordinates.dms(coord.lat),lonD=coordinates.dms(coord.lon);
    ui.draft={name:t('Waypoint'),iconId:catalog.quick[0].id,listId:'',description:'',...coord,x:u.x,y:u.y,zone:u.zone,hemisphere:u.hemisphere,mgrs:coordinates.mgrs(coord.lat,coord.lon),latd:latD[0],latm:latD[1],lats:latD[2],lath:'N',lond:lonD[0],lonm:lonD[1],lons:lonD[2],lonh:'W',mapX:point[0],mapY:point[1],fromMap:onMap};
    ui.picker=false;ui.iconQuery='';ui.iconSet='';ui.iconLimit=48;ui.mapMode=null;show('waypoint-form');
  }
  function coordinateFields() {
    const d=ui.draft;
    if(world.format==='utm') return `<div class="demo-field-pair">${field('X','x',d.x,'type="number" min="100000" max="900000" step="any" required')}${field('Y','y',d.y,'type="number" min="0" max="10000000" step="any" required')}</div><div class="demo-field-pair">${field('Zona','zone',d.zone,'type="number" min="1" max="60" required')}${select('Hemisferio','hemisphere',[['N','N'],['S','S']],d.hemisphere)}</div>`;
    if(world.format==='mgrs') return field('MGRS','mgrs',d.mgrs,'required');
    if(world.format==='dms') return ['lat','lon'].map(prefix=>`<span class="demo-section-label">${tr(prefix==='lat'?'Latitud':'Longitud')}</span><div class="demo-dms-fields">${field('°',prefix+'d',d[prefix+'d'],`type="number" min="0" max="${prefix==='lat'?90:180}" required`)}${field('′',prefix+'m',d[prefix+'m'],'type="number" min="0" max="59" required')}${field('″',prefix+'s',d[prefix+'s'],'type="number" min="0" max="59.999" step="any" required')}${select('Hemisferio',prefix+'h',prefix==='lat'?[['N','N'],['S','S']]:[['E','E'],['W','W']],d[prefix+'h'])}</div>`).join('');
    return `${field('Latitud','lat',d.lat,'type="number" min="-90" max="90" step="any" required')}${field('Longitud','lon',d.lon,'type="number" min="-180" max="180" step="any" required')}`;
  }
  function iconResults() {
    const set=catalog.sets.find(s=>s.id===ui.iconSet);
    let list=ui.iconQuery?allIcons:set?set.groups.flatMap(g=>g.icons):catalog.base;
    if(ui.iconQuery) { const query=ui.iconQuery.toLocaleLowerCase(); list=list.filter(item=>`${item.name} ${item.sidc}`.toLocaleLowerCase().includes(query)); }
    return `<p class="demo-note">${list.length} ${tr('iconos')}</p><div class="demo-icon-grid">${list.slice(0,ui.iconLimit).map(item=>`<button type="button" class="demo-icon-option" data-icon-id="${esc(item.id)}" aria-label="${tr(item.name)}" aria-pressed="${ui.draft.iconId===item.id}">${symbol(item.id)}<small>${tr(item.name)}</small></button>`).join('')}</div>${ui.iconLimit<list.length?button('Mostrar más iconos','more-icons',true):''}`;
  }
  function iconPicker() {
    const selected=iconIndex.get(ui.draft.iconId)||catalog.quick[0];
    return `<span class="demo-section-label">${tr('Acceso rápido')}</span><div class="demo-symbols">${catalog.quick.map(item=>`<button type="button" class="demo-choice" data-icon-id="${esc(item.id)}" aria-label="${tr(item.name)}" aria-pressed="${ui.draft.iconId===item.id}">${symbol(item.id)}</button>`).join('')}</div><button type="button" class="demo-action-row" data-action="icons" aria-expanded="${ui.picker}">${symbol(selected.id)}<span><strong>${tr('Personalizar iconos')}</strong><small>${tr(selected.name)}</small></span>${icon('chevron')}</button>${ui.picker?`<div class="demo-icon-picker">${field('Buscar iconos','iconQuery',ui.iconQuery,'type="search" autocomplete="off"')}<div class="demo-icon-groups">${select('Listas de iconos disponibles','iconSet',[['','Símbolos básicos'],...catalog.sets.map(set=>[set.id,set.name])],ui.iconSet)}</div><div id="demo-icon-results">${iconResults()}</div></div>`:''}`;
  }
  function waypointForm() {
    const d=ui.draft;
    return `<form data-form="waypoint">${!d.fromMap?coordinateFields():''}${field('Nombre','name',d.name,'required')}${select('Lista','listId',[['','Sin lista'],...world.lists.map(list=>[list.id,list.name])],d.listId)}${iconPicker()}${d.fromMap?row(t('Coordenadas'),coordinateText(d),'waypoint'):''}<label class="demo-file-label">${icon('camera')}${tr('Foto / archivo')}<input type="file" name="attachment" accept="image/*,.pdf,.txt" aria-label="${tr('Foto / archivo')}"></label>${d.attachment?`<small class="demo-note">${esc(d.attachment)}</small>`:''}${field('Descripción opcional','description',d.description)}<p id="demo-form-error" class="demo-note" role="alert"></p><button class="demo-button" type="submit">${tr(d.id?'Guardar cambios':'Guardar waypoint')}</button></form>`;
  }
  function palette(value) { return `<div class="demo-palette">${colors.map(color=>`<button type="button" data-color="${color}" aria-label="${tr('Color')} ${color}" aria-pressed="${value===color}" style="--swatch:${color};background:${color}"></button>`).join('')}</div>`; }
  function drawingForm() {
    const d=ui.draft;
    return `<form data-form="draw"><button type="submit" class="demo-button">${tr('Empezar a dibujar')}</button><div class="demo-segmented">${[['circle','Círculo'],['square','Cuadrado'],['polygon','Polígono']].map(([key,label])=>`<button type="button" data-shape="${key}" aria-label="${tr(label)}" aria-pressed="${d.shape===key}">${icon(key)}</button>`).join('')}</div>${palette(d.color)}${field('Opacidad','opacity',d.opacity,'type="range" min="0" max="1" step="0.01"')}<output id="demo-opacity">${Math.round(d.opacity*100)}%</output><div class="demo-field-pair">${select('Línea','line',[['solid','Continua'],['dash','Discontinua'],['dot','Puntos']],d.line)}${field('Grosor','width',d.width,'type="number" min="1" max="8" required')}</div>${field('Nombre','name',d.name)}${field('Observaciones','remarks',d.remarks)}<svg class="demo-drawing-preview" viewBox="0 0 100 64" aria-hidden="true">${shapeSVG({...d,points:[[20,25],[75,28],[65,72]]},true)}</svg></form>`;
  }
  function routeForm() {
    const d=ui.draft;
    return `<form data-form="route">${field('Nombre de la ruta','name',d.name,'required')}${row(t('Longitud de la ruta'),`${distance(d.points)} m`,'measure')}${select('Color','color',routeColors,d.color)}${select('Grosor','width',[['2.5','Fina'],['4','Media'],['6','Gruesa']],String(d.width))}<button class="demo-button" type="submit">${tr('Guardar')}</button>${button('Cancelar','list',true)}</form>`;
  }
  function files(kind) {
    const names=kind==='waypoint'?['reconocimiento.gpx','waypoints.wpt']:kind==='routes'?['ruta-demo.gpx']:['Sierra-demo.rmap'];
    return `<p class="demo-section-label">${tr('Archivos de ejemplo')}</p>${names.map(name=>actionRow(name,kind==='waypoint'?'GPX o WPT':kind==='routes'?'GPX, KML, KMZ o FIT':'RMAP · GeoTIFF · MBTiles',`import-example:${kind}`,'package')).join('')}${kind!=='maps'?`<label class="demo-file-label">${icon('package')}${tr('Elegir archivo')}<input type="file" name="import-file" accept="${kind==='waypoint'?'.gpx,.wpt':'.gpx,.kml'}" data-import-kind="${kind}"></label><p class="demo-note">${tr('Los archivos se procesan solo en tu navegador.')}</p>`:''}<p id="demo-form-error" class="demo-note" role="alert"></p>`;
  }
  function medevacForm() {
    const state = ui.draft;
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
      <button class="demo-button" type="submit">${tr('Enviar petición MEDEVAC')}</button></form>`;
  }

  function panelContent() {
    if(ui.settings) return `${select('Formato de coordenadas','coordinateFormat',[['utm','UTM'],['mgrs','MGRS'],['dd','Grados decimales'],['dms','GMS']],world.format)}${row(t('Entorno'),t('Demo local · datos de ejemplo'),'map')}${button('Reiniciar demo','reset')}`;
    if(ui.view==='share') return `<p class="demo-section-label">${esc(ui.shared?.name)}</p>${['Retransmitir al servidor TAK','Enviar a todos','Enviar a usuario','Archivo'].map((label,i)=>actionRow(label,i===3?'Archivo de ejemplo':'Conexión simulada',`share-send:${i}`,i===3?'package':'server')).join('')}<p class="demo-note">${tr('El envío se simula dentro de esta página.')}</p>`;
    switch(ui.tool) {
      case 'waypoint':
        if(ui.view==='list') return waypointList();
        if(ui.view==='add') return `${actionRow('Sobre mapa','Pulsa primero sobre el mapa','place-waypoint','map')}${actionRow('Por coordenadas',{utm:'UTM',mgrs:'MGRS',dd:'Grados decimales',dms:'GMS'}[world.format],'coordinates','waypoint')}${actionRow('Con archivo','GPX o WPT','waypoint-file','package')}`;
        if(ui.view==='file') return files('waypoint');
        return waypointForm();
      case 'draw':
        return ui.view==='list'?(world.drawings.map(d=>recordRow(d,'drawings')).join('')||empty('Sin dibujos guardados')):drawingForm();
      case 'routes':
        if(ui.view==='list') return world.routes.filter(r=>!r.recorded).map(r=>recordRow(r,'routes')).join('')||empty('Sin rutas cargadas');
        if(ui.view==='add') return actionRow('Crear ruta','Dibujar puntos sobre el mapa','start-route','route')+actionRow('Cargar ruta','GPX, KML, KMZ o FIT','route-file','package');
        if(ui.view==='file') return files('routes');
        return routeForm();
      case 'record':
        if(ui.view==='route-form')return routeForm();
        return `${button(ui.recording?'Finalizar':'Iniciar grabación',ui.recording?'stop-record':'start-record')}${ui.recording?`<div class="demo-stat-grid"><strong id="demo-elapsed">${ui.elapsed} s</strong><strong id="demo-distance">${distance(recordedPoints())} m</strong></div>`:''}${world.routes.filter(r=>r.recorded).map(r=>recordRow(r,'routes')).join('')||empty('Sin tracks grabados')}`;
      case 'maps':
        if(ui.view==='list') return world.maps.map(m=>recordRow(m,'maps')).join('');
        if(ui.view==='add') return actionRow('Agregar Mapa Online','Google e IGN','map-online','map')+actionRow('Agregar Mapa Offline','Archivos locales','map-offline','package');
        if(ui.view==='online') return ['Topográfico','Mapa','Ortofoto'].map((name,i)=>actionRow(name,'Mapa de ejemplo',`online-source:${i}`,'map')).join('');
        if(ui.view==='offline') return actionRow('Agregar mapa','RMAP, GeoTIFF, MBTiles, KML/KMZ, GeoPDF, JNX, MAP e IMP','map-file','package')+actionRow('Descargar mapa offline','Selecciona una zona','offline-form','map');
        if(ui.view==='file') return files('maps');
        if(ui.view==='download') return `<div class="demo-progress"><strong>${tr('Guardando el mapa')}</strong><progress max="100" value="${ui.download}" aria-label="${tr('Progreso de descarga')}"></progress><span id="demo-download-progress">${ui.download}%</span><p>${tr('Descarga simulada')}</p>${button('Cancelar descarga','cancel-download',true)}</div>`;
        return `<form data-form="offline">${field('Nombre del mapa','name',ui.draft.name,'required')}${select('Fuente','source',[['topo','Topográfico'],['standard','Mapa'],['ortho','Ortofoto']],ui.draft.source)}${select('Nivel de detalle','detail',[['basic','Básico'],['normal','Normal'],['high','Alto']],ui.draft.detail)}<p id="demo-tile-estimate" class="demo-note">${tileEstimate()}</p><button class="demo-button" type="submit">${tr('Descargar y guardar mapa')}</button></form>`;
      case 'layers':
        return [['maps','Mapas','map'],['routes','Rutas','route'],['waypoints','Waypoints','waypoint'],['drawings','Dibujos','draw']].map(([key,label,img])=>`<div class="demo-record-main"><button type="button" class="demo-record-focus" data-layer-open="${key}">${icon(img)}<span><strong>${tr(label)}</strong><small>${world[key].length} ${tr('elementos')}</small></span></button><button type="button" class="demo-row-eye" data-layer-toggle="${key}" aria-pressed="${world.layers[key]}" aria-label="${tr(world.layers[key]?'Ocultar':'Mostrar')} ${tr(label)}">${icon(world.layers[key]?'eye':'eye-off')}</button></div>${ui.layerGroup===key?world[key].map(item=>recordRow(item,key)).join(''):''}`).join('');
      case 'medevac': return medevacForm();
      case 'mission':
        if(ui.view==='list') return actionRow('Crear misión','Mission API Marti','new-mission','sync')+world.missions.map(m=>`<button class="demo-action-row" type="button" data-mission="${m.id}">${icon('sync')}<span><strong>${esc(m.name)}</strong><small>${tr('Misión de demostración')}</small></span></button>`).join('');
        if(ui.view==='mission-create') return `<form data-form="mission">${row(t('Servidor de demostración'),t('Conexión simulada'),'server')}${field('Nombre','name',ui.draft.name,'required')}${field('Descripción opcional','description',ui.draft.description)}<button class="demo-button" type="submit">${tr('Crear')}</button></form>`;
        if(ui.view==='mission-elements') return `<form data-form="mission-elements">${['waypoints','routes','drawings'].flatMap(key=>world[key].map(item=>check(item.name,'object-'+item.id,ui.mission.objects.includes(item.id)))).join('')}<button class="demo-button" type="submit">${tr('Agregar elementos del mapa')}</button></form>`;
        return `<div class="demo-tabs"><span class="demo-tab is-current">${tr('Mapa')}</span></div>${row(ui.mission.name,`${ui.mission.objects.length} ${t('elementos')}`,'sync')}${button('Agregar elementos del mapa','mission-elements')}${['waypoints','routes','drawings'].flatMap(key=>world[key].filter(item=>ui.mission.objects.includes(item.id)).map(item=>recordRow(item,key))).join('')}`;
      default: return window.CentinelaExtraTools?.render(ui.tool,extraContext()) || '';
    }
  }
  function shapeSVG(d,preview=false) {
    const p=d.points.map(([x,y])=>[x*(preview?1:3.6),y*(preview?.64:7.6)]),color=esc(d.color),opacity=Number(d.opacity),width=Number(d.width),dash=d.line==='dash'?'10 6':d.line==='dot'?'2 5':'0';
    const style=`fill="${color}" fill-opacity="${opacity}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linejoin="round"`;
    if(!p.length)return '';
    if(d.shape==='circle') return `<circle cx="${preview?50:p[0][0]}" cy="${preview?32:p[0][1]}" r="${preview?23:p[1]?Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]):5}" ${style}/>`;
    let vertices=p;
    if(d.shape==='square'&&p.length>=3) {
      const [a,b,c]=p,dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy||1,offset=((c[0]-a[0])*(-dy)+(c[1]-a[1])*dx)/len;
      vertices=[a,b,[b[0]-dy*offset,b[1]+dx*offset],[a[0]-dy*offset,a[1]+dx*offset]];
    }
    return `<${vertices.length>=3?'polygon':'polyline'} points="${vertices.map(p=>p.join(',')).join(' ')}" ${style}/>`;
  }
  function svgPoints(points) { return points.map(([x,y])=>`${x*3.6},${y*7.6}`).join(' '); }
  function recordedPoints() {
    const progress=Math.min(ui.elapsed/3,exampleTrack.length-1),index=Math.floor(progress),points=exampleTrack.slice(0,index+1);
    if(index<exampleTrack.length-1)points.push(exampleTrack[index].map((v,i)=>v+(exampleTrack[index+1][i]-v)*(progress-index)));
    return points;
  }
  function mapFeatures() {
    let svg='';
    if(world.layers.maps&&world.maps.some(m=>m.visible&&m.type==='RMAP'))svg+='<rect x="28" y="100" width="302" height="500" fill="#bdd39522" stroke="#328d58" stroke-width="2" stroke-dasharray="6 4"/>';
    if(world.layers.routes) svg+=world.routes.filter(r=>r.visible).map(r=>`<polyline points="${svgPoints(r.points)}" fill="none" stroke="${esc(r.color)}" stroke-width="${Number(r.width)}" stroke-linejoin="round"/>`).join('');
    if(world.layers.drawings) svg+=world.drawings.filter(d=>d.visible).map(d=>shapeSVG(d)).join('');
    if(ui.mapMode==='draw') svg+=shapeSVG({...ui.draft,points:ui.points});
    if(ui.mapMode==='route') svg+=`<polyline points="${svgPoints(ui.points)}" fill="none" stroke="#35C46A" stroke-width="4"/>`;
    if(ui.recording) svg+=`<polyline points="${svgPoints(recordedPoints())}" fill="none" stroke="#ff453a" stroke-width="4"/>`;
    if(ui.tool==='maps'&&['offline-form','download'].includes(ui.view))svg+='<rect x="40" y="100" width="280" height="470" fill="#3b97661a" stroke="#328d58" stroke-width="2" stroke-dasharray="6 4"/>';
    svg+=ui.points.map(([x,y])=>`<circle cx="${x*3.6}" cy="${y*7.6}" r="4" fill="white" stroke="#18211b" stroke-width="2"/>`).join('');
    svg+=window.CentinelaExtraTools?.features(extraContext()) || '';
    const markers=world.layers.waypoints?world.waypoints.filter(p=>p.visible):[];
    return `<svg class="demo-map-features" viewBox="0 0 360 760" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${markers.map(p=>`<button type="button" class="demo-marker demo-selection-point" style="left:${p.x}%;top:${p.y}%" data-marker="${p.id}" aria-label="${esc(p.name)}">${symbol(p.iconId)}<small>${esc(p.name)}</small></button>`).join('')}`;
  }
  function renderMap() {
    screen.querySelector('#demo-features').innerHTML=mapFeatures();
    screen.querySelector('.demo-map').classList.toggle('is-standard',world.base==='standard');
    screen.querySelector('.demo-map').classList.toggle('is-ortho',world.base==='ortho');
    screen.querySelector('.demo-map').style.opacity=world.layers.maps&&world.maps.some(m=>m.visible)?'1':'0';
  }
  function instruction() {
    if(ui.hint)return ui.hint;
    if(ui.settings)return 'El formato de coordenadas se aplica a Waypoints, como en la app.';
    if(ui.menu)return 'Abre una herramienta. Las opciones están dentro de cada apartado.';
    if(ui.mapMode==='waypoint')return 'Pulsa sobre el mapa para ponerlo.';
    if(ui.mapMode==='route')return ui.points.length<2?'Toca el mapa para conectar puntos.':'Pulsa Finalizar para poner nombre y guardar la ruta.';
    if(ui.mapMode==='draw')return ui.draft.shape==='circle'?(ui.points.length?'Marca el radio.':'Marca el centro.'):ui.draft.shape==='square'?'Marca tres puntos para delimitar el cuadrado.':'Marca al menos tres puntos y pulsa Finalizar.';
    if(ui.recording&&ui.tool==='record')return 'Pulsa Finalizar para guardar el track grabado.';
    if(ui.view==='waypoint-form')return 'Elige un símbolo de la app y guarda el waypoint. Personalizar iconos abre el catálogo completo.';
    if(ui.view==='share')return 'Elige cómo compartir el elemento. Los envíos de esta demo son simulados.';
    return {waypoint:'Pulsa + para añadir un waypoint. Crea listas y organiza tus puntos desde aquí.',draw:'Pulsa + para elegir forma, color y estilo antes de dibujar.',routes:'Pulsa + para crear una ruta sobre el mapa o cargar un archivo.',record:'Inicia la grabación y observa cómo se va trazando el recorrido.',maps:'Pulsa + para añadir un mapa online, importar uno offline o preparar una descarga.',layers:'Abre una categoría o pulsa el ojo para mostrar y ocultar sus elementos.',mission:'Crea una misión y añade los elementos de tu mapa.',medevac:'Completa las nueve líneas del formulario de la aplicación.'}[ui.tool]||'Explora las opciones de esta herramienta con los datos de ejemplo.';
  }
  function headerSubtitle() {
    if(ui.view==='waypoint-form')return ui.draft.id?'Editar waypoint':ui.draft.fromMap?'Guardar punto del mapa':'Por coordenadas';
    if(ui.view==='route-form')return 'Guardar ruta';
    if(ui.view==='share')return 'Compartir';
    if(ui.view==='add')return {waypoint:'Agregar waypoint',draw:'Nuevo dibujo',routes:'Agregar ruta',maps:'Agregar mapa'}[ui.tool];
    return tools.find(tool=>tool[0]===ui.tool)?.[2]||'';
  }
  function renderGuide() {
    if(!guide.querySelector('#demo-instruction')) {
      guide.innerHTML=`<div class="demo-guide-heading"><strong></strong><button type="button" data-reset-demo aria-label="${tr('Reiniciar demo')}">↻ ${tr('Reiniciar')}</button></div><p class="demo-breadcrumb"></p><p id="demo-instruction" role="status" aria-live="polite"></p><small class="demo-disclaimer">${tr('Demo interactiva · datos de ejemplo · sin envíos reales')}</small>`;
      guide.querySelector('[data-reset-demo]').addEventListener('click',()=>{const current=ui.tool;reset();openTool(current);});
    }
    const tool=tools.find(item=>item[0]===ui.tool);
    guide.querySelector('.demo-guide-heading strong').textContent=t(tool[1].replace('\n',' '));
    guide.querySelector('.demo-breadcrumb').textContent=[t('Herramientas'),t(tool[1].replace('\n',' ')),t(headerSubtitle())].join(' › ');
    guide.querySelector('#demo-instruction').textContent=t(instruction());
  }
  function render(focus=false) {
    const tool=tools.find(item=>item[0]===ui.tool),mode=ui.menu||ui.settings?null:ui.mapMode;
    const title=ui.settings?'Configuración':ui.view==='route-form'?'Guardar ruta':tool[1].replace('\n',' ');
    const canAdd=['waypoint','draw','routes','maps'].includes(ui.tool)&&!ui.settings;
    const needFinish=mode==='route'||(mode==='draw'&&ui.draft.shape==='polygon');
    const panelClasses=`demo-panel${ui.view==='waypoint-form'?' demo-panel-waypoint':''}${ui.view==='route-form'?' demo-route-editor':''}${ui.tool==='draw'&&ui.view==='add'?' demo-panel-draw':''}`;
    screen.innerHTML=`<div class="demo-app"><div class="demo-map${world.base==='standard'?' is-standard':world.base==='ortho'?' is-ortho':''}" style="opacity:${world.layers.maps&&world.maps.some(m=>m.visible)?1:0}" aria-hidden="true"></div><div id="demo-features">${mapFeatures()}</div><div class="demo-status" aria-hidden="true"><span>9:41</span><span>▮▮▮ ◔ ▰</span></div><div class="demo-connection"><strong>${tr('Modo demo')}</strong><span>iPhone</span><small>30S 344295 4196113</small></div><div class="demo-compass" aria-hidden="true">${icon('compass')}</div><span class="demo-location-dot" aria-hidden="true"></span><span class="demo-map-scale" aria-hidden="true">200 m</span>
      ${ui.panel||ui.menu?'<div class="demo-map-dim" aria-hidden="true"></div>':''}
      ${ui.menu?`<div class="demo-tools-screen" role="region" aria-label="${tr('Herramientas')}"><div class="demo-tool-grid">${tools.map(([id,name,,img])=>`<button type="button" class="demo-tool-tile" data-open-tool="${id}">${icon(img)}<span>${tr(name).replace('\n','<br>')}</span></button>`).join('')}</div></div>`:''}
      ${ui.panel?`<section class="${panelClasses}" aria-label="${tr(title)}"><header class="demo-panel-header">${icon(ui.settings?'settings':tool[3])}<div class="demo-panel-title"><strong id="demo-panel-title" tabindex="-1">${tr(title)}</strong><small>${tr(ui.settings?'Centinela':headerSubtitle())}</small></div>${canAdd?`<button type="button" data-action="${ui.view==='list'?'add':'list'}" aria-label="${tr(ui.view==='list'?'Añadir':'Ver lista')}">${icon(ui.view==='list'?'plus':'list')}</button>`:''}<button type="button" data-action="map" aria-label="${tr('Cerrar herramienta')}">${icon('close')}</button></header><div class="demo-panel-body">${panelContent()}</div></section>`:''}
      ${mode?`<button type="button" class="demo-map-target" data-action="map-point" aria-label="${tr('Añadir punto en el mapa')}">${icon('plus')} ${tr('Añadir punto')}</button><div class="demo-map-controls"><button type="button" data-action="cancel-map" aria-label="${tr('Cancelar')}">${icon('close')}</button><span>${(mode?.startsWith('extra-')?extraContext().state.points.length:ui.points.length)||''} ${tr(mode==='waypoint'?'Sobre mapa':'puntos')}</span>${mode==='draw'||mode==='route'?button('Deshacer','undo',true,ui.points.length?'':'disabled'):''}${needFinish?button('Finalizar','finish-geometry',false,ui.points.length>=(mode==='route'?2:3)?'':'disabled'):''}</div>`:''}
      ${ui.recording&&!ui.panel&&!ui.menu?`<div class="demo-record-controls"><span><strong>${tr('Grabando track')}</strong><small><span id="demo-elapsed">${ui.elapsed} s</span> · <span id="demo-distance">${distance(recordedPoints())} m</span></small></span>${button('Finalizar','stop-record')}</div>`:''}
      ${!ui.panel&&!ui.menu&&!mode&&!ui.recording?`<button type="button" class="demo-reopen" data-action="reopen">${icon(tool[3])}${tr(tool[1].replace('\n',' '))} ↑</button>`:''}
      ${ui.toast?`<div class="demo-toast" role="status">${icon('check')} ${esc(ui.toast)}</div>`:''}
      <nav class="demo-bottom-bar" aria-label="${tr('Navegación de la demo')}">${[['map','Mapa','map'],['tools','Herramientas','grid'],['settings','Configuración','settings']].map(([action,label,img])=>`<button type="button" data-action="${action}" class="${action==='tools'&&ui.menu||action==='settings'&&ui.settings||action==='map'&&!ui.menu&&!ui.settings?'is-active':''}">${icon(img)}<span>${tr(label)}</span></button>`).join('')}</nav><div class="demo-home-indicator" aria-hidden="true"></div></div>`;
    document.querySelectorAll('[data-demo]').forEach(card=>{card.classList.toggle('is-selected',card.dataset.demo===ui.tool);card.setAttribute('aria-pressed',String(card.dataset.demo===ui.tool));});
    renderGuide();
    if(focus)(screen.querySelector('#demo-panel-title')||screen.querySelector('.demo-tool-tile')||screen.querySelector('[data-action="map-point"]')||screen.querySelector('.demo-reopen')||screen.querySelector('[data-action="stop-record"]'))?.focus({preventScroll:true});
  }
  function drawingSaved() {
    world.drawings.push({...ui.draft,id:uid('drawing'),name:ui.draft.name.trim()||t({circle:'Círculo',square:'Cuadrado',polygon:'Polígono'}[ui.draft.shape]),points:ui.points.map(p=>[...p]),visible:true});
    ui.points=[];ui.mapMode=null;ui.view='list';ui.panel=false;notify('Dibujo guardado');render(true);
  }
  function placePoint(point) {
    const mode=ui.mapMode;
    if(mode==='waypoint'){newWaypoint(true,point);return;}
    if(mode?.startsWith('extra-')) {window.CentinelaExtraTools.mapClick(ui.tool,point,extraContext());return;}
    if(!['draw','route'].includes(mode))return;
    if(ui.points.length&&Math.hypot(point[0]-ui.points.at(-1)[0],point[1]-ui.points.at(-1)[1])<.5)return;
    if(mode==='draw'&&ui.draft.shape==='polygon'&&ui.points.length>=3&&Math.hypot(point[0]-ui.points[0][0],point[1]-ui.points[0][1])<3){drawingSaved();return;}
    ui.points.push(point);
    if(mode==='draw'&&((ui.draft.shape==='circle'&&ui.points.length===2)||(ui.draft.shape==='square'&&ui.points.length===3))){drawingSaved();return;}
    render(true);
  }
  function add() {
    if(ui.tool==='draw')ui.draft={shape:'circle',color:'#148DEA',opacity:.28,width:3,line:'solid',name:'',remarks:''};
    show('add');
  }
  function importExample(kind) {
    if(kind==='waypoint') ['Punto 1','Punto 2','Punto 3'].forEach((name,i)=>{const x=25+i*22,y=45+i*8;world.waypoints.push({id:uid('wp'),name:t(name),x,y,...mapCoordinate([x,y]),iconId:catalog.quick[0].id,listId:'',description:'',visible:true});});
    if(kind==='routes')world.routes.push({id:uid('route'),name:t('Recorrido Alpha'),points:exampleTrack.map(p=>[...p]),color:'#35C46A',width:4,visible:true});
    if(kind==='maps')world.maps.push({id:uid('map'),name:'Sierra-demo.rmap',type:'RMAP',visible:true});
    ui.view='list';ui.panel=true;notify('Archivo importado');render(true);
  }
  function tileEstimate(){return {basic:'48 · 2,1 MB',normal:'192 · 8,4 MB',high:'768 · 33,6 MB'}[ui.draft.detail]||'192 · 8,4 MB';}
  let recordTimer=null,downloadTimer=null;
  function tickRecord(){if(document.hidden)return;ui.elapsed++;renderMap();const el=screen.querySelector('#demo-elapsed'),dist=screen.querySelector('#demo-distance');if(el)el.textContent=`${ui.elapsed} s`;if(dist)dist.textContent=`${distance(recordedPoints())} m`;}
  function tickDownload(){
    const job=ui.downloadJob;if(!job)return;
    job.progress=Math.min(100,job.progress+10);ui.download=job.progress;
    const bar=screen.querySelector('progress'),text=screen.querySelector('#demo-download-progress');if(bar)bar.value=job.progress;if(text)text.textContent=`${job.progress}%`;
    if(job.progress===100){clearInterval(downloadTimer);downloadTimer=null;world.maps.push({id:uid('offline'),name:job.name,type:t('Disponible sin conexión'),visible:true});ui.downloadJob=null;if(ui.tool==='maps'&&ui.view==='download')ui.view='list';notify('Mapa guardado');render();}
  }
  function act(action) {
    ui.toast='';
    if(action.startsWith('extra-')){window.CentinelaExtraTools?.action(ui.tool,action,extraContext());return;}
    if(action.includes(':')) {
      const [kind,collection,id]=action.split(':');
      if(kind==='import-example'){importExample(collection);return;}
      if(kind==='online-source'){world.base=['topo','standard','ortho'][Number(collection)];world.maps.push({id:uid('map'),name:t(['Topográfico','Mapa','Ortofoto'][Number(collection)]),type:t('Mapa de ejemplo'),source:world.base,visible:true});show('list');return;}
      if(kind==='share-send') {if(collection==='3')downloadShared();else notify('Envío simulado completado');ui.view='list';render(true);return;}
      const item=world[collection]?.find(item=>item.id===id);if(!item)return;
      if(kind==='delete'){world[collection]=world[collection].filter(item=>item.id!==id);ui.actionsId=null;render(true);return;}
      if(kind==='share'){ui.shared={...item,collection};show('share');return;}
      if(kind==='edit'){
        if(collection==='waypoints'){ui.tool='waypoint';newWaypoint(true,[item.x,item.y]);ui.draft={...ui.draft,...item,mapX:item.x,mapY:item.y,fromMap:true};show('waypoint-form');}
        if(collection==='routes'){ui.tool=item.recorded?'record':'routes';ui.draft={...item,points:item.points.map(p=>[...p])};show('route-form');}
        return;
      }
    }
    switch(action){
      case 'reset':reset();return;
      case 'add':add();return;
      case 'list':ui.hint='';ui.actionsId=null;show('list');return;
      case 'map':ui.panel=false;ui.menu=false;ui.settings=false;render(true);return;
      case 'tools':ui.menu=true;ui.panel=false;ui.settings=false;render(true);return;
      case 'settings':ui.menu=false;ui.panel=true;ui.settings=true;render(true);return;
      case 'reopen':ui.panel=true;ui.settings=false;render(true);return;
      case 'place-waypoint':ui.mapMode='waypoint';ui.points=[];ui.panel=false;render(true);return;
      case 'coordinates':newWaypoint();return;
      case 'waypoint-file':case 'route-file':case 'map-file':show('file');return;
      case 'icons':ui.picker=!ui.picker;render(true);return;
      case 'more-icons':ui.iconLimit+=48;screen.querySelector('#demo-icon-results').innerHTML=iconResults();return;
      case 'map-point':placePoint([[30,46],[70,46],[65,68],[28,67],[48,56]][(ui.mapMode?.startsWith('extra-') ? extraContext().state.points.length : ui.points.length)%5]);return;
      case 'undo':ui.points.pop();render(true);return;
      case 'cancel-map':if(ui.mapMode?.startsWith('extra-')){window.CentinelaExtraTools.action(ui.tool,'extra-cancel-map',extraContext());return;}ui.mapMode=null;ui.points=[];ui.panel=true;ui.view='list';ui.hint='';render(true);return;
      case 'start-route':ui.points=[];ui.mapMode='route';ui.panel=false;render(true);return;
      case 'finish-geometry':
        if(ui.mapMode==='draw'&&ui.points.length>=3){drawingSaved();return;}
        if(ui.mapMode==='route'&&ui.points.length>=2){ui.draft={name:t('Nueva ruta'),points:ui.points.map(p=>[...p]),color:'#35C46A',width:4,visible:true};ui.mapMode=null;ui.points=[];show('route-form');}return;
      case 'start-record':
        if(!ui.recording){ui.recording=true;ui.elapsed=1;recordTimer=setInterval(tickRecord,1000);}ui.panel=false;render(true);return;
      case 'stop-record':
        clearInterval(recordTimer);recordTimer=null;world.routes.push({id:uid('track'),name:t('Recorrido Alpha'),points:recordedPoints(),color:'#FF4D4F',width:4,recorded:true,visible:true});ui.recording=false;ui.tool='record';ui.view='list';ui.panel=true;ui.menu=false;notify('Track guardado');render(true);return;
      case 'map-online':show('online');return;
      case 'map-offline':show('offline');return;
      case 'offline-form':if(ui.downloadJob){show('download');return;}ui.draft={name:t('Sierra offline'),source:'topo',detail:'normal'};show('offline-form');return;
      case 'cancel-download':clearInterval(downloadTimer);downloadTimer=null;ui.downloadJob=null;ui.download=0;show('offline');return;
      case 'new-mission':ui.draft={name:'',description:''};show('mission-create');return;
      case 'mission-elements':show('mission-elements');return;
    }
  }
  function downloadShared(){
    const item=ui.shared;if(!item)return;
    let body,filename;
    if(item.collection==='waypoints'){body=`<?xml version="1.0"?><gpx version="1.1" creator="Centinela demo" xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="${item.lat}" lon="${item.lon}"><name>${esc(item.name)}</name></wpt></gpx>`;filename='waypoint-demo.gpx';}
    else if(item.collection==='routes'){body=`<?xml version="1.0"?><gpx version="1.1" creator="Centinela demo" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(item.name)}</name><trkseg>${item.points.map(p=>{const c=mapCoordinate(p);return `<trkpt lat="${c.lat}" lon="${c.lon}"/>`;}).join('')}</trkseg></trk></gpx>`;filename='ruta-demo.gpx';}
    else {body=JSON.stringify(item,null,2);filename='elemento-demo.json';}
    const url=URL.createObjectURL(new Blob([body],{type:'application/octet-stream'})),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Archivo preparado');
  }
  async function importLocal(file,kind){
    const error=message=>{const node=screen.querySelector('#demo-form-error');if(node)node.textContent=t(message);};
    if(!file)return;if(file.size>2*1024*1024){error('El archivo es demasiado grande para esta demo (máximo 2 MB).');return;}
    const content=await file.text();if(ui.view!=='file')return;
    let points=[];
    try{
      if(/\.wpt$/i.test(file.name)){
        points=content.split(/\r?\n/).slice(4).filter(Boolean).map(line=>{const cols=line.split(',');if(cols.length<4)throw Error();return {name:cols[1],lat:cols[2]?.trim(),lon:cols[3]?.trim()};});
      }else{
        const xml=new DOMParser().parseFromString(content,'application/xml');if(xml.querySelector('parsererror'))throw Error();
        if(kind==='waypoint')points=Array.from(xml.querySelectorAll('wpt')).map(p=>({name:p.querySelector('name')?.textContent||t('Waypoint'),lat:p.getAttribute('lat'),lon:p.getAttribute('lon')}));
        else {const track=xml.querySelectorAll('trkpt,rtept');if(track.length)points=Array.from(track).map(p=>({lat:p.getAttribute('lat'),lon:p.getAttribute('lon')}));else points=(xml.querySelector('LineString coordinates')?.textContent||'').trim().split(/\s+/).filter(Boolean).map(p=>{const [lon,lat]=p.split(',');return {lat,lon};});}
      }
      if(!points.length||points.length>2000||(kind==='routes'&&points.length<2))throw Error();
      points.forEach(p=>Object.assign(p,coordinates.parse('dd',p)));
      if(kind==='waypoint')points.forEach(p=>{const [x,y]=mapPoint(p);world.waypoints.push({...p,x,y,id:uid('wp'),iconId:catalog.quick[0].id,listId:'',visible:true});});
      else world.routes.push({id:uid('route'),name:file.name.replace(/\.[^.]+$/,''),points:points.map(mapPoint),color:'#35C46A',width:4,visible:true});
      ui.view='list';notify('Archivo importado');render(true);
    }catch{error('No se encontraron puntos válidos en el archivo.');}
  }
  screen.addEventListener('click',event=>{
    const target=event.target;
    const action=target.closest('[data-action]');if(action){act(action.dataset.action);return;}
    const tool=target.closest('[data-open-tool]');if(tool){openTool(tool.dataset.openTool);return;}
    const choice=target.closest('[data-icon-id]');if(choice){ui.draft.iconId=choice.dataset.iconId;const selected=iconIndex.get(ui.draft.iconId);const preview=screen.querySelector('[data-action="icons"]');if(preview&&selected){preview.querySelector('img').src=selected.src;preview.querySelector('img').alt=t(selected.name);preview.querySelector('small').textContent=t(selected.name);}screen.querySelectorAll('[data-icon-id]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.iconId===ui.draft.iconId)));return;}
    const shape=target.closest('[data-shape]');if(shape){ui.draft.shape=shape.dataset.shape;render(true);return;}
    const color=target.closest('[data-color]');if(color){ui.draft.color=color.dataset.color;render(true);return;}
    const more=target.closest('[data-more]');if(more){ui.actionsId=ui.actionsId===more.dataset.more?null:more.dataset.more;render();return;}
    const toggle=target.closest('[data-toggle]');if(toggle){const item=world[toggle.dataset.collection]?.find(i=>i.id===toggle.dataset.toggle);if(item)item.visible=!item.visible;render();return;}
    const layerToggle=target.closest('[data-layer-toggle]');if(layerToggle){const key=layerToggle.dataset.layerToggle;world.layers[key]=!world.layers[key];render();return;}
    const layerOpen=target.closest('[data-layer-open]');if(layerOpen){ui.layerGroup=ui.layerGroup===layerOpen.dataset.layerOpen?null:layerOpen.dataset.layerOpen;render();return;}
    const focused=target.closest('[data-focus]');if(focused){const item=world[focused.dataset.collection].find(i=>i.id===focused.dataset.focus);if(item)item.visible=true;ui.panel=false;notify(item.name);render(true);return;}
    const marker=target.closest('[data-marker]');if(marker){const item=world.waypoints.find(i=>i.id===marker.dataset.marker);if(ui.mapMode)placePoint([item.x,item.y]);else act(`edit:waypoints:${item.id}`);return;}
    const mission=target.closest('[data-mission]');if(mission){ui.mission=world.missions.find(m=>m.id===mission.dataset.mission);show('mission-map');return;}
    if(ui.mapMode&&!ui.menu&&!ui.settings&&!target.closest('.demo-panel,.demo-bottom-bar,.demo-map-controls,.demo-tools-screen,button')){const r=screen.getBoundingClientRect();placePoint([Math.max(5,Math.min(95,(event.clientX-r.left)/r.width*100)),Math.max(10,Math.min(85,(event.clientY-r.top)/r.height*100))]);}
  });
  screen.addEventListener('input',event=>{
    const input=event.target,key=input.name;if(!key)return;
    if(key.startsWith('extra-')){world.extra[ui.tool][key.slice(6)]=input.type==='checkbox'?input.checked:input.value;return;}
    if(key==='iconQuery'){ui.iconQuery=input.value;ui.iconLimit=48;screen.querySelector('#demo-icon-results').innerHTML=iconResults();return;}
    if(key==='listName'){ui.listName=input.value;return;}
    if(key==='coordinateFormat'||input.type==='file')return;
    ui.draft[key]=input.type==='checkbox'?input.checked:input.value;
    if(key==='opacity'){const output=screen.querySelector('#demo-opacity');if(output)output.textContent=`${Math.round(Number(input.value)*100)}%`;}
  });
  screen.addEventListener('change',event=>{
    const input=event.target;
    if(input.name==='coordinateFormat'){world.format=input.value;renderGuide();}
    if(input.name==='iconSet'){ui.iconSet=input.value;ui.iconLimit=48;screen.querySelector('#demo-icon-results').innerHTML=iconResults();}
    if(input.name==='detail'){const node=screen.querySelector('#demo-tile-estimate');if(node)node.textContent=tileEstimate();}
    if(input.name==='attachment'){ui.draft.attachment=input.files[0]?.name||'';}
    if(input.name==='import-file')importLocal(input.files[0],input.dataset.importKind);
    if(input.name.startsWith('extra-')){const ctx=extraContext();ctx.state[input.name.slice(6)]=input.type==='checkbox'?input.checked:input.value;renderMap();}
  });
  screen.addEventListener('submit',event=>{
    event.preventDefault();const form=event.target;if(!form.reportValidity())return;
    const values={};new FormData(form).forEach((value,key)=>{if(typeof value==='string')values[key]=value;});
    if(form.dataset.form.startsWith('extra-')){const clean=Object.fromEntries(Object.entries(values).map(([k,v])=>[k.replace(/^extra-/,''),v]));window.CentinelaExtraTools?.submit(ui.tool,form.dataset.form,clean,extraContext());return;}
    for(const [key,value] of Object.entries(values))if(!key.startsWith('object-'))ui.draft[key]=value;
    const name=form.querySelector('[name="name"],[name="listName"]');if(name?.required&&!name.value.trim()){name.value='';name.reportValidity();return;}
    switch(form.dataset.form){
      case 'create-list':world.lists.push({id:uid('list'),name:values.listName.trim()});ui.listName=t('Nueva lista');render(true);break;
      case 'waypoint':{
        let coord;try{coord=ui.draft.fromMap?{lat:Number(ui.draft.lat),lon:Number(ui.draft.lon)}:coordinates.parse(world.format,ui.draft);}catch(error){screen.querySelector('#demo-form-error').textContent=t(error.message);return;}
        const point=ui.draft.fromMap?[ui.draft.mapX,ui.draft.mapY]:mapPoint(coord),item={...ui.draft,...coord,x:point[0],y:point[1],name:ui.draft.name.trim(),id:ui.draft.id||uid('wp'),visible:true};const old=world.waypoints.findIndex(p=>p.id===item.id);if(old>=0)world.waypoints[old]=item;else world.waypoints.push(item);ui.view='list';notify('Waypoint guardado');render(true);break;}
      case 'draw':ui.points=[];ui.mapMode='draw';ui.panel=false;render(true);break;
      case 'route':{const item={...ui.draft,id:ui.draft.id||uid('route'),name:ui.draft.name.trim(),visible:true};const old=world.routes.findIndex(r=>r.id===item.id);if(old>=0)world.routes[old]=item;else world.routes.push(item);ui.view='list';notify('Ruta guardada');render(true);break;}
      case 'offline':if(!ui.downloadJob){ui.download=0;ui.downloadJob={name:ui.draft.name,source:ui.draft.source,progress:0};downloadTimer=setInterval(tickDownload,250);}show('download');break;
      case 'mission':ui.mission={id:uid('mission'),name:ui.draft.name,description:ui.draft.description,objects:[]};world.missions.push(ui.mission);show('mission-map');break;
      case 'mission-elements':ui.mission.objects=Object.keys(values).filter(k=>k.startsWith('object-')).map(k=>k.slice(7));show('mission-map');break;
      case 'medevac':notify('Solicitud simulada. No se ha enviado ninguna petición real.');ui.panel=false;render(true);break;
    }
  });
  screen.addEventListener('dragstart',event=>{const row=event.target.closest('[data-record]');if(row)event.dataTransfer.setData('text/plain',row.dataset.record);});
  screen.addEventListener('dragover',event=>{if(event.target.closest('[data-list-id]'))event.preventDefault();});
  screen.addEventListener('drop',event=>{const folder=event.target.closest('[data-list-id]');if(!folder)return;event.preventDefault();const item=world.waypoints.find(p=>p.id===event.dataTransfer.getData('text/plain'));if(item){item.listId=folder.dataset.listId;render();}});
  let swipe;
  screen.addEventListener('pointerdown',event=>{const row=event.target.closest('[data-record]');swipe=row?{id:row.dataset.record,x:event.clientX,y:event.clientY}:null;});
  screen.addEventListener('pointerup',event=>{if(swipe&&swipe.x-event.clientX>45&&Math.abs(swipe.y-event.clientY)<30){ui.actionsId=swipe.id;render();}swipe=null;});
  screen.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();if(ui.mapMode)act('cancel-map');else act('map');}});
  document.querySelectorAll('[data-demo]').forEach(card=>{
    const name=tools.find(tool=>tool[0]===card.dataset.demo)?.[3];const placeholder=card.querySelector('[data-icon]');if(placeholder)placeholder.outerHTML=icon(name);
    card.addEventListener('click',()=>{openTool(card.dataset.demo);if(matchMedia('(max-width:980px)').matches)screen.closest('.tutorial-player').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});});
  });
  function suspend(){clearInterval(recordTimer);clearInterval(downloadTimer);recordTimer=downloadTimer=null;}
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',event=>{if(event.persisted){if(ui.recording&&!recordTimer)recordTimer=setInterval(tickRecord,1000);if(ui.downloadJob&&!downloadTimer)downloadTimer=setInterval(tickDownload,250);}});
  reset();
})();
