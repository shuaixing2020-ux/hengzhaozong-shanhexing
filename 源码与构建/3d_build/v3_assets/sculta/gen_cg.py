import math, os

OUT = os.path.dirname(os.path.abspath(__file__))
def fpts(pts):
    return "[" + ",".join("(" + ",".join(f"{c:.4f}" for c in p) + ")" for p in pts) + "]"
def fmt_rev(prof):
    return "[" + ",".join(f"({r:.4f},{z:.4f})" for r,z in prof) + "]"
def fmt_loft(rings):
    return "[" + ",".join(f"({z:.4f},{fpts(r)})" for z,r in rings) + "]"

# ---- danlu v2: 司母戊式双立耳 + 三柱蹄足 ----
L = ["# 三足立耳青铜丹炉 v2 · Sculta 部件化建模"]
pot_profile = [(0.0,0.44),(0.46,0.44),(0.82,0.58),(1.08,0.90),(1.14,1.16),(1.158,1.185),(1.158,1.215),(1.13,1.23),(1.06,1.50),(0.95,1.65),(0.95,1.69),(1.03,1.73),(1.03,1.84),(0.84,1.84),(0.82,1.66),(0.78,1.48),(0.0,1.40)]
L.append('_body0 = revolve(' + fmt_rev(pot_profile) + ', segs=48)')
# 立耳：自鼎颈左上部向上外展竖立的矩形环耳（开口环），位于炉盖外径之外
ear_pts = [(-0.98,0,1.66),(-1.26,0,1.80),(-1.30,0,2.18),(-1.18,0,2.30),(-1.02,0,2.28),(-0.98,0,2.12)]
L.append('_ear_l = tube(' + fpts(ear_pts) + ', r=0.062)')
L.append('_ear_r = _ear_l | mirror(x)')
L.append('pot_body = union([_body0, _ear_l, _ear_r]) | mat("bronze_body", color=(0.38,0.34,0.25), metallic=0.78, roughness=0.34) | smooth(40)')
# 三柱蹄足：竖直略收分、蹄底圆润，放在 R=0.62 处（鼎底 z≈0.475 处留 0.02 间隙）
leg_prof = [(0.0,0.0),(0.15,0.0),(0.165,0.06),(0.105,0.15),(0.10,0.28),(0.135,0.40),(0.145,0.455),(0.0,0.455)]
for k in range(3):
    ang = math.radians(k*120)
    lx, ly = 0.62*math.cos(ang), 0.62*math.sin(ang)
    L.append(f'pot_leg{k} = revolve({fmt_rev(leg_prof)}, segs=20) | move({lx:.4f},{ly:.4f},0.0) | mat("bronze_dark", color=(0.29,0.25,0.19), metallic=0.75, roughness=0.38) | smooth(35)')

L.append('_lid_profile = [(0.0,1.858),(0.90,1.858),(0.99,1.875),(0.99,1.94),(0.86,2.08),(0.56,2.24),(0.20,2.32),(0.0,2.32)]')
L.append('_lid_base = revolve(_lid_profile, segs=48)')
L.append('_knob_profile = [(0.0,2.30),(0.13,2.30),(0.20,2.37),(0.15,2.45),(0.10,2.50),(0.15,2.57),(0.10,2.64),(0.0,2.67)]')
L.append('_lid_knob = revolve(_knob_profile, segs=24)')
for k in range(6):
    ang = k*60
    r0 = 0.54
    cx, cy = r0*math.cos(math.radians(ang)), r0*math.sin(math.radians(ang))
    L.append(f"_hl{k} = cyl(0.044, 1.0, segs=12) | align(z, min, -0.5) | rot(0, 32, 0) | rot(0, 0, {ang}) | move({cx:.4f}, {cy:.4f}, 2.18)")
