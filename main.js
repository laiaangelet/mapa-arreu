
import { Map, Popup, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { union } from '@turf/union';
import { intersect } from '@turf/intersect';

setWorkerUrl(workerUrl);

const map = new Map({
  container: 'map',
  style: {
    version: 8,
    sources: {},
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: {
          'background-color': 'rgba(0,0,0,0)'
        }
      }
    ]
  },
  center: [0, 20],
  zoom: 1.2,
  renderWorldCopies: false,
  minZoom: 0.8,
  maxZoom: 18,
  attributionControl: false
  
});

map.on('load', async () => {
  try {
    const response = await fetch('/land.geojson');

    if (!response.ok) {
      throw new Error('No s’ha pogut carregar land.geojson');
    }

    const land = await response.json();
    console.log(
  'Característiques de land:',
  land.features.map((feature, i) => ({
    index: i,
    tipus: feature.geometry.type,
    nom: feature.properties?.name
  }))
);
 
// Carregar Éirex
    const gaeilgeResponse = await fetch('/gaeilge.geojson');

if (!gaeilgeResponse.ok) {
  throw new Error('No s’ha pogut carregar gaeilge.geojson');
}

const gaeilge = await gaeilgeResponse.json();


const gaeilgeMainland = gaeilge.features.filter(feature =>
  feature.id === 'relation/62273' ||
  feature.id === 'relation/156393'
);


const gaeilgeUnion = union({
  type: 'FeatureCollection',
  features: gaeilgeMainland
});

const gaeilgeRetallats = land.features
  .map(feature =>
    intersect({
      type: 'FeatureCollection',
      features: [gaeilgeUnion, feature]
    })
  )
  .filter(feature => feature !== null);

const gaeilgeFinal = union({
  type: 'FeatureCollection',
  features: gaeilgeRetallats
});


    map.addSource('land', {
      type: 'geojson',
      data: land
    });

    map.addLayer({
      id: 'land-fill',
      type: 'fill',
      source: 'land',
      paint: {
        'fill-color': '#F6B26B',
        'fill-opacity': 1
      }
    });

    map.addLayer({
      id: 'land-outline',
      type: 'line',
      source: 'land',
      paint: {
        'line-color': '#E97400',
        'line-width': 0.8
      }
    });

    if (!gaeilgeUnion) {
  throw new Error('No s’ha pogut crear el polígon d’Irlanda');
}

map.addSource('gaeilge', {
  type: 'geojson',
  data: gaeilgeFinal
});

map.addLayer({
  id: 'gaeilge-fill',
  type: 'fill',
  source: 'gaeilge',
  paint: {
    'fill-color': '#D95D39',
    'fill-opacity': 1
  }
});

map.addLayer({
  id: 'gaeilge-outline',
  type: 'line',
  source: 'gaeilge',
  paint: {
    'line-color': '#A83D25',
    'line-width': 1
  }
});

// Etiqueta i canvi de color en passar-hi el ratolí
const gaeilgePopup = new Popup({
  closeButton: false,
  closeOnClick: false,
  offset: 12
});

map.on('mouseenter', 'gaeilge-fill', (e) => {
  map.getCanvas().style.cursor = 'pointer';

  map.setPaintProperty(
    'gaeilge-fill',
    'fill-color',
    '#F28C68'
  );

  gaeilgePopup
    .setLngLat(e.lngLat)
    .setHTML(
      '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Gaeilge</div>'
    )
    .addTo(map);
});

map.on('mousemove', 'gaeilge-fill', (e) => {
  gaeilgePopup.setLngLat(e.lngLat);
});

map.on('mouseleave', 'gaeilge-fill', () => {
  map.getCanvas().style.cursor = '';

  map.setPaintProperty(
    'gaeilge-fill',
    'fill-color',
    '#D95D39'
  );

  gaeilgePopup.remove();
});

// Carregar l'Illa de Man
const gaelgResponse = await fetch('/gaelg.geojson');

if (!gaelgResponse.ok) {
  throw new Error('No s’ha pogut carregar gaelg.geojson');
}

const gaelg = await gaelgResponse.json();

const gaelgPolygon = gaelg.features.find(
  feature =>
    feature.id === 'relation/62269' &&
    feature.geometry &&
    (
      feature.geometry.type === 'Polygon' ||
      feature.geometry.type === 'MultiPolygon'
    )
);

if (!gaelgPolygon) {
  throw new Error('No s’ha trobat el polígon de l’illa de Man');
}

// Retallar el polígon amb les geometries de terra
const gaelgRetallats = land.features
  .map(feature =>
    intersect({
      type: 'FeatureCollection',
      features: [gaelgPolygon, feature]
    })
  )
  .filter(feature => feature !== null);

if (gaelgRetallats.length === 0) {
  throw new Error('No s’ha pogut retallar el polígon de l’illa de Man');
}

// Unir els resultats només si hi ha més d'una geometria
const gaelgFinal = gaelgRetallats.length === 1
  ? gaelgRetallats[0]
  : union({
      type: 'FeatureCollection',
      features: gaelgRetallats
    });

// Afegir l'illa de Man
map.addSource('gaelg', {
  type: 'geojson',
  data: gaelgFinal
});

map.addLayer({
  id: 'gaelg-fill',
  type: 'fill',
  source: 'gaelg',
  paint: {
    'fill-color': '#D95D39',
    'fill-opacity': 1
  }
});

map.addLayer({
  id: 'gaelg-outline',
  type: 'line',
  source: 'gaelg',
  paint: {
    'line-color': '#A83D25',
    'line-width': 1
  }
});

// Etiqueta i canvi de color en passar-hi el ratolí
const gaelgPopup = new Popup({
  closeButton: false,
  closeOnClick: false,
  offset: 12
});

map.on('mouseenter', 'gaelg-fill', (e) => {
  map.getCanvas().style.cursor = 'pointer';

  map.setPaintProperty(
    'gaelg-fill',
    'fill-color',
    '#F28C68'
  );

  gaelgPopup
    .setLngLat(e.lngLat)
    .setHTML(
      '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Gaelg</div>'
    )
    .addTo(map);
});

map.on('mousemove', 'gaelg-fill', (e) => {
  gaelgPopup.setLngLat(e.lngLat);
});

map.on('mouseleave', 'gaelg-fill', () => {
  map.getCanvas().style.cursor = '';

  map.setPaintProperty(
    'gaelg-fill',
    'fill-color',
    '#D95D39'
  );

  gaelgPopup.remove();
});

// Carregar Escòcia
const albaResponse = await fetch('/alba.geojson');

if (!albaResponse.ok) {
  throw new Error('No s’ha pogut carregar alba.geojson');
}

const alba = await albaResponse.json();

console.log(
  'Geometries d’Alba:',
  alba.features.map(feature => ({
    id: feature.id,
    tipus: feature.geometry?.type
  }))
);

const albaPolygon = alba.features.find(
  feature =>
    feature.id === 'relation/58446' &&
    feature.geometry &&
    (
      feature.geometry.type === 'Polygon' ||
      feature.geometry.type === 'MultiPolygon'
    )
);

if (!albaPolygon) {
  throw new Error('No s’ha trobat el polígon d’Escòcia');
}

// Retallar el polígon amb les geometries de terra
const albaRetallats = land.features
  .map(feature =>
    intersect({
      type: 'FeatureCollection',
      features: [albaPolygon, feature]
    })
  )
  .filter(feature => feature !== null);

if (albaRetallats.length === 0) {
  throw new Error('No s’ha pogut retallar el polígon d’Escòcia');
}

// Unir els resultats
const albaFinal = albaRetallats.length === 1
  ? albaRetallats[0]
  : union({
      type: 'FeatureCollection',
      features: albaRetallats
    });

console.log('Resultat del retall d’Escòcia:', albaFinal?.geometry?.type);

// Afegir Escòcia
map.addSource('alba', {
  type: 'geojson',
  data: albaFinal
});

map.addLayer({
  id: 'alba-fill',
  type: 'fill',
  source: 'alba',
  paint: {
    'fill-color': '#D95D39',
    'fill-opacity': 1
  }
});

map.addLayer({
  id: 'alba-outline',
  type: 'line',
  source: 'alba',
  paint: {
    'line-color': '#A83D25',
    'line-width': 1
  }
});

// Menú interactiu d'Escòcia
const albaPopup = new Popup({
  closeButton: false,
  closeOnClick: false,
  offset: 12
});

let albaPopupHovered = false;
let albaCloseTimeout;
let albaPopupEventsAdded = false;

function resetAlbaHover() {
  map.getCanvas().style.cursor = '';
  map.setPaintProperty('alba-fill', 'fill-color', '#D95D39');
}

function scheduleAlbaClose() {
  clearTimeout(albaCloseTimeout);

  albaCloseTimeout = setTimeout(() => {
    if (!albaPopupHovered) {
      albaPopup.remove();
      resetAlbaHover();
    }
  }, 800);
}

map.on('mouseenter', 'alba-fill', (e) => {
  clearTimeout(albaCloseTimeout);

  map.getCanvas().style.cursor = 'pointer';

  map.setPaintProperty(
    'alba-fill',
    'fill-color',
    '#F28C68'
  );

  albaPopup
    .setLngLat(e.lngLat)
    .setHTML(`
      <div style="font-family:sans-serif; display:flex; flex-direction:row; gap:8px; min-width:210px;">

        <button type="button" class="alba-language-option"
          data-language="gaidhlig"
          style="box-sizing:border-box; flex:1; border:1px solid #D8A08E; background:#FFF8F5; color:#8F321F; padding:12px 10px; text-align:center; font-size:14px; font-weight:600; cursor:pointer; border-radius:7px;">
          Gàidhlig
        </button>

        <button type="button" class="alba-language-option"
          data-language="scots"
          style="box-sizing:border-box; flex:1; border:1px solid #D8A08E; background:#FFF8F5; color:#8F321F; padding:12px 10px; text-align:center; font-size:14px; font-weight:600; cursor:pointer; border-radius:7px;">
          Scots
        </button>

      </div>
    `)
    .addTo(map);

  const popupElement = albaPopup.getElement();

  if (!albaPopupEventsAdded) {
    popupElement.addEventListener('mouseenter', () => {
      albaPopupHovered = true;
      clearTimeout(albaCloseTimeout);
    });

    popupElement.addEventListener('mouseleave', () => {
      albaPopupHovered = false;
      scheduleAlbaClose();
    });

    albaPopupEventsAdded = true;
  }

  popupElement.querySelectorAll('.alba-language-option').forEach(option => {
    option.addEventListener('click', (event) => {
      event.stopPropagation();
      console.log('Llengua seleccionada:', option.dataset.language);
    });
  });
});

map.on('mousemove', 'alba-fill', (e) => {
  if (!albaPopupHovered) {
    albaPopup.setLngLat(e.lngLat);
  }
});

map.on('mouseleave', 'alba-fill', () => {
  scheduleAlbaClose();
});

    // Carregar les dades dels Països Catalans
    const catalaResponse = await fetch('/catala.geojson');

    if (!catalaResponse.ok) {
      throw new Error('No s’ha pogut carregar catala.geojson');
    }

    const catalaGeoJSON = await catalaResponse.json();

    // Conservar només els polígons, no els punts auxiliars
    catalaGeoJSON.features = catalaGeoJSON.features.filter(
      feature =>
        feature.geometry &&
        (
          feature.geometry.type === 'Polygon' ||
          feature.geometry.type === 'MultiPolygon'
        )
    );

    map.addSource('catala', {
      type: 'geojson',
      data: catalaGeoJSON
    });

    map.addLayer({
      id: 'catala-fill',
      type: 'fill',
      source: 'catala',
      paint: {
        'fill-color': '#D95D39',
        'fill-opacity': 1
      }
    });


    // Etiqueta i canvi de color quan el ratolí passa per sobre
    const catalaPopup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12
    });

    map.on('mouseenter', 'catala-fill', (e) => {
      map.getCanvas().style.cursor = 'pointer';

      map.setPaintProperty(
        'catala-fill',
        'fill-color',
        '#F28C68'
      );

      catalaPopup
        .setLngLat(e.lngLat)
        .setHTML(
          '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Català</div>'
        )
        .addTo(map);
    });

    map.on('mousemove', 'catala-fill', (e) => {
      catalaPopup.setLngLat(e.lngLat);
    });

    map.on('mouseleave', 'catala-fill', () => {
      map.getCanvas().style.cursor = '';

      map.setPaintProperty(
        'catala-fill',
        'fill-color',
        '#D95D39'
      );

      catalaPopup.remove();
    });


    map.addLayer({
      id: 'catala-outline',
      type: 'line',
      source: 'catala',
      paint: {
        'line-color': '#A83D25',
        'line-width': 1
      }
    });

// Carregar les províncies de Galiza
    const galegoResponse = await fetch('/galego.geojson');

    if (!galegoResponse.ok) {
      throw new Error('No s’ha pogut carregar galego.geojson');
    }

    const galegoGeoJSON = await galegoResponse.json();

    // Seleccionar només les quatre províncies gallegues
    const galegoFeatures = galegoGeoJSON.features.filter(
      feature =>
        feature.properties &&
        ['A Coruña', 'Lugo', 'Ourense', 'Pontevedra'].includes(
          feature.properties.Provincia
        ) &&
        feature.geometry &&
        (
          feature.geometry.type === 'Polygon' ||
          feature.geometry.type === 'MultiPolygon'
        )
    );

    if (galegoFeatures.length !== 4) {
      throw new Error(
        `S’esperaven 4 províncies gallegues, però se n’han trobat ${galegoFeatures.length}`
      );
    }

    // Unir les quatre províncies en un únic polígon
    const galegoUnida = union({
      type: 'FeatureCollection',
      features: galegoFeatures
    });

    if (!galegoUnida) {
      throw new Error('No s’ha pogut crear el polígon de Galiza');
    }

    // Afegir Galiza al mapa
    map.addSource('galego', {
      type: 'geojson',
      data: galegoUnida
    });

    map.addLayer({
      id: 'galego-fill',
      type: 'fill',
      source: 'galego',
      paint: {
        'fill-color': '#D95D39',
        'fill-opacity': 1
      }
    });

    map.addLayer({
      id: 'galego-outline',
      type: 'line',
      source: 'galego',
      paint: {
        'line-color': '#A83D25',
        'line-width': 1
      }
    });

    // Etiqueta i canvi de color en passar-hi el ratolí
    const galegoPopup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12
    });

    map.on('mouseenter', 'galego-fill', (e) => {
      map.getCanvas().style.cursor = 'pointer';

      map.setPaintProperty(
        'galego-fill',
        'fill-color',
        '#F28C68'
      );

      galegoPopup
        .setLngLat(e.lngLat)
        .setHTML(
          '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Galego</div>'
        )
        .addTo(map);
    });

    map.on('mousemove', 'galego-fill', (e) => {
      galegoPopup.setLngLat(e.lngLat);
    });

    map.on('mouseleave', 'galego-fill', () => {
      map.getCanvas().style.cursor = '';

      map.setPaintProperty(
        'galego-fill',
        'fill-color',
        '#D95D39'
      );

      galegoPopup.remove();
    });

    // Carregar el polígon d'Euskal Herria
    const euskaraResponse = await fetch('/euskara.geojson');

    if (!euskaraResponse.ok) {
      throw new Error('No s’ha pogut carregar euskara.geojson');
    }

    const euskaraGeoJSON = await euskaraResponse.json();

    map.addSource('euskara', {
      type: 'geojson',
      data: euskaraGeoJSON
    });

    map.addLayer({
      id: 'euskara-fill',
      type: 'fill',
      source: 'euskara',
      paint: {
        'fill-color': '#D95D39',
        'fill-opacity': 1
      }
    });

    map.addLayer({
      id: 'euskara-outline',
      type: 'line',
      source: 'euskara',
      paint: {
        'line-color': '#A83D25',
        'line-width': 1
      }
    });

    // Etiqueta i canvi de color en passar-hi el ratolí
    const euskaraPopup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12
    });

    map.on('mouseenter', 'euskara-fill', (e) => {
      map.getCanvas().style.cursor = 'pointer';

      map.setPaintProperty(
        'euskara-fill',
        'fill-color',
        '#F28C68'
      );

      euskaraPopup
        .setLngLat(e.lngLat)
        .setHTML(
          '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Euskara</div>'
        )
        .addTo(map);
    });

    map.on('mousemove', 'euskara-fill', (e) => {
      euskaraPopup.setLngLat(e.lngLat);
    });

    map.on('mouseleave', 'euskara-fill', () => {
      map.getCanvas().style.cursor = '';

      map.setPaintProperty(
        'euskara-fill',
        'fill-color',
        '#D95D39'
      );

      euskaraPopup.remove();
    });

    // Carregar Occitània
    const occitanResponse = await fetch('/occitan.geojson');

    if (!occitanResponse.ok) {
      throw new Error('No s’ha pogut carregar occitan.geojson');
    }

    const occitanGeoJSON = await occitanResponse.json();

    map.addSource('occitan', {
      type: 'geojson',
      data: occitanGeoJSON
    });

    map.addLayer({
      id: 'occitan-fill',
      type: 'fill',
      source: 'occitan',
      paint: {
        'fill-color': '#D95D39',
        'fill-opacity': 1
      }
    });

    map.addLayer({
      id: 'occitan-outline',
      type: 'line',
      source: 'occitan',
      paint: {
        'line-color': '#A83D25',
        'line-width': 1
      }
    });

