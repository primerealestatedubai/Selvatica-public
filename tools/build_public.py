#!/usr/bin/env python3
"""Build the public Selvática page from the developer page.

    python3 tools/build_public.py <path to the dev repo's site/ folder>

Reads site/index.html of the developer version (primerealestatedubai/SELVATICA, branch
claude/magical-newton-votirn), keeps its engine (flights, floor plans, virtual tour, rooftop,
social area), removes the developer controls, adds the public boxes from src/, writes
index.html here and copies every file the page uses. Animation fixes made on the developer
page carry over by running this again.
"""
import os, re, shutil, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HERE, "src")


def sub(html, old, new, count=1):
    n = html.count(old)
    if n < 1:
        sys.exit("build_public: not found in the developer page:\n  " + old[:120])
    if count and n != count:
        sys.exit("build_public: expected %d, found %d:\n  %s" % (count, n, old[:120]))
    return html.replace(old, new)


def main():
    dev = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "SELVATICA", "site")
    html = open(os.path.join(dev, "index.html"), encoding="utf-8").read()
    # the developer page has its own copy of the intro (played after its login): take it out, the public page brings its own (src/pub.*)
    html = re.sub(r"/\* ---- Intro after the login.*?@media \(prefers-reduced-motion: reduce\) \{ #pubIntro \{ display: none; \} \}\n", "", html, count=1, flags=re.S)
    html = re.sub(r'<div id="pubIntro" aria-hidden="true">\n  <video id="pubIntroV"[^\n]*\n  <div class="lg">[^\n]*\n  <button class="skip" type="button">Skip intro</button>\n</div>\n', "", html, count=1, flags=re.S)
    html = re.sub(r'<script id="introJs">.*?</script>\n?', "", html, count=1, flags=re.S)
    rd = lambda f: open(os.path.join(SRC, f), encoding="utf-8").read()

    # the login demo is not part of the public page
    html = re.sub(r"<!-- LOGIN-DEMO:BEGIN -->.*?<!-- LOGIN-DEMO:END -->\n?", "", html, flags=re.S)
    html = re.sub(r"<title>.*?</title>", "<title>Selvática Residences</title>", html, count=1, flags=re.S)

    # no hover on the building, and a click on it does nothing (the boxes are the way in)
    html = sub(html, "function onPoint(e) {", "function onPoint(e) { return;")
    html = sub(html, 'stage.addEventListener("click", function (e) {  // the rooftop is the way in',
               'stage.addEventListener("click", function (e) {  // the rooftop is the way in\n    if (mode === "hub") return;')

    # the floor plan fills the screen (no details box); the tour starts on the first scroll
    html = sub(html, 'function showPlanScreen() { planGate = true; planCalc(); stage.classList.add("ps"); pscr.classList.add("on"); }',
               'function showPlanScreen() { planGate = true; planCalc(); stage.classList.add("ps"); }')
    # the plan screen has no details box: the level 30 plan (it fills its whole frame) is made a little smaller and centred, with some white around it
    html = sub(html, "  function planCalc() {",
               "  var PLAN_AIR = { 30: 0.07 };                       // white around the plan, as a share of the window on each side (public page)\n"
               "  function planCalc() {\n"
               "    var w = stage.clientWidth, h = stage.clientHeight, bw = IMG_W * S, bh = IMG_H * S, B = PLANBOX[planLv] || PLANBOX[30], a = PLAN_AIR[planLv];\n"
               "    if (!a) { stage.style.setProperty(\"--psc\", 1); stage.style.setProperty(\"--pdx\", \"0px\"); stage.style.setProperty(\"--pdy\", \"0px\"); return; }\n"
               "    var sc = Math.min(1, w * (1 - 2 * a) / (bw * (B[2] - B[0])), h * (1 - 2 * a) / (bh * (B[3] - B[1]))), fx = (B[0] + B[2]) / 2 * bw, fy = (B[1] + B[3]) / 2 * bh;\n"
               "    stage.style.setProperty(\"--psc\", sc.toFixed(4)); stage.style.setProperty(\"--pdx\", (w / 2 - OX - sc * fx).toFixed(1) + \"px\"); stage.style.setProperty(\"--pdy\", (h / 2 - OY - sc * fy).toFixed(1) + \"px\");\n"
               "  }\n"
               "  function planCalcDev() {")
    html = sub(html, '"← Back to Residence " + planNum + " Overview"', '"← Back to Floor Plan"')

    # the area buttons (rooftop corner view, top view, social area) open the area's picture in a pop-up instead of the zoom
    html = sub(html, 'el.addEventListener("click", function () { goSpot(r.go === "pool"); });',
               'el.addEventListener("click", function () { if (mode === "roof") pubPop(r.go === "pool" ? "area_pool.webp" : "area_terrace.webp", r.t); });')
    html = sub(html, 'el.addEventListener("click", function () { goTopArea(r); });',
               'el.addEventListener("click", function () { var src = r.ai !== undefined ? TAREAS[r.ai] : k === "main" ? { "Pool": "area_pool.webp", "Terrace": "area_terrace.webp" }[r.t] : ""; if (mode === "top" && src) pubPop(src, r.t); });')
    html = sub(html, 'el.addEventListener("click", function () { goSocArea(li); });',
               'el.addEventListener("click", function () { if (mode === "social") pubPop(SAREAS[SLAB_AREA[li]], r.t.replace(/<br>/g, " ")); });')

    # clips the public page never plays are not fetched
    html = sub(html, "var LOW = [v2, v3, v8, v6, vp]", "var LOW = [v2, v3, vsoc, vsocr]")
    html = sub(html, "vload(v6); vload(v8); vload(vp);", "vload(v3);")
    for vid, f in (("v6", "stage7.mp4"), ("v8", "stage14.mp4"), ("vp", "pool_flight.mp4"), ("vrt", "right.mp4"), ("vrtr", "right_r.mp4")):
        html = sub(html, '<video id="%s" class="vid" src="%s"' % (vid, f), '<video id="%s" class="vid"' % vid)

    # the public boxes, styles and wiring
    html = sub(html, "</style>\n</head>", "</style>\n<style id=\"pubCss\">\n" + rd("pub.css") + "</style>\n</head>")
    html = sub(html, '  <button id="back" type="button"', rd("pub.html") + '  <button id="back" type="button"')
    html = sub(html, "  window.__tower = {", rd("pub.js") + "  window.__tower = {")

    open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(html)

    # copy every file the page refers to
    names = sorted(set(re.findall(r"""["'(]([\w.-]+\.(?:mp4|webp|png|jpg|json))["')]""", html)))
    missing = []
    for n in names:
        for d in (SRC, dev):
            p = os.path.join(d, n)
            if os.path.isfile(p):
                dst = os.path.join(HERE, n)
                if not os.path.isfile(dst) or os.path.getsize(dst) != os.path.getsize(p) or os.path.getmtime(dst) < os.path.getmtime(p):
                    shutil.copy2(p, dst)
                break
        else:
            missing.append(n)
    print("index.html written; %d files referenced" % len(names))
    if missing:
        print("not found (check):", ", ".join(missing))


if __name__ == "__main__":
    main()
