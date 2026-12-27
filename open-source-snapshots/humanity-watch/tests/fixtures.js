// 시험용 고정 자료(실제 형식을 흉내 낸 값)
export const ISS_TLE = [
  '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927',
  '2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
];
export const ISS_OMM = {
  OBJECT_NAME: 'ISS (ZARYA)', OBJECT_ID: '1998-067A', EPOCH: '2008-09-20T12:25:40.104192', MEAN_MOTION: 15.72125391,
  ECCENTRICITY: 0.0006703, INCLINATION: 51.6416, RA_OF_ASC_NODE: 247.4627, ARG_OF_PERICENTER: 130.536,
  MEAN_ANOMALY: 325.0288, EPHEMERIS_TYPE: 0, CLASSIFICATION_TYPE: 'U', NORAD_CAT_ID: 25544, ELEMENT_SET_NO: 292,
  REV_AT_EPOCH: 56353, BSTAR: -0.11606e-4, MEAN_MOTION_DOT: -0.00002182, MEAN_MOTION_DDOT: 0,
};
export const QUAKES = {
  type: 'FeatureCollection',
  features: [
    { id: 'us7000test1', properties: { mag: 5.1, place: '<b>테스트</b> 지역', time: Date.now() - 3600e3, url: 'https://earthquake.usgs.gov/', tsunami: 0 }, geometry: { type: 'Point', coordinates: [142.3, 38.1, 30] } },
    { id: 'us7000test2', properties: { mag: 2.7, place: 'Alaska', time: Date.now() - 7200e3, url: 'https://earthquake.usgs.gov/', tsunami: 0 }, geometry: { type: 'Point', coordinates: [-150, 61, 10] } },
  ],
};
export const CREW = { number: 3, people: [
  { name: 'A Astronaut', country: 'USA', spacecraft: 'Crew Dragon', iss: true, position: 'Commander' },
  { name: 'B Cosmonaut', country: 'Russia', spacecraft: 'Soyuz', iss: true },
  { name: 'C Taikonaut', country: 'China', spacecraft: 'Shenzhou', iss: false },
] };
