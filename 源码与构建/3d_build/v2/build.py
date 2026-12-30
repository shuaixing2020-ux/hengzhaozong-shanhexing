import os
base = "/Users/yexing/Doubao/chats/2026-12-30/new-chat"
v2 = os.path.join(base, "3d_build/v2")
shell = open(os.path.join(v2, "shell_head.html"), encoding="utf-8").read()
three = open(os.path.join(base, "3d_build/three.inline.js"), encoding="utf-8").read()
parts = ["p1_core.js", "p2_map.js", "p3_scenes.js", "p4_data.js", "p5_logic.js", "p5b_logic2.js", "p6_ui.js"]
game_js = "\n\n".join(open(os.path.join(v2, p), encoding="utf-8").read() for p in parts)
html = shell.replace("/*__THREE_LIB__*/", three) + game_js
out = os.path.join(base, "衡照宗山河行_3D地图与移动_v0.3.html")
open(out, "w", encoding="utf-8").write(html)
open("/tmp/v2_game_pure.js", "w", encoding="utf-8").write(game_js.replace("</script>", "").replace("</body>", "").replace("</html>", ""))
print("built", round(len(html.encode("utf-8"))/1024, 1), "KB")
