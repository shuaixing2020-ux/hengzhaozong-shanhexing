import math

def fpts3(pts):
    return "[" + ",".join(f"({x:.4f},{y:.4f},{z:.4f})" for x,y,z in pts) + "]"
def fpts2(r):
    return "[" + ",".join(f"({x:.4f},{y:.4f})" for x,y in r) + "]"
def fmt_rev(prof):
    return "[" + ",".join(f"({r:.4f},{z:.4f})" for r,z in prof) + "]"

# ---------- CRANE final (pure variables) ----------
C = ["# 铜鹤衔芝背炉 · 精修定稿"]
C.append('_st1 = cyl(0.62, 0.16, segs=6) | align(z, min, 0)')
C.append('_st2 = cyl(0.56, 0.06, segs=6) | align(z, min, 0.16)')
C.append('_st3 = cyl(0.52, 0.045, segs=6) | align(z, min, 0.22)')
C.append('crane_stand = union([_st1, _st2, _st3]) | mat("stone_base", color=(0.40,0.41,0.40), metallic=0.1, roughness=0.82)')

C.append('_cr_body = ellipsoid(0.50, 0.30, 0.36, segs=28, rings=18) | move(-0.12, 0, 1.42)')
C.append('_cr_neck = sweep(circle2d(0.095, segs=16), bezier([(0.18,0,1.62),(0.42,0,1.95),(0.36,0,2.32),(0.48,0,2.56)], segs=24), scale_end=0.82, up=(0,1,0))')
C.append('_cr_head = ellipsoid(0.13, 0.10, 0.10, segs=20, rings=14) | move(0.49, 0, 2.59)')
C.append('_cr_beak = cone(0.045, 0.004, 0.36, segs=16) | rot(0, 90, 0) | move(0.59, 0, 2.57)')
C.append('_cr_tail = cone(0.13, 0.01, 0.46, segs=16) | rot(0, -52, 0) | move(-0.54, 0, 1.48)')
C.append('_cr_wl = ellipsoid(0.38, 0.09, 0.23, segs=20, rings=14) | rot(-14, 0, 0) | move(-0.16, -0.26, 1.52)')
C.append('_cr_wr = ellipsoid(0.38, 0.09, 0.23, segs=20, rings=14) | rot(14, 0, 0) | move(-0.16, 0.26, 1.52)')
for i, (y, tag) in enumerate([(-0.11, 'l'), (0.11, 'r')]):
    C.append(f'_leg_{tag} = cyl(0.024, 1.35, segs=12) | align(z, min, 0.265) | move(-0.08, {y}, 0)')
    C.append(f'_claw_{tag} = ellipsoid(0.055, 0.055, 0.03, segs=12, rings=8) | move(-0.04, {y}, 0.285)')
C.append('crane_body = union([_cr_body, _cr_neck, _cr_head, _cr_beak, _cr_tail, _cr_wl, _cr_wr, _leg_l, _leg_r, _claw_l, _claw_r]) | mat("bronze_patina", color=(0.20,0.38,0.35), metallic=0.65, roughness=0.42) | smooth(40)')

C.append('crane_crown = sphere(0.058, segs=16, rings=10) | scale(1.4, 0.9, 0.65) | move(0.56, 0, 2.677) | mat("cinnabar_red", color=(0.72,0.12,0.10), roughness=0.45) | smooth(40)')

C.append('_sfoot = cyl(0.10, 0.11, segs=18) | align(z, min, 1.785) | move(-0.20, 0, 0)')
C.append('_sad = ellipsoid(0.26, 0.21, 0.035) | move(-0.20, 0, 1.885)')
vp = fmt_rev([(0.0,0.0),(0.24,0.0),(0.33,0.08),(0.35,0.22),(0.28,0.34),(0.31,0.38),(0.31,0.43),(0.24,0.43),(0.0,0.28)])
vl = fmt_rev([(0.0,0.0),(0.30,0.0),(0.26,0.075),(0.10,0.125),(0.09,0.175),(0.0,0.195)])
C.append(f'_vpot = revolve({vp}, segs=32) | move(-0.20, 0, 1.905)')
C.append(f'_vlid = revolve({vl}, segs=32) | move(-0.20, 0, 2.315)')
C.append('_ve1 = torus(0.055, 0.018, segs=14, rings=8) | rot(90, 0, 0) | move(0.08, 0, 2.225)')
C.append('_ve2 = torus(0.055, 0.018, segs=14, rings=8) | rot(90, 0, 0) | move(-0.48, 0, 2.225)')
C.append('crane_vessel = union([_sfoot, _sad, _vpot, _vlid, _ve1, _ve2]) | mat("crane_gilt", color=(0.64,0.48,0.23), metallic=0.85, roughness=0.28) | smooth(35)')
open('crane.sculta','w').write("\n".join(C) + "\n")

