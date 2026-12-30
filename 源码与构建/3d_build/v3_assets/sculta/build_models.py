import math, os, json

OUT = os.path.dirname(os.path.abspath(__file__))

def fmt_pts(pts):
    return "[" + ",".join("(" + ",".join(f"{c:.4f}" for c in p) + ")" for p in pts) + "]"

# =========================================================
# 1. 三足八卦青铜丹炉 danlu.sculta
#    Z-up, 鼎高 0.40~1.84, 盖顶宝珠至 ~2.60
# =========================================================
danlu = r'''
# 三足八卦青铜丹炉 · 按 Sculta 部件化与 PBR 分层规范建模
# pot_body：厚壁鼓腹鼎身 + 一体弦纹 + 双耳 union（单壳水密）
pot_profile = [(0.0,0.42),(0.46,0.42),(0.82,0.56),(1.08,0.88),(1.14,1.16),(1.155,1.185),(1.155,1.215),(1.13,1.23),(1.06,1.50),(0.93,1.66),(0.93,1.70),(1.035,1.74),(1.035,1.83),(0.94,1.83),(0.92,1.76),(0.95,1.62),(0.0,1.52)]
_body0 = revolve(pot_profile, segs=48)
# 左右拱耳（bezier 曲线 + sweep 圆截面，两端深入鼎颈 0.1m 布尔并）
_ear_path = bezier([(-1.02,0,1.76),(-1.36,0,2.02),(-1.42,0,1.64),(-1.04,0,1.50)], segs=22)
_ear_r = sweep(circle2d(0.055, segs=12), _ear_path, scale_end=1.0, up=(0,1,0))
_ear_l = _ear_r | mirror(x)
pot_body = _body0 | add(_ear_r) | add(_ear_l) | mat("bronze_body", color=(0.38,0.34,0.25), metallic=0.78, roughness=0.34) | smooth(40)

# pot_legs：三足兽蹄外撇 + 底部托圈连成一体壳（顶面低于鼎底 0.02 不穿插）
_leg_proto = revolve([(0.0,0.0),(0.18,0.0),(0.19,0.07),(0.12,0.16),(0.105,0.30),(0.16,0.46),(0.17,0.52),(0.0,0.52)], segs=16)
_l0 = _leg_proto | rot(0, 12, 0) | move(0.58, 0.0, 0.0) | rot(0, 0, 0)
_l1 = _leg_proto | rot(0, 12, 0) | move(0.58, 0.0, 0.0) | rot(0, 0, 120)
_l2 = _leg_proto | rot(0, 12, 0) | move(0.58, 0.0, 0.0) | rot(0, 0, 240)
_lring = torus(0.63, 0.065, segs=40, rings=10) | move(0, 0, 0.18)
pot_legs = _lring | add(_l0) | add(_l1) | add(_l2) | mat("bronze_dark", color=(0.28,0.24,0.18), metallic=0.75, roughness=0.38) | smooth(35)

# pot_lid：镂空八卦孔穹顶炉盖 + 莲蕾宝顶（与鼎口留 0.02 间隙）
lid_profile = [(0.0,1.86),(0.90,1.86),(0.99,1.875),(0.99,1.94),(0.86,2.08),(0.56,2.24),(0.20,2.32),(0.0,2.32)]
_lid_base = revolve(lid_profile, segs=48)
_knob_profile = [(0.0,2.30),(0.13,2.30),(0.20,2.37),(0.15,2.45),(0.10,2.50),(0.15,2.57),(0.10,2.64),(0.0,2.67)]
_lid_knob = revolve(_knob_profile, segs=24)
_hole_proto = cyl(0.048, 0.9, segs=14) | rot(38, 0, 0) | align(z, min, -0.45)
_holes = []
for k in range(6):
    ang = math.radians(k*60)
    hx, hy = 0.56*math.cos(ang), 0.56*math.sin(ang)
    _holes.append(f"_hl{k} = _hole_proto | rot(0, 0, {k*60}) | move({hx:.4f}, {hy:.4f}, 2.22)")
lid_part = "_lid = _lid_base | add(_lid_knob)"
for line in _holes: pass
'''

# assemble holes lines properly
hole_lines = []
for k in range(6):
    ang = math.radians(k*60)
    hx, hy = 0.56*math.cos(ang), 0.56*math.sin(ang)
    hole_lines.append(f"_hl{k} = _hole_proto | rot(0, 0, {k*60}) | move({hx:.4f}, {hy:.4f}, 2.22)")
cut_expr = "pot_lid = _lid | cut(_hl0)"
for k in range(1,6):
    cut_expr += f" | cut(_hl{k})"
