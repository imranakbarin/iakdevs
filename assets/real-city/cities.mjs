// Real city: the places that have been built. x east, y up, z south, in metres from the street camera.
// the hire-bike docks round both squares (scripts/real-city/docks.cjs)
// the Underground: TfL's number of the station, and the stairs down to it as [x, z of the head, yaw of going down], set by scripts/real-city/stairs.cjs near the entrances TfL lists
const PICCADILLY = {id: '940GZZLUPCC', name: 'Piccadilly Circus', stairs: [[-23.7, -81.9, 2.880], [-31.2, -37.3, 3.578], [-11.1, -25.7, 1.833], [36.0, -42.2, 4.538], [24.9, 4.3, 2.094], [-2.2, 6.7, 5.236], [45.7, -60.0, 4.625], [60.3, -61.1, 0.087]]},
  CHARING = {id: '940GZZLUCHX', name: 'Charing Cross', stairs: [[669.4, 148.2, 0.785], [703.2, 114.5, 2.356], [684.4, 70.3, 0.698], [615.6, 130.2, 3.927], [690.4, 102.2, 5.498], [641.6, 148.1, 5.585], [525.7, 186.8, 2.182], [509.7, 209.0, 2.094], [623.2, 66.2, 4.712], [445.5, 250.5, 2.967], [531.2, 212.8, 4.189]]},
  LEICESTER = {id: '940GZZLULSQ', name: 'Leicester Square', stairs: [[456.7, -206.7, 0.349], [439.2, -202.1, 1.571], [477.5, -219.6, 3.752], [438.7, -235.5, 3.054]]};