L.append("_lid = union([_lid_base, _lid_knob])")
L.append("pot_lid = cut(_lid, [" + ", ".join(f"_hl{k}" for k in range(6)) + ']) | mat("bronze_lid", color=(0.33,0.35,0.28), metallic=0.8, roughness=0.32) | smooth(40)')
L.append('pot_coal = revolve([(0.0,0.90),(0.55,0.90),(0.68,1.05),(0.58,1.28),(0.30,1.40),(0.0,1.44)], segs=28) | mat("coal_glow", color=(0.45,0.12,0.04), emissive=(1.0,0.28,0.05), metallic=0.0, roughness=0.8) | smooth(40)')
open(os.path.join(OUT,'danlu.sculta'),'w').write("\n".join(L)+"\n")

# ---- crane v3: 鞍座抬高避开鹤背与翼 ----
C = [
    'crane_stand = union([extrude2d(regpoly2d(6, 0.66, rot=30), 0.0, 0.14), revolve([(0.0,0.12),(0.56,0.12),(0.62,0.19),(0.50,0.26),(0.54,0.32),(0.0,0.32)], segs=24)]) | mat("stone_carved", color=(0.44,0.46,0.48), roughness=0.88, metallic=0.02) | smooth(35)',
    '_cr_torso = revolve([(0.0,-0.46),(0.22,-0.38),(0.34,-0.14),(0.36,0.10),(0.29,0.32),(0.14,0.46),(0.0,0.50)], segs=28) | rot(0, 90, 0) | move(0.02, 0, 1.48)',
    '_cr_tail = cone(0.17, 0.02, 0.48, segs=16) | rot(0, -52, 0) | move(-0.50, 0, 1.60)',
    '_cr_neck = sweep(circle2d(0.085, segs=16), bezier(' + fpts([(0.30,0,1.62),(0.55,0,1.92),(0.40,0,2.26),(0.54,0,2.50)]) + ', segs=28), scale_end=0.78, up=(0,1,0))',
    '_cr_head = sphere(0.12, segs=20, rings=14) | scale(1.35, 0.92, 1.0) | move(0.58, 0, 2.51)',
    '_cr_beak = cone(0.045, 0.004, 0.30, segs=14) | rot(0, 102, 0) | move(0.86, 0, 2.48)',
    '_cr_legr = cyl(0.042, 1.06, segs=12) | align(z, min, 0) | move(-0.06, 0.13, 0.33) | add(cyl(0.06, 0.035, segs=12) | move(-0.06, 0.13, 0.35))',
    '_cr_legl = cyl(0.042, 1.06, segs=12) | align(z, min, 0) | move(-0.06, -0.13, 0.33) | add(cyl(0.06, 0.035, segs=12) | move(-0.06, -0.13, 0.35))',
    '_cr_wingr = ellipsoid(0.38, 0.09, 0.23) | rot(-10, -14, 6) | move(-0.06, 0.26, 1.55)',
    '_cr_wingl = ellipsoid(0.38, 0.09, 0.23) | rot(10, -14, -6) | move(-0.06, -0.26, 1.55)',
    'crane_body = union([_cr_torso, _cr_tail, _cr_neck, _cr_head, _cr_beak, _cr_legr, _cr_legl, _cr_wingr, _cr_wingl]) | mat("bronze_patina", color=(0.30,0.44,0.39), metallic=0.68, roughness=0.38) | smooth(40)',
    'crane_crown = sphere(0.058, segs=16, rings=10) | scale(1.4, 0.9, 0.65) | move(0.56, 0, 2.677) | mat("cinnabar_red", color=(0.72,0.12,0.10), roughness=0.45) | smooth(40)',
    '_cv_saddle = ellipsoid(0.25, 0.21, 0.035) | move(-0.18, 0, 1.88)',
]
# place pot centered at x=-0.18 on saddle
C.append('crane_vessel = union([_cv_saddle, (revolve(' + fmt_rev([(0.0,0.0),(0.24,0.0),(0.33,0.08),(0.35,0.22),(0.28,0.34),(0.31,0.38),(0.31,0.43),(0.24,0.43),(0.0,0.28)]) + ', segs=32) | move(0, 0, 1.90)), (revolve(' + fmt_rev([(0.0,0.0),(0.30,0.0),(0.26,0.075),(0.10,0.125),(0.09,0.175),(0.0,0.195)]) + ', segs=32) | move(0, 0, 2.31)), (torus(0.055, 0.018, segs=14, rings=8) | rot(90,0,0) | move(0.28,0,0.31)), (torus(0.055, 0.018, segs=14, rings=8) | rot(90,0,0) | move(-0.28,0,0.31))]) | move(-0.18, 0, 0) | mat("crane_gilt", color=(0.64,0.48,0.23), metallic=0.85, roughness=0.28) | smooth(35)')
open(os.path.join(OUT,'crane.sculta'),'w').write("\n".join(C)+"\n")

