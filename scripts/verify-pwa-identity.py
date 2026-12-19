import json, pathlib, struct, zlib, re
root = pathlib.Path('dist')
m = json.loads((root/'manifest.webmanifest').read_text())
assert m['id'] == m['start_url'] == m['scope'] == '/fluentia-app/'
assert m['display'] == 'standalone' and m['lang'] == 'es'
assert m['name'] == m['short_name'] == 'Fluentia'
html = (root/'index.html').read_text()
for path in ['manifest.webmanifest', 'favicon.svg', 'icons/apple-touch-icon.png']:
    assert '/fluentia-app/'+path in html, path
    assert (root/path).is_file(), path
assert '<html lang="es">' in html and '<title>Fluentia</title>' in html
assert m['theme_color'] == '#6D5CE7' and m['background_color'] == '#F7F7FA'
def validate_png(path, size, maskable=False):
    data = path.read_bytes()
    assert data[:8] == bytes.fromhex('89504e470d0a1a0a')
    i=8; compressed=b''; palette=None; transparency=None
    while i<len(data):
        n=struct.unpack('>I',data[i:i+4])[0]
        tag=data[i+4:i+8]; payload=data[i+8:i+8+n]
        assert zlib.crc32(tag+payload)==struct.unpack('>I',data[i+8+n:i+12+n])[0]
        if tag==b'IHDR':
            assert struct.unpack('>II',payload[:8])==(size,size)
            assert payload[8:]==bytes([2,3,0,0,0])
        if tag==b'PLTE': palette=payload
        if tag==b'tRNS': transparency=payload
        if tag==b'IDAT': compressed+=payload
        i+=12+n
        if tag==b'IEND': break
    raw=zlib.decompress(compressed); stride=size//4+1
    assert len(raw)==size*stride
    assert palette and transparency
    for y in range(size):
        assert raw[y*stride]==0
        for x in range(size):
            pixel=(raw[y*stride+1+x//4]>>(6-2*(x%4)))&3
            if maskable:
                assert transparency[pixel]==255
                if pixel in (1,2):
                    assert (x+.5-size/2)**2+(y+.5-size/2)**2 <= (.4*size)**2
    print(path, size, 'OK')
expected={(192,'any'),(512,'any'),(512,'maskable')}
actual=set()
for icon in m['icons']:
    n=int(icon['sizes'].split('x')[0]); actual.add((n,icon['purpose']))
    assert icon['type']=='image/png'
    validate_png(root/icon['src'],n,icon['purpose']=='maskable')
assert actual==expected
validate_png(root/'icons/apple-touch-icon.png',180)
print('Manifest, scope, metadata and icons OK')