# ---------- GATE ROOF final v6 (pure variables) ----------
G = ["# 衡照宗重檐飞檐歇山顶 v6 · sheet 曲面举折 + 四角反宇起翘"]

# dougong: generate clean variable list too!
dg_top_parts = []
dg_ring1 = 'extrude2d(' + fpts2([(-5.4,-2.8),(5.4,-2.8),(5.4,2.8),(-5.4,2.8)]) + ', 0.0, 0.22, holes=[' + fpts2([(-4.9,-2.3),(4.9,-2.3),(4.9,2.3),(-4.9,2.3)]) + '])'
dg_ring2 = 'extrude2d(' + fpts2([(-6.0,-3.4),(6.0,-3.4),(6.0,3.4),(-6.0,3.4)]) + ', 0.56, 0.70, holes=[' + fpts2([(-5.7,-3.1),(5.7,-3.1),(5.7,3.1),(-5.7,3.1)]) + '])'
G.append('_dgr1 = ' + dg_ring1)
G.append('_dgr2 = ' + dg_ring2)
dg_vars = ['_dgr1', '_dgr2']
proto = [(0,0,0.25,0.36,0.36,0.14),(0,0.12,0.34,0.16,0.54,0.12),(0,0.06,0.36,0.56,0.14,0.11),(0,0.26,0.44,0.32,0.32,0.11),(0,0.36,0.52,0.72,0.15,0.11),(0,0.62,0.61,0.22,0.98,0.13)]
placements = []
for i in range(11):
    x = -4.6 + i*0.92
    placements.append((x, 2.55, 0))
    placements.append((x, -2.55, 180))
for j in range(4):
    y = -1.65 + j*1.1
    placements.append((5.15, y, -90))
    placements.append((-5.15, y, 90))
bi = 0
for (px, py, rz) in placements:
    rad = math.radians(rz)
    for (lx, ly, lz, w, d, h) in proto:
        rx = lx*math.cos(rad) - ly*math.sin(rad)
        ry = lx*math.sin(rad) + ly*math.cos(rad)
        w2 = w if abs(math.cos(rad)) > 0.5 else d
        d2 = d if abs(math.cos(rad)) > 0.5 else w
        vn = f'_dg{bi}'; bi += 1
        G.append(f'{vn} = box({w2:.3f},{d2:.3f},{h:.3f}) | move({px+rx:.4f},{py+ry:.4f},{lz:.4f})')
        dg_vars.append(vn)
G.append('roof_dougong = union([' + ', '.join(dg_vars) + ']) | mat("dg_lacquer_red", color=(0.42,0.12,0.09), roughness=0.55, metallic=0.08)')

def surf_pt(u, v, We, De, Wr, z0, H, up):
    hw = (We/2) + (Wr/2 - We/2)*v
    hy = (De/2) * (1 - v)
    z = z0 + H * (v ** 1.55)
    w0 = max(0.0, 1.0 - v*3.2)
    z += -0.06 * (1 - u*u) * w0
    z += up * (abs(u) ** 4.5) * (max(0.0, 1.0 - v*2.1) ** 2)
    return (u*hw, hy, z) # canonical (+x,+y) quadrant; rotate in XY for others!

def rotate_xy(p, q):
    x, y, z = p
    for _ in range(q % 4):
        x, y = -y, x
    return (x, y, z)

