'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../demo-coordinates.js'), 'utf8'), context);
const coordinates = context.window.CentinelaCoordinates;

function near(actual, expected, tolerance = 0.00001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected} by more than ${tolerance}`);
}

function nearPoint(actual, lat, lon, tolerance) {
  near(actual.lat, lat, tolerance);
  near(actual.lon, lon, tolerance);
}

const fixtures = [
  { name: 'Madrid', lat: 40.4168, lon: -3.7038, zone: 30, hemisphere: 'N', band: 'T' },
  { name: 'Córdoba', lat: 37.909373, lon: -4.777403, zone: 30, hemisphere: 'N', band: 'S' },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093, zone: 56, hemisphere: 'S', band: 'H' },
];

for (const point of fixtures) {
  test(`${point.name}: UTM round trip retains hemisphere and metre precision`, () => {
    const utm = coordinates.utm(point.lat, point.lon);
    assert.equal(utm.zone, point.zone);
    assert.equal(utm.hemisphere, point.hemisphere);
    assert.equal(utm.band, point.band);
    nearPoint(coordinates.fromUTM(utm.zone, utm.x, utm.y, utm.hemisphere), point.lat, point.lon);
  });

  test(`${point.name}: MGRS round trip resolves the latitude band`, () => {
    const reference = coordinates.mgrs(point.lat, point.lon);
    assert.match(reference, new RegExp(`^${point.zone}${point.band} `));
    nearPoint(coordinates.fromMGRS(reference), point.lat, point.lon);
    nearPoint(coordinates.fromMGRS(reference.toLowerCase().replaceAll(' ', '')), point.lat, point.lon);
  });
}

test('UTM central meridian and false northing have independently known values', () => {
  const north = coordinates.utm(0, -3);
  assert.equal(north.zone, 30);
  assert.equal(north.x, 500000);
  assert.equal(north.y, 0);
  nearPoint(coordinates.fromUTM(30, 500000, 0, 'N'), 0, -3);
  nearPoint(coordinates.fromUTM(30, 500000, 10000000, 'S'), 0, -3);
  const east = coordinates.utm(0, 3);
  assert.equal(east.zone, 31);
  assert.equal(coordinates.mgrs(0, 3), '31N EA 00000 00000');
  nearPoint(coordinates.fromMGRS('31NEA0000000000'), 0, 3);
});

test('southern MGRS skips invalid intermediate northing cycles near the date line', () => {
  for (const [lat, lon] of [[-70, -179], [-52, -161], [-52, 172], [-10, 179]]) {
    nearPoint(coordinates.fromMGRS(coordinates.mgrs(lat, lon)), lat, lon, 0.00003);
  }
});

test('UTM accepts lowercase southern hemisphere and rejects invalid zones, extents and hemispheres', () => {
  nearPoint(coordinates.fromUTM('56', '334369', '6250948', 's'), -33.8688, 151.2093);
  for (const zone of [0, 61, 30.5, '', NaN, Infinity]) assert.throws(() => coordinates.fromUTM(zone, 500000, 4500000));
  for (const easting of [99999, 900001, '', null, Infinity]) assert.throws(() => coordinates.fromUTM(30, easting, 4500000));
  for (const northing of [-1, 10000001, '', NaN]) assert.throws(() => coordinates.fromUTM(30, 500000, northing));
  for (const hemisphere of ['', 'W', null]) assert.throws(() => coordinates.fromUTM(30, 500000, 4500000, hemisphere));
  for (const lat of [-80.001, 84.001]) assert.throws(() => coordinates.utm(lat, 0));
});

test('decimal input rejects empty, non-numeric and out-of-bounds coordinates', () => {
  for (const lat of ['', ' ', null, undefined, true, '0x30', NaN, Infinity, 90.001, -90.001]) {
    assert.throws(() => coordinates.parse('dd', { lat, lon: 0 }));
  }
  for (const lon of ['', 'bad', -180.001, 180.001]) assert.throws(() => coordinates.parse('dd', { lat: 0, lon }));
  nearPoint(coordinates.parse('dd', { lat: '90', lon: '-180' }), 90, -180);
  nearPoint(coordinates.parse('dd', { lat: ' 37,909373 ', lon: '-4,777403' }), 37.909373, -4.777403);
});

function dmsInput(overrides = {}) {
  return { latd: '37', latm: '54', lats: '33.7428', lath: 'N', lond: '4', lonm: '46', lons: '38.6508', lonh: 'W', ...overrides };
}

test('DMS supports limits, hemisphere signs and localized fractional seconds', () => {
  nearPoint(coordinates.parse('dms', dmsInput()), 37.909373, -4.777403);
  nearPoint(coordinates.parse('dms', dmsInput({ lath: 's', lonh: 'e', lats: '33,7428' })), -37.909373, 4.777403);
  nearPoint(coordinates.parse('dms', dmsInput({ latd: 90, latm: 0, lats: 0, lond: 180, lonm: 0, lons: 0 })), 90, -180);
  nearPoint(coordinates.parse('dms', dmsInput({ latd: 0, latm: 0, lats: 0, lond: 0, lonm: 0, lons: 0 })), 0, 0);
});

test('DMS rejects invalid minutes, seconds and overflow at poles and longitude limits', () => {
  for (const overrides of [
    { latd: -1 }, { lond: 181 }, { latm: -1 }, { latm: 60 }, { lonm: 60 },
    { lats: -1 }, { lats: 60 }, { lons: 60 }, { latd: 90, lats: 1 },
    { lond: 180, lonm: 1 }, { latd: '' }, { lats: 'NaN' }, { lath: 'E' }, { lonh: 'N' },
  ]) assert.throws(() => coordinates.parse('dms', dmsInput(overrides)), JSON.stringify(overrides));
});

test('DMS formatting carries rounded seconds into minutes and degrees', () => {
  assert.deepEqual(Array.from(coordinates.dms(12 + 59 / 60 + 59.999 / 3600)), [13, 0, '0.00']);
  assert.deepEqual(Array.from(coordinates.dms(-179.9999999)), [180, 0, '0.00']);
  assert.deepEqual(Array.from(coordinates.dms(89.9999999)), [90, 0, '0.00']);
  const [latd, latm, lats] = coordinates.dms(37.909373);
  const [lond, lonm, lons] = coordinates.dms(-4.777403);
  nearPoint(coordinates.parse('dms', dmsInput({ latd, latm, lats, lond, lonm, lons })), 37.909373, -4.777403, 0.000002);
  assert.throws(() => coordinates.dms(Infinity));
});

test('MGRS rejects malformed or impossible grid references', () => {
  for (const reference of ['', '0NEA0000000000', '61NEA0000000000', '31IEA0000000000', '31NEA1', '31NEA123456789012', '31NJA0000000000', '31NEI0000000000', '31NEV0000000000']) {
    assert.throws(() => coordinates.fromMGRS(reference), reference);
  }
});
