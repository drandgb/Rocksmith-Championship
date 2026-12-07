# Joins the page's source files in build/page into one template (render.py fills in its data):
#   head.html, <script> early.js </script>, <style> style.css </style>, body.html, <script> js/*.js in name order </script>
#   python3 join.py [out]   (default: template.html in the current folder)
import glob, os, sys

here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "page")
read = lambda *p: open(os.path.join(here, *p), encoding="utf-8").read()


def join():
    js = "".join(open(f, encoding="utf-8").read() for f in sorted(glob.glob(os.path.join(here, "js", "*.js"))))
    return (read("head.html") + "<script>\n" + read("early.js") + "</script>\n<style>\n" + read("style.css") + "</style>\n"
            + read("body.html") + "<script>\n" + js + "</script>\n")


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "template.html"
    t = join()
    open(out, "w", encoding="utf-8").write(t)
    print("joined", out, f"({t.count(chr(10))} lines)")
