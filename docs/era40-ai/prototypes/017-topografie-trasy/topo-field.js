/*
 * ERA40 · TopoField (prototyp 017, návrh ke schválení)
 *
 * Vrstevnice krajiny, kterou Trasa prochází. Výškové pole = pomalý šum
 * + údolí vyhloubené podél Trasy jen tam, kudy už čtenář projel
 * + zdroje (pointer/dotyk, „zkušenost pokračuje“). Čáry jsou skutečné
 * izolinie (marching squares), ne dekorativní sinusovky.
 *
 * Bez závislostí. Jeden 2D canvas, DPR max 1,5, 30 fps, běží jen
 * ve viewportu a při viditelné záložce. Reduced = jeden statický snímek.
 *
 * API (rámcově připravené pro port do Reactu přes useScene):
 *   const f = new TopoField(canvas, { mode, route, levels, cell, colors })
 *   f.setRoute(points)      // body Trasy ve viewport px [{x,y}], jen při refreshi
 *   f.setProgress(p)        // 0..1, ujetá část Trasy (ze ScrollTriggeru / scrubu)
 *   f.pointer(x, y, active) // poloha kurzoru / prstu
 *   f.addSource(x, y)       // šířící se kruh (režim „dopad“)
 *   f.setReduced(bool), f.resize(), f.destroy()
 */