cut_expr += ' | mat("bronze_lid", color=(0.33,0.35,0.28), metallic=0.8, roughness=0.32) | smooth(40)'

danlu_full = danlu.split("# assemble holes")[0].split("lid_part =")[0] + "\n" + "\n".join(hole_lines) + """
_lid = _lid_base | add(_lid_knob)
""" + cut_expr + """

# pot_coal：炉膛炭火内胆（自发光材质，置于腔体内不碰炉壁）
pot_coal = revolve([(0.0,0.90),(0.55,0.90),(0.68,1.05),(0.58,1.28),(0.30,1.40),(0.0,1.44)], segs=28) | mat("coal_glow", color=(0.45,0.12,0.04), emissive=(1.0,0.28,0.05), metallic=0.0, roughness=0.8) | smooth(40)
"""

# =========================================================
# 2. 六角镂空青石宫灯 stone_lantern.sculta
#    Z-up，总高 ~3.05m，灯室中心 z=2.0
# =========================================================
sl_lines = []
sl_lines.append('hex = lambda r: regpoly2d(6, r, rot=30)')  # lambda 不一定支持，改为 def 或直接文本展开
sl_lines = []
sl_lines.append('def hexpts(r) = regpoly2d(6, r, rot=30)')
# pedestal：多层六角叠合 + 圆灯柱，重叠 0.03 union 一体
ped_parts = [
    'extrude2d(regpoly2d(6, 0.62, rot=30), 0.0, 0.24)',
    'extrude2d(regpoly2d(6, 0.46, rot=30), 0.22, 0.50)',
    'cyl(0.40, 0.10, segs=24) | align(z, min, 0.48)',
    'revolve([(0.0,0.55),(0.25,0.55),(0.22,0.75),(0.17,1.10),(0.20,1.42),(0.24,1.58),(0.0,1.58)], segs=24)',
    'extrude2d(regpoly2d(6, 0.50, rot=30), 1.56, 1.68)'
]
sl_lines.append('sl_pedestal = ' + ' | add('.join([]) )
ped_expr = ped_parts[0] + ''.join(' | add(' + p + ')' for p in ped_parts[1:])
sl_lines.append('sl_pedestal = ' + ped_expr + ' | mat("stone_carved", color=(0.46,0.48,0.50), roughness=0.88, metallic=0.02) | smooth(38)')

# cage：上下圈梁 + 6 角柱 + 6 面中竖棂，全部互相穿透 union 成单壳
bot_ring = 'extrude2d(regpoly2d(6, 0.45, rot=30), 1.68, 1.75) | cut(extrude2d(regpoly2d(6, 0.30, rot=30), 1.6, 1.8))'
top_ring = 'extrude2d(regpoly2d(6, 0.46, rot=30), 2.26, 2.33) | cut(extrude2d(regpoly2d(6, 0.30, rot=30), 2.2, 2.4))'
sl_lines.append('_cbot = ' + bot_ring)
sl_lines.append('_ctop = ' + top_ring)
# hex vertices at angles 30+60k (matches regpoly2d rot=30)
for k in range(6):
    a = math.radians(30 + k*60)
    cx, cy = 0.36*math.cos(a), 0.36*math.sin(a)
    sl_lines.append(f'_cp{k} = box(0.085, 0.085, 0.60) | rot(0, 0, {30+k*60}) | move({cx:.4f}, {cy:.4f}, 2.0)')
# mid mullions on 6 faces (face normal angle = 60*k or 0+60k; with rot=30 hex vertices at 30,90,..., faces normals at 0,60,120,...)
for k in range(6):
    ang = k*60
    # apothem of circumradius 0.36 hex = 0.36*cos(30)=0.3118 -> place at r=0.33 inside beam band (0.30..0.45)
    rm = 0.34
    mx, my = rm*math.cos(math.radians(ang)), rm*math.sin(math.radians(ang))
    sl_lines.append(f'_cm{k} = box(0.03, 0.035, 0.58) | rot(0, 0, {ang}) | move({mx:.4f}, {my:.4f}, 2.0)')
sl_lines.append('sl_cage = _cbot | add(_ctop) ' + ''.join(f' | add(_cp{k})' for k in range(6)) + ''.join(f' | add(_cm{k})' for k in range(6)) + ' | mat("stone_dark_carved", color=(0.34,0.37,0.40), roughness=0.9, metallic=0.02)')

# glow core
sl_lines.append('sl_glow = sphere(0.21, segs=20, rings=14) | scale(1.0, 1.0, 1.25) | move(0, 0, 2.0) | mat("lantern_glow", color=(1.0,0.76,0.38), emissive=(1.0,0.52,0.14), roughness=0.5) | smooth(40)')

