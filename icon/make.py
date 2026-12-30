#!/usr/bin/env python3
"""Makes every app icon size from one of the pictures here. Uses only what comes with macOS.
    python3 icon/make.py      app icon 2, the one in use
    python3 icon/make.py 1    app icon 1"""
import base64, os, struct, subprocess, sys, zlib
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# Each picture's size, then the middle and width of what Android shows: close in on the rider, so a round icon cuts nothing off
ICONS = {'1': (1896, 1027, 699, 1376), '2': (2048, 1071, 965, 1760)}
which = sys.argv[1] if len(sys.argv) > 1 else '2'
SIDE, CX, CY, SHOWN = ICONS[which]
PHOTO = 'data:image/png;base64,' + base64.b64encode(open(f'icon/app-icon-{which}.png', 'rb').read()).decode()

def save(path, body, size, box):
    os.makedirs('.build/icon', exist_ok=True); tmp = '.build/icon/' + os.path.basename(path).replace('.png', '.svg')
    open(tmp, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" width="{size}" height="{size}">{body}</svg>\n')
    subprocess.run(['sips', '-s', 'format', 'png', tmp, '--out', path], check=True, stdout=subprocess.DEVNULL); opaque(path)

def opaque(path):  # rewrites a PNG without its transparency, which the App Store does not take
    b = open(path, 'rb').read(); at, data = 8, b''
    while at < len(b):
        n, kind = struct.unpack('>I4s', b[at:at + 8]); part = b[at + 8:at + 8 + n]; at += n + 12
        if kind == b'IHDR': w, h, depth, colour = struct.unpack('>IIBB', part[:10])
        if kind == b'IDAT': data += part
    assert (depth, colour) == (8, 6), 'expected 8-bit colour with transparency'
    raw, row, out, last = zlib.decompress(data), w * 4, bytearray(), bytearray(w * 4)
    for y in range(h):
        f, s = raw[y * (row + 1)], bytearray(raw[y * (row + 1) + 1:(y + 1) * (row + 1)])
        for i in range(row):
            a, u, c = s[i - 4] if i > 3 else 0, last[i], last[i - 4] if i > 3 else 0
            if f == 1: s[i] = s[i] + a & 255
            elif f == 2: s[i] = s[i] + u & 255
            elif f == 3: s[i] = s[i] + (a + u >> 1) & 255
            elif f == 4: p = a + u - c; s[i] = s[i] + min((abs(p - a), 0, a), (abs(p - u), 1, u), (abs(p - c), 2, c))[2] & 255
        last = s; rgb = bytearray(w * 3); rgb[0::3], rgb[1::3], rgb[2::3] = s[0::4], s[1::4], s[2::4]; out += b'\0' + rgb
    part = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d))
    open(path, 'wb').write(b[:8] + part(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + part(b'sRGB', b'\0') + part(b'IDAT', zlib.compress(bytes(out), 9)) + part(b'IEND', b''))

photo = f'<image id="photo" href="{PHOTO}" width="{SIDE}" height="{SIDE}"/>'
save('ios/BarspinBay/Assets.xcassets/AppIcon.appiconset/icon.png', photo, 1024, f'0 0 {SIDE} {SIDE}')
save('game/icon.png', photo, 128, f'0 0 {SIDE} {SIDE}')
# Android keeps half as much again around the visible part, for its motion effects. Past the picture's edges, its last strips are stretched out.
wide, b, a = SHOWN * 1.5, 40, SIDE - 40
def strip(name, of, box, move):
    x, y, w, h = box
    return f'<clipPath id="{name}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath><g clip-path="url(#{name})"><use href="#{of}" transform="{move}"/></g>'
row = '<g id="row">' + photo + strip('left', 'photo', (-900, 0, 900 + b, SIDE), f'translate({b - b * 20} 0) scale(20 1)') + strip('right', 'photo', (a, 0, 940, SIDE), f'translate({a - a * 20} 0) scale(20 1)') + '</g>'
full = row + strip('above', 'row', (-900, -900, 3900, 900 + b), f'translate(0 {b - b * 20}) scale(1 20)') + strip('below', 'row', (-900, a, 3900, 940), f'translate(0 {a - a * 20}) scale(1 20)')
save('android/res/drawable-nodpi/icon_photo.png', full, 432, f'{CX - wide / 2} {CY - wide / 2} {wide} {wide}')