// Etiqueta i canvi de color en passar per Occitània
const occitanPopup = new Popup({
  closeButton: false,
  closeOnClick: false,
  offset: 12
});

map.on('mouseenter', 'occitan-fill', (e) => {
  map.getCanvas().style.cursor = 'pointer';

  map.setPaintProperty(
    'occitan-fill',
    'fill-color',
    '#F28C68'
  );

  occitanPopup
    .setLngLat(e.lngLat)
    .setHTML(
      '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Occitan</div>'
    )
    .addTo(map);
});

map.on('mousemove', 'occitan-fill', (e) => {
  occitanPopup.setLngLat(e.lngLat);
});

map.on('mouseleave', 'occitan-fill', () => {
  map.getCanvas().style.cursor = '';

  map.setPaintProperty(
    'occitan-fill',
    'fill-color',
    '#D95D39'
  );

  occitanPopup.remove();
});


    // Carregar l'àrea de parla bretona
    const brezhonegResponse = await fetch('/brezhoneg.geojson');

    if (!brezhonegResponse.ok) {
      throw new Error('No s’ha pogut carregar brezhoneg.geojson');
    }

    const brezhonegGeoJSON = await brezhonegResponse.json();

    map.addSource('brezhoneg', {
      type: 'geojson',
      data: brezhonegGeoJSON
    });

    map.addLayer({
      id: 'brezhoneg-fill',
      type: 'fill',
      source: 'brezhoneg',
      paint: {
        'fill-color': '#D95D39',
        'fill-opacity': 1
      }
    });

    map.addLayer({
      id: 'brezhoneg-outline',
      type: 'line',
      source: 'brezhoneg',
      paint: {
        'line-color': '#A83D25',
        'line-width': 1
      }
    });

    // Etiqueta i canvi de color en passar-hi el ratolí
    const brezhonegPopup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12
    });

    map.on('mouseenter', 'brezhoneg-fill', (e) => {
      map.getCanvas().style.cursor = 'pointer';

      map.setPaintProperty(
        'brezhoneg-fill',
        'fill-color',
        '#F28C68'
      );

      brezhonegPopup
        .setLngLat(e.lngLat)
        .setHTML(
          '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Brezhoneg</div>'
        )
        .addTo(map);
    });

    map.on('mousemove', 'brezhoneg-fill', (e) => {
      brezhonegPopup.setLngLat(e.lngLat);
    });

    map.on('mouseleave', 'brezhoneg-fill', () => {
      map.getCanvas().style.cursor = '';

      map.setPaintProperty(
        'brezhoneg-fill',
        'fill-color',
        '#D95D39'
      );

      brezhonegPopup.remove();
    });

    // Mostrar els llacs de Frísia
