import math, os

OUT = os.path.dirname(os.path.abspath(__file__))
def fpts(pts):
    return "[" + ",".join("(" + ",".join(f"{c:.4f}" for c in p) + ")" for p in pts) + "]"
def fmt_rev(prof):
    return "[" + ",".join(f"({r:.4f},{z:.4f})" for r,z in prof) + "]"
def fmt_loft(rings):
    # rings: [(z, [(x,y),...]), ...]
    return "[" + ",".join(f"({z:.4f},{fpts(r)})" for z,r in rings) + "]"

# =========================================================
# 1. danlu 三足八卦青铜丹炉
# =========================================================
L = ["# 三足八卦青铜丹炉 · Sculta 部件化建模"]
# 口部壁肉加厚（外径 1.03 内径 0.80），耳朵插入壁肉不戳内腔
pot_profile = [(0.0,0.42),(0.46,0.42),(0.82,0.56),(1.08,0.88),(1.14,1.16),(1.155,1.185),(1.155,1.215),(1.13,1.23),(1.06,1.50),(0.95,1.65),(0.95,1.69),(1.03,1.73),(1.03,1.83),(0.84,1.83),(0.82,1.66),(0.78,1.48),(0.0,1.40)]
L.append("_body0 = revolve(" + fmt_rev(pot_profile) + ", segs=48)")
# ear endpoints inside solid neck wall: outer r~1.04, inner r~0.83, z 1.72 and 1.56 (wall thickness ~0.2)
L.append('_ear_path = bezier(' + fpts([(-1.00,0,1.74),(-1.38,0,2.04),(-1.44,0,1.64),(-1.00,0,1.54)]) + ', segs=24)')
L.append('_ear_l = sweep(circle2d(0.052, segs=12), _ear_path, scale_end=1.0, up=(0,1,0))')
L.append('_ear_r = _ear_l | mirror(x)')
L.append('pot_body = _body0 | add(_ear_l) | add(_ear_r) | mat("bronze_body", color=(0.38,0.34,0.25), metallic=0.78, roughness=0.34) | smooth(40)')

L.append('_leg_proto = revolve([(0.0,0.0),(0.18,0.0),(0.19,0.07),(0.12,0.16),(0.105,0.30),(0.16,0.45),(0.17,0.51),(0.0,0.51)], segs=16)')
for k in range(3):
    L.append(f"_leg{k} = _leg_proto | rot(0, 10, 0) | move(0.55, 0.0, 0.0) | rot(0, 0, {k*120})")
L.append('_lring = torus(0.64, 0.068, segs=40, rings=10) | move(0, 0, 0.17)')
L.append('pot_legs = union([_lring, _leg0, _leg1, _leg2]) | mat("bronze_dark", color=(0.28,0.24,0.18), metallic=0.75, roughness=0.38) | smooth(35)')

L.append('_lid_profile = [(0.0,1.858),(0.90,1.858),(0.99,1.875),(0.99,1.94),(0.86,2.08),(0.56,2.24),(0.20,2.32),(0.0,2.32)]')
L.append('_lid_base = revolve(_lid_profile, segs=48)')
L.append('_knob_profile = [(0.0,2.30),(0.13,2.30),(0.20,2.37),(0.15,2.45),(0.10,2.50),(0.15,2.57),(0.10,2.64),(0.0,2.67)]')
L.append('_lid_knob = revolve(_knob_profile, segs=24)')
# radial cutters pointing outward (place along local X via rot(0,90-34) around Y? simpler: vertical cylinders tilted 30 deg outward)
L.append('_hole_proto = cyl(0.044, 0.9, segs=12) | align(z, min, 0) | rot(32, 0, 0) | move(0, -0.18, -0.30)')
# compute positions around ring r=0.50, rot(0,0,angle) rotates local -Y offset: rot(32,0,0) tilts +Z toward -Y. Use explicit cutter placed via rotZ: local cutter along +Y tilt
# Easier: cutter axis vector direction (cos a * sin(32), sin a * sin(32), cos(32)), center at ring r=0.52, z=2.18
# Build each cutter directly by rot(0, -32, 0) (tilts +Z to +X), then rot(0,0,ang), then move to (r*cos, r*sin, zc)
L.pop()
for k in range(6):
    ang = k*60
    r0 = 0.54
    cx, cy = r0*math.cos(math.radians(ang)), r0*math.sin(math.radians(ang))
    L.append(f"_hl{k} = cyl(0.044, 1.0, segs=12) | align(z, min, -0.5) | rot(0, 32, 0) | rot(0, 0, {ang}) | move({cx:.4f}, {cy:.4f}, 2.18)")
