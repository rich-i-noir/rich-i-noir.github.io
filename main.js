(() => {
  const $ = (s) => document.querySelector(s);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TEAL = "0,245,212", GREEN = "16,185,129", AMBER = "245,158,11", GOLD = "252,196,108";

  // Menu
  const btn = $(".menu-btn"), nav = $("#nav");
  const setMenu = (open) => { btn.setAttribute("aria-expanded", open); nav.classList.toggle("open", open); };
  btn.addEventListener("click", () => setMenu(btn.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", () => setMenu(false));
  addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

  // Canvas helper: sizes to the element and only animates while on screen.
  function stage(canvas, draw) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, raf = 0, visible = false;
    const frame = (t) => { draw(ctx, w, h, t / 1000); raf = visible && !still ? requestAnimationFrame(frame) : 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      kick();
    }).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
    return kick;
  }

  // Hero: two frequencies entering from either side and meeting behind the emblem.
  const p = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, force: 0, tforce: 0 };
  const hero = $(".hero");
  const rewind = $(".rewind");
  let scroll = 0, born = 0;
  const redraw = stage($("#waves"), (ctx, w, h, t) => {
    born = born || t;
    const rise = still ? 1 : 1 - Math.pow(1 - Math.min((t - born) / 1.6, 1), 3);
    if (still) t = 4;
    p.x += (p.tx - p.x) * 0.06; p.y += (p.ty - p.y) * 0.06; p.force += (p.tforce - p.force) * 0.05;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const small = w < 700, lines = small ? 12 : 22, mid = h * (small ? 0.4 : 0.44);
    // Heartbeat: two soft pulses per cycle (lub-dub).
    const c = (t * 1.1) % 1;
    const beat = still ? 0 : Math.exp(-((c - 0.1) ** 2) / 0.002) + 0.6 * Math.exp(-((c - 0.32) ** 2) / 0.002);
    const amp = h * (0.12 + beat * 0.012) * rise * (1 - scroll * 0.45);
    const reach = 0.5 + scroll * 0.5; // scrolling makes the two sides cross
    for (const side of [0, 1]) {
      const [a, b] = side ? [AMBER, GOLD] : [TEAL, GREEN];
      for (let strand = 0; strand < 2; strand++) {
        for (let i = 0; i < lines; i++) {
          const f = i / (lines - 1);
          const g = ctx.createLinearGradient(side ? w : 0, 0, side ? w * (1 - reach) : w * reach, 0);
          const alpha = (0.14 + 0.4 * (1 - Math.abs(f - 0.5) * 2)) * rise;
          g.addColorStop(0, `rgba(${b},${alpha})`);
          g.addColorStop(0.55, `rgba(${a},${alpha * 0.85})`);
          g.addColorStop(1, `rgba(${a},0)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let s = 0; s <= 90; s++) {
            const u = (s / 90) * reach;          // distance in from this side
            const x = side ? w * (1 - u) : w * u;
            const phase = u * (small ? 7 : 10) + strand * 2.4 + f * 1.7 + side * 1.1;
            let y = mid + (strand ? 1 : -1) * h * 0.035
              + Math.sin(phase - t * 0.7) * amp * (0.45 + f * 0.55)
              + Math.sin(phase * 2.3 + t * 0.4 + f * 3) * amp * 0.18;
            const d = (x - p.x * w) / (w * 0.11);
            const pull = Math.exp(-d * d) * p.force;
            y += (p.y * h - y) * pull * 0.55 + Math.sin(x * 0.06 - t * 6 + i) * pull * 7;
            s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
      }
    }
    ctx.globalCompositeOperation = "source-over";
    // Clear pocket so the emblem and name stay crisp.
    const v = ctx.createRadialGradient(w / 2, mid, 0, w / 2, mid, Math.min(w * 0.45, h * 0.4));
    v.addColorStop(0, "rgba(5,5,5,.92)"); v.addColorStop(0.55, "rgba(5,5,5,.6)"); v.addColorStop(1, "rgba(5,5,5,0)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    hero.style.setProperty("--beat", beat.toFixed(3));
  });
  const point = (e) => {
    const r = hero.getBoundingClientRect();
    p.tx = (e.clientX - r.left) / r.width; p.ty = (e.clientY - r.top) / r.height; p.tforce = 1;
  };
  hero.addEventListener("pointermove", point);
  hero.addEventListener("pointerdown", point);
  for (const ev of ["pointerleave", "pointercancel", "pointerup"])
    hero.addEventListener(ev, (e) => { if (ev !== "pointerup" || e.pointerType !== "mouse") p.tforce = 0; });
  addEventListener("scroll", () => {
    scroll = Math.min(scrollY / innerHeight, 1);
    hero.style.setProperty("--scroll", scroll.toFixed(3));
    $(".top").classList.toggle("solid", scrollY > 40);
    rewind.classList.toggle("on", scrollY > innerHeight * 0.6);
    rewind.style.setProperty("--p", scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  }, { passive: true });

  // Rewind: spin the platter backwards while the page runs back to the top.
  rewind.addEventListener("click", () => {
    rewind.classList.remove("spin");
    void rewind.offsetWidth; // restart the animation
    rewind.classList.add("spin");
  });

  // Binaural diagram: two tones and the beat their sum makes.
  const diff = $("#diff");
  const redrawBeat = stage($("#beatCanvas"), (ctx, w, h, t) => {
    if (still) t = 0;
    const d = +diff.value, base = 26;
    ctx.clearRect(0, 0, w, h);
    const wave = (yc, a, color, fn) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.3; ctx.beginPath();
      for (let x = 0; x <= w; x++) { const y = yc + fn(x / w) * a; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    };
    const l = (u) => Math.sin(2 * Math.PI * base * u - t * 3);
    const r = (u) => Math.sin(2 * Math.PI * (base + d) * u - t * 3.6);
    wave(h * 0.14, h * 0.09, `rgb(${TEAL})`, l);
    wave(h * 0.38, h * 0.09, `rgb(${AMBER})`, r);
    wave(h * 0.75, h * 0.2, "rgba(244,246,247,.85)", (u) => (l(u) + r(u)) / 2);
  });
  diff.addEventListener("input", () => { $("#diffOut").textContent = diff.value + " Hz"; redrawBeat(); });

  // The two tones, made by the browser: one per ear.
  const toneBtn = $("#toneBtn");
  let tone = null;
  function toneStop() {
    if (!tone) return;
    const { ac, gain } = tone;
    tone = null;
    gain.gain.setTargetAtTime(0, ac.currentTime, 0.08);
    setTimeout(() => ac.close(), 500);
    toneBtn.textContent = "Play the two tones";
    toneBtn.setAttribute("aria-pressed", "false");
  }
  const toneStart = () => {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const gain = ac.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.07, ac.currentTime, 0.3); // quiet, with a soft fade in
    gain.connect(ac.destination);
    const ears = [-1, 1].map((side) => {
      const osc = ac.createOscillator(), pan = ac.createStereoPanner();
      osc.frequency.value = side < 0 ? 200 : 200 + +diff.value;
      pan.pan.value = side;
      osc.connect(pan).connect(gain);
      osc.start();
      return osc;
    });
    tone = { ac, gain, right: ears[1] };
    toneBtn.textContent = "Stop the tones";
    toneBtn.setAttribute("aria-pressed", "true");
    $("#audio").pause();
  };
  toneBtn.addEventListener("click", () => tone ? toneStop() : toneStart());
  diff.addEventListener("input", () => tone && tone.right.frequency.setTargetAtTime(200 + +diff.value, tone.ac.currentTime, 0.05));
  document.addEventListener("visibilitychange", () => document.hidden && toneStop());

  // Releases
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const art = () => {
    const rings = Array.from({ length: 14 }, (_, i) =>
      `<circle cx="200" cy="200" r="${56 + i * 8}" fill="none" stroke="url(#dual)" stroke-opacity="${(0.75 - i * 0.045).toFixed(2)}"/>`).join("");
    return el("div", { className: "cover", innerHTML:
      `<svg viewBox="0 0 400 400" role="img" aria-label="Album 11 placeholder artwork"><defs><linearGradient id="dual" x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#00F5D4"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs>${rings}<path d="M178 92V308M222 92V308" stroke="#F4F6F7" stroke-width="12"/></svg>` });
  };
  const drawer = $("#drawer");
  const openDrawer = (r) => {
    const ready = r.downloads.some((d) => d.url);
    $("#drawerTitle").textContent = r.title + " downloads";
    $("#drawerNote").textContent = ready ? "Choose a file." : "Nothing to download yet. These files appear here when the release is out.";
    $("#drawerFiles").replaceChildren(...r.downloads.map((d) =>
      el("li", {}, d.url ? el("a", { href: d.url, textContent: d.label, download: "" })
                         : el("span", {}, d.label, el("em", { textContent: "Not yet available" })))));
    drawer.showModal();
  };
  // Player: one queue across every release. A plain <audio> element keeps playing with the screen off.
  const audio = $("#audio"), seek = $("#seek"), playBtn = $("#play"), shuffleBtn = $("#shuffle");
  const queue = [];
  let current = 0, shuffle = false, played = [];
  const trackRow = (r, t) => {
    const title = typeof t === "string" ? t : t && t.title;
    const li = el("li", { className: title ? "" : "tba" });
    if (t && t.src) {
      const i = queue.push({ title, src: t.src, album: r.title, cover: r.cover }) - 1;
      const b = el("button", { type: "button", textContent: title });
      b.addEventListener("click", () => load(i, true));
      queue[i].row = li;
      li.append(b);
    } else li.textContent = title || "Title to be announced";
    return li;
  };
  const clock = (s) => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00";
  const load = (i, start) => {
    const q = queue[i];
    if (!q) return;
    current = i;
    audio.src = q.src;
    $("#nowTitle").textContent = q.title;
    $("#nowSub").textContent = "rich.i noir, " + q.album;
    queue.forEach((x) => x.row.classList.toggle("playing", x === q));
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: q.title, artist: "rich.i noir", album: q.album,
        artwork: q.cover ? [{ src: new URL(q.cover, location.href).href }] : [] });
    }
    if (start) { toneStop(); audio.play().catch(() => {}); }
  };
  const step = (dir) => {
    if (!queue.length) return;
    let i = (current + dir + queue.length) % queue.length;
    if (shuffle && dir > 0 && queue.length > 1) {
      played.push(current);
      const left = queue.map((_, n) => n).filter((n) => !played.includes(n));
      if (!left.length) played = [current];
      const pool = left.length ? left : queue.map((_, n) => n).filter((n) => n !== current);
      i = pool[Math.floor(Math.random() * pool.length)];
    } else if (shuffle && dir < 0 && played.length) i = played.pop();
    load(i, true);
  };
  playBtn.addEventListener("click", () => { if (audio.paused) { toneStop(); audio.play().catch(() => {}); } else audio.pause(); });
  $("#next").addEventListener("click", () => step(1));
  $("#prev").addEventListener("click", () => audio.currentTime > 4 ? (audio.currentTime = 0) : step(-1));
  shuffleBtn.addEventListener("click", () => { shuffle = !shuffle; played = []; shuffleBtn.setAttribute("aria-pressed", shuffle); });
  const playing = () => {
    playBtn.classList.toggle("on", !audio.paused);
    playBtn.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
    if (!audio.paused) { $("#player").classList.add("docked"); document.body.classList.add("has-player"); }
  };
  audio.addEventListener("play", playing);
  audio.addEventListener("pause", playing);
  audio.addEventListener("ended", () => step(1));
  audio.addEventListener("error", () => { if (audio.getAttribute("src")) $("#nowSub").textContent = "This track did not load. Try another one."; });
  audio.addEventListener("timeupdate", () => {
    $("#tNow").textContent = clock(audio.currentTime);
    $("#tEnd").textContent = clock(audio.duration);
    if (audio.duration) seek.value = (audio.currentTime / audio.duration) * 1000;
  });
  seek.addEventListener("input", () => { if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration; });
  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", () => audio.play());
    ms.setActionHandler("pause", () => audio.pause());
    ms.setActionHandler("previoustrack", () => step(-1));
    ms.setActionHandler("nexttrack", () => step(1));
    ms.setActionHandler("seekto", (d) => { audio.currentTime = d.seekTime; });
  }

  for (const r of window.RELEASES) {
    const open = el("button", { className: "cta", type: "button", textContent: "Download album / EPK" });
    open.addEventListener("click", () => openDrawer(r));
    $("#releaseList").append(el("article", { className: "release", id: r.id },
      r.cover ? el("img", { className: "cover", src: r.cover, alt: r.title + " cover art", loading: "lazy" }) : art(),
      el("div", {},
        el("h3", { textContent: r.title }),
        el("p", { className: "status", textContent: `${r.kind}. Status: ${r.status}` }),
        el("p", { textContent: r.summary }),
        el("ol", { className: "tracks" }, ...r.tracks.map((t) => trackRow(r, t))),
        open)));
  }
  // Cue the first track, or switch the controls off until there is one.
  if (queue.length) load(0, false);
  else document.querySelectorAll("#player button, #seek").forEach((b) => (b.disabled = true));
  drawer.addEventListener("click", (e) => { if (e.target === drawer || e.target.closest("[data-close]")) drawer.close(); });

  // Enquiry form
  const form = $("#enquiry"), status = $("#formStatus");
  const say = (msg, bad) => { status.textContent = msg; status.className = bad ? "bad" : "good"; };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      say("Fill in your name, a valid email, an enquiry type and a message.", true);
      form.querySelector(":invalid").focus();
      return;
    }
    if (form._gotcha.value) return;
    if (!window.FORM_ENDPOINT) return say("Online enquiries are not open yet, so your message was not sent. Please try again soon.", true);
    const send = form.querySelector("[type=submit]");
    send.disabled = true;
    say("Sending…");
    try {
      const res = await fetch(window.FORM_ENDPOINT, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(res.status);
      // Confirmation email. The enquiry is already delivered, so a failure here stays silent.
      if (window.AUTOREPLY_ENDPOINT)
        fetch(window.AUTOREPLY_ENDPOINT, { method: "POST", mode: "no-cors", keepalive: true, body: new URLSearchParams(new FormData(form)) }).catch(() => {});
      form.reset();
      say("Enquiry sent. We will reply by email within 48 hours.");
    } catch {
      say("The enquiry did not send. Check your connection and try again.", true);
    }
    send.disabled = false;
  });
  redraw();
})();