# ---- gate_roof: 重檐斗拱歇山顶 ----
G = ["# 衡照宗重檐斗拱歇山顶 · Sculta 建筑精模"]
def rect_ring(w, d):
    return [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]

dg_parts = []
dg_parts.append('extrude2d(' + fpts([(-5.4,-2.8),(5.4,-2.8),(5.4,2.8),(-5.4,2.8)]) + ', 0.0, 0.22, holes=[' + fpts([(-4.9,-2.3),(4.9,-2.3),(4.9,2.3),(-4.9,2.3)]) + '])')
dg_parts.append('extrude2d(' + fpts([(-6.0,-3.4),(6.0,-3.4),(6.0,3.4),(-6.0,3.4)]) + ', 0.62, 0.78, holes=[' + fpts([(-5.7,-3.1),(5.7,-3.1),(5.7,3.1),(-5.7,3.1)]) + '])')
proto_fixed = [
    (0, 0, 0.25, 0.36, 0.36, 0.14),
    (0, 0.12, 0.36, 0.16, 0.54, 0.12),
    (0, 0.06, 0.38, 0.56, 0.14, 0.11),
    (0, 0.26, 0.49, 0.32, 0.32, 0.12),
    (0, 0.36, 0.58, 0.72, 0.15, 0.12),
    (0, 0.62, 0.67, 0.22, 0.98, 0.14),
]
placements = []
for i in range(11):
    x = -4.6 + i*0.92
    placements.append((x, 2.55, 0))
    placements.append((x, -2.55, 180))
for j in range(4):
    y = -1.65 + j*1.1
    placements.append((5.15, y, -90))
    placements.append((-5.15, y, 90))
all_boxes = list(dg_parts)
for (px, py, rz) in placements:
    rad = math.radians(rz)
    for (lx, ly, lz, w, d, h) in proto_fixed:
        rx = lx*math.cos(rad) - ly*math.sin(rad)
        ry = lx*math.sin(rad) + ly*math.cos(rad)
        w2 = w if abs(math.cos(rad)) > 0.5 else d
        d2 = d if abs(math.cos(rad)) > 0.5 else w
        all_boxes.append(f'box({w2:.3f},{d2:.3f},{h:.3f}) | move({px+rx:.4f},{py+ry:.4f},{lz:.4f})')
G.append('roof_dougong = union([' + ', '.join(all_boxes) + ']) | mat("dg_lacquer_red", color=(0.42,0.12,0.09), roughness=0.55, metallic=0.08)')

lower_spec = [(0.72,13.4,7.8),(0.80,12.7,7.25),(0.94,11.4,6.35),(1.12,9.9,5.4),(1.32,8.3,4.4),(1.52,6.7,3.4),(1.68,5.2,2.5)]
lower_rings = [(z, rect_ring(w,d)) for z,w,d in lower_spec]
G.append('roof_lower = loft(' + fmt_loft(lower_rings) + ') | mat("roof_glaze", color=(0.11,0.29,0.30), metallic=0.28, roughness=0.36) | smooth(50)')

trim_l = []
trim_l.append('extrude2d(' + fpts([(-6.73,-3.93),(6.73,-3.93),(6.73,3.93),(-6.73,3.93)]) + ', 0.70, 0.77, holes=[' + fpts([(-6.52,-3.72),(6.52,-3.72),(6.52,3.72),(-6.52,3.72)]) + '])')
for sx, sy in [(1,1),(-1,1),(-1,-1),(1,-1)]:
    pts = [(sx*4.2, sy*2.3, 1.50), (sx*5.8, sy*3.3, 0.95), (sx*6.85, sy*3.95, 0.82), (sx*7.32, sy*4.24, 1.14)]
    trim_l.append(f'sweep(circle2d(0.115, segs=10), bezier({fpts(pts)}, segs=20), scale_end=0.72, up=(0,0,1))')
    trim_l.append(f'ellipsoid(0.16,0.11,0.15) | move({sx*6.48:.3f},{sy*3.74:.3f},0.99)')
    trim_l.append(f'sphere(0.13, segs=14, rings=10) | move({sx*7.28:.3f},{sy*4.22:.3f},1.16)')
