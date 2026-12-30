import struct, json, base64, os

SRC = "/Users/yexing/Doubao/chats/2026-12-30/new-chat/3d_build/v3_assets/sculta"
OUT_JS = "/Users/yexing/Doubao/chats/2026-12-30/new-chat/3d_build/v3_assets/sculta_models.js"

def read_acc(j, binbuf, idx):
    acc = j['accessors'][idx]
    bv = j['bufferViews'][acc['bufferView']]
    offset = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    stride = bv.get('byteStride')
    ctype = acc['componentType']
    count = acc['count']
    fmt_map = {5126: ('f', 4), 5125: ('I', 4), 5123: ('H', 2), 5121: ('B', 1)}
    fmt, sz = fmt_map[ctype]
    ncomp = {'SCALAR':1, 'VEC2':2, 'VEC3':3, 'VEC4':4}[acc['type']]
    out = []
    if stride is None or stride == sz*ncomp:
        raw = binbuf[offset:offset + count*ncomp*sz]
        out = list(struct.unpack('<' + fmt*(count*ncomp), raw))
    else:
        for i in range(count):
            o = offset + i*stride
            out.extend(struct.unpack('<' + fmt*ncomp, binbuf[o:o+sz*ncomp]))
    return out

models = {}
summary = []
for name in ['danlu', 'stone_lantern', 'crane', 'gate_roof']:
    data = open(os.path.join(SRC, name + '.glb'), 'rb').read()
    clen, _ = struct.unpack('<II', data[12:20])
    j = json.loads(data[20:20+clen].decode('utf-8'))
    boff = 20 + clen
    blen, _ = struct.unpack('<II', data[boff:boff+8])
    binbuf = data[boff+8:boff+8+blen]
    parts = []
    for n in j['nodes']:
        if 'mesh' not in n: continue
        m = j['meshes'][n['mesh']]
        for p in m['primitives']:
            pos = read_acc(j, binbuf, p['attributes']['POSITION'])
            nor = read_acc(j, binbuf, p['attributes']['NORMAL']) if 'NORMAL' in p['attributes'] else None
            idx = read_acc(j, binbuf, p['indices']) if 'indices' in p else list(range(len(pos)//3))
            xmin, ymin, zmin = min(pos[0::3]), min(pos[1::3]), min(pos[2::3])
            xmax, ymax, zmax = max(pos[0::3]), max(pos[1::3]), max(pos[2::3])
            # per-part quantization bounding box
            cx, cy, cz = (xmin+xmax)/2, (ymin+ymax)/2, (zmin+zmax)/2
            span = max(xmax-xmin, ymax-ymin, zmax-zmin, 1e-4)
            scale = span / 65535.0  # half of signed? use unsigned uint16 0..65535
            qpos = bytearray()
            for i in range(0, len(pos), 3):
                qx = int(round((pos[i] - (cx - span/2)) / scale))
                qy = int(round((pos[i+1] - (cy - span/2)) / scale))
                qz = int(round((pos[i+2] - (cz - span/2)) / scale))
                qx = max(0, min(65535, qx)); qy = max(0, min(65535, qy)); qz = max(0, min(65535, qz))
                qpos += struct.pack('<HHH', qx, qy, qz)
            qnorm = bytearray()
            if nor:
                for i in range(0, len(nor), 3):
                    nx = int(round(max(-1, min(1, nor[i])) * 32767))
                    ny = int(round(max(-1, min(1, nor[i+1])) * 32767))
                    nz = int(round(max(-1, min(1, nor[i+2])) * 32767))
                    qnorm += struct.pack('<hhh', nx, ny, nz)
            max_idx = max(idx) if idx else 0
            if max_idx < 65535:
                qidx = struct.pack('<' + 'H'*len(idx), *idx)
            else:
                qidx = struct.pack('<' + 'I'*len(idx), *idx)
            mat = {}
            if 'material' in p:
                gm = j['materials'][p['material']]
                mat['name'] = gm.get('name', '')
                pmr = gm.get('pbrMetallicRoughness', {})
                bcf = pmr.get('baseColorFactor', [1,1,1,1])
                mat['color'] = [round(bcf[0], 4), round(bcf[1], 4), round(bcf[2], 4)]
                mat['metal'] = round(pmr.get('metallicFactor', 0), 3)
                mat['rough'] = round(pmr.get('roughnessFactor', 0.5), 3)
                ef = gm.get('emissiveFactor', [0,0,0])
                mat['emissive'] = [round(x, 4) for x in ef]
            parts.append({
                'name': n.get('name', ''),
                'pc': [round(cx, 5), round(cy, 5), round(cz, 5)],
                'ps': round(scale, 8),
                'nv': len(pos)//3,
                'pos': base64.b64encode(bytes(qpos)).decode('ascii'),
                'norm': base64.b64encode(bytes(qnorm)).decode('ascii') if nor else '',
                'u16': max_idx < 65535,
                'idx': base64.b64encode(qidx).decode('ascii'),
                'mat': mat
            })
    models[name] = parts
    summary.append((name, len(parts), sum(p['nv'] for p in parts), os.path.getsize(os.path.join(SRC, name + '.glb'))))

js = '/* Sculta 3D 精模内联数据（部件化 PBR，UInt16 顶点量化，离线自包含） */\n'
js += 'const SCULTA_MODELS = ' + json.dumps(models, separators=(',', ':')) + ';\n'
open(OUT_JS, 'w').write(js)
print("wrote", OUT_JS, "size KB:", os.path.getsize(OUT_JS)//1024)
for s in summary: print(s)
