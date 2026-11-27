import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT_DIR = path.join(ROOT_DIR, 'data');

function readSignMagnitude(buf, bitOffset, numBits) {
  let raw = 0;
  for (let i = 0; i < numBits; i++) {
    const byteIdx = (bitOffset + i) >> 3;
    const bitIdx = 7 - ((bitOffset + i) & 7);
    raw = (raw * 2) + ((buf[byteIdx] >> bitIdx) & 1);
  }
  const signMask = Math.pow(2, numBits - 1);
  if (raw >= signMask) return -(raw - signMask);
  return raw;
}

class BitReader {
  constructor(buf, byteOffset = 0) {
    this.buf = buf;
    this.bitPos = byteOffset * 8;
  }
  readBits(n) {
    if (n <= 0) return 0;
    let val = 0;
    for (let i = 0; i < n; i++) {
      const byteIdx = this.bitPos >> 3;
      const bitIdx = 7 - (this.bitPos & 7);
      val = (val * 2) + ((this.buf[byteIdx] >> bitIdx) & 1);
      this.bitPos++;
    }
    return val;
  }
  readSignMagnitudeBits(n) {
    const raw = this.readBits(n);
    const signMask = Math.pow(2, n - 1);
    return raw >= signMask ? -(raw - signMask) : raw;
  }
  alignByte() {
    const rem = this.bitPos & 7;
    if (rem !== 0) this.bitPos += (8 - rem);
  }
}

export function decodeGrib2Messages(buffer) {
  const results = [];
  let offset = 0;
  while (offset + 16 < buffer.length) {
    if (buffer.subarray(offset, offset + 4).toString('ascii') !== 'GRIB') {
      const next = buffer.indexOf('GRIB', offset + 1, 'ascii');
      if (next < 0) break;
      offset = next;
    }
    const totalLen = Number(buffer.readBigUInt64BE(offset + 8));
    if (totalLen <= 16 || offset + totalLen > buffer.length) break;

    let pos = offset + 16;
    let sec1 = null;
    let sec3 = null;
    let sec4 = null;
    let sec5 = null;
    let sec6 = null;
    let sec7 = null;

    while (pos + 5 <= offset + totalLen) {
      if (buffer.subarray(pos, pos + 4).toString('ascii') === '7777') break;
      const slen = buffer.readUInt32BE(pos);
      if (slen < 5 || pos + slen > offset + totalLen) break;
      const snum = buffer[pos + 4];
      const sec = buffer.subarray(pos, pos + slen);
      if (snum === 1) {
        sec1 = {
          year: sec.readUInt16BE(12),
          month: sec[14],
          day: sec[15],
          hour: sec[16]
        };
      } else if (snum === 3) {
        const tmpl = sec.readUInt16BE(12);
        const nx = sec.readUInt32BE(30);
        const ny = sec.readUInt32BE(34);
        const lat0 = sec.readInt32BE(46) / 1e6;
        const lon0 = sec.readInt32BE(50) / 1e6;
        const lat1 = sec.readInt32BE(55) / 1e6;
        const lon1 = sec.readInt32BE(59) / 1e6;
        const scan = sec[71];
        sec3 = { tmpl, nx, ny, lat0, lon0, lat1, lon1, scan };
      } else if (snum === 4) {
        sec4 = { cat: sec[9], param: sec[10], surfaceType: sec[22] };
      } else if (snum === 5) {
        sec5 = sec;
      } else if (snum === 6) {
        sec6 = sec;
      } else if (snum === 7) {
        sec7 = sec;
      }
      pos += slen;
    }

    if (sec3 && sec4 && sec5 && sec7) {
      const values = decodeGridValues(sec3, sec5, sec6, sec7);
      results.push({ sec1, sec3, sec4, values });
    }
    offset += totalLen;
  }
  return results;
}