const llacsResponse = await fetch('/llacs-frysk.geojson');

if (!llacsResponse.ok) {
  throw new Error('No s’ha pogut carregar llacs-frysk.geojson');
}

const llacsGeoJSON = await llacsResponse.json();

map.addSource('llacs-frysk', {
  type: 'geojson',
  data: llacsGeoJSON
});

map.addLayer({
  id: 'llacs-frysk-fill',
  type: 'fill',
  source: 'llacs-frysk',
  paint: {
    'fill-color': '#FFFFFF',
    'fill-opacity': 1
  }
});

map.addLayer({
  id: 'llacs-frysk-outline',
  type: 'line',
  source: 'llacs-frysk',
  paint: {
    'line-color': '#F28C68',
    'line-width': 1.2
  }
});

    // Carregar Frísia
    const fryskResponse = await fetch('/frysk.geojson');

    if (!fryskResponse.ok) {
      throw new Error('No s’ha pogut carregar frysk.geojson');
    }

    const fryskGeoJSON = await fryskResponse.json();

    map.addSource('frysk', {
      type: 'geojson',
      data: fryskGeoJSON
    });

    map.addLayer({
      id: 'frysk-fill',
      type: 'fill',
      source: 'frysk',
      paint: {
        'fill-color': '#D95D39',
        'fill-opacity': 1
      }
    });

    map.addLayer({
      id: 'frysk-outline',
      type: 'line',
      source: 'frysk',
      paint: {
        'line-color': '#A83D25',
        'line-width': 1
      }
    });

    // Etiqueta i canvi de color en passar-hi el ratolí
    const fryskPopup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12
    });

    map.on('mouseenter', 'frysk-fill', (e) => {
      map.getCanvas().style.cursor = 'pointer';

      map.setPaintProperty(
        'frysk-fill',
        'fill-color',
        '#F28C68'
      );
      
      fryskPopup
        .setLngLat(e.lngLat)
        .setHTML(
          '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Frysk</div>'
        )
        .addTo(map);
    });

    map.on('mousemove', 'frysk-fill', (e) => {
      fryskPopup.setLngLat(e.lngLat);
    });

    map.on('mouseleave', 'frysk-fill', () => {
      map.getCanvas().style.cursor = '';

      map.setPaintProperty(
        'frysk-fill',
        'fill-color',
        '#D95D39'
      );

      fryskPopup.remove();
    });

    // Carregar les àrees administratives de Gal·les
    const cymraegResponse = await fetch('/cymraeg.geojson');

    if (!cymraegResponse.ok) {
      throw new Error('No s’ha pogut carregar cymraeg.geojson');
    }

    const cymraegGeoJSON = await cymraegResponse.json();

    // Conservar només les geometries poligonals
    const cymraegFeatures = cymraegGeoJSON.features.filter(
      feature =>
        feature.geometry &&
        (
          feature.geometry.type === 'Polygon' ||
          feature.geometry.type === 'MultiPolygon'
        )
    );

    // Unir les àrees administratives en un únic polígon
    const cymraegUnida = union({
      type: 'FeatureCollection',
      features: cymraegFeatures
    });

    if (!cymraegUnida) {
      throw new Error('No s’ha pogut crear el polígon de Gal·les');
    }

    // Afegir Cymraeg al mapa
    map.addSource('cymraeg', {
      type: 'geojson',
      data: cymraegUnida
    });

    map.addLayer({
      id: 'cymraeg-fill',
      type: 'fill',
      source: 'cymraeg',
      paint: {
        'fill-color': '#D95D39',
        'fill-opacity': 1
      }
    });

    map.addLayer({
      id: 'cymraeg-outline',
      type: 'line',
      source: 'cymraeg',
      paint: {
        'line-color': '#A83D25',
        'line-width': 1
      }
    });

    // Etiqueta i canvi de color en passar-hi el ratolí
    const cymraegPopup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12
    });

    map.on('mouseenter', 'cymraeg-fill', (e) => {
      map.getCanvas().style.cursor = 'pointer';

      map.setPaintProperty(
        'cymraeg-fill',
        'fill-color',
        '#F28C68'
      );

      cymraegPopup
        .setLngLat(e.lngLat)
        .setHTML(
          '<div style="font-family: sans-serif; font-size: 14px; font-weight: 600; color: #8F321F;">Cymraeg</div>'
        )
        .addTo(map);
    });

    map.on('mousemove', 'cymraeg-fill', (e) => {
      cymraegPopup.setLngLat(e.lngLat);
    });

    map.on('mouseleave', 'cymraeg-fill', () => {
      map.getCanvas().style.cursor = '';

      map.setPaintProperty(
        'cymraeg-fill',
        'fill-color',
        '#D95D39'
      );

      cymraegPopup.remove();
    });

  } catch (error) {
    console.error('Error carregant el mapa:', error);
  }
});