L.append("_lid = union([_lid_base, _lid_knob])")
L.append("pot_lid = cut(_lid, [" + ", ".join(f"_hl{k}" for k in range(6)) + ']) | mat("bronze_lid", color=(0.33,0.35,0.28), metallic=0.8, roughness=0.32) | smooth(40)')
L.append('pot_coal = revolve([(0.0,0.90),(0.55,0.90),(0.68,1.05),(0.58,1.28),(0.30,1.40),(0.0,1.44)], segs=28) | mat("coal_glow", color=(0.45,0.12,0.04), emissive=(1.0,0.28,0.05), metallic=0.0, roughness=0.8) | smooth(40)')
# skip danlu write

# =========================================================
# 2. stone_lantern 六角镂空青石宫灯
# =========================================================
S = ["# 六角镂空青石宫灯 · Sculta 部件化建模"]
ped_parts = [
    'extrude2d(regpoly2d(6, 0.62, rot=30), 0.0, 0.24)',
    'extrude2d(regpoly2d(6, 0.46, rot=30), 0.22, 0.50)',
    'cyl(0.40, 0.10, segs=24) | align(z, min, 0.48)',
    'revolve([(0.0,0.55),(0.25,0.55),(0.22,0.75),(0.17,1.10),(0.20,1.42),(0.24,1.58),(0.0,1.58)], segs=24)',
    'extrude2d(regpoly2d(6, 0.50, rot=30), 1.56, 1.68)'
]
S.append('sl_pedestal = union([' + ', '.join(ped_parts) + ']) | mat("stone_carved", color=(0.46,0.48,0.50), roughness=0.88, metallic=0.02) | smooth(38)')
cage_parts = [
    'extrude2d(regpoly2d(6, 0.45, rot=30), 1.68, 1.75) | cut(extrude2d(regpoly2d(6, 0.30, rot=30), 1.6, 1.8))',
    'extrude2d(regpoly2d(6, 0.46, rot=30), 2.26, 2.33) | cut(extrude2d(regpoly2d(6, 0.30, rot=30), 2.2, 2.4))'
]
for k in range(6):
    a = math.radians(30 + k*60)
    cx, cy = 0.36*math.cos(a), 0.36*math.sin(a)
    cage_parts.append(f'box(0.085, 0.085, 0.60) | rot(0, 0, {30+k*60}) | move({cx:.4f}, {cy:.4f}, 2.0)')
for k in range(6):
    ang = k*60
    mx, my = 0.34*math.cos(math.radians(ang)), 0.34*math.sin(math.radians(ang))
    cage_parts.append(f'box(0.03, 0.035, 0.58) | rot(0, 0, {ang}) | move({mx:.4f}, {my:.4f}, 2.0)')
S.append('sl_cage = union([' + ', '.join(cage_parts) + ']) | mat("stone_dark_carved", color=(0.34,0.37,0.40), roughness=0.9, metallic=0.02)')
S.append('sl_glow = sphere(0.21, segs=20, rings=14) | scale(1.0, 1.0, 1.25) | move(0, 0, 2.0) | mat("lantern_glow", color=(1.0,0.76,0.38), emissive=(1.0,0.52,0.14), roughness=0.5) | smooth(40)')

def hex_ring(R):
    return [(R*math.cos(math.radians(30+k*60)), R*math.sin(math.radians(30+k*60))) for k in range(6)]
