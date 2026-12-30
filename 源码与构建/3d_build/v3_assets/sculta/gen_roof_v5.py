import math, os

def fpts3(pts):
    return "[" + ",".join(f"({x:.4f},{y:.4f},{z:.4f})" for x,y,z in pts) + "]"
def fmt_rev(prof):
    return "[" + ",".join(f"({r:.4f},{z:.4f})" for r,z in prof) + "]"
def fmt_loft(rings):
    return "[" + ",".join(f"({z:.4f},{fpts2(r)})" for z,r in rings) + "]"
def fpts2(r):
    return "[" + ",".join(f"({x:.4f},{y:.4f})" for x,y in r) + "]"

# 曲面坡函数：u∈[-1,1] 沿檐口方向，v∈[0,1] 自檐口到脊
# We, De: 檐口宽、深；Wr: 正脊长（顶面 y=0）；z0: 檐口基准高；H: 举高；up: 翼角起翘量
def surf_pt(side, u, v, We, De, Wr, z0, H, up):
    hw = (We/2) + (Wr/2 - We/2)*v
    hy = (De/2) * (1 - v)
    z = z0 + H * (v ** 1.55)
    # 檐口反宇微沉 + 四角起翘（随 v 快速衰减，正脊处严格水平）
    w0 = max(0.0, 1.0 - v*3.2)
    z += -0.06 * (1 - u*u) * w0
    z += up * (abs(u) ** 4.5) * (max(0.0, 1.0 - v*2.1) ** 2)
    if side == 'front':  # +Y 坡，u 从 -1(-x) 到 +1(+x)
        return (u*hw, hy, z)
    if side == 'back':   # -Y 坡
        return (-u*hw, -hy, z)
    if side == 'right':  # +X 山，u=+1 对应 -y，u=-1 对应 +y
        return (hw, -u*hy, z)
    if side == 'left':   # -X 山
        return (-hw, u*hy, z)

