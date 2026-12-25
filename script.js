const $ = id => document.getElementById(id);
const phone = () => innerWidth <= 700;
const map = L.map('map', {zoomControl:false}).setView([30.3165, 78.0322], 13);
L.control.zoom({position:'topright'}).addTo(map);
L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {attribution:'© OpenStreetMap contributors © CARTO'}).addTo(map);
const layer = L.layerGroup().addTo(map);
const icon = L.divIcon({className:'', html:'<div class="pin"></div>', iconSize:[18,18], iconAnchor:[9,18], popupAnchor:[0,-18]});
let cafes = [], here = null, run = 0;
const on = new Set();
const say = t => $('status').textContent = t;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// keeps the centre visible beside the floating panel
const focus = (p, z) => { map.setView(p, z, {animate:false}); if (!phone()) map.panBy([-200, 0], {animate:false}); };

async function overpass(query){
  for (const url of ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
    try{
      const r = await fetch(url, {method:'POST', body:new URLSearchParams({data:query}), signal:AbortSignal.timeout(20000)});
      if (r.ok) return await r.json();
    }catch(e){}
  }
  throw new Error('busy');
}

async function search(lat, lon){
  const id = ++run;
  here = [lat, lon]; cafes = [];
  focus(here, 14); $('list').innerHTML = ''; layer.clearLayers();
  say('Finding cafes…');
  try{
    const data = await overpass(`[out:json][timeout:20];nwr["amenity"="cafe"](around:${$('radius').value},${lat},${lon});out center;`);
    if (id !== run) return;
    cafes = data.elements.map(e => {
      const p = [e.lat ?? e.center.lat, e.lon ?? e.center.lon], t = e.tags || {};
      return {p, name:t.name || 'Unnamed cafe', hours:t.opening_hours, street:t['addr:street'],
        wifi:['wlan','yes','wifi'].includes(t.internet_access), outdoor:t.outdoor_seating === 'yes', dist:map.distance(here, p)};
    }).sort((a,b) => a.dist - b.dist);
    render();
  }catch(e){ if (id === run) say('The cafe data server is busy. Try again in a minute.'); }
}

function render(){
  layer.clearLayers(); $('list').innerHTML = '';
  L.circleMarker(here, {radius:8, color:'#fff', weight:3, fillColor:'#5b35d5', fillOpacity:1}).addTo(layer);
  const shown = cafes.filter(c => [...on].every(f => c[f]));
  say(shown.length ? `${shown.length} cafes, nearest first` : 'No matching cafes. Remove a filter or widen the radius.');
  shown.forEach(c => {
    const ll = c.p.join(',');
    const g = `https://www.google.com/maps/dir/?api=1&destination=${ll}`;
    const a = `https://maps.apple.com/?daddr=${ll}`;
    const links = `<a href="${g}" target="_blank" rel="noopener">Google directions</a><a href="${a}" target="_blank" rel="noopener">Apple Maps</a>`;
    const marker = L.marker(c.p, {icon}).bindPopup(`<b>${esc(c.name)}</b><br>${links}`).addTo(layer);
    const li = document.createElement('li');
    li.tabIndex = 0;
    const d = c.dist < 1000 ? Math.round(c.dist) + ' m' : (c.dist/1000).toFixed(1) + ' km';
    const info = [c.street, c.hours, c.wifi && 'Wi-Fi', c.outdoor && 'Outdoor seating'].filter(Boolean);
    li.innerHTML = `<div class="top">${esc(c.name)}<span>${d}</span></div>${info.map(x => `<small>${esc(x)}</small>`).join('')}${links}`;
    const select = () => {
      document.querySelector('li.on')?.classList.remove('on'); li.classList.add('on');
      focus(c.p, 17); marker.openPopup();
    };
    li.onclick = e => e.target.tagName !== 'A' && select();
    li.onkeydown = e => e.target === li && e.key === 'Enter' && select();
    marker.on('click', () => { li.click(); li.scrollIntoView({block:'nearest'}); });
    $('list').append(li);
  });
}

document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
  const f = b.dataset.f;
  on.has(f) ? on.delete(f) : on.add(f);
  b.setAttribute('aria-pressed', on.has(f));
  if (here) render();
});

$('me').onclick = () => {
  if (!navigator.geolocation) return say('This browser cannot share location. Search an area instead.');
  say('Getting your location…');
  navigator.geolocation.getCurrentPosition(
    p => search(p.coords.latitude, p.coords.longitude),
    () => say('Location unavailable. Allow access or search an area.'),
    {enableHighAccuracy:true, timeout:10000});
};

$('form').onsubmit = async e => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (!q) return;
  say('Looking up that area…');
  try{
    const r = await (await fetch(`https://photon.komoot.io/api/?limit=1&q=${encodeURIComponent(q)}`)).json();
    const f = r.features[0];
    f ? search(f.geometry.coordinates[1], f.geometry.coordinates[0]) : say('Area not found. Add the city name and try again.');
  }catch(err){ say('Area search failed. Check your connection.'); }
};

$('radius').onchange = () => here && search(...here);
