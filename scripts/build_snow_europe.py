import bz2
import datetime
import json
import math
import os
import tempfile
import urllib.request

import eccodes
import numpy as np
from PIL import Image

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT_DIR, 'data')


def fetch_bytes(url: str, timeout: int = 30) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': 'Sportdex-SnowGrid/1.0'})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def decode_icon_eu_bz2(url: str):
    raw_bz = fetch_bytes(url)
    grib_bytes = bz2.decompress(raw_bz)
    with tempfile.NamedTemporaryFile(suffix='.grib2', delete=False) as tf:
        tf.write(grib_bytes)
        tmp_path = tf.name
    try:
        with open(tmp_path, 'rb') as f:
            gid = eccodes.codes_grib_new_from_file(f)
            if gid is None:
                raise RuntimeError(f'Empty GRIB2 from {url}')
            try:
                nx = eccodes.codes_get(gid, 'Ni')
                ny = eccodes.codes_get(gid, 'Nj')
                j_pos = eccodes.codes_get(gid, 'jScansPositively')
                vals = eccodes.codes_get_values(gid).reshape((ny, nx))
                if j_pos == 1:
                    vals = np.flipud(vals)
                return vals
            finally:
                eccodes.codes_release(gid)
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass


def find_latest_icon_eu_run():
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    for delta_hours in range(0, 30, 6):
        dt = now_utc - datetime.timedelta(hours=delta_hours)
        run_hour = (dt.hour // 6) * 6
        run_dt = dt.replace(hour=run_hour, minute=0, second=0, microsecond=0)
        hh = f'{run_hour:02d}'
        ymd = run_dt.strftime('%Y%m%d') + hh
        snow_url = f'https://opendata.dwd.de/weather/nwp/icon-eu/grib/{hh}/h_snow/icon-eu_europe_regular-lat-lon_single-level_{ymd}_000_H_SNOW.grib2.bz2'
        temp_url = f'https://opendata.dwd.de/weather/nwp/icon-eu/grib/{hh}/t_2m/icon-eu_europe_regular-lat-lon_single-level_{ymd}_000_T_2M.grib2.bz2'
        hsurf_url = f'https://opendata.dwd.de/weather/nwp/icon-eu/grib/{hh}/hsurf/icon-eu_europe_regular-lat-lon_time-invariant_{ymd}_HSURF.grib2.bz2'
        try:
            req = urllib.request.Request(snow_url, method='HEAD', headers={'User-Agent': 'Sportdex-SnowGrid/1.0'})
            with urllib.request.urlopen(req, timeout=15) as r:
                if r.status == 200:
                    return f'{ymd[:8]} {hh}z', snow_url, temp_url, hsurf_url
        except Exception:
            continue
    raise RuntimeError('No recent DWD ICON-EU run found')


def encode_snow_europe():
    os.makedirs(OUT_DIR, exist_ok=True)
    run_label, snow_url, temp_url, hsurf_url = find_latest_icon_eu_run()
    snow_m = decode_icon_eu_bz2(snow_url)
    temp_k = decode_icon_eu_bz2(temp_url)
    hsurf_m = decode_icon_eu_bz2(hsurf_url)

    ny, nx = snow_m.shape
    cm = np.where(np.isfinite(snow_m) & (snow_m > 0), snow_m * 100.0, 0.0)
    r = np.where(cm <= 0.05, 0, np.clip(np.round(np.power(np.minimum(500.0, cm) / 500.0, 1.0 / 2.2) * 255.0), 1, 255)).astype(np.uint8)

    temp_c = np.where(np.isfinite(temp_k) & (temp_k > 50.0), temp_k - 273.15, 0.0)
    g = np.clip(np.round(((np.clip(temp_c, -45.0, 40.0) + 45.0) / 85.0) * 255.0), 0, 255).astype(np.uint8)

    b = np.clip(np.round(np.maximum(0.0, hsurf_m) / 25.0), 0, 255).astype(np.uint8)
    a = np.full((ny, nx), 255, dtype=np.uint8)

    rgba = np.stack([r, g, b, a], axis=-1)
    out_png = os.path.join(OUT_DIR, 'snow-europe.png')
    Image.fromarray(rgba, mode='RGBA').save(out_png, optimize=True)

    meta_path = os.path.join(OUT_DIR, 'snow-meta.json')
    meta = {}
    if os.path.exists(meta_path):
        with open(meta_path, 'r', encoding='utf-8') as f:
            meta = json.load(f)
    meta['updatedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')
    meta['europe'] = {
        'source': 'DWD ICON-EU 7km',
        'run': run_label,
        'file': 'data/snow-europe.png',
        'width': int(nx),
        'height': int(ny),
        'latNorth': 70.5,
        'latSouth': 29.5,
        'lonWest': -23.5,
        'lonEast': 62.5
    }
    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump(meta, f, indent=2)
        f.write('\n')
    print(f'Built {out_png} ({os.path.getsize(out_png) // 1024} KB, {nx}x{ny}, {run_label})')


if __name__ == '__main__':
    encode_snow_europe()