G.append('roof_lower_trim = union([' + ', '.join(trim_l) + ']) | mat("ridge_gilt", color=(0.68,0.52,0.23), metallic=0.85, roughness=0.3) | smooth(35)')

terrace = []
terrace.append('box(5.0, 2.3, 0.14) | move(0, 0, 1.755)')
terrace.append('box(4.4, 1.7, 1.55) | move(0, 0, 2.58)')
for i in range(9):
    x = -2.35 + i*0.5875
    terrace.append(f'box(0.07,0.07,0.52) | move({x:.3f}, 1.10, 1.95)')
    terrace.append(f'box(0.07,0.07,0.52) | move({x:.3f}, -1.10, 1.95)')
for j in range(3):
    y = -0.55 + j*0.55
    terrace.append(f'box(0.07,0.07,0.52) | move(2.45, {y:.3f}, 1.95)')
    terrace.append(f'box(0.07,0.07,0.52) | move(-2.45, {y:.3f}, 1.95)')
terrace.append('extrude2d(' + fpts([(-2.5,-1.15),(2.5,-1.15),(2.5,1.15),(-2.5,1.15)]) + ', 2.15, 2.24, holes=[' + fpts([(-2.38,-1.03),(2.38,-1.03),(2.38,1.03),(-2.38,1.03)]) + '])')
G.append('roof_terrace = union([' + ', '.join(terrace) + ']) | mat("lacquer_red", color=(0.38,0.11,0.08), roughness=0.55, metallic=0.06)')

upper_spec = [(3.28,8.4,4.8),(3.38,7.8,4.45),(3.56,6.8,3.85),(3.80,5.7,3.15),(4.08,4.9,2.3),(4.38,4.5,1.35),(4.68,4.2,0.55),(4.76,4.2,0.38)]
upper_rings = [(z, rect_ring(w,d)) for z,w,d in upper_spec]
G.append('roof_upper = loft(' + fmt_loft(upper_rings) + ') | mat("roof_glaze", color=(0.11,0.29,0.30), metallic=0.28, roughness=0.36) | smooth(50)')

ut = []
ut.append('box(4.8, 0.34, 0.24) | move(0, 0, 4.80)')
fin_u = [(0.0,4.88),(0.24,4.88),(0.20,4.98),(0.10,5.08),(0.18,5.20),(0.20,5.30),(0.14,5.42),(0.05,5.50),(0.0,5.52)]
ut.append('revolve(' + fmt_rev(fin_u) + ', segs=24)')
for s in [-1, 1]:
    pts = [(s*2.2,0,4.80),(s*2.55,0,4.95),(s*2.62,0,5.32),(s*2.38,0,5.52)]
    ut.append(f'sweep(circle2d(0.13, segs=10), bezier({fpts(pts)}, segs=18), scale_end=0.45, up=(0,1,0))')
for sx in [-1,1]:
    for sy in [-1,1]:
        pts = [(sx*1.9, sy*0.0, 4.80), (sx*3.2, sy*1.4, 3.95), (sx*4.2, sy*2.35, 3.38), (sx*4.5, sy*2.52, 3.56)]
        ut.append(f'sweep(circle2d(0.10, segs=10), bezier({fpts(pts)}, segs=18), scale_end=0.75, up=(0,0,1))')
G.append('roof_upper_trim = union([' + ', '.join(ut) + ']) | mat("ridge_gilt", color=(0.70,0.54,0.24), metallic=0.85, roughness=0.28) | smooth(35)')

open(os.path.join(OUT,'gate_roof.sculta'),'w').write("\n".join(G)+"\n")
print("wrote danlu, crane, gate_roof")
