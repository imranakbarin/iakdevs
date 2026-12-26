// Real city: the places that have been built. x east, y up, z south, in metres from the street camera.
export const CITIES = {
  westminster: {
    id: 'westminster', name: 'Westminster', title: 'Westminster, now', ignore: [[0, 0, .5, .055], [.74, 0, 1, .135], [.18, .94, .82, 1], [.9, .5, 1, .76]],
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
    lifts: 'The bridge opens here when you ask for it and at a quarter past and a quarter to each hour, for a made-up ship; that is not its real timetable.',
    stands: 'A public traffic camera stands at the north end of the approach to the bridge and looks along East Smithfield.', lie: 'Heights of the ground: contains public sector information from the Environment Agency (\u00a9 Environment Agency copyright and/or database right 2015), Open Government Licence. ', 
    // the bridge opens: the middle of its first and second tower, where the leaves hinge, where the road is stopped (all in metres along the bridge from the first tower), its half width, where the ship waits in the river, and half her length
    lift: {a: [-100.85, 349.25], b: [-132.8, 425.4], hinge: 11.5, bar: -13, wide: 9.2, wait: 300, half: 30}, ignore: [[0, 0, .5, .07], [.74, 0, 1, .135], [.03, .07, .18, .18], [.18, .94, .82, 1], [.71, 0, .775, 1]],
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
  }
};
