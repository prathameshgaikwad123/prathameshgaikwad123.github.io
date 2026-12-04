"""Inline GSAP + sprites + jar into one self-contained preview file."""
import base64, pathlib
R = pathlib.Path(__file__).parent
repo = R.parent.parent
b64 = lambda p: "data:image/webp;base64," + base64.b64encode((R / "assets" / p).read_bytes()).decode()
html = (R / "preloader.src.html").read_text()
gsap = (repo / "node_modules/gsap/dist/gsap.min.js").read_text().replace("</script>", "<\\/script>")
for k, f in {"JAR": "jar.webp", "FRONT": "front.webp", "FACE": "face.webp", "TILT": "tilt.webp", "ANGLE": "angle.webp", "EDGE": "edge.webp"}.items():
    html = html.replace("{{%s}}" % k, b64(f))
html = html.replace("{{GSAP}}", gsap)
html = html.replace("{{MATTER}}", (R / "vendor/matter.min.js").read_text().replace("</script>", "<\\/script>"))
out = R / "preloader-preview.html"
out.write_text(html)
print(out, round(out.stat().st_size / 1024), "KB")
