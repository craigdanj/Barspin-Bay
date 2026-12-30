#!/usr/bin/env python3
"""Draws the app icon, a bike wheel as the sun setting into the bay, and writes every size the apps need. Uses only what comes with macOS."""
import math, os, struct, subprocess, zlib
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
INK, CREAM, RED, GOLD, TEAL, DEEP = '#2a1a2e', '#fff1d6', '#e8412c', '#ffb833', '#12808c', '#0b5566'
CX, CY, R = 512, 560, 424
SKY = f'<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1024" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{RED}"/><stop offset="1" stop-color="#ff9d42"/></linearGradient><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd54a"/><stop offset=".75" stop-color="#ff9a2b"/></linearGradient></defs>'

def wave(y, amp, shift, fill):
    d = f'M{shift - 600} {y}' + f' q75 {-amp} 150 0 t150 0' * 7
    return f'<path d="{d} V1400 H{shift - 600}Z" fill="{fill}"/>'

def spokes(r, width, colour):
    o = ''
    for i in range(8):
        a = (i + .5) / 8 * math.pi; x, y = math.cos(a) * r, math.sin(a) * r
        o += f'<path d="M{CX - x:.1f} {CY - y:.1f}L{CX + x:.1f} {CY + y:.1f}" stroke="{colour}" stroke-width="{width}"/>'
    return o

def tyre(fill):
    lugs = ''.join(f'<rect x="-28" y="{-R}" width="56" height="68" rx="13" fill="{fill}" transform="translate({CX} {CY}) rotate({i * 360 / 26:.2f})"/>' for i in range(26))
    return lugs + f'<circle cx="{CX}" cy="{CY}" r="{R * .845:.0f}" fill="none" stroke="{fill}" stroke-width="{R * .21:.0f}"/>'

def art():
    r = R * .74
    wheel = tyre(INK) + f'<circle cx="{CX}" cy="{CY}" r="{r + 2:.0f}" fill="{CREAM}"/><circle cx="{CX}" cy="{CY}" r="{r * .9:.0f}" fill="url(#sun)"/>' + spokes(r * .93, 14, CREAM)
    hub = f'<circle cx="{CX}" cy="{CY}" r="72" fill="{CREAM}"/><circle cx="{CX}" cy="{CY}" r="49" fill="{RED}"/>'
    glints = ''.join(f'<rect x="{CX - w / 2 + d}" y="{y}" width="{w}" height="22" rx="11" fill="{GOLD}"/>' for w, d, y in [(320, -16, 772), (190, 24, 818)])
    return wheel + hub + wave(668, 44, -40, CREAM) + wave(700, 44, -40, TEAL) + wave(884, 36, -170, DEEP) + glints

def mono():  # one colour, for themed Android icons
    w = '#ffffff'
    return f'<defs><mask id="m"><rect x="-300" y="-300" width="1700" height="1700" fill="#fff"/>{wave(660, 44, -40, "#000")}</mask></defs><g mask="url(#m)">{tyre(w)}{spokes(R * .7, 20, w)}<circle cx="{CX}" cy="{CY}" r="66" fill="{w}"/></g>' + wave(704, 44, -40, w)

def save(path, body, size, box='0 0 1024 1024', solid=False):
    os.makedirs('.build/icon', exist_ok=True); tmp = '.build/icon/' + os.path.basename(path).replace('.png', '.svg')
    open(tmp, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" width="{size}" height="{size}">{body}</svg>\n')
    subprocess.run(['sips', '-s', 'format', 'png', tmp, '--out', path], check=True, stdout=subprocess.DEVNULL)
    if solid: opaque(path)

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

sky = SKY + '<rect x="-300" y="-300" width="1700" height="1700" fill="url(#sky)"/>'
open('game/icon.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><clipPath id="r"><rect width="1024" height="1024" rx="230"/></clipPath><g clip-path="url(#r)">{sky}{art()}</g></svg>\n')
save('ios/BarspinBay/Assets.xcassets/AppIcon.appiconset/icon.png', sky + art(), 1024, solid=True)
# Android shows the middle two thirds of each layer
wide, res = '-256 -256 1536 1536', 'android/res/drawable-nodpi/'
save(res + 'icon_sky.png', sky, 432, wide); save(res + 'icon_wheel.png', SKY + art(), 432, wide); save(res + 'icon_mono.png', mono(), 432, wide)