# roof：六角挑檐曲面 loft + 6 条起翘角脊（sweep 曲线嵌入屋面）+ 宝顶
roof_rings = []
for (z, R) in [(2.336, 0.80), (2.40, 0.68), (2.52, 0.52), (2.66, 0.34), (2.80, 0.16), (2.84, 0.12)]:
    pts = []
    for k in range(6):
        a = math.radians(30 + k*60)
        # 檐角微上翘：底层环 R 大时 z 略抬在翘角由脊表现，这里环面微曲
        zz = z + (0.06 if (z < 2.5 and k % 2 == 0) else 0.0)
        pts.append((R*math.cos(a), R*math.sin(a)))
    # loft 每层必须在各自水平面 z，因此把翘角交给角脊 sweep，loft 保持平面水平环
    pts_flat = []
    for k in range(6):
        a = math.radians(30 + k*60)
        pts_flat.append((R*math.cos(a), R*math.sin(a)))
    roof_rings.append((z, pts_flat))
sl_lines.append('_rbody = loft(' + str([(round(z,4), [[round(x,4), round(y,4)] for x,y in ring]) for z,ring in roof_rings]).replace(' ', '') + ')')
# angle ridges from inner eave (embedded in roof) out to upturned tip
for k in range(6):
    a = math.radians(30 + k*60)
    p0 = (0.28*math.cos(a), 0.28*math.sin(a), 2.68)
    p1 = (0.62*math.cos(a), 0.62*math.sin(a), 2.40)
    p2 = (0.86*math.cos(a), 0.86*math.sin(a), 2.40)
    p3 = (0.94*math.cos(a), 0.94*math.sin(a), 2.52)
    sl_lines.append(f'_rr{k} = sweep(circle2d(0.032, segs=8), bezier({fmt_pts([p0,p1,p2,p3])}, segs=14), scale_end=0.65, up=(0,0,1))')
fin_prof = [(0.0,2.78),(0.14,2.78),(0.12,2.88),(0.17,2.94),(0.12,3.03),(0.05,3.07),(0.0,3.08)]
sl_lines.append('_rfin = revolve(' + str(fin_prof).replace(' ','') + ', segs=20)')
sl_lines.append('sl_roof = _rbody ' + ''.join(f' | add(_rr{k})' for k in range(6)) + ' | add(_rfin) | mat("roof_tile_stone", color=(0.16,0.23,0.25), roughness=0.55, metallic=0.22) | smooth(38)')

# =========================================================
# 3. 铜鹤驮炉 crane.sculta（Z-up，总高约 2.5m，鹤头朝 +X）
# =========================================================
cr = []
# stand: 六角石莲座 0 -> 0.32
st_parts = [
    'extrude2d(regpoly2d(6, 0.66, rot=30), 0.0, 0.14)',
    'revolve([(0.0,0.12),(0.56,0.12),(0.62,0.19),(0.50,0.26),(0.54,0.32),(0.0,0.32)], segs=24)'
]
cr.append('crane_stand = ' + ' | add('.join([st_parts[0]]) + ' | add(' + st_parts[1] + ') | mat("stone_carved", color=(0.44,0.46,0.48), roughness=0.88, metallic=0.02) | smooth(35)')
# body: egg shape along X
cr.append('_cr_torso = revolve([(0.0,-0.46),(0.22,-0.38),(0.34,-0.14),(0.36,0.10),(0.29,0.32),(0.14,0.46),(0.0,0.50)], segs=28) | rot(0, 90, 0) | move(0.02, 0, 1.48)')
# tail sweeping up (-X)
cr.append('_cr_tail = cone(0.17, 0.02, 0.48, segs=16) | rot(0, -52, 0) | move(-0.50, 0, 1.60)')
# neck S-curve along +X
neck_pts = [(0.30,0,1.62),(0.55,0,1.92),(0.40,0,2.26),(0.54,0,2.50)]
cr.append('_cr_neck = sweep(circle2d(0.085, segs=16), bezier(' + fmt_pts(neck_pts) + ', segs=28), scale_end=0.78, up=(0,1,0))')
# head & beak (cone along +X: cone r0 bottom to r1 top along Z; rot(0,90,0) makes tip point +X)
cr.append('_cr_head = sphere(0.12, segs=20, rings=14) | scale(1.35, 0.92, 1.0) | move(0.58, 0, 2.51)')
cr.append('_cr_beak = cone(0.045, 0.004, 0.30, segs=14) | rot(0, 102, 0) | move(0.86, 0, 2.48)')
# two legs standing from z=0.33 to z=1.32 into belly
for s, tag in [(1, 'r'), (-1, 'l')]:
    cr.append(f'_cr_leg{tag} = cyl(0.042, 1.06, segs=12) | align(z, min, 0) | move(-0.06, {s*0.13}, 0.33) | add(cyl(0.058, 0.035, segs=12) | move(-0.06, {s*0.13}, 0.35))')
