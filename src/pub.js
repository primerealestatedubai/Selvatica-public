  // the pop-up picture of an area (rooftop, top view, social area)
  function pubPop(src, title) {
    var o = gid("pubPic"), im = gid("pubPicI"); im.src = src; im.alt = title || ""; gid("pubPicT").textContent = title || "";
    o.classList.add("on"); o.setAttribute("aria-hidden", "false");
  }
  (function () {
    var o = gid("pubPic"), close = function () { o.classList.remove("on"); o.setAttribute("aria-hidden", "true"); };
    o.addEventListener("click", function (e) { if (e.target === o || (e.target.closest && e.target.closest(".x"))) close(); });
    ["wheel", "touchstart", "touchmove", "pointerdown"].forEach(function (ev) { o.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && o.classList.contains("on")) { close(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    if (typeof XLAB !== "undefined" && typeof xEls !== "undefined") xEls.forEach(function (x) { if (x.r.ai === undefined && !(x.k === "main" && /^(Pool|Terrace)$/.test(x.r.t))) x.el.classList.add("nopic"); });   // top view buttons without a picture yet
  })();

  // ---- Lobby and F&B: a flight from the building into the area (one clip), "Back to Building" plays it backwards (a second clip) ----
  //      Lobby: building → close-up of the entrance → the lobby. F&B: the camera goes round to the right side of the building, then down to the shops.
  var PUBFLY = { lobby: { f: "lobby.mp4", r: "lobby_r.mp4", t: "Lobby" } };   // F&B joins once its clip is approved
  var pubFlying = null, pubFlyEnd = false;
  var flyBox = gid("pubFly"), flyF = gid("pubFlyF"), flyR = gid("pubFlyR"), flyBack = gid("pubFlyBack");
  var flySides = [document.createElement("canvas"), document.createElement("canvas")];
  flySides.forEach(function (c) { c.className = "side pubSide"; c.setAttribute("aria-hidden", "true"); flyBox.insertBefore(c, flyF); });
  // the clip starts exactly where the building picture is (soft edges, the page's mirrored sides), then grows to fill the whole window as the
  // camera moves in, so the lobby never shows mirrored sides; the way back shrinks it again onto the building picture
  var flyGrow = 0;
  function flyEase(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function flyPlace() {
    var r = tower.getBoundingClientRect(), w = innerWidth, h = innerHeight;
    var cs = Math.max(w / r.width, h / r.height, 1), cw = r.width * cs, ch = r.height * cs;      // the same picture covering the window
    var g = flyGrow, L = r.left + ((w - cw) / 2 - r.left) * g, T = r.top + ((h - ch) / 2 - r.top) * g, W = r.width + (cw - r.width) * g, H = r.height + (ch - r.height) * g;
    var m = g > 0.999 ? "none" : (tower.style.maskImage || "none");
    [flyF, flyR].forEach(function (v) { v.style.left = L + "px"; v.style.top = T + "px"; v.style.width = W + "px"; v.style.height = H + "px";
      v.style.webkitMaskImage = v.style.maskImage = m; });
    flySides.forEach(function (c) { c.style.opacity = String(1 - g); });
  }
  function flyGrowAt(v) {                               // forward: grows over the first third of the clip; back: shrinks over its last third
    var d = v.duration || 3.3, t = v.currentTime || 0, a = d * 0.03, b = d * 0.33;
    return v === flyR ? 1 - flyEase((t - (d - b)) / (b - a)) : flyEase((t - a) / (b - a));
  }
  function flySidesDraw(v) {                             // a window wider than the picture: the clip's own edges, mirrored and blurred, as the page does
    var r = tower.getBoundingClientRect(), ox = r.left, oy = r.top, W = r.width, Hh = r.height, h = innerHeight;
    if (ox <= 0.5 || !v || v.readyState < 2) { flySides.forEach(function (c) { c.style.display = "none"; }); return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2), pad = 40, FP = 100, sw = Math.ceil(ox) + pad + FP + 3;
    [[flySides[0], -pad, ox + pad, ox + pad], [flySides[1], ox + W - FP - 3, W + FP + 3, FP + 3 - W]].forEach(function (a) {
      var c = a[0], ctx = c.getContext("2d");
      c.style.display = "block"; c.style.left = a[1] + "px"; c.style.top = -pad + "px"; c.style.width = sw + "px"; c.style.height = h + 2 * pad + "px";
      var cw = Math.round(sw * dpr), chh = Math.round((h + 2 * pad) * dpr);
      if (c.width !== cw || c.height !== chh) { c.width = cw; c.height = chh; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, sw, h + 2 * pad);
      ctx.drawImage(v, a[3], oy + pad, W, Hh); smear(ctx, v, a[3], oy + pad, W, Hh, pad);
      ctx.save(); ctx.translate(a[2], 0); ctx.scale(-1, 1); ctx.drawImage(v, 0, oy + pad, W, Hh); smear(ctx, v, 0, oy + pad, W, Hh, pad); ctx.restore();
    });
  }
  (function flyLoop() { if (pubFlying) { var v = flyR.classList.contains("show") ? flyR : flyF.classList.contains("show") ? flyF : null;
    if (v) { flyGrow = flyGrowAt(v); flyPlace(); } if (flyGrow < 0.999) flySidesDraw(v); else flySides.forEach(function (c) { c.style.display = "none"; }); } requestAnimationFrame(flyLoop); })();
  function pubFlyPre(k) {                               // hovering the card starts loading its flight
    var c = PUBFLY[k]; if (!c || pubFlying) return;
    if (flyF.getAttribute("src") !== c.f) { flyF.preload = "auto"; flyF.src = c.f; flyF.load(); }
  }
  function flyShow(v, other) { v.classList.add("show"); other.classList.remove("show"); }
  function pubFlyGo(k) {
    var c = PUBFLY[k]; if (!c || pubFlying || mode !== "hub") return;
    pubFlying = k; pubFlyEnd = false; flyBox.classList.remove("end");
    pubFlyPre(k); flyGrow = 0; flyPlace();
    flyR.preload = "auto"; if (flyR.getAttribute("src") !== c.r) { flyR.src = c.r; flyR.load(); }
    var start = function () {
      if (pubFlying !== k) return;
      try { flyF.currentTime = 0; } catch (e) {}
      flyBox.classList.add("on"); flyBox.setAttribute("aria-hidden", "false"); flyShow(flyF, flyR);
      var p = flyF.play(); if (p && p.catch) p.catch(function () {});
    };
    if (flyF.readyState >= 2) start(); else flyF.addEventListener("loadeddata", start, { once: true });
  }
  flyF.addEventListener("ended", function () { if (!pubFlying) return; pubFlyEnd = true; flyBox.classList.add("end"); setTimeout(function () { if (pubFlyEnd) flyBack.focus({ preventScroll: true }); }, 500); });
  function pubFlyBackGo() {
    if (!pubFlying || !pubFlyEnd) return; pubFlyEnd = false; flyBox.classList.remove("end");
    var run = function () { try { flyR.currentTime = 0; } catch (e) {} flyShow(flyR, flyF); var p = flyR.play(); if (p && p.catch) p.catch(flyDone); };
    if (flyR.readyState >= 2) run(); else flyR.addEventListener("loadeddata", run, { once: true });
  }
  function flyDone() {                                   // back on the building: the overlay goes, the boxes come back
    flyBox.classList.remove("on", "end"); flyBox.setAttribute("aria-hidden", "true"); flyF.classList.remove("show"); flyR.classList.remove("show");
    flySides.forEach(function (c) { c.style.display = "none"; }); pubFlying = null; pubFlyEnd = false; flyGrow = 0;
  }
  flyR.addEventListener("ended", function () { if (pubFlying) flyDone(); });
  flyBack.addEventListener("click", pubFlyBackGo);
  addEventListener("resize", function () { if (pubFlying) flyPlace(); });
  addEventListener("keydown", function (e) { if (pubFlying && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); pubFlyBackGo(); } }, true);
  ["wheel", "touchstart", "touchmove", "pointerdown"].forEach(function (ev) { flyBox.addEventListener(ev, function (e) { e.stopPropagation(); }); });

  // ---- Public page: the two glass boxes drive the same flights as the developer page ----
  (function pubSetup() {
    var pub = gid("pub"), cue = gid("pubCue"), cueT = cue.firstChild, toast = gid("pubToast"), vbox = gid("pubVid"), vhold = gid("pubVidBox"), tm = 0, moved = false;
    var YT = "WNP9bvKgiaM";                              // the project video on YouTube (the same one as the login screen of the developer page)
    function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(tm); tm = setTimeout(function () { toast.classList.remove("on"); }, 2600); }
    function fit() {                                      // the boxes keep their design and scale with the window; the logo above the left box
      var L = gid("ppL"), R = gid("ppR"), logo = gid("pubLogo"), W = innerWidth, H = innerHeight, M = parseFloat(getComputedStyle(pub).getPropertyValue("--m")) || 36;
      var tw = 0.18 * H + 14;                             // half the width of the tower on the picture, plus a little air
      var kw = Math.min((W / 2 - tw - M) / L.offsetWidth, (W / 2 - tw - M) / R.offsetWidth);
      var top = 24, bot = Math.max(28, H * 0.06), lr = (logo.naturalHeight / (logo.naturalWidth || 1)) || 0.42, lg = 168 * lr + 26;   // lg: the logo and the gap under it, at scale 1
      var kh = Math.min((H - top - bot) / R.offsetHeight, (H - top - bot) / (L.offsetHeight + lg));
      var k = Math.min(1.25, kw, kh), stack = k < 0.6 || W / H < 1.05;
      pub.classList.toggle("stack", stack);
      if (stack) { L.style.top = R.style.top = ""; return; }
      pub.style.setProperty("--k", k.toFixed(4));
      var lb = top + lg * k, rh = R.offsetHeight * k, lh = L.offsetHeight * k;
      var rt = Math.max(top, (H - bot - rh + top) / 2 - 10), lt = Math.max(lb, rt + rh - lh);   // the right box centred; the left box under the logo, its foot level with the right box
      R.style.top = rt.toFixed(1) + "px"; L.style.top = lt.toFixed(1) + "px";
    }
    addEventListener("resize", function () { requestAnimationFrame(function () { if (mode === "floor" && planGate) planCalc(); }); });   // the plan is placed again once the picture has its new size
    addEventListener("resize", fit); fit(); setTimeout(fit, 300); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); gid("pubLogo").addEventListener("load", fit);

    // the project video: a muted preview plays in the box, the full video with sound in the pop-up
    var ytUrl = function (o) { return "https://www.youtube-nocookie.com/embed/" + YT + "?" + o + "&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3"; };
    (function () {
      var f = document.createElement("iframe"); f.setAttribute("allow", "autoplay; encrypted-media"); f.setAttribute("tabindex", "-1"); f.setAttribute("aria-hidden", "true"); f.setAttribute("title", "");
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin"); f.src = ytUrl("autoplay=1&mute=1&loop=1&playlist=" + YT + "&controls=0&disablekb=1&fs=0");
      var b = gid("pubFilm"); b.insertBefore(f, b.firstChild);
    })();
    // the pop-up: no YouTube controls and no hover, so the title, channel name and bars never show; the frame is cropped a little top and bottom
    // so the title strip and the YouTube mark fall outside it. Our own buttons: sound on / off, play / pause.
    var pf = null, pMuted = false, pPaused = false, sndB = gid("pubSnd"), ppB = gid("pubPP");
    function yc(fn, args) { try { pf && pf.contentWindow.postMessage(JSON.stringify({ event: "command", func: fn, args: args || [] }), "*"); } catch (e) {} }
    function setSnd(m) { pMuted = m; sndB.classList.toggle("muted", m); sndB.setAttribute("aria-label", m ? "Sound on" : "Sound off"); }
    function setPP(p) { pPaused = p; ppB.classList.toggle("paused", p); ppB.setAttribute("aria-label", p ? "Play" : "Pause"); }
    addEventListener("message", function (e) {
      if (!pf || e.source !== pf.contentWindow || typeof e.data !== "string") return;
      var d; try { d = JSON.parse(e.data); } catch (x) { return; }
      var st = d && (d.event === "onStateChange" ? d.info : d.info && d.info.playerState);
      if (st === 1) { vbox.classList.add("live"); setPP(false); }
      if (d && d.info && typeof d.info.muted === "boolean") setSnd(d.info.muted);
    });
    function film(on) {
      vbox.classList.toggle("on", on); vbox.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) {
        vbox.classList.remove("live"); setSnd(false); setPP(false);
        vhold.innerHTML = '<iframe src="' + ytUrl("autoplay=1&controls=0&disablekb=1&fs=0&loop=1&playlist=" + YT + "&enablejsapi=1") + '" title="Selvática Residences project video" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe>';
        pf = vhold.firstChild; var t0 = Date.now();
        pf.addEventListener("load", function () { try { pf.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); } catch (x) {} });
        (function kick() {                                // if the browser will not start it with sound, it starts muted and the sound button shows "off"
          if (!pf || !vbox.classList.contains("on") || vbox.classList.contains("live")) return;
          if (Date.now() - t0 > 2500) { yc("mute"); yc("playVideo"); setSnd(true); setTimeout(function () { if (pf) vbox.classList.add("live"); }, 900); return; }   // (shown in any case, even if YouTube never reports back)
          setTimeout(kick, 400);
        })();
      } else { pf = null; setTimeout(function () { if (!vbox.classList.contains("on")) vhold.innerHTML = ""; }, 380); }
    }
    sndB.addEventListener("click", function () { if (pMuted) { yc("unMute"); yc("setVolume", [100]); setSnd(false); } else { yc("mute"); setSnd(true); } });
    ppB.addEventListener("click", function () { if (pPaused) { yc("playVideo"); setPP(false); } else { yc("pauseVideo"); setPP(true); } });
    gid("pubVidHit").addEventListener("click", function () { ppB.click(); });

    // residences: 80 m² is the level 20 unit, 110 m² the level 30 unit; the other two are not built yet
    [].forEach.call(pub.querySelectorAll(".cd[data-u]"), function (b) {
      var u = b.getAttribute("data-u");
      b.addEventListener("pointerenter", function () { if (u === "80") vload(v7); else if (u === "110") { vload(v1); vload(v5); } });
      b.addEventListener("click", function () {
        if (mode !== "hub") return;
        if (u === "80") goFloor20(20); else if (u === "110") goFloor(); else say("The " + u + " m² residence will be released soon");
      });
    });
    // lifestyle: Rooftop flies to the rooftop, Amenities to the social terrace, Lobby and F&B fly into their area (pubFlyGo)
    [].forEach.call(pub.querySelectorAll(".cd[data-l]"), function (b) {
      var l = b.getAttribute("data-l");
      b.addEventListener("pointerenter", function () { if (l === "rooftop") vload(v2); else if (l === "amenities") vload(vsoc); else pubFlyPre(l); });
      b.addEventListener("click", function () { if (mode !== "hub" || pubFlying) return; if (l === "rooftop") go(); else if (l === "amenities") goSocial(); else pubFlyGo(l); });
    });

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
        f.closest(".fl").classList.toggle("bad", !good); if (!good) ok = false;
      });
      if (ok) gid("pubFormBox").classList.add("sent");
    });
    form.addEventListener("input", function (e) { var l = e.target.closest && e.target.closest(".fl"); if (l) l.classList.remove("bad"); });
    form.addEventListener("change", function (e) { var l = e.target.closest && e.target.closest(".fl"); if (l) l.classList.remove("bad"); });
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
      pub.classList.toggle("off", mode !== "hub" || !!pubFlying);
      var onPlan = mode === "floor" && planGate && !planLeaving, onTour = mode === "floor" && tour && !moved && !wTele;
      cue.classList.toggle("on", onPlan || onTour); cue.classList.toggle("lt", onTour);
      var t = onTour ? "Scroll to walk through" : "Scroll to start the virtual tour"; if ((onPlan || onTour) && cueT.textContent !== t) cueT.textContent = t;
      requestAnimationFrame(loop);
    })();
  })();


  // ---- Intro, under 5 s, once per visit (?intro=1 plays it again): the clip (close on the tower at dusk, pulling back while light runs up it
  //      into daylight, ending on the first screen) with the Selvática logo over its first dark second; then the boxes glide in ----
  (function pubIntro() {
    var box = gid("pubIntro"), v = gid("pubIntroV"), pub = gid("pub"), tw = gid("tower"), t = [], over = false, rolled = false;
    var force = /[?&]intro=1/.test(location.search), seen = false;
    try { seen = sessionStorage.getItem("selvIntro") === "1"; } catch (e) {}
    var still = matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    // a hard refresh (Cmd/Ctrl+Shift+R) plays it again: the browser can't say which refresh it was, but a hard refresh downloads the page and the
    // building picture afresh, while a normal refresh takes them from its cache (nothing downloaded) or only checks them (headers, no body)
    function hard() {
      try {
        var nav = performance.getEntriesByType("navigation")[0];
        if (!nav || nav.type !== "reload") return false;
        var full = function (e) { return e.transferSize > 0 && e.transferSize >= e.encodedBodySize; };
        if (!full(nav)) return false;
        var img = performance.getEntriesByType("resource").filter(function (e) { return /\/building\.webp(\?|$)/.test(e.name); })[0];
        return !img || full(img);                        // not loaded yet: it is coming from the network, so this was a hard refresh too
      } catch (e) { return false; }
    }
    if ((seen && !force && !hard()) || still) { box.parentNode.removeChild(box); return; }
    try { sessionStorage.setItem("selvIntro", "1"); } catch (e) {}
    pub.classList.add("pre");
    function place() {                                   // the clip sits exactly where the building picture is, so its last frame is the first screen
      var r = tw.getBoundingClientRect(); v.style.left = r.left + "px"; v.style.top = r.top + "px"; v.style.width = r.width + "px"; v.style.height = r.height + "px";
      v.style.webkitMaskImage = v.style.maskImage = tw.style.maskImage || "none";   // the same soft edges as the picture
    }
    // on a window wider than the picture, the page fills each side with the picture's own edge, mirrored and blurred: the intro does the same
    // with the clip, frame by frame, so the dusk sides follow the clip and match the page when it ends
    var sides = [document.createElement("canvas"), document.createElement("canvas")];
    sides.forEach(function (c) { c.className = "side pubSide"; c.setAttribute("aria-hidden", "true"); box.insertBefore(c, v); });
    function drawSidesIntro() {
      var r = tw.getBoundingClientRect(), ox = r.left, oy = r.top, W = r.width, Hh = r.height, h = innerHeight;
      if (ox <= 0.5 || v.readyState < 2) { sides.forEach(function (c) { c.style.display = "none"; }); return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 2), pad = 40, FP = 100, sw = Math.ceil(ox) + pad + FP + 3;
      [[sides[0], -pad, ox + pad, ox + pad], [sides[1], ox + W - FP - 3, W + FP + 3, FP + 3 - W]].forEach(function (a) {
        var c = a[0], ctx = c.getContext("2d");
        c.style.display = "block"; c.style.left = a[1] + "px"; c.style.top = -pad + "px"; c.style.width = sw + "px"; c.style.height = h + 2 * pad + "px";
        var cw = Math.round(sw * dpr), chh = Math.round((h + 2 * pad) * dpr);
        if (c.width !== cw || c.height !== chh) { c.width = cw; c.height = chh; }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, sw, h + 2 * pad);
        ctx.drawImage(v, a[3], oy + pad, W, Hh); smear(ctx, v, a[3], oy + pad, W, Hh, pad);
        ctx.save(); ctx.translate(a[2], 0); ctx.scale(-1, 1); ctx.drawImage(v, 0, oy + pad, W, Hh); smear(ctx, v, 0, oy + pad, W, Hh, pad); ctx.restore();
      });
    }
    (function sideLoop() { if (over) return; if (rolled) drawSidesIntro(); requestAnimationFrame(sideLoop); })();
    place(); addEventListener("resize", place); addEventListener("load", place);
    v.src = "intro.mp4"; v.load();
    function end() {
      if (over) return; over = true; t.forEach(clearTimeout);
      box.classList.add("done");
      setTimeout(function () { pub.classList.remove("pre"); }, 250);
      setTimeout(function () { removeEventListener("resize", place); if (box.parentNode) box.parentNode.removeChild(box); }, 900);
    }
    function roll() {
      if (over || rolled) return; rolled = true;
      place(); var p = v.play(); box.classList.add("play");
      if (p && p.catch) p.catch(end);
      t.push(setTimeout(function () { box.classList.add("lgoff"); }, 1500));   // the logo leaves as the light starts to climb
      t.push(setTimeout(end, 5000));                   // never longer than the clip
    }
    v.addEventListener("ended", end); v.addEventListener("error", end);
    t.push(setTimeout(function () { box.classList.add("lgon"); }, 60));
    if (v.readyState >= 3) roll(); else v.addEventListener("canplay", roll, { once: true });
    t.push(setTimeout(function () { if (!rolled) end(); }, 1600));   // a slow connection goes straight to the first screen
    box.addEventListener("click", end);
    addEventListener("keydown", function (e) { if (!over && /^(Escape|Enter| )$/.test(e.key)) { e.preventDefault(); end(); } }, true);
    box.addEventListener("wheel", function (e) { e.preventDefault(); end(); }, { passive: false });
  })();
