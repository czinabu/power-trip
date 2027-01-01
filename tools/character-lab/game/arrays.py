"""THE FILES THE GAME OPENS (its src/player/model/newman/bin/*.bin; read by its src/player/model/newman/file.js): gzip of 'NMAN', the header's length (u32), the header (JSON), the arrays.
An array in the header is {"a": [type, where, how many, step, table, by]}: with a step each number is that many steps, with a table it is the place of a number in it; `by`: see put()."""
import os, json, gzip, zlib, struct, numpy as np
TYPES = dict(u1='u1', u2='<u2', u4='<u4', i1='i1', i2='<i2', i4='<i4', f4='<f4'); small = lambda b: len(zlib.compress(bytes(b), 6))
def shares(w): w = np.asarray(w, float); w = np.round(w / w.sum(1, keepdims=True) * 65535); w[np.arange(len(w)), w.argmax(1)] += 65535 - w.sum(1); return w          # (sixteen bits each, and they add up)
class File:
    def __init__(s, once=True):
        """once: an array that is in it already is not written again"""
        s.blob, s.once, s.had = bytearray(), once, {}
    def put(s, a, t, step=None, table=None):
        """the bytes as they are, or (whichever is smaller once packed) laid out in planes, first bytes first, with each number the difference from the one so many places before it (0: itself)"""
        a = np.ascontiguousarray(a, TYPES[t]).ravel(); table = None if table is None or not len(table) else [float(x) for x in table]; key = (t, step, tuple(table or ()), a.tobytes())
        if s.once and key in s.had: return s.had[key]
        w = a.itemsize; ways = {None: a.tobytes()}; planes = lambda x: x.view('u1').reshape(-1, w).T.tobytes()
        if w > 1: ways[0] = planes(a)
        if t != 'f4':
            for by in (1, 3, 4): d = a.astype('i8'); d[by:] -= a[:-by].astype('i8'); m = 1 << 8 * w; d = (d + m // 2) % m - m // 2; ways[by] = planes(np.where(d < 0, -2 * d - 1, 2 * d).astype(f'<u{w}'))
        how = min(ways, key=lambda k: small(ways[k])); s.blob.extend(bytes(-len(s.blob) % 4)); o = len(s.blob); s.blob.extend(ways[how]); q = [t, o, int(a.size), step, table, how]
        while q[-1] is None: q.pop()
        s.had[key] = q = dict(a=q); return q
    def whole(s, a): a = np.ravel(a); lo, hi = (int(a.min()), int(a.max())) if a.size else (0, 0); return s.put(a, 'u1' if lo >= 0 and hi < 256 else 'u2' if lo >= 0 and hi < 65536 else 'i2' if lo >= -32768 and hi < 32768 else 'i4')
    def real(s, a, near=None):
        """near: how far off a number may be (None: not at all, unless there are few enough different ones)"""
        a = np.asarray(a, 'f4').ravel(); u = np.unique(a)
        if len(u) <= 256: return s.put(np.searchsorted(u, a), 'u1', table=u)
        if near: k = float(np.abs(a).max()) / 32767; assert k / 2 <= near, (k, near); return s.put(np.round(a / k), 'i2', k)
        return s.put(a, 'f4')
    def write(s, out, head):
        """returns how large it is, packed, opened, and its header alone"""
        head = json.dumps(head, separators=(',', ':'), default=lambda v: v.item()).encode(); head += b' ' * (-(8 + len(head)) % 4); all_ = b'NMAN' + struct.pack('<I', len(head)) + head + bytes(s.blob); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); z = gzip.compress(all_, 9, mtime=0); open(out, 'wb').write(z); return len(z), len(all_), len(head)
