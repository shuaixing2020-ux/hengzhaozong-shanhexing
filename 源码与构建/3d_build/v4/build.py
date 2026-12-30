import os, subprocess, re

BASE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(os.path.dirname(BASE))
OUT = os.path.join(PROJ, "衡照宗山河行_3D地图与移动_v0.4.html")

head = open(os.path.join(BASE, "shell_head.html"), encoding="utf-8").read()
three = open(os.path.join(BASE, "three.inline.js"), encoding="utf-8").read()
head = head.replace("/*__THREE_LIB__*/", three)

parts = [
    "gen_assets.js", "gen_icons_extra.js",
    "p1_core.js",
    "sculta_data.js",
    "p1c_assets.js",
    "p2_map.js",
    "p3_scenes.js",
    "p4_data.js",
    "p5_logic.js",
    "p5b_logic2.js",
    "p7_bag_baiyi.js",
    "p6_ui.js",
]
app_js = "\n\n".join(open(os.path.join(BASE, p), encoding="utf-8").read() for p in parts)

chk_path = "/tmp/v04_check_pure.js"
js_for_check = app_js.rsplit("</script>", 1)[0] if "</script>" in app_js else app_js
open(chk_path, "w", encoding="utf-8").write(js_for_check)
r = subprocess.run(["node", "--check", chk_path], capture_output=True, text=True)
if r.returncode != 0:
    print("JS SYNTAX ERROR!")
    print(r.stderr)
    raise SystemExit(1)

body_end = "</body>\n</html>"
if "</body>" in app_js:
    app_part, _ = app_js.split("</script>", 1)
    html = head + app_part + "</script>\n" + body_end
else:
    html = head + app_js + "</script>\n" + body_end
assert "/*__THREE_LIB__*/" not in html
assert html.count("<script>") == 2 and html.count("</script>") == 2 and "</body>" in html, (html.count("<script>"), html.count("</script>"))
open(OUT, "w", encoding="utf-8").write(html)
print("BUILT OK ->", OUT, "size =", len(html.encode("utf-8")))
