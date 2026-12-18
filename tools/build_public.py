#!/usr/bin/env python3
"""Build the public Selvática page from the developer page.

    python3 tools/build_public.py <path to the dev repo's site/ folder>

Reads site/index.html of the developer version (primerealestatedubai/SELVATICA, branch
claude/magical-newton-votirn), keeps its engine (flights, floor plans, virtual tour, rooftop,
social area), removes the developer controls, adds the public boxes from src/, writes
index.html here and copies every file the page uses. Animation fixes made on the developer
page carry over by running this again.
"""
import filecmp, os, re, shutil, sys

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
    # the public page names a walkthrough residence by its size, not its unit number ("80 m² Residence", not "Residence 1805"):
    # the size is the unit's total area rounded to 10 m², the same as the hub cards (81 m² → 80, 110 m² → 110)
    html = sub(html, 'var planLeaving = false, curRoom = "", planNum = 0;', 'var planLeaving = false, curRoom = "", planNum = 0, planLbl = "Residence";')
    html = sub(html, 'gid("pName").textContent = gid("pbName").textContent = "Residence " + u.num;',
               'planLbl = Math.round(u.total / 10) * 10 + " m\u00B2 Residence"; gid("pName").textContent = gid("pbName").textContent = planLbl;')
    html = sub(html, '"\u2190 Back to Residence " + planNum + " Overview"', '"\u2190 Back to " + planLbl + " Overview"', 0)
    html = sub(html, 'stage.addEventListener("click", function (e) {  // the rooftop is the way in',
               'stage.addEventListener("click", function (e) {  // the rooftop is the way in\n    if (mode === "hub") return;')

    # the floor plan view is the developer one (plan, details box, virtual tour bar), without the Purchase Command Center (src/pub.css hides it)
    # the rooftop is the developer one (corner view: Pool / Terrace fly in; top view: Solarium / Pool / Fire Pit fly in)
    # the Social Area is the developer one too: each label flies into its area (socf_*.mp4) and Back flies out (socf_*_r.mp4)

    # clips the public page never plays are not fetched
    html = sub(html, "var LOW = [v2, v3, v8, v6, vp]", "var LOW = [v2, v3, v8, v6, vp, vsoc, vsocr]")
    for vid, f in (("vrt", "right.mp4"), ("vrtr", "right_r.mp4")):
        html = sub(html, '<video id="%s" class="vid" src="%s"' % (vid, f), '<video id="%s" class="vid"' % vid)

    # the side strips also mirror the Lobby / F&B flights of the public page (src/pub.js: pubFlySrc() names the clip showing, or null)
    html = sub(html, "var srcEl = atTop ? tower : (", "var srcEl = atTop ? tower : (typeof pubFlySrc === \"function\" && pubFlySrc()) || (")

    # the public boxes, styles and wiring
    html = sub(html, "</style>\n</head>", "</style>\n<style id=\"pubCss\">\n" + rd("pub.css") + "</style>\n</head>")
    html = sub(html, '  <button id="back" type="button"', rd("pub.html") + '  <button id="back" type="button"')
    html = sub(html, "  window.__tower = {", rd("pub.js") + "  window.__tower = {")

    open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(html)

    # copy every file the page refers to
    names = sorted(set(re.findall(r"""["'(]([\w.-]+\.(?:mp4|webp|png|jpg|json))(?:\?[\w=.&-]*)?["')]""", html)))   # a cache-busting ?v=... after the name is allowed
    names = [n for n in names if not n.startswith("_")]   # "_r.mp4" is the suffix the top view flights add in script, not a file
    missing = []
    for n in names:
        for d in (SRC, dev):
            p = os.path.join(d, n)
            if os.path.isfile(p):
                dst = os.path.join(HERE, n)
                if not os.path.isfile(dst) or not filecmp.cmp(p, dst, shallow=False):   # by content: a change that keeps the size (units.json) still comes across
                    shutil.copy2(p, dst)
                break
        else:
            missing.append(n)
    # the top view and Social Area flights build their file names in script (TCLIP: top_solarium.mp4 / top_solarium_r.mp4 ...,
    # SCLIP: socf_relax.mp4 / socf_relax_r.mp4 ...): copy them too
    clips = []
    for key in ("TCLIP", "SCLIP"):
        m = re.search(key + r" = \[([^\]]*)\]", html)
        clips += re.findall(r'"([\w-]+)"', m.group(1)) if m else []
    for n in clips:
        for f in (n + ".mp4", n + "_r.mp4"):
            p, dst = os.path.join(dev, f), os.path.join(HERE, f)
            if not os.path.isfile(p):
                missing.append(f)
            elif not os.path.isfile(dst) or not filecmp.cmp(p, dst, shallow=False):   # by content: a change that keeps the size (units.json) still comes across
                shutil.copy2(p, dst)
    # the brochure pop-up builds its page paths in script (brochure/p01.webp ... p40.webp): copy the whole folder
    if 'id="bpop"' in html:
        bsrc, bdst = os.path.join(dev, "brochure"), os.path.join(HERE, "brochure")
        if not os.path.isdir(bsrc):
            missing.append("brochure/")
        else:
            os.makedirs(bdst, exist_ok=True)
            for n in sorted(os.listdir(bsrc)):
                p, dst = os.path.join(bsrc, n), os.path.join(bdst, n)
                if not os.path.isfile(dst) or not filecmp.cmp(p, dst, shallow=False):   # by content: a change that keeps the size (units.json) still comes across
                    shutil.copy2(p, dst)
            print("brochure: %d pages" % len(os.listdir(bdst)))
    print("index.html written; %d files referenced" % len(names))
    if missing:
        print("not found (check):", ", ".join(missing))


if __name__ == "__main__":
    main()
