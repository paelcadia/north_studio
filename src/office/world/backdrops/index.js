// Choosing the backdrop: city, countryside or beach.
import * as THREE from 'three';
import { state } from '../../core/state.js';
import { scene } from '../../scene/renderer.js';
import { buildCity } from './city.js';
import { buildCountry } from './countryside.js';
import { buildBeach } from './beach.js';
import { buildGarden } from './garden.js';
import { buildSeaside } from './seaside.js';
import { setGardenInterior as setCozyInterior } from '../cozy-room.js';
import { setGardenInterior as setProInterior } from '../pro/floor.js';
import { cityDay, cityNight, setSeasideWindows, viewTex } from '../windows.js';
import { setFloorTheme } from '../pro/pieces.js';
import { isNightHour, night, setNight } from '../room-update.js';
import { buildGrid, fp } from '../../interact/first-person.js';
import { t as tr } from '../../../i18n/index.js';

export let THEMES;
export let THEME;
export function setScene(name, apply = true) {
  const t = THEMES[name] || THEMES.city;
  if (!t.group) { t.group = new THREE.Group(); t.group.userData.noMerge = true; scene.add(t.group); t.live = t.build(t.group); t.sky = t.live.sky || t.sky; t.nightSky = t.live.nightSky || t.nightSky; t.live.night(night); }
  if (!t.wins) t.wins = [viewTex(t.view, false), viewTex(t.view, true)];
  for (const x of Object.values(THEMES)) if (x.group) x.group.visible = x === t;
  THEME = t;
  setCozyInterior(name === 'seaside' ? 'seaside' : name === 'garden'); setProInterior(name === 'seaside' ? 'seaside' : name === 'garden');
  setSeasideWindows(name === 'seaside'); setFloorTheme(name === 'seaside' ? 'seaside' : 'city');
  try { localStorage.setItem('office-scene', name); } catch { /* storage blocked */ }
  for (const b of document.querySelectorAll('[data-scene]')) b.setAttribute('aria-pressed', String(b.dataset.scene === name));
  for (const b of document.querySelectorAll('[data-environment]')) b.setAttribute('aria-pressed', String(b.dataset.environment === name));
  try { localStorage.setItem('office-environment', ['garden', 'city', 'seaside'].includes(name) ? name : 'custom'); } catch { /* storage blocked */ }
  if (fp.grid) fp.grid = buildGrid();
  if (apply) setNight(night);
}

export function setup() {
  /* ---------- backdrop: city / countryside / beach ---------- */
  THEMES = {
    city: { label: tr('world.scene.city'), build: buildCity, fog: ['#CCD8E4', '#16223E'], wins: [cityDay, cityNight] },
    country: { label: tr('world.scene.country'), build: buildCountry, fog: ['#D6E4D3', '#14222C'], view: 'country' },
    beach: { label: tr('world.scene.beach'), build: buildBeach, fog: ['#D2E6F1', '#12223A'], view: 'beach' },
    garden: { label: 'Gen-Z Homey Studio', build: buildGarden, fog: ['#D7E6C9', '#182B25'], view: 'country' },
    seaside: { label: 'Seaside Pier', build: buildSeaside, fog: ['#4A5759', '#2B2D42'], view: 'beach' },
  };
  THEME = THEMES.city;
  { let saved = 'city', environment = ''; try { saved = localStorage.getItem('office-scene') || 'city'; environment = localStorage.getItem('office-environment') || ''; } catch { /* storage blocked */ }
    if (['garden', 'city', 'seaside'].includes(environment)) saved = environment;
    setScene(THEMES[saved] ? saved : 'city', false); }
  if (!state.nightManual) setNight(isNightHour()); else setNight(night);
  setInterval(() => { if (!state.nightManual && night !== isNightHour()) setNight(isNightHour()); }, 1000);   // (the clock chip and the Mac's readings: ui/ticks.js)
}