roof_rings = [(2.336, hex_ring(0.80)), (2.40, hex_ring(0.68)), (2.52, hex_ring(0.52)), (2.66, hex_ring(0.34)), (2.80, hex_ring(0.16)), (2.84, hex_ring(0.12))]
S.append('_rbody = loft(' + fmt_loft(roof_rings) + ')')
roof_parts = ['_rbody']
for k in range(6):
    a = math.radians(30 + k*60)
    pts = [(0.28*math.cos(a), 0.28*math.sin(a), 2.68),
           (0.62*math.cos(a), 0.62*math.sin(a), 2.40),
           (0.86*math.cos(a), 0.86*math.sin(a), 2.40),
           (0.94*math.cos(a), 0.94*math.sin(a), 2.52)]
    roof_parts.append(f'sweep(circle2d(0.032, segs=8), bezier({fpts(pts)}, segs=14), scale_end=0.65, up=(0,0,1))')
fin_prof = [(0.0,2.78),(0.14,2.78),(0.12,2.88),(0.17,2.94),(0.12,3.03),(0.05,3.07),(0.0,3.08)]
roof_parts.append('revolve(' + fmt_rev(fin_prof) + ', segs=20)')
S.append('sl_roof = union([' + ', '.join(roof_parts) + ']) | mat("roof_tile_stone", color=(0.16,0.23,0.25), roughness=0.55, metallic=0.22) | smooth(38)')
# skip sl write

# =========================================================
# 3. crane 铜鹤驮炉（修红冠与驮炉间隙）
# =========================================================
crane_lines = [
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
    '_cv_saddle = ellipsoid(0.30, 0.22, 0.04) | move(-0.06, 0, 1.862)',
    '_cv_pot = revolve(' + fmt_rev([(0.0,1.88),(0.24,1.88),(0.33,1.96),(0.35,2.10),(0.28,2.22),(0.31,2.26),(0.31,2.31),(0.24,2.31),(0.0,2.16)]) + ', segs=32)',
    '_cv_lid = revolve(' + fmt_rev([(0.0,2.29),(0.30,2.29),(0.26,2.36),(0.10,2.41),(0.09,2.46),(0.0,2.48)]) + ', segs=32)',
    '_cv_ear = torus(0.055, 0.018, segs=14, rings=8) | rot(90, 0, 0) | move(0.28, 0, 2.16)',
    'crane_vessel = union([_cv_saddle, _cv_pot, _cv_lid, _cv_ear | move(-0.06,0,0), (_cv_ear | mirror(x)) | move(-0.06,0,0)]) | mat("crane_gilt", color=(0.64,0.48,0.23), metallic=0.85, roughness=0.28) | smooth(35)'
]
crane_text = "\n".join(crane_lines) + "\n"
open(os.path.join(OUT,'crane.sculta'),'w').write(crane_text)
print("wrote crane full")

open(os.path.join(OUT,'crane.sculta')).read()
head = crane_old[:crane_old.index('_cv_saddle') if '_cv_saddle' in crane_old else crane_old.index('_saddle')].rstrip()
# 红冠抬到鹤头顶上方留 0.006 间隙：鹤头中心 z=2.51 高半径 0.12 → 顶 2.63；冠半高 0.0377 → 冠心 z=2.676
head = head.replace('move(0.56, 0, 2.64)', 'move(0.56, 0, 2.677)')
cv = [
    '_cv_saddle = ellipsoid(0.30, 0.22, 0.04) | move(-0.06, 0, 1.862)',
    '_vp = [(0.0,1.88),(0.24,1.88),(0.33,1.96),(0.35,2.10),(0.28,2.22),(0.31,2.26),(0.31,2.31),(0.24,2.31),(0.0,2.16)]',
    '_cv_pot = revolve(' + fmt_rev([(r,z) for r,z in [(0.0,1.88),(0.24,1.88),(0.33,1.96),(0.35,2.10),(0.28,2.22),(0.31,2.26),(0.31,2.31),(0.24,2.31),(0.0,2.16)]]) + ', segs=32)',
    '_cv_lid = revolve(' + fmt_rev([(0.0,2.29),(0.30,2.29),(0.26,2.36),(0.10,2.41),(0.09,2.46),(0.0,2.48)]) + ', segs=32)',
    '_cv_ear = torus(0.055, 0.018, segs=14, rings=8) | rot(90, 0, 0) | move(0.28, 0, 2.16)',
    'crane_vessel = union([_cv_saddle, _cv_pot, _cv_lid, _cv_ear | move(-0.06,0,0), (_cv_ear | mirror(x)) | move(-0.06,0,0)]) | mat("crane_gilt", color=(0.64,0.48,0.23), metallic=0.85, roughness=0.28) | smooth(35)'
]
open(os.path.join(OUT,'crane.sculta'),'w').write(head + "\n" + "\n".join(cv) + "\n")

