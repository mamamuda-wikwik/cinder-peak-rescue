// Cinder Peak Rescue — shared constants: canvas geometry, flight envelope,
// mission table and the palette that ties sky, terrain and instruments together.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HORIZON_Y = 318;
export const CENTRE_X = VIEW_W / 2;

export const FLIGHT = {
  minThrottle: 0.18,
  maxThrottle: 1,
  cruiseThrottle: 0.62,
  stallSpeedKt: 58,
  maxSpeedKt: 212,
  ceilingFt: 12400,
  floorFt: 2400,
  bankLimitRad: 0.92,
  pitchLimitRad: 0.42,
  cabinSeats: 3,
  tankMinutes: 9,
};

export const MISSIONS = [
  { name: 'First Light over the Caldera', rescue: 3, wind: 0.25, ash: 0.35, minutes: 4, brief: 'Bring three stranded climbers down from the ash fields.' },
  { name: 'Smoke over Sable Ridge', rescue: 5, wind: 0.55, ash: 0.6, minutes: 5, brief: 'Five climbers, thickening ash, and a crosswind off the cone.' },
  { name: 'The Long Ember Run', rescue: 7, wind: 0.85, ash: 0.85, minutes: 6, brief: 'Seven souls on the high ledges. Watch fuel, hull and gusts.' },
  { name: 'Nightfall Evacuation', rescue: 9, wind: 1.1, ash: 1.1, minutes: 7, brief: 'The cone is restless. Empty the mountain before dark.' },
];

export const PALETTE = {
  skyTop: '#241239',
  skyMid: '#6d2547',
  skyLow: '#e2703a',
  sunCore: '#ffd9a0',
  farPeak: '#4a2b52',
  midPeak: '#38203f',
  nearSlope: '#241631',
  ashField: '#3a2a33',
  lava: '#ff7a2f',
  lavaHot: '#ffc46b',
  snow: '#f4e9dc',
  pine: '#17352b',
  river: '#7fd4c9',
  hudInk: '#ffe9c4',
  hudDim: '#c9a37e',
  hudPanel: 'rgba(18, 10, 22, 0.78)',
  hudEdge: 'rgba(255, 190, 120, 0.55)',
  ringGold: '#ffd166',
  ringBase: '#8be28b',
  flare: '#ff5d47',
  planeBody: '#f3ead9',
  planeTrim: '#e4572e',
  planeDark: '#2b2135',
};

export const SCORE = {
  ring: 120,
  pickup: 300,
  delivery: 450,
  fuelCan: 60,
  cleanMinute: 90,
  missionBonus: 1500,
};
