"""Cut the picture sheets in ../alya_gunu_gorselleri into single sprites and make the backgrounds.

  python tools/prepare_assets.py   ->  public/assets/{folders}, public/assets/bg, src/sprites.json
The pictures of Alya's Town (feelings, pronoun scenes, teacher, cat) were copied over once and are kept.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / 'alya_basket_gorselleri'
OUT = ROOT / 'public' / 'assets'
MAXH = 640

# sheet -> (folder, names in reading order, columns, rows: a number = equal grid cells, None = split by pieces)
SHEETS = {
    'alya-basket-kiyafet': ('bask', ['stand'], 1, None),
    'alya-basket': ('bask', ['dribble', 'shoot', 'layup', 'yay', 'miss', 'pass'], 3, 2),
    'rakip': ('zoe', ['dribble', 'shoot', 'block', 'sad'], 4, None),
    'teacher-koc': ('coach', ['whistle', 'clap', 'point', 'thumbs'], 4, None),
    'basket-nesne': ('gear', ['hoop', 'ball', 'trophy', 'medal'], 4, None),
    'meyve-sebze': ('fv', ['pears', 'peaches', 'pineapples', 'oranges', 'coconuts', 'tomatoes', 'broccoli', 'onions', 'mushrooms', 'beans', 'potatoes', 'corn'], 4, 3),
    'yetisme': ('grow', ['pear-tree', 'palm', 'corn', 'tomato', 'onion', 'potato'], 3, 2),
    'yeni-eski': ('newold', ['bike-new', 'box-new', 'ball-new', 'banana-new', 'bike-old', 'box-old', 'ball-old', 'banana-old'], 4, 2),
    'lunchbox-nesne': ('lunch', ['open', 'closed', 'bottle'], 3, None),
    'canavar': ('momo', ['wave', 'sandwich'], 2, None),
    'aile': ('family', ['mum', 'dad', 'grandma', 'grandpa'], 4, None),
    'alya-aktivite': ('act', ['swim', 'football', 'games', 'toys', 'bike', 'tv', 'sleep', 'friends'], 4, 2),
    'alya-aile': ('fam', ['call', 'grandma', 'salad'], 3, None),
    'alya-hikaye': ('story', ['lost', 'dontknow', 'idea', 'wait', 'nofun', 'come', 'here', 'watch', 'yippee'], 3, 3),
    'mia-hikaye': ('mia', ['fell', 'thanks', 'lost'], 3, None),
    'phonics-u': ('u', ['duck', 'mud', 'sun', 'bus', 'cup', 'drum', 'bug', 'umbrella'], 4, 2),
}
HAZE = {'basket-nesne'}
WHITE = {'phonics-u'}  # drawn on plain white, no transparency
BGS = ['basket-saha', 'pazar', 'orman-gol', 'harita']
SIZES = ROOT / 'src' / 'sprites.json'
sizes = json.loads(SIZES.read_text()) if SIZES.exists() else {}


def find(name):
    for ext in ('webp', 'png', 'jpg', 'jpeg'):
        p = SRC / f'{name}.{ext}'
        if p.exists():
            return p
    return None


def save(img, folder, name):
    img = img.crop(img.getbbox())
    if img.height > MAXH:
        img = img.resize((round(img.width * MAXH / img.height), MAXH), Image.LANCZOS)
    (OUT / folder).mkdir(parents=True, exist_ok=True)
    img.save(OUT / folder / f'{name}.webp', quality=88, method=6)
    sizes.setdefault(folder, {})[name] = [img.width, img.height]


def cut_grid(im, folder, names, cols, rows):
    w, h = im.size
    for k, name in enumerate(names):
        c, r = k % cols, k // cols
        cell = im.crop((round(c * w / cols), round(r * h / rows), round((c + 1) * w / cols), round((r + 1) * h / rows)))
        a = np.array(cell)[:, :, 3]
        a = np.where(a > 24, a, 0)
        # drop slivers of the neighbouring picture: small pieces touching the cell edge
        lab, n = ndimage.label(a > 0)
        if n > 1:
            areas = ndimage.sum(a > 0, lab, range(1, n + 1))
            edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            for e in edge:
                if areas[e - 1] < 0.15 * areas.max():
                    a[lab == e] = 0
        cell.putalpha(Image.fromarray(a.astype(np.uint8)))
        save(cell, folder, name)


def cut_pieces(im, folder, names, cols):
    a = np.array(im)[:, :, 3] > 24
    lab, n = ndimage.label(a)
    areas = ndimage.sum(a, lab, range(1, n + 1))
    big = sorted(range(n), key=lambda i: -areas[i])[: len(names)]
    if len(big) < len(names):
        raise SystemExit(f'{folder}: only {n} pieces')
    objs = ndimage.find_objects(lab)
    # small loose pieces (a chair, a ribbon end, a strap) go to the nearest big picture
    owner = {i: i for i in big}
    for i in range(n):
        if i in owner:
            continue
        sy, sx = objs[i]
        cy, cx = (sy.start + sy.stop) / 2, (sx.start + sx.stop) / 2

        def dist(j):
            by, bx = objs[j]
            dy = max(by.start - cy, 0, cy - by.stop)
            dx = max(bx.start - cx, 0, cx - bx.stop)
            return dy * dy + dx * dx
        owner[i] = min(big, key=dist)
    group = np.zeros_like(lab)
    for i, o in owner.items():
        group[lab == i + 1] = o + 1
    boxes = []
    for o in big:
        ys, xs = np.nonzero(group == o + 1)
        boxes.append(((slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)), o))
    boxes.sort(key=lambda b: (b[0][0].start + b[0][0].stop) / 2)
    rows = [boxes[k:k + cols] for k in range(0, len(boxes), cols)]
    order = [b for r in rows for b in sorted(r, key=lambda b: b[0][1].start)]
    arr = np.array(im)
    for (sl, i), name in zip(order, names):
        piece = arr[sl].copy()
        piece[..., 3] = np.where(group[sl] == i + 1, piece[..., 3], 0)
        save(Image.fromarray(piece), folder, name)


def main(only=None):
    for sheet, (folder, names, cols, rows) in SHEETS.items():
        if only and sheet not in only:
            continue
        p = find(sheet)
        if not p:
            print('missing', sheet)
            continue
        im = Image.open(p).convert('RGBA')
        if sheet in HAZE:
            # this sheet came with a light see-through haze around the figures: drop it
            arr = np.array(im)
            arr[..., 3] = np.where(arr[..., 3] > 170, arr[..., 3], 0)
            im = Image.fromarray(arr)
        if sheet in WHITE:
            # the white background (near-white pixels joined to the edge) becomes see-through
            arr = np.array(im)
            light = (arr[..., :3].min(axis=2) > 228)
            lab, _ = ndimage.label(light)
            edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            bgm = np.isin(lab, list(edge))
            bgm = ndimage.binary_dilation(bgm, iterations=1) & (arr[..., :3].min(axis=2) > 200)
            arr[..., 3] = np.where(bgm, 0, 255)
            im = Image.fromarray(arr)
        if rows:
            cut_grid(im, folder, names, cols, rows)
        else:
            cut_pieces(im, folder, names, cols)
    (OUT / 'bg').mkdir(parents=True, exist_ok=True)
    for b in BGS:
        for o, size in (('yatay', (1600, 900)), ('dikey', (900, 1600))):
            p = find(f'{b}-{o}')
            if not p and o == 'yatay' and find(f'{b}-dikey'):
                im = Image.open(find(f'{b}-dikey')).convert('RGB')
                w, h = im.size
                ch = round(w * 9 / 16)
                top = round((h - ch) * 0.45)
                im.crop((0, top, w, top + ch)).resize(size, Image.LANCZOS).save(OUT / 'bg' / f'{b}-{o}.webp', quality=84, method=6)
                print('landscape from portrait:', b)
                continue
            if not p and not find(f'{b}-yatay'):
                print('background not drawn yet:', b)
                break
            if p:
                im = Image.open(p).convert('RGB')
            else:
                # no portrait picture yet: the middle of the landscape one for now
                im = Image.open(find(f'{b}-yatay')).convert('RGB')
                w, h = im.size
                cw = round(h * 9 / 16)
                im = im.crop(((w - cw) // 2, 0, (w + cw) // 2, h))
                print('portrait from landscape:', b)
            im.resize(size, Image.LANCZOS).save(OUT / 'bg' / f'{b}-{o}.webp', quality=84, method=6)
    SIZES.write_text(json.dumps(sizes, indent=1))
    print('sprites', sum(len(v) for v in sizes.values()))


if __name__ == '__main__':
    import sys
    main(sys.argv[1:] or None)
