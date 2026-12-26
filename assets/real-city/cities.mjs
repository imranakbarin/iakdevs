// Real city: the places that have been built. x east, y up, z south, in metres from the street camera.
export const CITIES = {
  westminster: {
    id: 'westminster', name: 'Westminster', ignore: [[0, 0, .5, .055], [.74, 0, 1, .135], [.18, .94, .82, 1], [.9, .5, 1, .76]],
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
  }
};
