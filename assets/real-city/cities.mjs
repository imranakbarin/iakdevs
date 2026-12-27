// Real city: the places that have been built. x east, y up, z south, in metres from the street camera.
export const CITIES = {
  westminster: {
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
    tide: {gauge: '0006', name: 'Westminster', zero: -6.1, k: .88, low: -8.5, top: -2.2, green: -3.4, under: [-6.9, -8.9]},
    lat: 51.5009, lon: -.11762, tz: 'Europe/London', data: 'assets/real-city/westminster/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.04502.mp4',
    light: {sun: 1, clear: 1.9, low: 2.3, grey: [1.95, .2], night: 6},
    // where that camera stands and how it looks, worked out from landmarks in its picture (the towers and turrets of the palace, the crossing, the length and height of a bus); rise: between these two x the road falls a little, seen from it; w and h are the clip's own size
    eye: {p: [-11.03, 9.13, 7.05], t: [-108.86, -0.36, 25.47], fov: 37.44, aspect: 1.138, rise: [-28, -88, -.022], roll: .0283},
    views: [
      {id: 'river', name: 'From the river', p: [-170, 7, 128], t: [-420, 36, 74], tall: {p: [-185, 7, 126], t: [-470, 48, 40]}},
      {id: 'bridge', name: 'On the bridge', p: [-150, 4.4, 18], t: [-300, 9, 34]},
      {id: 'above', name: 'From above', p: [40, 190, 330], t: [-330, 0, 40]},
      {id: 'square', name: 'Parliament Square', p: [-592, 6.5, 44], t: [-495, 42, 34], fov: 56, tall: {p: [-592, 6.5, 44], t: [-486, 46, 25], fov: 64}},
      {id: 'camera', name: 'Street camera', p: [-11.03, 9.13, 7.05], t: [-108.86, -0.36, 25.47], exact: {p: [-11.03, 9.13, 7.05], t: [-108.86, -0.36, 25.47], roll: .0283, fov: 37.44}, fov: 37.44}
    ]
  },
  tower: {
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
    lat: 51.5090, lon: -.07368, tz: 'Europe/London', data: 'assets/real-city/tower/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.03500.mp4',
    light: {sun: 1, clear: 1.9, low: 2.3, grey: [1.95, .2], night: 6},
    // the camera at the north end of the approach looks along East Smithfield; worked out from the Mint's gatehouse and wall, the crossing island, the stop line and the width of the cars
    eye: {p: [2.93, 7.86, -9.07], t: [85.15, -23.36, 38.52], fov: 45.1, aspect: 1.298, rise: [45, 170, .021], roll: .0456},
    views: [
      {id: 'river', name: 'From the river', p: [-318, -3, 452], t: [-117, 20, 392], fov: 50, tall: {p: [-318, -3, 452], t: [-135, 22, 396], fov: 66}},
      {id: 'bridge', name: 'On the bridge', p: [-61, 2.6, 236], t: [-101, 17, 349], fov: 56, tall: {p: [-41, 3.4, 193], t: [-98, 24, 341], fov: 66}},
      {id: 'tower', name: 'The Tower', p: [-262, 13, 262], t: [-172, 3, 110], fov: 46, tall: {p: [-262, 13, 262], t: [-172, 5, 110], fov: 62}},
      {id: 'above', name: 'From above', p: [150, 190, 560], t: [-150, 0, 250]},
      {id: 'camera', name: 'Street camera', p: [2.93, 7.86, -9.07], t: [85.15, -23.36, 38.52], exact: {p: [2.93, 7.86, -9.07], t: [85.15, -23.36, 38.52], roll: .0456, fov: 45.1}, fov: 45.1}
    ]
  },
  // Piccadilly Circus and Trafalgar Square are one piece of city (five minutes' walk apart): two doors into the same data, each with its own street camera
  piccadilly: {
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
    eye: {p: [.37, 7.89, 1.84], t: [8.22, -2.55, -56.72], fov: 32.45, aspect: 1.222, road: [.198, -.006, -.0225], roll: -.0039},
    views: [
      {id: 'circus', name: 'The Circus', p: [1, 4.6, -3], t: [19, 10.5, -62], fov: 58, tall: {p: [4, 4.6, 4], t: [15, 14, -62], fov: 72}},
      {id: 'eros', name: 'The fountain', p: [8, 3.4, -22], t: [27, 7.6, -40], fov: 60, tall: {p: [8, 3.4, -20], t: [25, 9, -40], fov: 70}},
      {id: 'regent', name: 'Regent Street', p: [-14, 4, -48], t: [-110, 11, -42], fov: 58, tall: {p: [-12, 4, -48], t: [-110, 17, -42], fov: 72}},
      {id: 'above', name: 'From above', p: [90, 150, 190], t: [0, 0, -50]},
      {id: 'camera', name: 'Street camera'}
    ]
  },
  trafalgar: {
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
    eve: {view: {p: [452, 26, 96], t: [760, 60, 440], fov: 60, tall: {p: [452, 26, 96], t: [760, 100, 440], fov: 74}}, from: [[1010, 640, 175], [1060, 720, 195], [985, 770, 165]]}, lat: 51.5080, lon: -.1277, tz: 'Europe/London', data: 'assets/real-city/westend/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.06502.mp4',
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