(function (global) {
  "use strict";

  // Hodnotový šum, deterministický (stejná krajina při každém načtení).
  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    const u = smooth(xf), v = smooth(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) {
    return vnoise(x, y) * 0.6 + vnoise(x * 2.03 + 17, y * 2.03 - 9) * 0.28 + vnoise(x * 4.1 - 31, y * 4.1 + 5) * 0.12;
  }

  const DEFAULTS = {
    mode: "route", // "route" | "impact"
    levels: 14,
    cell: 14,
    valleyWidth: 70, // px, šířka údolí kolem Trasy
    valleyDepth: 0.55,
    scale: 1 / 420, // px → souřadnice šumu
    drift: 0.018, // jak rychle se krajina sama posouvá (jednotky šumu / s)
    line: "rgba(255,255,255,0.11)",
    index: "rgba(255,255,255,0.24)", // každá 4. vrstevnice, jako na mapě
    min: -0.15, // rozsah výšek pro izolinie (šum ~0.1..0.9, údolí do −0.55)
    max: 1.05,
    fps: 30,
  };

  function TopoField(canvas, opts) {
    this.c = canvas;
    this.ctx = canvas.getContext("2d");
    this.o = Object.assign({}, DEFAULTS, opts || {});
    this.route = [];
    this.progress = 0;
    this.ptr = { x: -9999, y: -9999, a: 0, target: 0 };
    this.sources = [];
    this.t = 0;
    this.reduced = false;
    this.visible = true;
    this.raf = 0;
    this.last = 0;
    this._loop = this._loop.bind(this);
    this.resize();
    const io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; this._kick(); });
    io.observe(canvas);
    this._io = io;
    this._vis = () => this._kick();
    document.addEventListener("visibilitychange", this._vis);
  }

  TopoField.prototype.resize = function () {
    const r = this.c.getBoundingClientRect();
    const dpr = Math.min(global.devicePixelRatio || 1, 1.5);
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.c.width = Math.round(this.w * dpr);
    this.c.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = this.o.cell;
    this.nx = Math.ceil(this.w / cell) + 1;
    this.ny = Math.ceil(this.h / cell) + 1;
    this.field = new Float32Array(this.nx * this.ny);
    this.dist = new Float32Array(this.nx * this.ny); // vzdálenost k Trase
    this.along = new Float32Array(this.nx * this.ny); // poloha podél Trasy 0..1
    this._measureRoute();
    this.draw();
  };

  TopoField.prototype.setRoute = function (pts) {
    this.route = pts || [];
    this._measureRoute();
    this.draw();
  };

  // Jen při refreshi: pro každý uzel mřížky nejbližší bod Trasy.
  TopoField.prototype._measureRoute = function () {
    const pts = this.route, n = pts.length;
    const cum = [0];
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    const total = cum[n - 1] || 1;
    this.routeLength = total;
    const cell = this.o.cell;
    for (let j = 0; j < this.ny; j++) {
      for (let i = 0; i < this.nx; i++) {
        const px = i * cell, py = j * cell;
        let best = 1e9, bestS = 0;
        for (let k = 1; k < n; k++) {
          const ax = pts[k - 1].x, ay = pts[k - 1].y, bx = pts[k].x, by = pts[k].y;
          const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
          let t = ((px - ax) * dx + (py - ay) * dy) / L2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = ax + dx * t - px, qy = ay + dy * t - py;
          const d = qx * qx + qy * qy;
          if (d < best) { best = d; bestS = (cum[k - 1] + Math.sqrt(L2) * t) / total; }
        }
        const idx = j * this.nx + i;
        this.dist[idx] = n > 1 ? Math.sqrt(best) : 1e9;
        this.along[idx] = bestS;
      }
    }
  };

  TopoField.prototype.setProgress = function (p) { this.progress = Math.max(0, Math.min(1, p)); if (this.reduced) this.draw(); else this._kick(); };
  TopoField.prototype.pointer = function (x, y, active) {
    this.ptr.x = x; this.ptr.y = y; this.ptr.target = active && !this.reduced ? 1 : 0; this._kick();
  };
  TopoField.prototype.addSource = function (x, y) {
    if (this.sources.length > 6) this.sources.shift();
    this.sources.push({ x: x, y: y, age: this.reduced ? 2.2 : 0 });
    this.reduced ? this.draw() : this._kick();
  };
  TopoField.prototype.setReduced = function (r) {
    this.reduced = !!r;
    if (r) { this.ptr.target = 0; this.ptr.a = 0; cancelAnimationFrame(this.raf); this.raf = 0; this.draw(); }
    else this._kick();
  };
  TopoField.prototype.destroy = function () {
    cancelAnimationFrame(this.raf);
    this._io.disconnect();
    document.removeEventListener("visibilitychange", this._vis);
  };

  TopoField.prototype._kick = function () {
    if (this.reduced || this.raf || !this.visible || document.hidden) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this._loop);
  };
  TopoField.prototype._loop = function (now) {
    this.raf = 0;
    if (this.reduced || !this.visible || document.hidden) return;
    const step = 1000 / this.o.fps;
    if (!this.last || now - this.last >= step) {
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / this.o.fps;
      this.last = now;
      this.t += dt;
      this.ptr.a += (this.ptr.target - this.ptr.a) * Math.min(1, dt * 4);
      for (const s of this.sources) s.age += dt;
      this.sources = this.sources.filter((s) => s.age < 7);
      this.draw();
    }
    this.raf = requestAnimationFrame(this._loop);
  };

  // Výška uzlu. Hodnoty zhruba 0..1, údolí a zdroje ji mění lokálně.
  TopoField.prototype._compute = function () {
    const o = this.o, cell = o.cell, nx = this.nx, ny = this.ny;
    const tt = this.reduced ? 0 : this.t * o.drift;
    const p = this.reduced ? 1 : this.progress;
    const vw = o.valleyWidth, inv2w = 1 / (2 * vw * vw);
    const head = 0.035; // měkký náběh údolí za žlutým bodem
    const pa = this.ptr.a, pxp = this.ptr.x, pyp = this.ptr.y;
    const ps2 = 1 / (2 * 110 * 110);
    const srcs = this.sources;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = i * cell, y = j * cell, idx = j * nx + i;
        let h = fbm(x * o.scale + tt, y * o.scale - tt * 0.6);
        if (this.route.length > 1) {
          const d = this.dist[idx];
          if (d < vw * 4) {
            // Údolí jen v ujeté části: zkušenost se do krajiny otiskne až projetím.
            const s = this.along[idx];
            const carved = s <= p ? 1 : s < p + head ? 1 - (s - p) / head : 0;
            h -= o.valleyDepth * carved * Math.exp(-d * d * inv2w);
          }
        }
        if (pa > 0.001) {
          const dx = x - pxp, dy = y - pyp;
          h += 0.32 * pa * Math.exp(-(dx * dx + dy * dy) * ps2);
        }
        for (let k = 0; k < srcs.length; k++) {
          // Šířící se prstenec: zkušenost se předává dál od místa návratu.
          const s = srcs[k];
          const r = 40 + s.age * 120, life = Math.max(0, 1 - s.age / 7);
          const dx = x - s.x, dy = y - s.y, dd = Math.sqrt(dx * dx + dy * dy) - r;
          h += 0.5 * life * Math.exp(-(dd * dd) / (2 * 30 * 30));
        }
        this.field[idx] = h;
      }
    }
  };

  TopoField.prototype.draw = function () {
    const ctx = this.ctx, o = this.o, cell = o.cell, nx = this.nx, ny = this.ny, f = this.field;
    ctx.clearRect(0, 0, this.w, this.h);
    if (!f) return;
    this._compute();
    // Pevný rozsah: přidaný zdroj nesmí „rozdýchat“ celou krajinu.
    const mn = this.o.min, mx = this.o.max;
    const L = o.levels;
    ctx.lineWidth = 1;
    ctx.lineJoin = "round";
    for (let l = 1; l <= L; l++) {
      const iso = mn + ((mx - mn) * l) / (L + 1);
      const isIndex = l % 4 === 0;
      ctx.strokeStyle = isIndex ? o.index : o.line;
      ctx.lineWidth = isIndex ? 1.25 : 1;
      ctx.beginPath();
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const a = f[j * nx + i], b = f[j * nx + i + 1], c = f[(j + 1) * nx + i + 1], d = f[(j + 1) * nx + i];
          let m = 0;
          if (a > iso) m |= 8; if (b > iso) m |= 4; if (c > iso) m |= 2; if (d > iso) m |= 1;
          if (m === 0 || m === 15) continue;
          const x = i * cell, y = j * cell;
          const top = x + cell * (iso - a) / (b - a), right = y + cell * (iso - b) / (c - b);
          const bot = x + cell * (iso - d) / (c - d), left = y + cell * (iso - a) / (d - a);
          switch (m) {
            case 1: case 14: ctx.moveTo(x, left); ctx.lineTo(bot, y + cell); break;
            case 2: case 13: ctx.moveTo(bot, y + cell); ctx.lineTo(x + cell, right); break;
            case 3: case 12: ctx.moveTo(x, left); ctx.lineTo(x + cell, right); break;
            case 4: case 11: ctx.moveTo(top, y); ctx.lineTo(x + cell, right); break;
            case 5: ctx.moveTo(x, left); ctx.lineTo(top, y); ctx.moveTo(bot, y + cell); ctx.lineTo(x + cell, right); break;
            case 6: case 9: ctx.moveTo(top, y); ctx.lineTo(bot, y + cell); break;
            case 7: case 8: ctx.moveTo(x, left); ctx.lineTo(top, y); break;
            case 10: ctx.moveTo(top, y); ctx.lineTo(x + cell, right); ctx.moveTo(x, left); ctx.lineTo(bot, y + cell); break;
          }
        }
      }
      ctx.stroke();
    }
  };

  global.TopoField = TopoField;
})(window);
