import bz2
import datetime
import json
import os
import re
import tempfile
import urllib.parse
import urllib.request

import eccodes
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT_DIR, 'data')

DWD_ICON_EU_BASE = 'https://opendata.dwd.de/weather/nwp/v1/m/icon-eu/p'
GRID_WIDTH = 1377
GRID_HEIGHT = 657
LAT_NORTH = 70.5
LAT_SOUTH = 29.5
LON_WEST = -23.5
LON_EAST = 62.5


def fetch_bytes(url: str, timeout: int = 45) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': 'Sportdex-SnowGrid/1.0'})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def decode_icon_eu_grib(url: str) -> np.ndarray:
    raw_bytes = fetch_bytes(url)
    grib_bytes = bz2.decompress(raw_bytes) if raw_bytes[:4] != b'GRIB' else raw_bytes
    with tempfile.NamedTemporaryFile(suffix='.grib2', delete=False) as tf:
        tf.write(grib_bytes)
        tmp_path = tf.name
    try:
        with open(tmp_path, 'rb') as f:
            gid = eccodes.codes_grib_new_from_file(f)
            if gid is None:
                raise RuntimeError(f'Empty GRIB2 from {url}')
            try:
                vals = eccodes.codes_get_values(gid).astype(np.float64, copy=False)
                try:
                    missing_val = eccodes.codes_get(gid, 'missingValue')
                except Exception:
                    missing_val = 9999.0
                vals = np.where((vals == missing_val) | (np.abs(vals) > 1e15), np.nan, vals)
                try:
                    grid_type = eccodes.codes_get(gid, 'gridType')
                except Exception:
                    grid_type = ''
                if grid_type == 'regular_ll':
                    nx = eccodes.codes_get(gid, 'Ni')
                    ny = eccodes.codes_get(gid, 'Nj')
                    j_pos = eccodes.codes_get(gid, 'jScansPositively')
                    arr = vals.reshape((ny, nx))
                    if j_pos == 1:
                        arr = np.flipud(arr)
                    return arr
                return vals
            finally:
                eccodes.codes_release(gid)
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass


def build_v1_param_url(param: str, run_slug: str) -> str:
    encoded_slug = urllib.parse.quote(run_slug.rstrip('/'), safe='-T')
    return f'{DWD_ICON_EU_BASE}/{param}/r/{encoded_slug}/s/PT000H00M.grib2'


