// New Toy Town: the real places the town can be a window on. Pure (no THREE, no DOM).
// Cameras: Transport for London's JamCams, published as open data (a still and a ~10 s clip of the road, renewed every few minutes, readable by any web page).
// Contains Transport for London data, "Powered by TfL Open Data" (tfl.gov.uk/corporate/terms-and-conditions/transport-data-service). Weather: Open-Meteo.com (CC BY 4.0).
const LONDON = {city: 'London', tz: 'Europe/London', by: 'Powered by TfL Open Data', byUrl: 'https://tfl.gov.uk/info-for/open-data-users/'};
const JAM = 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/', cam = (id, name, icon, lat, lon, tfl, ignore = []) => ({...LONDON, id, name, icon, lat, lon, still: JAM + tfl + '.jpg', clip: JAM + tfl + '.mp4', ignore: [...OVERLAY, ...ignore]});
const OVERLAY = [[0, 0, .5, .055], [.74, 0, 1, .135], [0, .94, 1, 1], [0, .06, .2, .19]];   // the time, the logo, the caption and the camera number burnt into every picture
export const PLACES = [
  {...LONDON, id: 'piccadilly', name: 'Piccadilly Circus', icon: '\u{1F3AD}', lat: 51.5096, lon: -.1348, still: JAM + '00001.07450.jpg', real: 'real-city.html?place=piccadilly', see: 'The wall of screens, the fountain and the streets round them as they are now'},
  {...LONDON, id: 'westminster', name: 'Westminster', icon: '\u{1F570}\uFE0F', lat: 51.5009, lon: -.1176, still: JAM + '00001.04502.jpg', real: 'real-city.html', see: 'Big Ben, the bridge and the river as they are now'},   // (has its own page: the real place in 3D)
  {...LONDON, id: 'tower', name: 'Tower Bridge', icon: '\u{1F3F0}', lat: 51.509, lon: -.0737, still: JAM + '00001.03500.jpg', real: 'real-city.html?place=tower', see: 'The bridge, the Tower of London and the river as they are now'},
  {...LONDON, id: 'trafalgar', name: 'Trafalgar Square', icon: '\u{1F981}', lat: 51.5074, lon: -.1277, still: JAM + '00001.06502.jpg', real: 'real-city.html?place=trafalgar', see: 'Nelson\u2019s Column, the fountains and the National Gallery as they are now'},
  cam('hydepark', 'Hyde Park Corner', '\u{1F333}', 51.5021, -.1524, '00001.06515', [[0, 0, 1, .22]]),
  cam('stgeorge', 'St George\u2019s Circus', '\u{1F5FC}', 51.499, -.1049, '00001.04245', [[.38, 0, .72, .62]]),   // (the obelisk and its lights)
  cam('camden', 'Camden High Street', '\u{1F3B8}', 51.5391, -.1426, '00001.09551'),
  cam('parklane', 'Park Lane', '\u{1F3A9}', 51.5033, -.151, '00001.08750'),
  // no camera here (none that a web page may read): the town takes the place's clock, sun and weather, and keeps its own traffic
  {id: 'reykjavik', name: 'Reykjav\u00edk', city: 'Iceland', icon: '\u{1F30B}', lat: 64.1466, lon: -21.9426, tz: 'Atlantic/Reykjavik'},
  {id: 'newyork', name: 'New York', city: 'United States', icon: '\u{1F5FD}', lat: 40.7128, lon: -74.006, tz: 'America/New_York'},
  {id: 'nairobi', name: 'Nairobi', city: 'Kenya', icon: '\u{1F992}', lat: -1.2921, lon: 36.8219, tz: 'Africa/Nairobi'},
  {id: 'dubai', name: 'Dubai', city: 'United Arab Emirates', icon: '\u{1F42A}', lat: 25.2048, lon: 55.2708, tz: 'Asia/Dubai'},
  {id: 'tokyo', name: 'Tokyo', city: 'Japan', icon: '\u{1F5FE}', lat: 35.6762, lon: 139.6503, tz: 'Asia/Tokyo'},
  {id: 'sydney', name: 'Sydney', city: 'Australia', icon: '\u{1F998}', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney'}
];
export const placeById = id => PLACES.find(p => p.id === id) || null;

export const weatherUrl = p => 'https://api.open-meteo.com/v1/forecast?latitude=' + p.lat.toFixed(2) + '&longitude=' + p.lon.toFixed(2) + '&current=temperature_2m,weather_code,cloud_cover,precipitation,snow_depth,wind_speed_10m&timezone=UTC';
// Open-Meteo's answer as the town's weather. WMO codes: 0-3 clear to overcast, 45/48 fog, 51-57 drizzle, 61-67 rain, 71-77 and 85/86 snow, 80-82 showers, 95+ thunder. null if it makes no sense.
export function readWeather(json) {
  const c = json && json.current; if (!c || typeof c.weather_code !== 'number') return null;
  const k = c.weather_code, snow = (k >= 71 && k <= 77) || k === 85 || k === 86, cloud = Math.max(0, Math.min(1, (typeof c.cloud_cover === 'number' ? c.cloud_cover : k > 2 ? 100 : k * 30) / 100));
  const heavy = [55, 57, 65, 67, 75, 82, 86].includes(k) || k >= 95, light = [51, 53, 56, 61, 66, 71, 77, 80, 85].includes(k), wet = k >= 51;
  const text = k === 0 ? 'clear' : k === 1 ? 'mostly clear' : k === 2 ? 'some cloud' : k === 3 ? 'overcast' : k < 51 ? 'fog' : k < 60 ? 'drizzle' : k < 70 ? (light ? 'light rain' : heavy ? 'heavy rain' : 'rain') : snow ? (light ? 'light snow' : heavy ? 'heavy snow' : 'snow') : k < 90 ? 'showers' : 'thunderstorm';
  return {kind: !wet ? (cloud > .6 ? 'cloudy' : 'clear') : k < 60 ? 'drizzle' : 'rain', rain: !wet ? 0 : k < 60 ? .35 : heavy ? 1 : light ? .5 : .8, cloud, fog: k === 45 || k === 48 ? 1 : 0, snow, lying: snow || (c.snow_depth || 0) > .02, temp: Math.round(c.temperature_2m), wind: c.wind_speed_10m || 0, text};
}
// Which of the town's four looks fits: the season there now, but white ground only when there really is snow (a mild, wet winter looks like late autumn; the tropics are green all year).
export function lookFor(place, month, weather) {
  if (weather && weather.lying) return 'winter'; if (Math.abs(place.lat) < 24) return 'summer';
  const m = place.lat < 0 ? (month + 6) % 12 : month; return m === 11 || m < 2 ? 'autumn' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
}
export const clockText = h => { const m = Math.floor(h * 60 + 1e-6); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };   // (12.45 hours is 12:27, not 12:26.99)
export function agoText(ms) { const m = Math.round(ms / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 120 ? 'an hour ago' : Math.floor(m / 60) < 48 ? Math.floor(m / 60) + ' hours ago' : Math.floor(m / 1440) + ' days ago'; }

// The toy for each thing the eye saw: what kind of toy vehicle, its paint, and where on the island it sets out and heads for (left of the picture is west, the far side is north).
const PAINT = {red: 'red', yellow: 'yellow', green: 'green', blue: 'blue', purple: 'purple', white: 'white', silver: '#c3c9cc', black: '#3b4148'}, DARK = ['#3b4148', '#c3c9cc', 'white', 'blue', '#3b4148', '#c3c9cc', 'red'];
export function toyFor(m, i = 0) {
  const at = p => ({x: (p.x * 2 - 1) * 15, z: (p.y * 2 - 1) * 11}), a = m.path[0], b = m.path[m.path.length - 1];
  return {kind: m.kind === 'bus' ? 'bus' : m.kind === 'lorry' ? 'lorry' : 'car', colour: PAINT[m.colour] || DARK[i % DARK.length], guessed: !PAINT[m.colour], from: at(a), to: at(b)};
}