# =========================================================
# 4. gate_roof 重檐斗拱歇山顶总成（Z-up，底 z=0，宽 X 深 Y）
#    放入 Three 后整体位置 (0, 4.60, -4.2)，替换原 createHipRoof
# =========================================================
G = ["# 衡照宗重檐斗拱歇山顶 · Sculta 建筑精模"]

# (A) roof_dougong: 平板枋底座圈 + 斗拱攒 + 挑檐桁上圈 -> 全部连为 1 壳
dg_parts = []
# bottom architrave ring: outer 10.8 x 5.6, inner 9.8 x 4.6, z 0..0.22
dg_parts.append('extrude2d(' + fpts([(-5.4,-2.8),(5.4,-2.8),(5.4,2.8),(-5.4,2.8)]) + ', 0.0, 0.22, holes=[' + fpts([(-4.9,-2.3),(4.9,-2.3),(4.9,2.3),(-4.9,2.3)]) + '])')
# top eave purlin ring outer 12.0 x 6.8 inner 11.4 x 6.2 z 0.62..0.78
dg_parts.append('extrude2d(' + fpts([(-6.0,-3.4),(6.0,-3.4),(6.0,3.4),(-6.0,3.4)]) + ', 0.62, 0.78, holes=[' + fpts([(-5.7,-3.1),(5.7,-3.1),(5.7,3.1),(-5.7,3.1)]) + '])')

def add_dg_proto_local():
    # returns list of local (dx,dy,dz,w,h,d) pieces in unrotated frame, outward = +Y
    return [
        (0, 0, 0.24, 0.34, 0.34, 0.12),   # 坐斗 (sits into architrave ring? needs to sit ON ring: z 0.20..0.34 -> overlaps architrave 0.20..0.22!)
        (0, 0.10, 0.35, 0.16, 0.52, 0.12), # 华拱 radial outward
        (0, 0.04, 0.36, 0.54, 0.14, 0.11), # 横拱 tangential
        (0, 0.22, 0.48, 0.32, 0.32, 0.12), # 上斗
        (0, 0.30, 0.58, 0.72, 0.15, 0.12), # 令拱 tangential wide (reaches top ring at y ±3.1? need outward extension to touch top ring!)
        (0, 0.45, 0.66, 0.22, 0.75, 0.12), # 挑檐梁 from inner to top ring
    ]
proto = add_dg_proto_local()
# positions on architrave ring (architrave spans x[-5.4,5.4], y[-2.8,2.8] band thickness 0.5: x edge band y in [2.3,2.8])
placements = []
# front (+Y) and back (-Y) rows: y0 = ±2.55, x from -4.6..4.6 11 brackets
for i in range(11):
    x = -4.6 + i*0.92
    placements.append((x, 2.55, 0))    # rotZ=0 outward +Y
    placements.append((x, -2.55, 180)) # rotZ=180 outward -Y
# left/right ends: x0 = ±5.15? architrave inner x=4.9 outer x=5.4 -> center x=±5.15
for j in range(4):
    y = -1.65 + j*1.1
    placements.append((5.15, y, -90)) # rotZ=-90 maps local +Y to +X
    placements.append((-5.15, y, 90)) # rotZ=90 maps local +Y to -X

