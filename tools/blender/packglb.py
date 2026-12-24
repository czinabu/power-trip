# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# The last step of every outfit script: the .glb Blender wrote, made small. Also runs by itself on a file that is there:
#   python3 tools/blender/packglb.py src/player/model/hero-trooper.glb
import json, os, struct, sys
import numpy as np

def pack(path):
    """the exported file made small: weights and paint as bytes instead of floats, nothing else touched"""
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + n]); data = raw[28 + n:]; out = bytearray(); views = []
    byte = {}; place = {}
    for m in J['meshes']:
        for p in m['primitives']:
            for k, i in p['attributes'].items():
                if k in ('WEIGHTS_0', 'COLOR_0'): byte[i] = k
                if k in ('POSITION', '_NRM'): place[i] = 8192 if k == 'POSITION' else 256
    kinds = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    for i, a in enumerate(J['accessors']):
        v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); t = kinds[a['componentType']]; w = width[a['type']]
        x = np.frombuffer(data, t, a['count'] * w, o).reshape(-1, w)
        if i in byte and t is not np.uint8:
            f = x.astype(np.float64) / (1 if t is np.float32 else np.iinfo(t).max); q = np.round(np.clip(f, 0, 1) * 255)
            if byte[i] == 'WEIGHTS_0': r = np.arange(len(q)); q[r, q.argmax(1)] += 255 - q.sum(1)      # (they still sum to one)
            else: q[np.abs(f - 0.5) < 0.004] = 128
            x = q.astype(np.uint8); a['componentType'] = 5121; a['normalized'] = True
        if i in place: x = (np.round(x.astype(np.float64) * place[i]) / place[i]).astype(np.float32)      # (an eighth of a millimetre: finer digits only make the file harder to compress)
        b = x.tobytes(); view = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b)}
        if 'target' in v: view['target'] = v['target']
        views.append(view); out += b + bytes(-len(b) % 4); a['bufferView'] = i; a.pop('byteOffset', None)
    J['bufferViews'] = views; J['buffers'] = [{'byteLength': len(out)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))

if __name__ == '__main__':
    for f in sys.argv[1:]: n = os.path.getsize(f); pack(f); print(f, n // 1024, 'KB ->', os.path.getsize(f) // 1024, 'KB')