def list_candidate_v1_runs() -> list[str]:
    runs: list[str] = []
    try:
        index_html = fetch_bytes(f'{DWD_ICON_EU_BASE}/H_SNOW/r/', timeout=20).decode('utf-8', errors='ignore')
        raw_matches = re.findall(r'href="(20\d{2}-\d{2}-\d{2}T\d{2}(?::|%3A)\d{2})/"', index_html)
        decoded = sorted({urllib.parse.unquote(m) for m in raw_matches}, reverse=True)
        runs.extend(decoded)
    except Exception:
        pass

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    for delta_hours in range(0, 33, 3):
        dt = now_utc - datetime.timedelta(hours=delta_hours)
        run_hour = (dt.hour // 3) * 3
        run_dt = dt.replace(hour=run_hour, minute=0, second=0, microsecond=0)
        slug = run_dt.strftime('%Y-%m-%dT%H:00')
        if slug not in runs:
            runs.append(slug)
    return runs


def find_latest_icon_eu_run():
    required_params = ('H_SNOW', 'T_2M', 'HSURF', 'CLAT', 'CLON')
    for run_slug in list_candidate_v1_runs():
        urls = {param: build_v1_param_url(param, run_slug) for param in required_params}
        all_ok = True
        for param in ('H_SNOW', 'T_2M', 'HSURF', 'CLAT', 'CLON'):
            try:
                req = urllib.request.Request(urls[param], method='HEAD', headers={'User-Agent': 'Sportdex-SnowGrid/1.0'})
                with urllib.request.urlopen(req, timeout=15) as r:
                    if r.status != 200:
                        all_ok = False
                        break
            except Exception:
                all_ok = False
                break
        if all_ok:
            label = f"{run_slug[:10].replace('-', '')} {run_slug[11:13]}z"
            return label, urls['H_SNOW'], urls['T_2M'], urls['HSURF'], urls['CLAT'], urls['CLON']
    raise RuntimeError('No recent DWD ICON-EU v1 run found')


def remap_unstructured_to_regular_grid(clat: np.ndarray, clon: np.ndarray) -> np.ndarray:
    clat_rad = np.radians(clat)
    clon_rad = np.radians(((clon + 180.0) % 360.0) - 180.0)
    src_xyz = np.column_stack([
        np.cos(clat_rad) * np.cos(clon_rad),
        np.cos(clat_rad) * np.sin(clon_rad),
        np.sin(clat_rad)
    ])

    target_lats = np.linspace(LAT_NORTH, LAT_SOUTH, GRID_HEIGHT)
    target_lons = np.linspace(LON_WEST, LON_EAST, GRID_WIDTH)
    lon_grid, lat_grid = np.meshgrid(target_lons, target_lats)
    t_lat_rad = np.radians(lat_grid.ravel())
    t_lon_rad = np.radians(lon_grid.ravel())
    dst_xyz = np.column_stack([
        np.cos(t_lat_rad) * np.cos(t_lon_rad),
        np.cos(t_lat_rad) * np.sin(t_lon_rad),
        np.sin(t_lat_rad)
    ])

    tree = cKDTree(src_xyz)
    _, nn_idx = tree.query(dst_xyz, workers=-1)
    return nn_idx


def encode_snow_europe():
    os.makedirs(OUT_DIR, exist_ok=True)
    run_label, snow_url, temp_url, hsurf_url, clat_url, clon_url = find_latest_icon_eu_run()

    snow_raw = decode_icon_eu_grib(snow_url)
    temp_raw = decode_icon_eu_grib(temp_url)
    hsurf_raw = decode_icon_eu_grib(hsurf_url)

    if snow_raw.ndim == 2:
        snow_m = snow_raw
        temp_k = temp_raw
        hsurf_m = hsurf_raw
        ny, nx = snow_m.shape
    else:
        clat = decode_icon_eu_grib(clat_url)
        clon = decode_icon_eu_grib(clon_url)
        nn_idx = remap_unstructured_to_regular_grid(clat, clon)
        ny, nx = GRID_HEIGHT, GRID_WIDTH
        snow_m = snow_raw[nn_idx].reshape((ny, nx))
        temp_k = temp_raw[nn_idx].reshape((ny, nx))
        hsurf_m = hsurf_raw[nn_idx].reshape((ny, nx))

    cm = np.where(np.isfinite(snow_m) & (snow_m > 0), snow_m * 100.0, 0.0)
    r = np.where(cm <= 0.05, 0, np.clip(np.round(np.power(np.minimum(500.0, cm) / 500.0, 1.0 / 2.2) * 255.0), 1, 255)).astype(np.uint8)

    temp_c = np.where(np.isfinite(temp_k) & (temp_k > 50.0), temp_k - 273.15, 0.0)
    g = np.clip(np.round(((np.clip(temp_c, -45.0, 40.0) + 45.0) / 85.0) * 255.0), 0, 255).astype(np.uint8)

    elev = np.where(np.isfinite(hsurf_m), np.maximum(0.0, hsurf_m), 0.0)
    b = np.clip(np.round(elev / 25.0), 0, 255).astype(np.uint8)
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
        'latNorth': LAT_NORTH,
        'latSouth': LAT_SOUTH,
        'lonWest': LON_WEST,
        'lonEast': LON_EAST
    }
    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump(meta, f, indent=2)
        f.write('\n')
    print(f'Built {out_png} ({os.path.getsize(out_png) // 1024} KB, {nx}x{ny}, {run_label})')


if __name__ == '__main__':
    encode_snow_europe()