# folded wings left/right overlapping torso
for s, tag in [(1, 'r'), (-1, 'l')]:
    cr.append(f'_cr_wing{tag} = ellipsoid(0.38, 0.09, 0.23) | rot({-s*10}, -14, {s*6}) | move(-0.06, {s*0.26}, 1.55)')
cr.append('crane_body = _cr_torso | add(_cr_tail) | add(_cr_neck) | add(_cr_head) | add(_cr_beak) | add(_cr_legr) | add(_cr_legl) | add(_cr_wingr) | add(_cr_wingl) | mat("bronze_patina", color=(0.30,0.44,0.39), metallic=0.68, roughness=0.38) | smooth(40)')
# red crown (separate part sitting on head with 0.004 gap)
cr.append('crane_crown = sphere(0.058, segs=16, rings=10) | scale(1.4, 0.9, 0.65) | move(0.56, 0, 2.64) | mat("cinnabar_red", color=(0.72,0.12,0.10), roughness=0.45) | smooth(40)')
# back vessel (small censer carried on crane's back, gold-bronze)
v_prof = [(0.0,1.82),(0.24,1.82),(0.33,1.90),(0.35,2.04),(0.28,2.16),(0.31,2.20),(0.31,2.25),(0.24,2.25),(0.0,2.10)]
v_lid = [(0.0,2.255),(0.30,2.255),(0.26,2.33),(0.10,2.38),(0.09,2.43),(0.0,2.45)]
cr.append('_cv_pot = revolve(' + str(v_prof).replace(' ','') + ', segs=32) | move(-0.06, 0, -0.22) | align(z, min, 1.74)')
# simpler: build v_prof shifted so min z = 1.74 (torso top at x=-0.06: torso center 1.48 + radius ~0.34 = 1.82 -> place pot bottom at 1.825 with 0.005 gap; use small legs on pot to stand on torso!)
cr.pop()  # replace _cv_pot
# pot bottom at z=1.86, 3 tiny legs from 1.825 to 1.87 resting on torso top (torso top at z≈1.83 at x=-0.06)
vp = [(r, z + 1.86) for r,z in [(0.0,0.0),(0.24,0.0),(0.33,0.08),(0.35,0.22),(0.28,0.34),(0.31,0.38),(0.31,0.43),(0.24,0.43),(0.0,0.28)]]
cr.append('_cv_pot = revolve(' + str([(round(a,4),round(b,4)) for a,b in vp]).replace(' ','') + ', segs=32) | move(-0.06, 0, 0)')
vl = [(r, z + 2.295) for r,z in [(0.0,0.0),(0.30,0.0),(0.26,0.075),(0.10,0.125),(0.09,0.175),(0.0,0.195)]]
cr.append('_cv_lid = revolve(' + str([(round(a,4),round(b,4)) for a,b in vl]).replace(' ','') + ', segs=32) | move(-0.06, 0, 0)')
cr.append('_cv_foot_proto = cyl(0.038, 0.09, segs=10) | align(z, min, 0)')
cr.append('_cv_f0 = _cv_foot_proto | move(0.16, 0, 1.815) | move(-0.06, 0, 0)')
cr.append('_cv_f1 = _cv_foot_proto | move(-0.08, 0.14, 1.815) | move(-0.06, 0, 0)')
cr.append('_cv_f2 = _cv_foot_proto | move(-0.08, -0.14, 1.815) | move(-0.06, 0, 0)')
cr.append('_cv_ear = torus(0.055, 0.016, segs=14, rings=8) | rot(90, 0, 0) | move(0.34, 0, 2.13)')
cr.append('crane_vessel = _cv_pot | add(_cv_lid) | add(_cv_f0) | add(_cv_f1) | add(_cv_f2) | add(_cv_ear | move(-0.06,0,0)) | add(_cv_ear | mirror(x) | move(-0.06,0,0)) | mat("crane_gilt", color=(0.64,0.48,0.23), metallic=0.85, roughness=0.28) | smooth(35)')

open(os.path.join(OUT, 'danlu.sculta'), 'w').write(danlu_full)
open(os.path.join(OUT, 'stone_lantern.sculta'), 'w').write("\n".join(sl_lines) + "\n")
open(os.path.join(OUT, 'crane.sculta'), 'w').write("\n".join(cr) + "\n")
print("wrote 3 sculta scripts")