def make_roof_prefix(prefix, We, De, Wr, z0, H, up, mat_name, mat_col):
    # 4 slopes via sheet t=0.09, merged with upturned hip ridges via tube along exact corner points
    slopes = []
    lines = []
    for si, side in enumerate(['front', 'back', 'right', 'left']):
        rows = []
        NV = 11; NU = 25
        for iv in range(NV):
            v = iv/(NV-1)
            row = [surf_pt(side, -1.0 + 2.0*iu/(NU-1), v, We, De, Wr, z0, H, up) for iu in range(NU)]
            rows.append(row)
        lines.append(f"_{prefix}_s{si} = sheet(" + "[" + ",".join(fpts3(r) for r in rows) + "], t=0.09)")
        slopes.append(f"_{prefix}_s{si}")
    # hip ridges along 4 corners: corner (u=+1 of each adjacent slope)
    # corner directions: (+x,+y) = front u=+1, (-x,+y) = front u=-1, etc.
    for ci, (sx, sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        cpts = []
        for k in range(23):
            v = (k/22.0)
            p = surf_pt('front', 1.0, v, We, De, Wr, z0, H, up) # (+hw, +hy, z)
            px = sx * p[0]
            py = sy * p[1]
            pz = p[2] + 0.045  # raise slightly so pipe sits astride ridge (embeds 0.03 into sheet t=0.09)
            cpts.append((px, py, pz))
        # extend slightly past eave for flying tip
        # linear extrapolate first segment outward & add upturn
        p0, p1 = cpts[0], cpts[1]
        ext = (p0[0] + (p0[0]-p1[0])*1.6, p0[1] + (p0[1]-p1[1])*1.6, p0[2] - 0.02)
        cpts.insert(0, ext)
        # tip beast sphere at end of eave extension? add small chiwei head at ext
        lines.append(f"_{prefix}_hp{ci} = tube({fpts3(cpts)}, r=0.075)")
        lines.append(f"_{prefix}_hb{ci} = ellipsoid(0.11,0.09,0.12) | move({ext[0]:.4f},{ext[1]:.4f},{ext[2]+0.06:.4f})")
    lines.append(f"{prefix}_shell = union([" + ", ".join(slopes + [f"_{prefix}_hp{ci}" for ci in range(4)] + [f"_{prefix}_hb{ci}" for ci in range(4)]) + f"]) | mat(\"{mat_name}\", color={mat_col}, metallic=0.28, roughness=0.36) | smooth(42)")
    return lines

G = ["# 衡照宗重檐飞檐歇山顶 v5 · sheet 曲面举折 + 四角反宇起翘"]

# (A) dougong (reuse verified 0-warn version from previous gate_roof)
old = open('gate_roof.sculta').read().split('\n')
dg_line = next(ln for ln in old if ln.startswith('roof_dougong ='))
G.append(dg_line)

# (B) lower eave sheet roof: We=13.4 De=7.8 Wr=5.6 z0=0.71 H=1.12 up=0.56
G.extend(make_roof_prefix('rlow', 13.4, 7.8, 5.6, 0.71, 1.12, 0.56, 'roof_glaze', '(0.11,0.29,0.30)'))

# (C) terrace sitting on roof top at z=1.83 (rlow top z = 0.71+1.12=1.83, flat top strip y=0, width Wr=5.6 -> terrace floor W=5.2 D=1.6 placed at z 1.836)
terrace = [
    'box(5.2, 1.6, 0.14) | move(0, 0, 1.906)',
    'box(4.5, 1.25, 1.42) | move(0, 0, 2.67)',
]
for i in range(9):
    x = -2.42 + i*0.605
    terrace.append(f'box(0.065,0.065,0.50) | move({x:.3f}, 0.76, 2.15)')
    terrace.append(f'box(0.065,0.065,0.50) | move({x:.3f}, -0.76, 2.15)')
terrace.append('extrude2d(' + fpts2([(-2.52,-0.81),(2.52,-0.81),(2.52,0.81),(-2.52,0.81)]) + ', 2.35, 2.44, holes=[' + fpts2([(-2.43,-0.72),(2.43,-0.72),(2.43,0.72),(-2.43,0.72)]) + '])')
G.append('roof_terrace = union([' + ', '.join(terrace) + ']) | mat("lacquer_red", color=(0.40,0.11,0.08), roughness=0.52, metallic=0.08)')

# (D) upper eave sheet roof: We=8.8 De=5.0 Wr=4.0 z0=3.26 H=1.75 up=0.62
G.extend(make_roof_prefix('rup', 8.8, 5.0, 4.0, 3.26, 1.75, 0.62, 'roof_glaze', '(0.11,0.29,0.30)'))

# (E) upper ridge ornament: main ridge beam along X on top of roof ridge (z top = 3.26+1.75 = 5.01, Wr=4.0)
ut = []
ut.append('box(4.5, 0.34, 0.22) | move(0, 0, 5.12)')
# finial gourd on top of ridge z 5.20
fin_u = [(0.0,5.20),(0.22,5.20),(0.18,5.30),(0.09,5.40),(0.17,5.52),(0.18,5.62),(0.12,5.74),(0.04,5.82),(0.0,5.84)]
ut.append('revolve(' + fmt_rev(fin_u) + ', segs=24)')
# chiwei horn ornaments at both ends (curve upward & inward)
for s in [-1, 1]:
    pts = [(s*2.05,0,5.10),(s*2.42,0,5.28),(s*2.48,0,5.68),(s*2.24,0,5.90)]
    ut.append(f'sweep(circle2d(0.13, segs=12), bezier({fpts3(pts)}, segs=20), scale_end=0.4, up=(0,1,0))')
G.append('roof_ridge_orn = union([' + ', '.join(ut) + ']) | mat("ridge_gilt", color=(0.70,0.54,0.24), metallic=0.85, roughness=0.28) | smooth(35)')

open('gate_roof.sculta','w').write("\n".join(G) + "\n")
print("wrote gate_roof v5 with sheet curved slopes")

# also crane stand foot for back censer
c = open('crane.sculta').read().split('\n')
outc = []
for ln in c:
    if ln.startswith('crane_vessel ='):
        outc.append('_sfoot = cyl(0.11, 0.09, segs=18) | align(z, min, 0) | move(-0.20, 0, 1.80)')
        outc.append(ln.replace('union([_sad,', 'union([_sfoot, _sad,'))
    else:
        outc.append(ln)
open('crane.sculta','w').write("\n".join(outc) + "\n")
print("added crane vessel foot")