function decodeGridValues(sec3, sec5, sec6, sec7) {
  const totalPts = sec3.nx * sec3.ny;
  const nVals = sec5.readUInt32BE(5);
  const tmpl = sec5.readUInt16BE(9);
  const refVal = sec5.readFloatBE(11);
  const binScale = readSignMagnitude(sec5, 15 * 8, 16);
  const decScale = readSignMagnitude(sec5, 17 * 8, 16);
  const nBitsVal = sec5[19];

  const binFactor = Math.pow(2, binScale);
  const decFactor = Math.pow(10, decScale);
  const scaleBack = (x) => (refVal + x * binFactor) / decFactor;

  const packed = new Float32Array(nVals);
  const br = new BitReader(sec7, 5);

  if (tmpl === 0) {
    for (let i = 0; i < nVals; i++) {
      packed[i] = nBitsVal === 0 ? scaleBack(0) : scaleBack(br.readBits(nBitsVal));
    }
  } else if (tmpl === 2 || tmpl === 3) {
    const ng = sec5.readUInt32BE(31);
    const refGroupWidth = sec5[35];
    const nBitsGroupWidth = sec5[36];
    const refGroupLen = sec5.readUInt32BE(37);
    const incGroupLen = sec5[41];
    const trueLastLen = sec5.readUInt32BE(42);
    const nBitsGroupLen = sec5[46];

    let order = 0;
    let extraOctets = 0;
    const hInit = [];
    let sdMin = 0;

    if (tmpl === 3) {
      order = sec5[47];
      extraOctets = sec5[48];
      if (ng > 0 && extraOctets > 0) {
        const extraBits = extraOctets * 8;
        for (let k = 0; k < order; k++) {
          hInit.push(br.readBits(extraBits));
        }
        sdMin = br.readSignMagnitudeBits(extraBits);
        br.alignByte();
      }
    }

    if (ng === 0) {
      packed.fill(scaleBack(0));
    } else {
      const groupRefs = new Int32Array(ng);
      for (let g = 0; g < ng; g++) groupRefs[g] = br.readBits(nBitsVal);
      br.alignByte();

      const groupWidths = new Uint8Array(ng);
      for (let g = 0; g < ng; g++) groupWidths[g] = refGroupWidth + br.readBits(nBitsGroupWidth);
      br.alignByte();

      const groupLens = new Uint32Array(ng);
      for (let g = 0; g < ng; g++) {
        const rawLen = br.readBits(nBitsGroupLen);
        groupLens[g] = (g === ng - 1) ? trueLastLen : (refGroupLen + rawLen * incGroupLen);
      }
      br.alignByte();

      const ints = new Float64Array(nVals);
      let idx = 0;
      for (let g = 0; g < ng; g++) {
        const w = groupWidths[g];
        const l = groupLens[g];
        const gref = groupRefs[g];
        for (let k = 0; k < l && idx < nVals; k++) {
          ints[idx++] = w === 0 ? gref : (gref + br.readBits(w));
        }
      }

      if (tmpl === 3 && order === 1) {
        if (nVals > 0) ints[0] = hInit[0];
        for (let i = 1; i < nVals; i++) {
          ints[i] = ints[i] + sdMin + ints[i - 1];
        }
      } else if (tmpl === 3 && order === 2) {
        if (nVals > 0) ints[0] = hInit[0];
        if (nVals > 1) ints[1] = hInit[1];
        for (let i = 2; i < nVals; i++) {
          ints[i] = ints[i] + sdMin + 2 * ints[i - 1] - ints[i - 2];
        }
      }

      for (let i = 0; i < nVals; i++) {
        packed[i] = scaleBack(ints[i]);
      }
    }
  } else {
    throw new Error(`Unsupported GRIB2 Section 5 template ${tmpl}`);
  }

  const out = new Float32Array(totalPts);
  out.fill(NaN);
  const bitmapInd = sec6 ? sec6[5] : 255;
  if (bitmapInd === 0 && sec6 && sec6.length > 6) {
    const bm = sec6.subarray(6);
    let pIdx = 0;
    for (let i = 0; i < totalPts; i++) {
      const bit = (bm[i >> 3] >> (7 - (i & 7))) & 1;
      if (bit === 1 && pIdx < nVals) {
        out[i] = packed[pIdx++];
      }
    }
  } else {
    const copyLen = Math.min(totalPts, nVals);
    for (let i = 0; i < copyLen; i++) out[i] = packed[i];
  }
  return out;
}