for (px, py, rz) in placements:
    # rotate local piece by rz around origin then translate (px,py,0)
    pieces = []
    rad = math.radians(rz)
    for (lx, ly, lz, w, h, d) in proto:
        # for rotated placement of box: easier compute rotated center & set box dims swapped when 90/180
        rx = lx*math.cos(rad) - ly*math.sin(rad)
        ry = lx*math.sin(rad) + ly*math.cos(rad)
        # local w along local x, d along local y; after rot 90/180 dims swap appropriately
        w2 = w if abs(math.cos(rad)) > 0.5 else d
        d2 = d if abs(math.cos(rad)) > 0.5 else w
        pieces.append(f'box({w2:.3f},{d2:.3f},{h:.3f}) | move({px+rx:.4f},{py+ry:.4f},{lz:.4f})')
    # Each bracket individually unioned with base & top? Collect all boxes in one big union with architrave rings — every bracket touches architrave (bottom piece z 0.18..0.30 overlaps architrave 0..0.22!) and reaches top ring?
# Check: bottom 坐斗 lz=0.24 h=0.12 -> z 0.18..0.30 overlaps architrave top 0.22 by 0.04!
# Top 挑檐梁 ly local 0.45 -> world y for front row = 2.55+0.45 = 3.00; top ring inner y=3.1 outer 3.4 -> 3.00 does NOT reach 3.1! Extend 挑檐梁 ly to 0.62, d 0.95 so front reaches 2.55+0.62+0.475 = 3.645 -> overlaps top ring [3.1,3.4] fully!
proto_fixed = [
    (0, 0, 0.25, 0.36, 0.36, 0.14),     # z 0.18..0.32 overlaps architrave [0,0.22]
    (0, 0.12, 0.36, 0.16, 0.54, 0.12),
    (0, 0.06, 0.38, 0.56, 0.14, 0.11),
    (0, 0.26, 0.49, 0.32, 0.32, 0.12),
    (0, 0.36, 0.58, 0.72, 0.15, 0.12),
    (0, 0.62, 0.67, 0.22, 0.98, 0.14),  # center y = py + 0.62: front py=2.55 -> 3.17, depth 0.98 -> spans 2.68..3.66 touches top ring [3.1,3.4] & overlaps architrave? z 0.60..0.74 overlaps top ring [0.62,0.78] by 0.14! Also touches bracket upper blocks? bottom of 挑檐梁 z=0.60 while 上斗 top = 0.49+0.06=0.55 and 令拱 top = 0.58+0.06=0.64 -> 令拱 overlaps 挑檐梁 (0.60..0.64)!
]
all_boxes = list(dg_parts)
for (px, py, rz) in placements:
    rad = math.radians(rz)
    for (lx, ly, lz, w, d, h) in proto_fixed:
        rx = lx*math.cos(rad) - ly*math.sin(rad)
        ry = lx*math.sin(rad) + ly*math.cos(rad)
        w2 = w if abs(math.cos(rad)) > 0.5 else d
        d2 = d if abs(math.cos(rad)) > 0.5 else w
        all_boxes.append(f'box({w2:.3f},{d2:.3f},{h:.3f}) | move({px+rx:.4f},{py+ry:.4f},{lz:.4f})')
# Note proto tuple order: I defined tuples (lx, ly, lz, w, d, h) for proto_fixed! verify each entry is (lx,ly,lz,w,d,h)
# above entries: (0,0,0.25,0.36,0.36,0.14) -> w=0.36 d=0.36 h=0.14 OK; (0,0.62,0.67,0.22,0.98,0.14) -> w=0.22 d=0.98 h=0.14 OK!
G.append('roof_dougong = union([' + ', '.join(all_boxes) + ']) | mat("dg_lacquer_red", color=(0.42,0.12,0.09), roughness=0.55, metallic=0.08)')

# (B) roof_lower 下檐青绿琉璃坡面（举折曲线 loft，实心四坡）
# rect corners [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]
def rect_ring(w, d):
    return [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]
lower_spec = [(0.72,13.4,7.8),(0.80,12.7,7.25),(0.94,11.4,6.35),(1.12,9.9,5.4),(1.32,8.3,4.4),(1.52,6.7,3.4),(1.68,5.2,2.5)]
lower_rings = [(z, rect_ring(w,d)) for z,w,d in lower_spec]
G.append('roof_lower = loft(' + fmt_loft(lower_rings) + ') | mat("roof_glaze", color=(0.11,0.29,0.30), metallic=0.28, roughness=0.36) | smooth(50)')

