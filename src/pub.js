  // ---- Public page: the two glass boxes drive the same flights as the developer page ----
  (function pubSetup() {
    var pub = gid("pub"), cue = gid("pubCue"), cueT = cue.firstChild, toast = gid("pubToast"), vbox = gid("pubVid"), vv = gid("pubVidV"), tm = 0, moved = false;
    function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(tm); tm = setTimeout(function () { toast.classList.remove("on"); }, 2600); }
    function fit() {                                      // each box shrinks to fit the window height
      ["ppL", "ppR"].forEach(function (id) {
        var p = gid(id), h = p.offsetHeight, w = p.offsetWidth, k = Math.min(1, (innerHeight - 36) / h, (innerWidth * 0.27) / w);
        p.style.setProperty("--k", Math.max(0.55, k).toFixed(4));
      });
    }
    addEventListener("resize", fit); fit(); setTimeout(fit, 300); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

    // residences: 80 m² is the level 20 unit, 110 m² the level 30 unit; the other two are not built yet
    [].forEach.call(pub.querySelectorAll(".rc"), function (b) {
      var u = b.getAttribute("data-u");
      b.addEventListener("pointerenter", function () { if (u === "80") vload(v7); else if (u === "110") { vload(v1); vload(v5); } });
      b.addEventListener("click", function () {
        if (mode !== "hub") return;
        if (u === "80") goFloor20(20); else if (u === "110") goFloor(); else say("The " + u + " m² residence will be released soon");
      });
    });
    // lifestyle: Rooftop flies to the rooftop, Amenities to the social terrace; Lobby and F&B have no animation yet
    [].forEach.call(pub.querySelectorAll(".lc"), function (b) {
      var l = b.getAttribute("data-l");
      b.addEventListener("pointerenter", function () { if (l === "rooftop") vload(v2); else if (l === "amenities") vload(vsoc); });
      b.addEventListener("click", function () { if (mode !== "hub") return; if (l === "rooftop") go(); else if (l === "amenities") goSocial(); });
    });

    // the project film
    function film(on) {
      vbox.classList.toggle("on", on); vbox.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) { vv.preload = "auto"; try { vv.currentTime = 0; } catch (e) {} var pr = vv.play(); if (pr && pr.catch) pr.catch(function () {}); } else vv.pause();
    }
    gid("pubFilm").addEventListener("click", function () { film(true); });
    gid("pubWatch").addEventListener("click", function () { film(true); });
    vbox.addEventListener("click", function (e) { if (e.target === vbox || (e.target.closest && e.target.closest(".x"))) film(false); });
    ["wheel", "touchstart", "touchmove", "keydown"].forEach(function (ev) { vbox.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && vbox.classList.contains("on")) { film(false); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    gid("pubBro").addEventListener("click", function () { say("The brochure will be available soon"); });
    gid("pubTour").addEventListener("click", function () { if (mode === "hub") goFloor(); });

    // the request form (there is no mail service behind it yet: it checks the fields and thanks the visitor)
    var form = gid("pubForm");
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var ok = true;
      [].forEach.call(form.querySelectorAll("[required]"), function (f) {
        var v = (f.value || "").trim(), good = !!v;
        if (f.type === "email") good = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        if (f.type === "tel") good = v.replace(/\D/g, "").length >= 6;
        f.classList.toggle("bad", !good); if (!good) ok = false;
      });
      if (ok) gid("pubFormBox").classList.add("sent");
    });
    form.addEventListener("input", function (e) { if (e.target.classList) e.target.classList.remove("bad"); });
    ["wheel", "touchmove"].forEach(function (ev) { pub.addEventListener(ev, function (e) { if (mode === "hub") e.stopPropagation(); }, { passive: true }); });

    // the floor plan fills the screen; the first scroll (or swipe, arrow key, or a tap on the cue) starts the virtual tour
    function startTour() { if (mode === "floor" && planGate && !planLeaving) { moved = false; enterTour(); } }
    cue.addEventListener("click", function () { if (planGate) startTour(); });
    addEventListener("wheel", function (e) { if (mode === "floor" && planGate) { e.preventDefault(); if (e.deltaY > 4) startTour(); } else if (tour) moved = true; }, { passive: false, capture: true });
    var ty = null;
    addEventListener("touchstart", function (e) { ty = e.touches.length ? e.touches[0].clientY : null; }, { passive: true });
    addEventListener("touchmove", function (e) { if (ty === null || !e.touches.length) return; if (mode === "floor" && planGate && ty - e.touches[0].clientY > 30) { ty = null; startTour(); } else if (tour) moved = true; }, { passive: true });
    addEventListener("keydown", function (e) { if (mode === "floor" && planGate && /^(ArrowDown|ArrowRight|PageDown| )$/.test(e.key)) { e.preventDefault(); startTour(); } else if (tour) moved = true; }, true);

    (function loop() {
      pub.classList.toggle("off", mode !== "hub");
      var onPlan = mode === "floor" && planGate && !planLeaving, onTour = mode === "floor" && tour && !moved && !wTele;
      cue.classList.toggle("on", onPlan || onTour); cue.classList.toggle("lt", onTour);
      var t = onTour ? "Scroll to walk through" : "Scroll to start the virtual tour"; if ((onPlan || onTour) && cueT.textContent !== t) cueT.textContent = t;
      requestAnimationFrame(loop);
    })();
  })();

