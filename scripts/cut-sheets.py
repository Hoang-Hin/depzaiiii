"""Cắt sheet 3x3 (assets-src/<id>.png) thành ảnh nguyên liệu có tên, theo scripts/sheets.json.

  python scripts/cut-sheets.py            # tất cả món
  python scripts/cut-sheets.py pho        # một món

Xuất vào public/assets/foods/<id>/:
  parts/<tên>.webp   ảnh cắt sát từng nguyên liệu (để xem / dùng lại)
  <tên>.webp         layer canvas 1200x1200 (khi có w trong sheets.json)
  complete.webp, thumbnail.webp
Cuối cùng in bounds (top/bottom 0–1) của complete để chép vào foods.json.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SPEC = json.loads((ROOT / 'scripts' / 'sheets.json').read_text(encoding='utf-8'))
COLS, ROWS = SPEC['grid']
C = SPEC['canvas']


def pieces_by_cell(rgba):
    """Tách vật thể thật khỏi nhiễu alpha, gom thành từng mảnh và gán vào ô lưới."""
    a = rgba[..., 3]
    h, w = a.shape
    seed = ndi.binary_opening(a >= 150, structure=np.ones((3, 3)), iterations=2)
    lab, n = ndi.label(seed)
    sizes = ndi.sum(seed, lab, range(1, n + 1))
    keep = np.isin(lab, np.nonzero(sizes >= 300)[0] + 1)
    # nối các mẩu gần nhau (hành lá, lát ớt) thành một mảnh
    merged, m = ndi.label(ndi.binary_dilation(keep, iterations=12))
    cells = {}
    for i, sl in enumerate(ndi.find_objects(merged), 1):
        region = (merged[sl] == i) & keep[sl]
        area = int(region.sum())
        if area < 1500:
            continue
        ys, xs = np.nonzero(region)
        cy, cx = ys.mean() + sl[0].start, xs.mean() + sl[1].start
        cell = int(min(cy * ROWS // h, ROWS - 1) * COLS + min(cx * COLS // w, COLS - 1))
        mask = np.zeros_like(keep)
        mask[sl] = region
        cells.setdefault(cell, []).append((sl[0].start, area, mask))
    return cells


def cut(rgba, cells, cell, pick=None):
    items = cells.get(cell)
    if not items:
        raise SystemExit(f'  ! ô {cell} không có vật thể')
    big = max(i[1] for i in items)
    items = sorted([i for i in items if i[1] >= big * 0.05], key=lambda i: i[0])
    masks = [items[pick][2]] if pick is not None else [i[2] for i in items]
    m = np.logical_or.reduce(masks)
    ys, xs = np.nonzero(m)
    y0, y1 = max(ys.min() - 6, 0), ys.max() + 7
    x0, x1 = max(xs.min() - 6, 0), xs.max() + 7
    out = rgba[y0:y1, x0:x1].copy()
    keep = ndi.binary_dilation(m[y0:y1, x0:x1], iterations=4)
    out[..., 3] = np.where(keep, out[..., 3], 0)
    out[out[..., 3] < 20, 3] = 0
    ys, xs = np.nonzero(out[..., 3])
    return Image.fromarray(out[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')


def resize(im, width):
    hgt = max(1, round(im.height * width / im.width))
    return im.convert('RGBa').resize((width, hgt), Image.LANCZOS).convert('RGBA')


S = SPEC.get('scale', 1)  # thu nhỏ toàn bộ bố cục quanh tâm (0.5, 0.55)


def place(im, p):
    w = round(p['w'] * S * C)
    part = resize(im, w)
    canvas = Image.new('RGBA', (C, C), (0, 0, 0, 0))
    cx = 0.5 + (p.get('cx', 0.5) - 0.5) * S
    cy = 0.55 + (p.get('cy', 0.5) - 0.55) * S
    x = round(cx * C - part.width / 2)
    y = round(cy * C - part.height / 2)
    canvas.alpha_composite(part, (x, y))
    return canvas, (x / C, y / C, (x + part.width) / C, (y + part.height) / C)


def update_manifest(dish, boxes, bounds):
    """Ghi bounds + hotspot (mép trái/phải của nguyên liệu) vào src/data/foods.json nếu món đã có."""
    path = ROOT / 'src' / 'data' / 'foods.json'
    data = json.loads(path.read_text(encoding='utf-8'))
    food = next((f for f in data['foods'] if f['id'] == dish), None)
    if not food:
        print(f'  (foods.json chưa có món "{dish}": thêm object món rồi chạy lại để tự điền bounds/hotspot)')
        return
    food['bounds'] = {'top': round(bounds[0], 3), 'bottom': round(bounds[1], 3)}
    for layer in food['layers']:
        b = boxes.get(layer['id'])
        if not b or 'hotspot' not in layer:
            continue
        x0, y0, x1, y1 = b
        right = layer['hotspot']['x'] > 0.5
        inset = (x1 - x0) * 0.12
        layer['hotspot'] = {'x': round(x1 - inset if right else x0 + inset, 3), 'y': round((y0 + y1) / 2, 3)}
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('  → đã cập nhật bounds/hotspot trong foods.json')


def save(im, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, 'WEBP', quality=88, method=4)


def run(dish, cfg):
    src = ROOT / 'assets-src' / f'{dish}.png'
    out = ROOT / 'public' / 'assets' / 'foods' / dish
    rgba = np.array(Image.open(src).convert('RGBA'))
    cells = pieces_by_cell(rgba)
    print(f'{dish}: ô có vật thể {sorted(cells)}', flush=True)
    boxes = {}
    for name, p in cfg['parts'].items():
        im = cut(rgba, cells, p['cell'], p.get('pick'))
        save(im, out / 'parts' / f'{name}.webp')
        if 'w' in p:
            canvas, boxes[name] = place(im, p)
            save(canvas, out / f'{name}.webp')
        print(f'  {name:14} {im.width}x{im.height}' + ('' if 'w' in p else '  (chỉ parts/)'), flush=True)
    comp = cut(rgba, cells, cfg['complete']['cell'])
    save(comp, out / 'parts' / 'complete.webp')
    canvas, boxes['complete'] = place(comp, cfg['complete'])
    save(canvas, out / 'complete.webp')
    bounds = (min(b[1] for b in boxes.values()), max(b[3] for b in boxes.values()))
    T = SPEC['thumb']
    th = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    s = resize(comp, round(T * 0.92)) if comp.width >= comp.height else resize(comp, round(T * 0.92 * comp.width / comp.height))
    th.alpha_composite(s, ((T - s.width) // 2, (T - s.height) // 2))
    save(th, out / 'thumbnail.webp')
    update_manifest(dish, boxes, bounds)


if __name__ == '__main__':
    only = sys.argv[1:]
    for dish, cfg in SPEC['dishes'].items():
        if not only or dish in only:
            run(dish, cfg)