# (C) roof_lower_trim 下檐连檐金边 + 四条起翘戗脊 + 四角走兽（全部连为 1 壳，材质鎏金）
# eave ring curve along 4 sides at z slightly dipping in middle: create 4 closed box-rings embedded into eave + 4 corner upturned bezier tubes connecting to ring
trim_l = []
# fascia ring frame: outer 13.46 x 7.86 inner 13.1 x 7.5 at z 0.71..0.76 -> sits into lower roof bottom (roof bottom at z=0.72 spans 13.4x7.8 -> overlap 0.04!)
trim_l.append('extrude2d(' + fpts([(-6.73,-3.93),(6.73,-3.93),(6.73,3.93),(-6.73,3.93)]) + ', 0.70, 0.77, holes=[' + fpts([(-6.52,-3.72),(6.52,-3.72),(6.52,3.72),(-6.52,3.72)]) + '])')
# 4 corner upturned ridges: from embedded point inside roof (4.2, 2.3, 1.50) out along diagonal to (6.9, 4.05, 0.82) then upturn to (7.32, 4.30, 1.12)
for sx, sy in [(1,1),(-1,1),(-1,-1),(1,-1)]:
    pts = [(sx*4.2, sy*2.3, 1.50), (sx*5.8, sy*3.3, 0.95), (sx*6.85, sy*3.95, 0.82), (sx*7.32, sy*4.24, 1.14)]
    trim_l.append(f'sweep(circle2d(0.115, segs=10), bezier({fpts(pts)}, segs=20), scale_end=0.72, up=(0,0,1))')
    # small ridge-end beast (ellipsoid + horn) placed embedded on upturned tip curve? place near (6.55, 3.78, 0.92) intersecting ridge
    # beast body
    bx, by, bz = sx*6.48, sy*3.74, 0.99
    trim_l.append(f'ellipsoid(0.16,0.11,0.15) | move({bx:.3f},{by:.3f},{bz:.3f})')
    # 垂脊吻兽 at ridge end (7.25, 4.2, 1.14) small dragon head sphere overlapping tip
    trim_l.append(f'sphere(0.13, segs=14, rings=10) | move({sx*7.28:.3f},{sy*4.22:.3f},{1.16:.3f})')
G.append('roof_lower_trim = union([' + ', '.join(trim_l) + ']) | mat("ridge_gilt", color=(0.68,0.52,0.23), metallic=0.85, roughness=0.3) | smooth(35)')

# (D) roof_terrace 重檐平座与楼阁身（朱漆木作，1 壳）
terrace = []
# balustrade bottom sill ring at z 1.56..1.68 outer 8.4 x 5.6 inner 7.8 x 5.0 (sits on lower roof top which at z 1.56 has W~6.5? roof_lower top is z 1.68 W 5.2 D 2.5 -> balustrade sill at outer 8.4 would FLOAT in air! Must sit on lower roof slope surface or extend inward to overlap roof!)
# At z=1.56 roof_lower width W≈6.5, depth≈3.3 -> outer ring 8.4 floats. Instead put balustrade inner edge overlapping roof_lower top: outer 7.2 x 4.4, inner 5.6 x 2.8 at z=1.52..1.64: at z=1.60 roof W≈5.9 D≈3.1 -> ring inner 5.6 x 2.8 < roof W 5.9 -> ring inner part overlaps roof? ring is separate part `roof_terrace` -> intersection with roof_lower triggers PART_INTERSECTION lint, or keep gap above roof!
# Cleanest: make balustrade sit INSIDE footprint of upper roof on top of roof_lower's flat top (roof_lower top face at z=1.68 is W=5.2, D=2.5 rectangle!). Put terrace floor slab W=5.0 D=2.3 at z=1.685 (0.005 gap above roof_lower top 1.68!) and walls + railing on it!
terrace = []
terrace.append('box(5.0, 2.3, 0.14) | move(0, 0, 1.755)')  # floor platform z 1.685..1.825
terrace.append('box(4.4, 1.7, 1.55) | move(0, 0, 1.82 + 0.775)') # inner pavilion body 4.4 x 1.7 from z 1.82 to 3.37 (overlap floor 0.005? set center so bottom = 1.82 inside floor [1.685,1.825]!)
# windows dark panels merged? keep same lacquer wood, gold trim separate
# railing posts around outer perimeter of floor 5.0 x 2.3
for i in range(9):
    x = -2.35 + i*0.5875
    terrace.append(f'box(0.07,0.07,0.52) | move({x:.3f}, 1.10, 1.95)')
    terrace.append(f'box(0.07,0.07,0.52) | move({x:.3f}, -1.10, 1.95)')