def make_roof_v6(prefix, We, De, Wr, z0, H, up):
    lines = []
    vnames = []
    # canonical +Y slope rotated by q*90 deg: q=0 front(+Y), q=1 -> (-Y? rotate +90 CCW maps +Y to -X!) use q=0(+Y), q=3(+X), q=2(-Y), q=1(-X)
    for q in range(4):
        rows = []
        NV = 11; NU = 25
        for iv in range(NV):
            v = iv/(NV-1)
            row = [rotate_xy(surf_pt(-1.0 + 2.0*iu/(NU-1), v, We, De, Wr, z0, H, up), q) for iu in range(NU)]
            rows.append(row)
        vn = f'_{prefix}_sl{q}'
        lines.append(vn + " = sheet(" + "[" + ",".join(fpts3(r) for r in rows) + "], t=0.09)")
        vnames.append(vn)
    # 4 hip ridges along exact corner lines of rotated canonical corner (+x,+y): rotate canonical corner by q*90!
    for q in range(4):
        cpts = []
        for k in range(23):
            v = k/22.0
            x, y, z = rotate_xy(surf_pt(1.0, v, We, De, Wr, z0, H, up), q)
            cpts.append((x, y, z + 0.04))
        p0, p1 = cpts[0], cpts[1]
        ext = (p0[0] + (p0[0]-p1[0])*1.5, p0[1] + (p0[1]-p1[1])*1.5, p0[2] + 0.04)
        cpts.insert(0, ext)
        vn1 = f'_{prefix}_hp{q}'
        vn2 = f'_{prefix}_hb{q}'
        lines.append(f'{vn1} = tube({fpts3(cpts)}, r=0.075)')
        lines.append(f'{vn2} = ellipsoid(0.11,0.09,0.12) | move({ext[0]:.4f},{ext[1]:.4f},{ext[2]+0.06:.4f})')
        vnames += [vn1, vn2]
    # also fascia (eave board) around bottom edge? skip to keep clean
    lines.append(f'{prefix}_shell = union([' + ', '.join(vnames) + ']) | mat("roof_glaze", color=(0.11,0.29,0.30), metallic=0.28, roughness=0.36) | smooth(42)')
    return lines

G.extend(make_roof_v6('rlow', 13.4, 7.8, 5.6, 0.83, 1.10, 0.56))  # eave bottom min z ~0.83-0.06-0.045 = 0.725 > 0.70
# top surface z at center = 0.83 + 1.10 = 1.93 (plus top normal offset <=0.045 -> max ~1.96)
# terrace floor bottom at 1.975
ter_vars = []
tv_defs = [
    ('_tfl', 'box(4.8, 1.5, 0.12) | align(z, min, 1.975)'),
    ('_twall', 'box(4.3, 1.2, 1.35) | align(z, min, 2.095)'),
]
# railing posts along y=+-0.72, z from 2.095 to 2.60
for i in range(9):
    x = -2.32 + i*0.58
    tv_defs.append((f'_tp_a{i}', f'box(0.06,0.06,0.52) | align(z, min, 2.095) | move({x:.3f}, -0.71, 0)'))
    tv_defs.append((f'_tp_b{i}', f'box(0.06,0.06,0.52) | align(z, min, 2.095) | move({x:.3f}, 0.71, 0)'))
tv_defs.append(('_trail1', 'extrude2d(' + fpts2([(-2.4,-0.77),(2.4,-0.77),(2.4,0.77),(-2.4,0.77)]) + ', 2.55, 2.62, holes=[' + fpts2([(-2.31,-0.68),(2.31,-0.68),(2.31,0.68),(-2.31,0.68)]) + '])'))
for vn, ex in tv_defs:
    G.append(f'{vn} = {ex}')
    ter_vars.append(vn)
G.append('roof_terrace = union([' + ', '.join(ter_vars) + ']) | mat("lacquer_red", color=(0.40,0.11,0.08), roughness=0.52, metallic=0.08)')

# upper eave: eave bottom min z = 3.50 - 0.06 - 0.045 = 3.395 (well above terrace wall top 3.445? At wall (x=2.15,y=0.6) roof z=4.57, so fine!)
G.extend(make_roof_v6('rup', 8.8, 5.0, 4.0, 3.50, 1.75, 0.62))  # top center z = 5.25 (+0.02 skin -> 5.27)

# ridge ornament sitting cleanly above rup top skin (5.30)
G.append('_rmb = box(4.5, 0.34, 0.22) | align(z, min, 5.30)')
fin_u = fmt_rev([(0.0,0.0),(0.20,0.0),(0.17,0.10),(0.09,0.20),(0.16,0.32),(0.17,0.42),(0.11,0.54),(0.04,0.62),(0.0,0.64)])
G.append(f'_rfin = revolve({fin_u}, segs=24) | move(0, 0, 5.50)')
ch_vars = ['_rmb', '_rfin']
for s in [-1, 1]:
    vn = f'_rch_{1 if s>0 else 0}'
    pts = [(s*2.05,0,0.0),(s*2.42,0,0.18),(s*2.48,0,0.58),(s*2.24,0,0.80)]
    G.append(f'{vn} = sweep(circle2d(0.13, segs=12), bezier({fpts3(pts)}, segs=20), scale_end=0.4, up=(0,1,0)) | move(0, 0, 5.42)')
    ch_vars.append(vn)
G.append('roof_ridge_orn = union([' + ', '.join(ch_vars) + ']) | mat("ridge_gilt", color=(0.70,0.54,0.24), metallic=0.85, roughness=0.28) | smooth(35)')

open('gate_roof.sculta','w').write("\n".join(G) + "\n")
print("finalized crane & gate_roof (pure variable unions)")
