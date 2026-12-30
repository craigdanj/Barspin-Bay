#!/usr/bin/env python3
"""Makes every app icon size from icon.png. Uses only what comes with macOS."""
import base64, os, struct, subprocess, zlib
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PHOTO = 'data:image/png;base64,' + base64.b64encode(open('icon/icon.png', 'rb').read()).decode()
SIDE = 1896  # the picture's size
# What Android shows: closer in on the rider and ramp, so they still read in a round icon
CX, CY, SHOWN = 1027, 699, 1376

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
# Android keeps half as much again around the visible part, for its motion effects. Past the picture's edges, its last strip is stretched out.
wide, a, b = SHOWN * 1.5, SIDE - 40, 40
right = f'<clipPath id="right"><rect x="{a}" y="0" width="900" height="{SIDE}"/></clipPath><g clip-path="url(#right)"><use href="#photo" transform="translate({a - a * 20} 0) scale(20 1)"/></g>'
above = f'<clipPath id="above"><rect x="-500" y="-900" width="3500" height="{900 + b}"/></clipPath><g clip-path="url(#above)"><g transform="translate(0 {b - b * 20}) scale(1 20)"><use href="#photo"/></g></g>'
save('android/res/drawable-nodpi/icon_photo.png', '<rect x="-500" y="-500" width="3500" height="3500" fill="#6fb7d8"/>' + photo + right + above, 432, f'{CX - wide / 2} {CY - wide / 2} {wide} {wide}')
