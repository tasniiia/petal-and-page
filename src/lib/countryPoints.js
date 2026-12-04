// Rough centre points for placing countries on the dot map: [latitude, longitude].
const POINTS = {
  'united states': [39, -98], 'canada': [57, -100], 'mexico': [23.5, -102], 'cuba': [21.5, -79],
  'jamaica': [18.1, -77.3], 'guatemala': [15.5, -90.3], 'colombia': [4, -73], 'venezuela': [7, -66],
  'brazil': [-10, -52], 'argentina': [-35, -65], 'chile': [-33, -71], 'peru': [-10, -75], 'ecuador': [-1.5, -78],
  'bolivia': [-17, -65], 'uruguay': [-33, -56], 'united kingdom': [54, -2.5], 'ireland': [53, -8],
  'iceland': [65, -18], 'france': [46.5, 2.5], 'spain': [40, -3.5], 'portugal': [39.5, -8], 'italy': [42.8, 12.5],
  'germany': [51, 10], 'netherlands': [52.2, 5.5], 'belgium': [50.6, 4.6], 'switzerland': [46.8, 8.2], 'austria': [47.5, 14.5],
  'sweden': [62, 15], 'norway': [62, 9], 'denmark': [56, 10], 'finland': [64, 26], 'poland': [52, 19.5],
  'czech republic': [49.8, 15.5], 'czechia': [49.8, 15.5], 'hungary': [47, 19.5], 'romania': [46, 25], 'greece': [39, 22],
  'ukraine': [49, 31], 'russia': [60, 90], 'turkey': [39, 35], 'israel': [31, 35], 'lebanon': [33.9, 35.9],
  'iran': [32.5, 54], 'iraq': [33, 44], 'saudi arabia': [24, 45], 'egypt': [27, 30], 'morocco': [32, -6], 'algeria': [28, 2],
  'nigeria': [9.5, 8], 'ghana': [7.9, -1.2], 'kenya': [0.5, 38], 'ethiopia': [9, 40], 'south africa': [-30, 25],
  'zimbabwe': [-19, 30], 'tanzania': [-6.5, 35], 'uganda': [1.3, 32.3], 'senegal': [14.5, -14.5], 'somalia': [5, 46],
  'india': [22, 79], 'pakistan': [30, 70], 'bangladesh': [23.8, 90.3], 'sri lanka': [7.8, 80.7], 'afghanistan': [34, 66],
  'nepal': [28.3, 84], 'china': [35, 103], 'japan': [36.5, 138], 'south korea': [36.5, 128], 'north korea': [40, 127],
  'taiwan': [23.7, 121], 'vietnam': [16, 107.5], 'thailand': [15, 101], 'indonesia': [-2, 115], 'philippines': [12.5, 122.5],
  'malaysia': [3.5, 102], 'singapore': [1.35, 103.8], 'australia': [-25, 134], 'new zealand': [-41.5, 173],
};
const ALIASES = {
  'united states of america': 'united states', usa: 'united states', 'u.s.': 'united states', 'great britain': 'united kingdom',
  england: 'united kingdom', scotland: 'united kingdom', wales: 'united kingdom', uk: 'united kingdom',
  'republic of ireland': 'ireland', 'russian federation': 'russia', 'czech republic': 'czechia', 'republic of korea': 'south korea',
  "people's republic of china": 'china', 'republic of india': 'india',
};
export function pointFor(country) {
  const k = String(country || '').toLowerCase().trim();
  return POINTS[ALIASES[k] || k] || null;
}
