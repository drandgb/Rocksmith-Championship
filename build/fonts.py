# The page's fonts, saved with the site (fonts/fonts.css and its .woff2 files) so visitors' browsers don't contact
# Google Fonts. Downloads them once, when fonts/fonts.css is missing; delete the fonts folder to download them again.
#   python3 fonts.py ../../fonts
import os, re, sys, urllib.request

FAMILIES = "family=Oxanium:wght@500;700;800&family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"   # a modern browser gets .woff2 files

out = sys.argv[1] if len(sys.argv) > 1 else "fonts"
css_path = os.path.join(out, "fonts.css")
if os.path.exists(css_path) and os.environ.get("FONTS_FORCE") != "1":
    print("fonts: already saved"); sys.exit(0)

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read()

def localize(css, fetch):
    """Replace each font file link in the CSS with a local file name, saving each file once (fetch(url) -> bytes)."""
    names = {}
    def swap(m):
        url = m.group(1)
        if url not in names:
            parts = url.split("/")   # .../s/<family>/<version>/<file>.woff2
            name = re.sub(r"[^A-Za-z0-9._-]", "", f"{parts[-3]}-{parts[-1]}")
            names[url] = name
            data = fetch(url)
            assert data[:4] == b"wOF2", f"not a woff2 file: {url}"
            open(os.path.join(out, name), "wb").write(data)
        return f"url({names[url]})"
    return re.sub(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", swap, css), len(names)

if __name__ == "__main__":
    os.makedirs(out, exist_ok=True)
    try:
        css = get("https://fonts.googleapis.com/css2?" + FAMILIES).decode()
        local, n = localize(css, get)
        assert n and "fonts.gstatic.com" not in local
        open(css_path, "w").write("/* " + FAMILIES.replace("&", " ") + " (from Google Fonts, SIL Open Font License) */\n" + local)
        print(f"fonts: saved {n} files")
    except Exception as e:
        print("fonts: couldn't download them, the page uses the browser's own fonts:", e)
