from pathlib import Path
from PIL import Image

ROOT = Path(__file__).parent
ASSETS = ROOT / "ai-images"

backgrounds = [
    "classroom-scene",
    "classroom-window-side",
    "school-hallway",
    "classroom-after-school",
]
sprites = [
    ("student-sprite-sheet-opaque.png", "student-sprite-sheet.webp"),
    ("dialogue-portrait-atlas-opaque.png", "dialogue-portrait-atlas.webp"),
    ("teacher-sprite-opaque.png", "teacher-sprite.webp"),
]

for stem in backgrounds:
    source = ASSETS / f"{stem}.png"
    target = ASSETS / f"{stem}.webp"
    image = Image.open(source).convert("RGB")
    image.save(target, "WEBP", quality=89, method=6)
    print(
        f"{source.name}: {source.stat().st_size} -> {target.name}: {target.stat().st_size}"
    )

for source_name, target_name in sprites:
    source = ASSETS / source_name
    target = ASSETS / target_name
    image = Image.open(source).convert("RGBA")
    alpha = image.getchannel("A")
    image.putalpha(alpha.point(lambda value: 255 if value >= 220 else 0))
    image.save(target, "WEBP", quality=96, method=6, exact=True, alpha_quality=100)
    print(
        f"{source.name}: {source.stat().st_size} -> {target.name}: {target.stat().st_size}; alpha thresholded"
    )

css_path = ROOT / "styles.css"
css = css_path.read_text()
obsolete_start = "/* V0.6: 게임 캔버스와 화면 타입별 레이어 */"
keep_start = ".reduce-motion *, .reduce-motion *::before, .reduce-motion *::after"
current_start = "/* V0.6 — layered, full-screen story-game canvas */"
start = css.index(obsolete_start)
keep = css.index(keep_start, start)
current = css.index(current_start, keep)
css = css[:start] + css[keep:current] + css[current:]
css_path.write_text(css)
print(f"styles.css: deduplicated obsolete V0.6 layer block")
