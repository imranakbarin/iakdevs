// Real city: the places that have been built. x east, y up, z south, in metres from the street camera.
export const CITIES = {
  westminster: {
    id: 'westminster', name: 'Westminster', lat: 51.5009, lon: -.11762, tz: 'Europe/London', data: 'assets/real-city/westminster/', clip: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00001.04502.mp4',
    light: {sun: 1, clear: 1.9, low: 2.3, grey: [2.15, .2], night: 6},
    // where that camera stands and how it looks, worked out from landmarks in its picture (turrets of the palace, the clock tower, the kerbs); w and h are the clip's own size
    eye: {p: [-.9, 9.1, 1.6], t: [-98.8, .71, 20.16], fov: 36.6, aspect: 1.137, roll: 2.7 * Math.PI / 180},
    views: [
      {id: 'river', name: 'From the river', p: [-170, 7, 128], t: [-420, 36, 74], tall: {p: [-150, 9, 170], t: [-430, 38, 60]}},
      {id: 'bridge', name: 'On the bridge', p: [-150, 4.4, 18], t: [-300, 9, 34]},
      {id: 'above', name: 'From above', p: [40, 190, 330], t: [-330, 0, 40]},
      {id: 'square', name: 'Parliament Square', p: [-560, 7, 18], t: [-430, 26, 60]},
      {id: 'camera', name: 'Street camera', p: [-.9, 9.1, 1.6], t: [-98.8, .71, 20.16], exact: {p: [-.9, 9.1, 1.6], t: [-98.8, .71, 20.16], roll: 2.7 * Math.PI / 180, fov: 36.6}, fov: 36.6}
    ]
  }
};
