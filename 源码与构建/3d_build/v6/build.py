import os, subprocess, re

BASE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(os.path.dirname(BASE))
VER = "v1.8"
OUT = os.path.normpath(os.path.join(BASE, "..", "..", "..", "可玩版本", "衡照宗山河行_3D地图与移动_%s.html" % VER))
# 试玩版：同一份代码，构建时剔除 window.__game 调试接口（autoPlan 等整组消失）
TRIAL_OUT = os.path.normpath(os.path.join(BASE, "..", "..", "..", "可玩版本", "衡照宗山河行_3D地图与移动_%s_试玩版.html" % VER))
os.makedirs(os.path.dirname(OUT), exist_ok=True)

head = open(os.path.join(BASE, "shell_head.html"), encoding="utf-8").read()
three = open(os.path.join(BASE, "three.inline.js"), encoding="utf-8").read()
head = head.replace("/*__THREE_LIB__*/", three)

parts = [
    "gen_assets.js", "gen_icons_extra.js", "gen_icons_v05.js",
    "p1_core.js",
    "sculta_data.js",
    "p1c_assets.js",
    "p2_map.js",
    "p3_scenes.js",
    "p4_data.js",
    "p5_logic.js",
    "p5b_logic2.js",
    "p7_bag_baiyi.js",
    "p8a_cult_core.js",
    "p8b_opps_scheme.js",
    "p8c_mainline_ui.js",
    "p9a_v08_data.js",
    "p9b_v08_rules.js",
    "p9c_v08_ui.js",
    "p10a_v09_rules.js",
    "p10b_v09_ui.js",
    "p11a_v10_data.js",
    "p11b_v10_rules_ui.js",
    "p12_v10_art.js",
    "p13_v11_casebook.js",
    "p14_v11_guide.js",
    "p15_v11_inspect.js",
    "p16_v11_art2.js",
    "p17_v11_exposure.js",
    "p18_v12_data.js",
    "p19_v12_rules.js",
    "p20_v12_scenes.js",
    "p21_v12_art.js",
    "p22_v13_data.js",
    "p23_v13_scenes.js",
    "p24_v13_npc.js",
    "p25_v13_cases.js",
    "p26_v13_art.js",
    "p27_v14_data.js",
    "p28_v14_finale.js",
    "p29_v14_merge.js",
    "p30_v14_art.js",
    "p31_v15_data.js",
    "p32_v15_rules.js",
    "p33_v15_ui.js",
    "p34_v16_render.js",
    "p35_v17_rules.js",
    "p36_v18_post.js",
    "p6_ui.js",
]
parts_content = {p: open(os.path.join(BASE, p), encoding="utf-8").read() for p in parts}
# 开局改为练气初期 1 层起步（v0.4 为展示脚力写死 6 层）
assert parts_content["p5_logic.js"].count("layer: 6,") == 1
parts_content["p5_logic.js"] = parts_content["p5_logic.js"].replace("layer: 6,", "layer: 1,", 1)
# 注入主线初始化到主循环启动之后（此时所有 DOM、HUD、window.__game 均已就绪）
assert parts_content["p6_ui.js"].count("startMainLoop();") == 1
parts_content["p6_ui.js"] = parts_content["p6_ui.js"].replace("startMainLoop();", "startMainLoop();", 1)
tail_anchor = "}, 250);\n\n})();"
assert tail_anchor in parts_content["p6_ui.js"], "tail anchor missing"
parts_content["p6_ui.js"] = parts_content["p6_ui.js"].replace(tail_anchor, "}, 250);\n\ntry { initMainlineV05(); } catch (e) { console.error('ML_INIT_ERR', e); window.__mlInitErr = String(e && e.stack || e); }\n\n})();", 1)
app_js = "\n\n".join(parts_content[p] for p in parts)

chk_path = "/tmp/v12_check_pure.js"
js_for_check = app_js.rsplit("</script>", 1)[0] if "</script>" in app_js else app_js
open(chk_path, "w", encoding="utf-8").write(js_for_check)
r = subprocess.run(["node", "--check", chk_path], capture_output=True, text=True)
if r.returncode != 0:
    print("JS SYNTAX ERROR!")
    print(r.stderr)
    raise SystemExit(1)

body_end = "</body>\n</html>"
ERR_HOOK = "<script>window.addEventListener('error',function(e){(window.__errList=window.__errList||[]).push(String(e.message)+' @ line '+e.lineno+':'+e.colno);});</script>"


def write_html(js_text, out_path):
    if "</body>" in js_text:
        app_part, _ = js_text.split("</script>", 1)
        html = head + app_part + "</script>\n" + body_end
    else:
        html = head + js_text + "</script>\n" + body_end
    assert "/*__THREE_LIB__*/" not in html
    assert html.count("<script>") == 2 and html.count("</script>") == 2 and "</body>" in html, (html.count("<script>"), html.count("</script>"))
    if "<head>" in html:
        html = html.replace("<head>", "<head>" + ERR_HOOK, 1)
    elif "<meta" in html:
        i0 = html.index("<meta")
        html = html[:i0] + ERR_HOOK + html[i0:]
    open(out_path, "w", encoding="utf-8").write(html)
    return len(html.encode("utf-8"))


size = write_html(app_js, OUT)
print("BUILT OK ->", OUT, "size =", size)

# ---- 试玩版：剔除 __game 调试接口 ----
# p6_ui.js 末尾唯一一处 `window.__game = { ... }`，改成块内私有变量（不挂到 window）。
# 所有模块里的 `if (window.__game) { window.__game.vxx = ... }` 随之整段跳过：autoPlan / setTruth / addAllClues / renderOpt 等一律不存在。
assert parts_content["p6_ui.js"].count("window.__game = {") == 1
trial_js = app_js.replace("window.__game = {", "var __hczTrialNoDebug = {", 1)
assert "window.__game" not in trial_js.split("var __hczTrialNoDebug = {")[1], "trial build still assigns window.__game"
assert "window.__game" in trial_js  # 模块里的 `if (window.__game)` 判空还在（只是永远为假）
# 语法检查
open("/tmp/v17_trial_check.js", "w", encoding="utf-8").write(trial_js.rsplit("</script>", 1)[0] if "</script>" in trial_js else trial_js)
r2 = subprocess.run(["node", "--check", "/tmp/v17_trial_check.js"], capture_output=True, text=True)
if r2.returncode != 0:
    print("TRIAL JS SYNTAX ERROR!")
    print(r2.stderr)
    raise SystemExit(1)
size2 = write_html(trial_js, TRIAL_OUT)
print("BROKE OK ->", TRIAL_OUT, "size =", size2)
