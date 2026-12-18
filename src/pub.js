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
  })();

  // ---- Lobby and F&B: a flight from the building into the area (one clip), "Back to Building" plays it backwards (a second clip) ----
  //      Lobby: building → close-up of the entrance → the lobby. F&B: the camera goes round to the right side of the building, then down to the shops.
  //      The same system as Rooftop and Amenities: the clip plays in the building's place on the page, its first frame is the building picture,
  //      the side strips mirror each frame (drawSides asks pubFlySrc() which clip is showing), and the picture eases from the full tower height
  //      to the full window width as the clip plays (setScale), so nothing jumps when the flight starts or ends.
  var PUBFLY = { lobby: { f: "lobby.mp4", r: "lobby_r.mp4", t: "Lobby", rate: 1.5 }, fb: { f: "fb.mp4", r: "fb_r.mp4", t: "F&B Outlets", rate: 1.5 } };   // rate: playback speed both ways (1.5: Lobby about 3.4 s, F&B about 2.7 s); lobby.mp4 is the developer page clip
  var pubFlying = null, pubFlyEnd = false, pubFlyV = null;
  var flyBox = gid("pubFly"), flyBack = gid("pubFlyBack");
  Object.keys(PUBFLY).forEach(function (k) {             // one video element per clip (vload keeps its state per element), in the stage beside the other flights
    var c = PUBFLY[k];
    c.vf = document.createElement("video"); c.vr = document.createElement("video");
    [[c.vf, c.f, "pubFlyF_" + k], [c.vr, c.r, "pubFlyR_" + k]].forEach(function (a) {
      var v = a[0]; v.id = a[2]; v.className = "vid"; v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "none";
      v.setAttribute("aria-hidden", "true"); v.src = a[1]; stage.insertBefore(v, vsocr.nextSibling);
    });
  });
  function pubFlySrc() { return pubFlying && pubFlyV && +pubFlyV.style.opacity > 0 ? pubFlyV : null; }
  function flyPlace() {                                  // the clip takes the building picture's exact place and soft edges (setScale has just set them)
    if (!pubFlying) return; var c = PUBFLY[pubFlying];
    [c.vf, c.vr].forEach(function (v) {
      v.style.left = tower.style.left; v.style.top = tower.style.top; v.style.width = tower.style.width; v.style.height = tower.style.height;
      v.style.webkitMaskImage = v.style.maskImage = tower.style.maskImage || "none";
    });
  }
  function pubFlyPre(k) {                               // hovering the card starts loading its flight
    var c = PUBFLY[k]; if (!c || pubFlying) return; vload(c.vf);
  }
  function pubFlyGo(k) {
    var c = PUBFLY[k]; if (!c || pubFlying || mode !== "hub") return;
    if (availOn) availSet(false);
    pubFlying = k; pubFlyEnd = false; mode = "pubfly"; atTop = false; var my = ++token;
    setBand(null); shade.classList.add("dim"); ui.classList.add("hide");
    c.vf.pause(); c.vr.style.opacity = 0; flyPlace();
    vload(c.vf).then(function () { return seekTo(c.vf, 0); }).then(function () {
      if (my !== token) return;
      pubFlyV = c.vf; c.vf.playbackRate = c.rate || 1; c.vf.style.opacity = 1; var pr = c.vf.play(); if (pr && pr.catch) pr.catch(function () {});
      vload(c.vr);
      (function loop() {
        if (my !== token) return;
        var d = c.vf.duration || 4, t = c.vf.currentTime;
        setScale(Math.min(1, t / d)); flyPlace(); dirty = true;
        if (t < d - 0.05 && !c.vf.ended) { requestAnimationFrame(loop); return; }
        c.vf.pause(); setScale(1); flyPlace(); dirty = true; pubFlyEnd = true;
        flyBox.classList.add("on"); flyBox.setAttribute("aria-hidden", "false"); void flyBox.offsetWidth; flyBox.classList.add("in", "end");
        setTimeout(function () { if (pubFlyEnd) flyBack.focus({ preventScroll: true }); }, 500);
      })();
    });
  }
  function pubFlyBackGo() {                              // Back plays the same move in reverse, the area to the whole building; the boxes ease in at the end
    if (!pubFlying || !pubFlyEnd) return;
    var c = PUBFLY[pubFlying], my = ++token, uiBack = false; pubFlyEnd = false;
    flyBox.classList.remove("end", "in");
    c.vr.pause();
    vload(c.vr).then(function () { return seekTo(c.vr, 0); }).then(function () {
      if (my !== token) return;
      pubFlyV = c.vr; c.vr.playbackRate = c.rate || 1; c.vr.style.opacity = 1; c.vf.style.opacity = 0; var pr = c.vr.play(); if (pr && pr.catch) pr.catch(function () {});
      (function loop() {
        if (my !== token) return;
        var d = c.vr.duration || 4, t = c.vr.currentTime;
        setScale(Math.max(0, 1 - t / d)); flyPlace(); dirty = true;
        if (!uiBack && t > d * 0.85) { uiBack = true; shade.classList.remove("dim"); ui.classList.remove("hide"); }
        if (t < d - 0.05 && !c.vr.ended) { requestAnimationFrame(loop); return; }
        c.vr.pause(); flyBox.classList.remove("on"); flyBox.setAttribute("aria-hidden", "true");
        mode = "hub"; atTop = true; show(0); shade.classList.remove("dim"); ui.classList.remove("hide");
        requestAnimationFrame(function () { if (my !== token) return; c.vr.style.opacity = 0; pubFlying = null; pubFlyV = null; dirty = true; });
      })();
    });
  }
  flyBack.addEventListener("click", pubFlyBackGo);
  addEventListener("resize", function () { if (pubFlying) requestAnimationFrame(flyPlace); });
  addEventListener("keydown", function (e) { if (pubFlying && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); pubFlyBackGo(); } }, true);
  ["wheel", "touchstart", "touchmove", "pointerdown"].forEach(function (ev) { flyBox.addEventListener(ev, function (e) { e.stopPropagation(); }); });

  // ---- Public page: the two glass boxes drive the same flights as the developer page ----
  (function pubSetup() {
    var pub = gid("pub"), toast = gid("pubToast"), vbox = gid("pubVid"), vhold = gid("pubVidBox"), tm = 0, moved = false;
    var TRL = "trailer.mp4", TRL_LOOP = "px_trailer.mp4";   // the project trailer (the user's file, 1080p with sound) and its silent 8 s loop for the box; the artifact copy plays TRL from its asset store
    function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(tm); tm = setTimeout(function () { toast.classList.remove("on"); }, 2600); }
    function fit() {                                      // the boxes keep their design and scale with the window; the logo above the left box
      var L = gid("ppL"), R = gid("ppR"), logo = gid("pubLogo"), W = innerWidth, H = innerHeight, M = parseFloat(getComputedStyle(pub).getPropertyValue("--m")) || 36;
      L.style.height = R.style.height = "";                 // the two boxes are the same size: both take the height of the taller one
      if (!pub.classList.contains("stack")) { var bh = Math.max(L.offsetHeight, R.offsetHeight); L.style.height = R.style.height = bh + "px"; }
      var tw = 0.18 * H + 14;                             // half the width of the tower on the picture, plus a little air
      var kw = Math.min((W / 2 - tw - M) / L.offsetWidth, (W / 2 - tw - M) / R.offsetWidth);
      var top = 24, bot = Math.max(28, H * 0.06), lr = (logo.naturalHeight / (logo.naturalWidth || 1)) || 0.42, lg = 168 * lr + 26;   // lg: the logo and the gap under it, at scale 1
      var kh = Math.min((H - top - bot) / R.offsetHeight, (H - top - bot) / (L.offsetHeight + lg));
      var k = Math.min(1.25, kw, kh), stack = k < 0.6 || W / H < 1.05;
      pub.classList.toggle("stack", stack);
      if (stack) { L.style.top = R.style.top = L.style.height = R.style.height = L.style.left = R.style.right = ""; return; }
      var kb = k * 0.85;                                  // the boxes are 15% smaller than the room allows, and sit close to the building
      var cx = W / 2 + 0.029 * H, hw = 0.137 * H + Math.max(40, 0.075 * H);   // the tower on the picture: its middle sits a little right of the window's middle; hw: half its width plus the gap
      kb = Math.min(kb, (cx - hw - M) / L.offsetWidth, (W - cx - hw - M) / R.offsetWidth);
      var ll = Math.max(M, cx - hw - L.offsetWidth * kb), rr = Math.max(M, W - cx - hw - R.offsetWidth * kb);
      pub.style.setProperty("--k", k.toFixed(4)); pub.style.setProperty("--kb", kb.toFixed(4));
      L.style.left = ll.toFixed(1) + "px"; R.style.right = rr.toFixed(1) + "px";   // the logo stays at the far left (CSS)
      var lb = top + lg * k, rh = R.offsetHeight * kb, lh = L.offsetHeight * kb;
      var rt = Math.max(lb, top, H * 0.866 - Math.max(rh, lh)), lt = rt;   // both boxes level, under the logo; their bottom edge at 86.6% of the window height
      R.style.top = rt.toFixed(1) + "px"; L.style.top = lt.toFixed(1) + "px";
    }
    addEventListener("resize", function () { requestAnimationFrame(function () { if (mode === "floor" && planGate) planCalc(); }); });   // the plan is placed again once the picture has its new size
    addEventListener("resize", fit); fit(); setTimeout(fit, 300); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); gid("pubLogo").addEventListener("load", fit);

    // the project video: the silent trailer loop plays in the box, the full trailer with sound in the pop-up (the user's own file, no YouTube)
    (function () {
      var v = document.createElement("video"); v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
      v.setAttribute("aria-hidden", "true"); v.setAttribute("disablepictureinpicture", ""); v.preload = "auto"; v.poster = "px_trailer.webp"; v.src = TRL_LOOP;
      var b = gid("pubFilm"); b.insertBefore(v, b.firstChild); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    })();
    // the pop-up: the trailer fills a 16:9 frame; our own buttons (play / pause, sound on / off) and a thin progress bar you can click to jump
    var pv = null, sndB = gid("pubSnd"), ppB = gid("pubPP"), bar = gid("pubBar"), barI = bar.firstChild;
    function setSnd(m) { sndB.classList.toggle("muted", m); sndB.setAttribute("aria-label", m ? "Sound on" : "Sound off"); }
    function setPP(p) { ppB.classList.toggle("paused", p); ppB.setAttribute("aria-label", p ? "Play" : "Pause"); }
    function film(on) {
      vbox.classList.toggle("on", on); vbox.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) {
        vbox.classList.remove("live", "done"); setSnd(false); setPP(false); barI.style.transform = "scaleX(0)";
        vhold.innerHTML = ""; pv = document.createElement("video"); pv.playsInline = true; pv.setAttribute("playsinline", ""); pv.preload = "auto"; pv.poster = "trailer_poster.webp"; pv.src = TRL;
        vhold.appendChild(pv);
        pv.addEventListener("playing", function () { vbox.classList.add("live"); vbox.classList.remove("done"); setPP(false); });
        pv.addEventListener("pause", function () { setPP(true); vbox.classList.add("done"); });   // paused or ended: the buttons and the bar stay in view
        pv.addEventListener("ended", function () { setPP(true); vbox.classList.add("done"); });
        pv.addEventListener("timeupdate", function () { if (pv && pv.duration) barI.style.transform = "scaleX(" + (pv.currentTime / pv.duration).toFixed(4) + ")"; });
        var go = pv.play();                               // if the browser will not start it with sound, it starts muted and the sound button shows "off"
        if (go && go.catch) go.catch(function () { if (!pv) return; pv.muted = true; setSnd(true); var g2 = pv.play(); if (g2 && g2.catch) g2.catch(function () { setPP(true); vbox.classList.add("live"); }); });
      } else { if (pv) pv.pause(); pv = null; setTimeout(function () { if (!vbox.classList.contains("on")) vhold.innerHTML = ""; }, 380); }
    }
    sndB.addEventListener("click", function () { if (!pv) return; pv.muted = !pv.muted; if (!pv.muted) pv.volume = 1; setSnd(pv.muted); });
    ppB.addEventListener("click", function () { if (!pv) return; if (pv.paused || pv.ended) { var g = pv.play(); if (g && g.catch) g.catch(function () {}); } else pv.pause(); });
    bar.addEventListener("click", function (e) { if (!pv || !pv.duration) return; var r = bar.getBoundingClientRect(); pv.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * pv.duration; e.stopPropagation(); });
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
    vbox.addEventListener("click", function (e) { if (e.target === vbox || (e.target.closest && e.target.closest(".x"))) film(false); });
    ["wheel", "touchstart", "touchmove", "keydown"].forEach(function (ev) { vbox.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && vbox.classList.contains("on")) { film(false); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    gid("pubBro").addEventListener("click", function () { if (window.openBrochure) window.openBrochure(); else say("The brochure will be available soon"); });   // the brochure pop-up comes from the developer page (broJs)
    // the Location pop-up: the aerial map of Costa del Este (labels and Selvática in gold come in one after another)
    (function () {
      var o = gid("pubMap"), sc = o.querySelector(".mscroll"), sv = o.querySelector(".mp.sv");
      sv.insertAdjacentHTML("afterbegin", '<span class="ring"></span><span class="ring"></span>');
      var svp = sv.querySelector(".pill"), fsv = function (on) { o.classList.toggle("fsv", on); };   // hover on Selvática: the spotlight (CSS .fsv)
      svp.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") fsv(true); });
      svp.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") fsv(false); });
      var svT = "";
      svp.addEventListener("pointerdown", function (e) { svT = e.pointerType; });
      svp.addEventListener("click", function () { if (svT === "touch") fsv(!o.classList.contains("fsv")); });   // touch screens: a tap turns it on and off
      function open() {
        o.classList.add("on"); o.setAttribute("aria-hidden", "false");
        if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = sv.offsetLeft - sc.clientWidth / 2;   // narrow screens: start on Selvática
      }
      function close() { o.classList.remove("on", "fsv"); o.setAttribute("aria-hidden", "true"); }
      gid("pubLoc").addEventListener("click", open);
      o.addEventListener("click", function (e) { if (e.target === o || (e.target.closest && e.target.closest(".x"))) close(); });
      ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"].forEach(function (ev) { o.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      addEventListener("keydown", function (e) { if (e.key === "Escape" && o.classList.contains("on")) { close(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    })();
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

    // the floor plan view is the developer one (its own details box, scroll hint and tour start)

    (function loop() {
      pub.classList.toggle("off", mode !== "hub" || !!pubFlying);
      document.body.classList.toggle("pubRoof", /^(roof|spot|spotpl|top|toppl|topaz|toparea)$/.test(mode));   // the rooftop screens (see pub.css)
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