const WEST_END = [[64, 'William IV Street', 699.1, 19.3, -1.571, 22], [83, 'Panton Street', 232.3, -13.2, -1.047, 21], [129, 'Golden Square', -152.6, -251.3, 0.524, 18], [160, 'Waterloo Place', 212.5, 329.7, 0.524, 20], [226, 'Charles II Street', 189.8, 125.8, -1.047, 22], [228, 'St. James\u2019s Square', 9.5, 236.2, 0.524, 22], [233, 'Pall Mall East', 287.9, 203.4, -1.178, 22], [341, 'Craven Street', 615.0, 158.3, -0.785, 22]];
export const CITIES = {
  westminster: {
    // the hire-bike docks (scripts/real-city/docks.cjs)
    tube: [{id: '940GZZLUWSM', name: 'Westminster', stairs: [[-426.2, -38.9, 4.451], [-510.4, 6.2, 0.000], [-428.1, -10.4, 2.967], [-577.9, -46.8, 1.571], [-615.0, -40.0, 4.625], [-433.2, -27.2, 4.538]]}, {id: '940GZZLUWLO', name: 'Waterloo', stairs: [[288.1, -323.4, 5.934], [152.5, -303.8, 4.189]]}], onward: 'tower',
    bikes: [[361, 'Waterloo Station 2', 290.9, -334.6, 1.309, 22], [374, 'Waterloo Station 1', 260.6, -346.6, 1.047, 22], [583, 'Abingdon Green', -580.4, 363.5, -1.571, 20], [641, 'Archbishop\u2019s Park', 15.8, 299.1, -0.524, 22], [672, 'Chicheley Street', 60.5, -199.8, 1.178, 22], [815, 'Lambeth Palace Road', 67.2, 92.7, -0.131, 22], [818, 'Westminster Pier', -431.3, -70.7, 0, 22], [870, 'Lower Marsh', 257.4, 84.6, -0.785, 17]],
    id: 'westminster', name: 'Westminster', title: 'Westminster, now', ignore: [[0, 0, .5, .055], [.74, 0, 1, .135], [.18, .94, .82, 1], [.9, .5, 1, .76]],
    stops: [
      {id: '490005646D', name: 'County Hall', x: -121, z: 20},
      {id: '490005646E', name: 'County Hall', x: -28, z: 8},
      {id: '490014498S', name: 'Westminster Station', x: -529, z: -14},
      {id: '490000266G', name: 'Parliament Square', x: -583, z: -79},
      {id: '490015048A', name: 'Parliament Square', x: -606, z: -108},
      {id: '490015048W', name: 'Westminster Abbey', x: -643, z: 82},
      {id: '490015048T', name: 'Parliament Street', x: -581, z: -176},
      {id: '490012954C', name: 'St Thomas\u2019 Hospital', x: 39, z: 161},
      {id: '490005646G', name: 'York Road', x: 72, z: -128},
      {id: '490003059E', name: 'Abingdon Street', x: -554, z: 368}
    ],
    // the river gauge, where its zero lies here (y = zero + k * level; this city is drawn flat, so the river moves a little less than it does), the lowest and highest it is drawn, the green line it leaves, and how far down the quays have to go
    // the turn of the year: where one sees it from, and where it goes up (x, z, height): the wheel and two barges on the river before it
    eve: {view: {p: [-255, 7, 190], t: [-330, 60, -120], fov: 70, tall: {p: [-262, 7, 250], t: [-262, 88, -170], fov: 74}}, from: [[-160, -262, 175], [-225, -205, 150], [-232, -330, 165]]},
    tide: {gauge: '0006', name: 'Westminster', zero: -6.1, k: .88, low: -8.5, top: -2.65, green: -3.4, under: [-6.9, -8.9]},
    // the river boats' piers (TfL's own numbers) and their ways between them, upstream and downstream: each keeps to the right, goes through an arch, and lies alongside; roof: how high it may be there
    boats: {piers: [{id: '930GEMB', name: 'Embankment Pier'}, {id: '930GWMR', name: 'Westminster Pier', here: 1}, {id: '930GMBK', name: 'Millbank Pier'}], roof: -.95, bridge: {a: [-412.9, 8], b: [-164.8, 19]},
      pier: {a: [-389.5, -176], b: [-398.5, -76], half: 3.6, brows: [[[-412, -66], [-399, -88]]]},
      up: [[240, -880], [60, -850], [-120, -790], [-215, -735], [-255, -701, '930GEMB', 1], [-272, -640], [-292, -480], [-318, -330], [-348, -210], [-377, -138, '930GWMR'], [-385, -106, '930GWMR', 1], [-386, -76, '930GWMR'], [-359, -20], [-357.5, 6], [-359, 34], [-378, 180], [-400, 378], [-425, 600], [-470, 800], [-512, 905, '930GMBK', 1], [-520, 1000], [-545, 1180]],
      down: [[-515, 1180], [-500, 1030], [-498, 965, '930GMBK', 1], [-476, 880], [-405, 600], [-352, 378], [-325, 180], [-319, 34], [-320, 6], [-322, -20], [-356, -84, '930GWMR'], [-377.5, -124, '930GWMR'], [-382, -156, '930GWMR', 1], [-377, -190, '930GWMR'], [-300, -330], [-250, -480], [-232, -640], [-238, -690, '930GEMB', 1], [-205, -738], [-120, -778], [70, -820], [240, -845]]},
    lat: 51.5009, lon: -.11762, tz: 'Europe/London', data: 'assets/real-city/westminster/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.04502.mp4',
    light: {sun: 1, clear: 1.9, low: 2.3, grey: [1.95, .2], night: 6},
    // where that camera stands and how it looks, worked out from landmarks in its picture (the towers and turrets of the palace, the crossing, the length and height of a bus); rise: between these two x the road falls a little, seen from it; w and h are the clip's own size
    eye: {p: [-11.03, 9.13, 7.05], t: [-108.86, -0.36, 25.47], fov: 37.44, aspect: 1.138, rise: [-28, -88, -.022], roll: .0283},
    views: [
      {id: 'river', name: 'From the river', p: [-170, 7, 128], t: [-420, 36, 74], tall: {p: [-185, 7, 126], t: [-470, 48, 40]}},
      {id: 'bridge', name: 'On the bridge', p: [-150, 4.4, 18], t: [-300, 9, 34]},
      {id: 'pier', name: 'The pier', p: [-338, 3.6, -190], t: [-398, 6, -70], fov: 52, tall: {p: [-335, 4, -205], t: [-398, 14, -60], fov: 66}},
      {id: 'above', name: 'From above', p: [40, 190, 330], t: [-330, 0, 40]},
      {id: 'square', name: 'Parliament Square', p: [-592, 6.5, 44], t: [-495, 42, 34], fov: 56, tall: {p: [-592, 6.5, 44], t: [-486, 46, 25], fov: 64}},
      {id: 'camera', name: 'Street camera', p: [-11.03, 9.13, 7.05], t: [-108.86, -0.36, 25.47], exact: {p: [-11.03, 9.13, 7.05], t: [-108.86, -0.36, 25.47], roll: .0283, fov: 37.44}, fov: 37.44}
    ]
  },
  tower: {
    tube: [{id: '940GZZLUTWH', name: 'Tower Hill', stairs: [[-213.6, -131.0, 1.571], [-194.8, -91.7, 1.222]]}], onward: 'piccadilly',
    bikes: [[130, 'Tower Gardens', -125.6, -59.5, -1.178, 22], [199, 'Great Tower Street', -645.0, -164.9, 1.178, 22], [278, 'Tooley Street', -411.2, 611.1, 1.178, 22], [298, 'Curlew Street', -35.6, 753.9, -0.654, 21], [452, 'St. Katharine\u2019s Way', 221.8, 361.6, 0.916, 22]],
    id: 'tower', name: 'Tower Bridge', title: 'Tower Bridge, now', view: 'Tower Bridge in 3D: the bridge, the Tower of London, the river and the City behind them, in the light and weather of this moment',
    // the bus stops asked about (TfL's own numbers and places)
    stops: [
      {id: '490015074Z', name: 'Tower Gateway', x: 42, z: -90},
      {id: '490002076Y', name: 'Tower Gateway', x: -99, z: -159},
      {id: '490002076RV', name: 'Tower Gateway', x: -103, z: -191},
      {id: '490013744L', name: 'Tower Bridge', x: -212, z: 593},
      {id: '490013744P', name: 'Tower Bridge', x: -216, z: 637},
      {id: '490016580H', name: 'Unicorn Theatre', x: -436, z: 605},
      {id: '490016580M', name: 'Unicorn Theatre', x: -460, z: 606},
      {id: '490013745T', name: 'Boss Street', x: -252, z: 765},
      {id: '490014944W', name: 'St Katharine Docks', x: 131, z: 74},
      {id: '490014944E', name: 'St Katharine Docks', x: 139, z: 62},
      {id: '490013573X', name: 'Tower of London', x: -134, z: -64},
      {id: '490013573W', name: 'Tower of London', x: -155, z: -77}
    ],
    lifts: 'The bridge opens here when you ask for it and at a quarter past and a quarter to each hour, for a made-up ship; that is not its real timetable.',
    stands: 'A public traffic camera stands at the north end of the approach to the bridge and looks along East Smithfield.', lie: 'Heights of the ground: contains public sector information from the Environment Agency (\u00a9 Environment Agency copyright and/or database right 2015), Open Government Licence. ', 
    // the bridge opens: the middle of its first and second tower, where the leaves hinge, where the road is stopped (all in metres along the bridge from the first tower), its half width, where the ship waits in the river, and half her length
    lift: {a: [-100.85, 349.25], b: [-132.8, 425.4], hinge: 11.5, bar: -13, wide: 9.2, wait: 300, half: 30}, ignore: [[0, 0, .5, .07], [.74, 0, 1, .135], [.03, .07, .18, .18], [.18, .94, .82, 1], [.71, 0, .775, 1]],
    // (land: streets behind the walls lie lower than a high tide; far off the river is not drawn higher than that)
    eve: {view: {p: [-262, 13, 262], t: [-60, 40, 420], fov: 58, tall: {p: [-262, 13, 262], t: [-85, 62, 400], fov: 74}}, from: [[40, 470, 175], [95, 545, 195], [10, 560, 170]]},
    tide: {gauge: '0007', name: 'Tower Pier', zero: -11.2, k: 1, low: -14.3, top: -6.9, land: -8.25, green: -8.65, under: [-10.85, -14.8]}, floats: {a: [-617.5, 243.7], b: [-440.1, 297.1], half: 12.3},
    boats: {piers: [{id: '930GTMP', name: 'Tower Pier', here: 1}, {id: '930GLBR', name: 'London Bridge City Pier'}],
      pier: {a: [-449, 148], b: [-309, 206], half: 4.2, brows: [[[-365, 136], [-392, 169]], [[-343, 156], [-352, 185]]]}, gone: [{a: [-452, 147], b: [-308, 207], half: 11}, {a: [-379, 136], b: [-361, 181], half: 13}],
      up: [[1200, 830], [820, 690], [430, 634], [330, 545], [215, 440], [90, 425], [-55, 396], [-110.6, 372.5], [-166, 349], [-270, 262], [-318, 231, '930GTMP'], [-351, 211, '930GTMP'], [-376, 192, '930GTMP'], [-392, 182.5, '930GTMP', 1], [-422, 171, '930GTMP'], [-560, 170], [-700, 205], [-766, 226, '930GLBR', 1], [-860, 215], [-1100, 120]],
      down: [[-1100, 160], [-860, 232], [-766, 238, '930GLBR', 1], [-690, 214], [-600, 194], [-480, 188], [-404, 197, '930GTMP'], [-368, 197, '930GTMP'], [-344, 202.5, '930GTMP', 1], [-316, 216, '930GTMP'], [-250, 292], [-178, 379], [-123, 402], [-68, 425], [40, 500], [150, 580], [290, 650], [430, 684], [820, 740], [1200, 860]]},
    lat: 51.5090, lon: -.07368, tz: 'Europe/London', data: 'assets/real-city/tower/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.03500.mp4',
    light: {sun: 1, clear: 1.9, low: 2.3, grey: [1.95, .2], night: 6},
    // the camera at the north end of the approach looks along East Smithfield; worked out from the Mint's gatehouse and wall, the crossing island, the stop line and the width of the cars
    eye: {p: [2.93, 7.86, -9.07], t: [85.15, -23.36, 38.52], fov: 45.1, aspect: 1.298, rise: [45, 170, .021], roll: .0456},
    views: [
      {id: 'river', name: 'From the river', p: [-318, -3, 452], t: [-117, 20, 392], fov: 50, tall: {p: [-318, -3, 452], t: [-135, 22, 396], fov: 66}},
      {id: 'bridge', name: 'On the bridge', p: [-61, 2.6, 236], t: [-101, 17, 349], fov: 56, tall: {p: [-41, 3.4, 193], t: [-98, 24, 341], fov: 66}},
      {id: 'tower', name: 'The Tower', p: [-262, 13, 262], t: [-172, 3, 110], fov: 46, tall: {p: [-262, 13, 262], t: [-172, 5, 110], fov: 62}},
      {id: 'pier', name: 'The pier', p: [-292, 1, 232], t: [-392, 2, 165], fov: 54, tall: {p: [-280, 2, 240], t: [-392, 8, 165], fov: 68}},
      {id: 'above', name: 'From above', p: [150, 190, 560], t: [-150, 0, 250]},
      {id: 'camera', name: 'Street camera', p: [2.93, 7.86, -9.07], t: [85.15, -23.36, 38.52], exact: {p: [2.93, 7.86, -9.07], t: [85.15, -23.36, 38.52], roll: .0456, fov: 45.1}, fov: 45.1}
    ]
  },
  // Piccadilly Circus and Trafalgar Square are one piece of city (five minutes' walk apart): two doors into the same data, each with its own street camera
  piccadilly: {
    tube: [PICCADILLY, LEICESTER, CHARING], onward: 'trafalgar',
    bikes: WEST_END,
    id: 'piccadilly', name: 'Piccadilly Circus', title: 'Piccadilly Circus, now', view: 'Piccadilly Circus in 3D: the curved wall of screens, the winged figure on its fountain, Regent Street and Shaftesbury Avenue, in the light and weather of this moment',
    stops: [
      {id: '490000179B', name: 'Piccadilly Circus', x: -98, z: 33},
      {id: '490000179F', name: 'Piccadilly Circus', x: -142, z: -40},
      {id: '490000179S', name: 'Piccadilly Circus', x: -99, z: 50},
      {id: '490011515W', name: 'Piccadilly Circus', x: -174, z: -31},
      {id: '490011515Z', name: 'Regent Street', x: 53, z: 97},
      {id: '490011516Y', name: 'Regent Street', x: 42, z: 73},
      {id: '490007960P', name: 'Haymarket', x: 190, z: 69},
      {id: '490007960R', name: 'Haymarket', x: 146, z: -9},
      {id: '490000135A', name: 'Leicester Square', x: 437, z: -110}
    ],
    lifts: 'The wall of screens is where the real one is; what it shows is made up here, but for the time, the weather and the buses.', stands: 'A public traffic camera stands at the west side of the Circus and looks across it at the screens.', lie: 'Heights of the ground: contains public sector information from the Environment Agency (\u00a9 Environment Agency copyright and/or database right 2015), Open Government Licence. ', crowd: 1.5, ignore: [[0, 0, .36, .07], [.74, 0, 1, .135], [.32, .94, .68, 1]],
    eve: {view: {p: [452, 26, 96], t: [760, 60, 440], fov: 60, tall: {p: [452, 26, 96], t: [760, 100, 440], fov: 74}}, from: [[1010, 640, 175], [1060, 720, 195], [985, 770, 165]]}, lat: 51.5096, lon: -.13484, tz: 'Europe/London', data: 'assets/real-city/westend/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.07450.mp4',
    light: {sun: 1, clear: 1.9, low: 2.3, grey: [1.95, .2], night: 6},
    eye: {p: [.37, 7.89, 1.84], t: [8.22, -2.55, -56.72], fov: 32.45, aspect: 1.222, road: [.198, -.006, -.0225], roll: -.0039, flicker: true, wall: [[-24, -84], [-6.7, -80.2], [13, -71.8], [26, -72.5], [32.1, -83.3]]},
    views: [
      {id: 'circus', name: 'The Circus', p: [1, 4.6, -3], t: [19, 10.5, -62], fov: 58, tall: {p: [4, 4.6, 4], t: [15, 14, -62], fov: 72}},
      {id: 'eros', name: 'The fountain', p: [8, 3.4, -22], t: [27, 7.6, -40], fov: 60, tall: {p: [8, 3.4, -20], t: [25, 9, -40], fov: 70}},
      {id: 'regent', name: 'Regent Street', p: [-14, 4, -48], t: [-110, 11, -42], fov: 58, tall: {p: [-12, 4, -48], t: [-110, 17, -42], fov: 72}},
      {id: 'above', name: 'From above', p: [90, 150, 190], t: [0, 0, -50]},
      {id: 'camera', name: 'Street camera'}
    ]
  },
  trafalgar: {
    tube: [CHARING, LEICESTER, PICCADILLY], onward: 'westminster',
    bikes: WEST_END,
    id: 'trafalgar', name: 'Trafalgar Square', title: 'Trafalgar Square, now', view: 'Trafalgar Square in 3D: Nelson\u2019s Column and its lions, the fountains, the National Gallery and St Martin-in-the-Fields, in the light and weather of this moment',
    stops: [
      {id: '490000135A', name: 'Leicester Square', x: 437, z: -110},
      {id: '490016161S', name: 'St Martin\u2019s Place', x: 483, z: -28},
      {id: '490013767C', name: 'Trafalgar Square', x: 520, z: 149},
      {id: '490013767D', name: 'Trafalgar Square', x: 539, z: 157},
      {id: '490013767S', name: 'Trafalgar Square', x: 378, z: 237},
      {id: '490013767T', name: 'Trafalgar Square', x: 342, z: 230},
      {id: '490013767A', name: 'Trafalgar Square', x: 349, z: 219},
      {id: '490013766K', name: 'Charing Cross', x: 589, z: 177},
      {id: '490013766E', name: 'Charing Cross', x: 579, z: 173},
      {id: '490014585M', name: 'Whitehall', x: 533, z: 347},
      {id: '490014585N', name: 'Whitehall', x: 540, z: 366}
    ],
    stands: 'A public traffic camera stands at the south side of the square and looks past the statue of Charles I down Whitehall.', lie: 'Heights of the ground: contains public sector information from the Environment Agency (\u00a9 Environment Agency copyright and/or database right 2015), Open Government Licence. ', crowd: 1.4, ignore: [[0, 0, .36, .07], [.74, 0, 1, .135], [.32, .94, .68, 1]],
    eve: {view: {p: [452, 26, 96], t: [760, 60, 440], fov: 60, tall: {p: [452, 26, 96], t: [760, 100, 440], fov: 74}}, from: [[1010, 640, 175], [1060, 720, 195], [985, 770, 165]]}, zero: [51.5096, -.13484], lat: 51.5080, lon: -.1277, tz: 'Europe/London', data: 'assets/real-city/westend/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.06502.mp4',
    light: {sun: 1, clear: 1.9, low: 2.3, grey: [1.95, .2], night: 6},
    eye: {p: [502.53, 3.44, 235.89], t: [509.5, -13.39, 293.06], fov: 37.69, aspect: 1.222, road: [.094, -.0161, -.0175], roll: .0069},
    views: [
      {id: 'square', name: 'The square', p: [452, -4.6, 133], t: [482, 8, 210], fov: 66, tall: {p: [452, -4.6, 133], t: [480, 12, 210], fov: 76}},
      {id: 'gallery', name: 'The Gallery', p: [466, -6.6, 190], t: [452, 3, 108], fov: 62, tall: {p: [466, -6.6, 190], t: [453, 8, 108], fov: 74}},
      {id: 'fountain', name: 'A fountain', p: [476, -7.6, 184], t: [497, -4.2, 160], fov: 58},
      {id: 'above', name: 'From above', p: [600, 130, 350], t: [465, -8, 165]},
      {id: 'camera', name: 'Street camera'}
    ]
  }
};
// (the view called Street camera is the camera's own: where it stands and how it looks, worked out from landmarks in its picture)
for (const c of [CITIES.piccadilly, CITIES.trafalgar]) { const {p, t, fov, roll} = c.eye; Object.assign(c.views[c.views.length - 1], {p, t, fov, exact: {p, t, fov, roll}}); }