for j in range(3):
    y = -0.55 + j*0.55
    terrace.append(f'box(0.07,0.07,0.52) | move(2.45, {y:.3f}, 1.95)')
    terrace.append(f'box(0.07,0.07,0.52) | move(-2.45, {y:.3f}, 1.95)')
# top handrail ring connecting all posts into 1 shell
terrace.append('extrude2d(' + fpts([(-2.5,-1.15),(2.5,-1.15),(2.5,1.15),(-2.5,1.15)]) + ', 2.15, 2.24, holes=[' + fpts([(-2.38,-1.03),(2.38,-1.03),(2.38,1.03),(-2.38,1.03)]) + '])')
G.append('roof_terrace = union([' + ', '.join(terrace) + ']) | mat("lacquer_red", color=(0.38,0.11,0.08), roughness=0.55, metallic=0.06)')

# (E) roof_upper 上檐歇山顶（收至正脊长 4.2，z 3.28..4.75）
upper_spec = [(3.28,8.4,4.8),(3.38,7.8,4.45),(3.56,6.8,3.85),(3.80,5.7,3.15),(4.08,4.9,2.3),(4.38,4.5,1.35),(4.68,4.2,0.55),(4.76,4.2,0.38)]
upper_rings = [(z, rect_ring(w,d)) for z,w,d in upper_spec]
G.append('roof_upper = loft(' + fmt_loft(upper_rings) + ') | mat("roof_glaze", color=(0.11,0.29,0.30), metallic=0.28, roughness=0.36) | smooth(50)')

# (F) roof_upper_trim 正脊 + 大鸱吻 + 中央葫芦宝顶 + 四条垂脊（与正脊相连成 1 壳）
ut = []
# main ridge beam along X at z 4.70..4.90, length 4.8 (x -2.4..2.4)
ut.append('box(4.8, 0.34, 0.24) | move(0, 0, 4.80)')
# central gourd finial revolve sitting on ridge z 4.88
fin_u = [(0.0,4.88),(0.24,4.88),(0.20,4.98),(0.10,5.08),(0.18,5.20),(0.20,5.30),(0.14,5.42),(0.05,5.50),(0.0,5.52)]
ut.append('revolve(' + fmt_rev(fin_u) + ', segs=24)')
for s in [-1, 1]:
    # chiwei horn curving up and inward from ridge end (s*2.3) up to (s*2.15, 0, 5.45)
    pts = [(s*2.2,0,4.80),(s*2.55,0,4.95),(s*2.62,0,5.32),(s*2.38,0,5.52)]
    ut.append(f'sweep(circle2d(0.13, segs=10), bezier({fpts(pts)}, segs=18), scale_end=0.45, up=(0,1,0))')
    # 4 hip ridges from main ridge ends diagonally down to upper eave corners with upturn
for sx in [-1,1]:
    for sy in [-1,1]:
        pts = [(sx*1.9, sy*0.0, 4.80), (sx*3.2, sy*1.4, 3.95), (sx*4.2, sy*2.35, 3.38), (sx*4.5, sy*2.52, 3.56)]
        # start point embedded inside roof body & ridge end
        ut.append(f'sweep(circle2d(0.10, segs=10), bezier({fpts(pts)}, segs=18), scale_end=0.75, up=(0,0,1))')
G.append('roof_upper_trim = union([' + ', '.join(ut) + ']) | mat("ridge_gilt", color=(0.70,0.54,0.24), metallic=0.85, roughness=0.28) | smooth(35)')

open(os.path.join(OUT,'gate_roof.sculta'),'w').write("\n".join(G)+"\n")
print("wrote all 4 sculta files")