// Pure Node CRC32 + RGBA PNG encoder
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const tBuf = Buffer.from(type, 'ascii');
  const len = Buffer.allocUnsafe(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([tBuf, data]);
  const crc = Buffer.allocUnsafe(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

export function encodeRgbaPng(width, height, rgba) {
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.allocUnsafe((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOut = y * (stride + 1);
    raw[rowOut] = 1; // Sub filter yields tiny compressed global fields
    const srcOff = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? rgba[srcOff + x - 4] : 0;
      raw[rowOut + 1 + x] = (rgba[srcOff + x] - left) & 0xff;
    }
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

export function encodeSnowCmByte(cm) {
  if (!Number.isFinite(cm) || cm <= 0.05) return 0;
  return Math.max(1, Math.min(255, Math.round(Math.pow(Math.min(500, cm) / 500, 1 / 2.2) * 255)));
}

export function encodeTempCByte(tempC) {
  if (!Number.isFinite(tempC)) return 128;
  return Math.max(0, Math.min(255, Math.round(((Math.max(-45, Math.min(40, tempC)) + 45) / 85) * 255)));
}

export function encodeElevByte(elevM) {
  if (!Number.isFinite(elevM) || elevM <= 0) return 0;
  return Math.max(0, Math.min(255, Math.round(elevM / 25)));
}

async function fetchLatestGfsRun() {
  const dirHtml = await (await fetch('https://nomads.ncep.noaa.gov/pub/data/nccf/com/gfs/prod/')).text();
  const dates = [...dirHtml.matchAll(/href="(gfs\.\d{8})\/"/g)].map(m => m[1]).sort();
  if (!dates.length) throw new Error('No NOMADS GFS dates found');

  for (let dIdx = dates.length - 1; dIdx >= Math.max(0, dates.length - 2); dIdx--) {
    const latestD = dates[dIdx];
    const hrsHtml = await (await fetch(`https://nomads.ncep.noaa.gov/pub/data/nccf/com/gfs/prod/${latestD}/`)).text();
    const hrs = [...hrsHtml.matchAll(/href="(\d{2})\/"/g)].map(m => m[1]).sort();
    for (let hIdx = hrs.length - 1; hIdx >= 0; hIdx--) {
      const hr = hrs[hIdx];
      const url = `https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl?file=gfs.t${hr}z.pgrb2.0p25.f000&var_SNOD=on&var_TMP=on&var_HGT=on&lev_surface=on&lev_2_m_above_ground=on&dir=%2F${latestD}%2F${hr}%2Fatmos`;
      const res = await fetch(url);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.subarray(0, 4).toString('ascii') === 'GRIB') {
          return { dateStr: latestD, hourStr: hr, buf };
        }
      }
    }
  }
  throw new Error('Could not fetch recent NOMADS GFS GRIB2 bundle');
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const { dateStr, hourStr, buf } = await fetchLatestGfsRun();
  const msgs = decodeGrib2Messages(buf);

  const snodMsg = msgs.find(m => m.sec4.cat === 1 && m.sec4.param === 11);
  const tmp2mMsg = msgs.find(m => m.sec4.cat === 0 && m.sec4.param === 0 && m.sec4.surfaceType === 103);
  const hgtMsg = msgs.find(m => m.sec4.cat === 3 && m.sec4.param === 5 && m.sec4.surfaceType === 1);
  if (!snodMsg || !tmp2mMsg || !hgtMsg) {
    throw new Error(`Missing required GFS fields: SNOD=${!!snodMsg} TMP2M=${!!tmp2mMsg} HGT=${!!hgtMsg}`);
  }

  const nx = snodMsg.sec3.nx; // 1440 (0.25 deg)
  const ny = snodMsg.sec3.ny; // 721  (+90..-90)
  const rgba = new Uint8Array(nx * ny * 4);

  // Shift lon [0..360) -> [-180..+180) so Prime Meridian (France/Spain/UK) sits seamlessly inside image
  const halfNx = Math.floor(nx / 2);
  for (let row = 0; row < ny; row++) {
    const rowOff = row * nx;
    for (let dstCol = 0; dstCol < nx; dstCol++) {
      const srcCol = (dstCol + halfNx) % nx;
      const sIdx = rowOff + srcCol;
      const snowM = snodMsg.values[sIdx];
      const tempK = tmp2mMsg.values[sIdx];
      const elevM = hgtMsg.values[sIdx];

      const cm = Number.isFinite(snowM) && snowM > 0 ? snowM * 100 : 0;
      const tempC = Number.isFinite(tempK) && tempK > 50 ? (tempK - 273.15) : NaN;
      const pIdx = (rowOff + dstCol) * 4;
      rgba[pIdx] = encodeSnowCmByte(cm);
      rgba[pIdx + 1] = encodeTempCByte(tempC);
      rgba[pIdx + 2] = encodeElevByte(elevM);
      rgba[pIdx + 3] = 255; // Immer A=255 um HTML5-Canvas-Premultiplikation zu verhindern!
    }
  }

  const pngBuf = encodeRgbaPng(nx, ny, rgba);
  const pngPath = path.join(OUT_DIR, 'snow-global.png');
  fs.writeFileSync(pngPath, pngBuf);

  const meta = {
    updatedAt: new Date().toISOString(),
    global: {
      source: 'NOAA GFS 0.25deg',
      run: `${dateStr} ${hourStr}z`,
      file: 'data/snow-global.png',
      width: nx,
      height: ny,
      latNorth: 90,
      latSouth: -90,
      lonWest: -180,
      lonEast: 180
    }
  };
  fs.writeFileSync(path.join(OUT_DIR, 'snow-meta.json'), JSON.stringify(meta, null, 2) + '\n');

  // Print quick sanity sample points
  const sampleAt = (name, lat, lon) => {
    const row = Math.round(((90 - lat) / 180) * (ny - 1));
    const col = Math.round(((lon + 180) / 360) * nx) % nx;
    const srcCol = (col + halfNx) % nx;
    const i = row * nx + srcCol;
    const cm = Number.isFinite(snodMsg.values[i]) ? +(snodMsg.values[i] * 100).toFixed(1) : 0;
    const tC = Number.isFinite(tmp2mMsg.values[i]) ? +(tmp2mMsg.values[i] - 273.15).toFixed(1) : NaN;
    const el = Math.round(hgtMsg.values[i] || 0);
    return `${name}: ${cm}cm, ${tC}C, ${el}m`;
  };
  console.log('Built', pngPath, `${Math.round(pngBuf.length / 1024)} KB`, `${nx}x${ny}`, meta.global.run);
  console.log('Samples:', [
    sampleAt('Wien', 48.21, 16.37),
    sampleAt('Chamonix', 45.92, 6.87),
    sampleAt('Tatras', 49.15, 20.1),
    sampleAt('Everest', 27.99, 86.93),
    sampleAt('MtFuji', 35.36, 138.73),
    sampleAt('FitzRoy', -49.27, -73.04),
    sampleAt('Sahara', 23.0, 12.0)
  ].join(' | '));
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build-snow-grid.mjs')) {
  run().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
