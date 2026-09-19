/* WGS84 conversions ported from the official app's coordinate converters. */
(() => {
  const a = 6378137, e = .00669438, k = .9996, ep = e / (1 - e), rad = Math.PI / 180;
  const bands = 'CDEFGHJKLMNPQRSTUVWX', rows = 'ABCDEFGHJKLMNPQRSTUV', columns = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'];
  function number(value) {
    if (typeof value === 'number') return value;
    if (typeof value !== 'string') return NaN;
    const text = value.trim().replace(',', '.');
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ? Number(text) : NaN;
  }
  function valid(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw Error('Coordenadas no válidas');
    return { lat, lon };
  }
  function utm(lat, lon) {
    valid(lat, lon);
    if (lat < -80 || lat > 84) throw Error('UTM admite latitudes entre −80° y 84°');
    const zone = Math.min(60, Math.floor((lon + 180) / 6) + 1), p = lat * rad, origin = (zone - 1) * 6 - 177;
    const n = a / Math.sqrt(1 - e * Math.sin(p) ** 2), t = Math.tan(p) ** 2, c = ep * Math.cos(p) ** 2, q = Math.cos(p) * (lon - origin) * rad;
    const m = a * ((1 - e / 4 - 3 * e ** 2 / 64 - 5 * e ** 3 / 256) * p - (3 * e / 8 + 3 * e ** 2 / 32 + 45 * e ** 3 / 1024) * Math.sin(2 * p) + (15 * e ** 2 / 256 + 45 * e ** 3 / 1024) * Math.sin(4 * p) - 35 * e ** 3 / 3072 * Math.sin(6 * p));
    const x = k * n * (q + (1 - t + c) * q ** 3 / 6 + (5 - 18 * t + t ** 2 + 72 * c - 58 * ep) * q ** 5 / 120) + 500000;
    const y = k * (m + n * Math.tan(p) * (q ** 2 / 2 + (5 - t + 9 * c + 4 * c ** 2) * q ** 4 / 24 + (61 - 58 * t + t ** 2 + 600 * c - 330 * ep) * q ** 6 / 720)) + (lat < 0 ? 10000000 : 0);
    return { zone, x: Math.round(x), y: Math.round(y), hemisphere: lat < 0 ? 'S' : 'N', band: bands[Math.min(19, Math.floor((lat + 80) / 8))] };
  }
  function fromUTM(zone, x, y, hemisphere = 'N') {
    zone = number(zone); x = number(x); y = number(y);
    hemisphere = String(hemisphere).trim().toUpperCase();
    if (!['N', 'S'].includes(hemisphere) || !Number.isInteger(zone) || zone < 1 || zone > 60 || !Number.isFinite(x) || x < 100000 || x > 900000 || !Number.isFinite(y) || y < 0 || y > 10000000) throw Error('Coordenadas UTM no válidas');
    const e1 = (1 - Math.sqrt(1 - e)) / (1 + Math.sqrt(1 - e));
    const mu = (y - (hemisphere === 'S' ? 10000000 : 0)) / k / (a * (1 - e / 4 - 3 * e ** 2 / 64 - 5 * e ** 3 / 256));
    const p = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu);
    const n = a / Math.sqrt(1 - e * Math.sin(p) ** 2), t = Math.tan(p) ** 2, c = ep * Math.cos(p) ** 2, r = a * (1 - e) / (1 - e * Math.sin(p) ** 2) ** 1.5, d = (x - 500000) / (n * k);
    const lat = (p - n * Math.tan(p) / r * (d ** 2 / 2 - (5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * ep) * d ** 4 / 24 + (61 + 90 * t + 298 * c + 45 * t ** 2 - 252 * ep - 3 * c ** 2) * d ** 6 / 720)) / rad;
    const lon = (zone - 1) * 6 - 177 + (d - (1 + 2 * t + c) * d ** 3 / 6 + (5 - 2 * c + 28 * t - 3 * c ** 2 + 8 * ep + 24 * t ** 2) * d ** 5 / 120) / Math.cos(p) / rad;
    return valid(lat, lon);
  }
  function mgrs(lat, lon) {
    const u = utm(lat, lon), col = columns[(u.zone - 1) % 3][Math.floor(u.x / 100000) - 1], row = rows[(Math.floor(u.y / 100000) + (u.zone % 2 === 0 ? 5 : 0)) % 20];
    return `${u.zone}${u.band} ${col}${row} ${String(u.x % 100000).padStart(5, '0')} ${String(u.y % 100000).padStart(5, '0')}`;
  }
  function fromMGRS(value) {
    const match = String(value).toUpperCase().replace(/\s/g, '').match(/^(\d{1,2})([C-HJ-NP-X])([A-HJ-NP-Z])([A-HJ-NP-V])(\d{0,10})$/);
    if (!match || match[5].length % 2) throw Error('Coordenadas MGRS no válidas');
    const [, z, band, col, row, digits] = match, zone = Number(z), cols = columns[(zone - 1) % 3], precision = digits.length / 2, scale = 10 ** (5 - precision);
    if (zone < 1 || zone > 60 || !cols.includes(col)) throw Error('Coordenadas MGRS no válidas');
    const x = (cols.indexOf(col) + 1) * 100000 + Number(digits.slice(0, precision)) * scale;
    let y = ((rows.indexOf(row) - (zone % 2 === 0 ? 5 : 0) + 20) % 20) * 100000 + Number(digits.slice(precision)) * scale;
    const min = -80 + bands.indexOf(band) * 8, max = band === 'X' ? 84 : min + 8;
    while (y <= 10000000) {
      // A row repeats every 2,000 km. Early southern candidates may project
      // beyond the poles/antimeridian; continue to the candidate in this band.
      try {
        const point = fromUTM(zone, x, y, band >= 'N' ? 'N' : 'S');
        if (point.lat >= min - .0001 && point.lat <= max + .0001) return point;
      } catch { /* Try the next northing cycle before rejecting the reference. */ }
      y += 2000000;
    }
    throw Error('Coordenadas MGRS no válidas');
  }
  function dms(value) {
    if (!Number.isFinite(value)) throw Error('Coordenadas no válidas');
    const centiseconds = Math.round(Math.abs(value) * 360000), degrees = Math.floor(centiseconds / 360000), minutes = Math.floor(centiseconds % 360000 / 6000);
    return [degrees, minutes, ((centiseconds % 6000) / 100).toFixed(2)];
  }
  function parse(format, values) {
    if (format === 'utm') return fromUTM(values.zone, values.x, values.y, values.hemisphere);
    if (format === 'mgrs') return fromMGRS(values.mgrs);
    if (format === 'dms') {
      const value = (prefix, limit) => {
        const d = number(values[prefix + 'd']), m = number(values[prefix + 'm']), s = number(values[prefix + 's']), h = String(values[prefix + 'h']).trim().toUpperCase();
        if (![d,m,s].every(Number.isFinite) || d < 0 || d > limit || m < 0 || m >= 60 || s < 0 || s >= 60 || !(prefix === 'lat' ? ['N', 'S'] : ['E', 'W']).includes(h)) throw Error('Coordenadas no válidas');
        return (d + m / 60 + s / 3600) * (['S', 'W'].includes(h) ? -1 : 1);
      };
      return valid(value('lat',90), value('lon',180));
    }
    return valid(number(values.lat), number(values.lon));
  }
  window.CentinelaCoordinates = { utm, fromUTM, mgrs, fromMGRS, dms, parse };
})();
