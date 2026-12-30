(() => {
  "use strict";
  const host = document.getElementById("hero-map");
  if (!host) return;
  const ns = "http://www.w3.org/2000/svg";
  const W = 520,
    H = 440;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false,
    visible = true,
    frame = 0,
    last = 0,
    phase = 0.18;
  let active = null;
  const make = (tag, attrs = {}) => {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const poly = (pts) =>
    pts
      .map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(" ");
  // Round each street corner very slightly without changing the overall route.
  function rounded(pts) {
    if (pts.length < 4) return poly(pts);
    let p = pts.slice();
    if (Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.1) p.pop();
    const mix = (a, b, t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ];
    const before = (i) => {
      const a = p[i],
        b = p[(i + p.length - 1) % p.length];
      return mix(
        a,
        b,
        Math.min(
          0.28,
          2.3 / Math.max(0.01, Math.hypot(a[0] - b[0], a[1] - b[1])),
        ),
      );
    };
    const after = (i) => {
      const a = p[i],
        b = p[(i + 1) % p.length];
      return mix(
        a,
        b,
        Math.min(
          0.28,
          2.3 / Math.max(0.01, Math.hypot(a[0] - b[0], a[1] - b[1])),
        ),
      );
    };
    const f = (q) => q.map((x) => x.toFixed(2)).join(",");
    let d = `M${f(before(0))}`;
    p.forEach((q, i) => {
      if (i) d += `L${f(before(i))}`;
      d += `Q${f(q)} ${f(after(i))}`;
    });
    return d + "Z";
  }
  // Offline fallback: a fictional, irregular street plan, not a map of Denton.
  function fallback() {
    const roads = [];
    const warp = (x, y) => [
      x + 13 * Math.sin(y / 72) + 5 * Math.sin((x + y) / 47),
      y + 10 * Math.sin(x / 71) + 4 * Math.cos(y / 39),
    ];
    const gridX = [
      -40, 0, 32, 66, 99, 134, 169, 205, 243, 278, 315, 351, 385, 422, 457, 493,
      535, 565,
    ];
    const gridY = [
      -35, 4, 35, 66, 96, 129, 161, 197, 232, 266, 298, 332, 366, 400, 434, 475,
    ];
    const hMajor = new Set([4, 8, 12]),
      vMajor = new Set([3, 7, 11, 15]);
    const valid = (i, j) =>
      !(i >= 12 && i <= 15 && j >= 2 && j <= 4) &&
      !(i >= 2 && i <= 4 && j >= 11 && j <= 13) &&
      !(i >= 8 && i <= 9 && j >= 9 && j <= 10);
    const segment = (a, b, major) => {
      const pts = [];
      for (let t = 0; t <= 1.001; t += 0.125)
        pts.push(warp(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
      roads.push({ pts, major });
    };
    gridY.forEach((y, j) =>
      gridX.slice(0, -1).forEach((x, i) => {
        if (hMajor.has(j) || (valid(i, j) && (i * 37 + j * 13) % 17 !== 0))
          segment([x, y], [gridX[i + 1], y], hMajor.has(j));
      }),
    );
    gridX.forEach((x, i) =>
      gridY.slice(0, -1).forEach((y, j) => {
        if (vMajor.has(i) || (valid(i, j) && (i * 11 + j * 31) % 19 !== 0))
          segment([x, y], [x, gridY[j + 1]], vMajor.has(i));
      }),
    );
    // Small, varied residential blocks. Some end at parks or open parcels.
    for (let j = 1; j < gridY.length - 2; j++)
      for (let i = 1; i < gridX.length - 2; i++) {
        if (!valid(i, j) || (i * 17 + j * 29) % 11 < 2) continue;
        const x = gridX[i],
          y = gridY[j],
          dx = gridX[i + 1] - x,
          dy = gridY[j + 1] - y;
        const a = 0.35 + ((i * 7 + j * 13) % 31) / 100,
          b = 0.32 + ((i * 19 + j * 7) % 35) / 100;
        const vx = x + dx * a,
          hy = y + dy * b;
        if ((i + j) % 3 !== 0) segment([vx, y], [vx, y + dy], false);
        if ((i * 3 + j) % 5 < 3) segment([x, hy], [x + dx, hy], false);
        else if ((i * 5 + j) % 7 === 0) segment([x, hy], [vx, hy], false);
      }
    // A diagonal arterial, short curved residential branches and a looping interchange.
    const curves = [
      [
        "M-30 366 C55 354 108 300 166 252 S292 148 365 114 S478 55 554 48",
        true,
      ],
      [
        "M-12 376 C69 364 118 315 177 264 S299 160 371 126 S484 66 552 61",
        false,
      ],
      ["M397 0 C378 60 400 125 443 166 S497 243 521 315", true],
      ["M5 114 C64 120 92 148 106 179 S125 218 168 219", false],
      ["M362 27 C355 73 361 105 393 111 S434 85 450 38", false],
      ["M35 388 C42 345 75 327 103 346 S131 396 113 439", false],
      ["M310 280 C326 260 350 261 365 279 S375 317 350 329", false],
      ["M401 164 C416 136 450 143 454 169 S438 205 421 197", false],
    ];
    const points = [];
    // This loop uses only existing major streets in the fallback grid.
    const corners = [
      [3, 4],
      [11, 4],
      [11, 8],
      [7, 8],
      [7, 12],
      [3, 12],
      [3, 4],
    ];
    for (let k = 1; k < corners.length; k++) {
      const [i, j] = corners[k - 1],
        [u, v] = corners[k];
      const a = [gridX[i], gridY[j]],
        b = [gridX[u], gridY[v]];
      const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 7);
      for (let t = 0; t < n; t++)
        points.push(
          warp(a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n),
        );
    }
    points.push(points[0]);
    return {
      roads,
      curves,
      route: rounded(points),
      source: "illustrative street network (offline fallback)",
    };
  }
  function render(data) {
    const svg = make("svg", {
      viewBox: `0 0 ${W} ${H}`,
      "aria-hidden": "true",
      class: "map-layer",
    });
    const streets = make("g", { class: "map-streets" });
    const byType = [[], []];
    data.roads.forEach((r) => byType[r.major ? 1 : 0].push(poly(r.pts)));
    (data.curves || []).forEach(([d, m]) => byType[m ? 1 : 0].push(d));
    byType.forEach((ds, i) =>
      streets.append(
        make("path", {
          d: ds.join(" "),
          class: i ? "map-road major" : "map-road minor",
        }),
      ),
    );
    svg.append(streets);
    const route = make("path", { d: data.route, class: "map-route-base" });
    const trail = make("path", {
      d: data.route,
      class: "map-route-trail",
      pathLength: "1",
      "stroke-dasharray": ".18 .82",
    });
    const halo = make("circle", { r: "13", class: "map-traveler-halo" });
    const dot = make("circle", { r: "4.1", class: "map-traveler" });
    svg.append(route, trail, halo, dot);
    host.append(svg);
    const scene = {
      svg,
      route,
      trail,
      halo,
      dot,
      length: route.getTotalLength(),
    };
    if (!scene.length) {
      svg.remove();
      return;
    }
    position(scene, phase);
    const old = active;
    active = scene;
    host.dataset.source = data.source;
    host.setAttribute(
      "aria-label",
      `Animated ${data.source}. ${paused ? "Play" : "Pause"} animation.`,
    );
    requestAnimationFrame(() => svg.classList.add("is-visible"));
    if (old) {
      old.svg.classList.remove("is-visible");
      setTimeout(() => old.svg.remove(), 700);
    }
  }
  function position(s, p) {
    const q = s.route.getPointAtLength(p * s.length);
    s.trail.setAttribute("stroke-dashoffset", String(0.18 - p));
    for (const el of [s.dot, s.halo]) {
      el.setAttribute("cx", q.x);
      el.setAttribute("cy", q.y);
    }
  }
  function tick(now) {
    frame = 0;
    if (paused || motion.matches || !visible || document.hidden) return;
    if (last && active) {
      phase = (phase + Math.min(now - last, 64) / 26000) % 1;
      position(active, phase);
    }
    last = now;
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (!paused && !motion.matches && visible && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  host.addEventListener("click", () => {
    if (motion.matches) return;
    paused = !paused;
    host.setAttribute("aria-pressed", String(paused));
    host.setAttribute(
      "aria-label",
      `Animated ${host.dataset.source}. ${paused ? "Play" : "Pause"} animation.`,
    );
    update();
  });
  motion.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  if ("IntersectionObserver" in window)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(host);
  render(fallback());
  update();
  // Real roads: US Census Bureau TIGERweb, public road-centerline layers.
  const bounds = [-97.157, 33.193, -97.105, 33.23];
  const projection = ([lon, lat]) => [
    ((lon - bounds[0]) / (bounds[2] - bounds[0])) * W,
    ((bounds[3] - lat) / (bounds[3] - bounds[1])) * H,
  ];
  async function fetchRoads(layer, signal) {
    const params = new URLSearchParams({
      f: "json",
      where: "1=1",
      geometry: bounds.join(","),
      geometryType: "esriGeometryEnvelope",
      inSR: "4326",
      outSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      outFields: "OBJECTID",
      returnGeometry: "true",
      resultRecordCount: "10000",
    });
    const response = await fetch(
      `https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_PhysicalFeatures/MapServer/${layer}/query?${params}`,
      { signal },
    );
    if (!response.ok) throw Error("Road service unavailable");
    const data = await response.json();
    if (
      data.error ||
      !Array.isArray(data.features) ||
      data.exceededTransferLimit
    )
      throw Error("Incomplete road data");
    return data.features.flatMap((f) =>
      (f.geometry?.paths || [])
        .filter(
          (p) =>
            p.length > 1 &&
            p.every((c) => Number.isFinite(c[0]) && Number.isFinite(c[1])),
        )
        .map((p) => ({ pts: p.map(projection), major: layer !== 5 })),
    );
  }
  // Calculate an actual connected closed walk from the displayed road geometry.
  function connectedRoute(roads) {
    const nodes = new Map(),
      edges = new Map();
    const key = (p) => `${Math.round(p[0] * 4)},${Math.round(p[1] * 4)}`;
    function add(p, q) {
      const a = key(p),
        b = key(q);
      if (a === b) return;
      nodes.set(a, p);
      nodes.set(b, q);
      if (!edges.has(a)) edges.set(a, new Map());
      if (!edges.has(b)) edges.set(b, new Map());
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      edges.get(a).set(b, d);
      edges.get(b).set(a, d);
    }
    for (const r of roads)
      for (let i = 1; i < r.pts.length; i++) add(r.pts[i - 1], r.pts[i]);
    const inner = (p) =>
      p[0] > W * 0.14 && p[0] < W * 0.86 && p[1] > H * 0.14 && p[1] < H * 0.86;
    // Largest connected component, so every target can be reached.
    const seen = new Set();
    let largest = [];
    for (const n of nodes.keys()) {
      if (seen.has(n)) continue;
      const comp = [n];
      seen.add(n);
      for (let i = 0; i < comp.length; i++)
        for (const v of edges.get(comp[i]).keys())
          if (!seen.has(v)) {
            seen.add(v);
            comp.push(v);
          }
      if (comp.length > largest.length) largest = comp;
    }
    const candidates = largest.filter(
      (n) => inner(nodes.get(n)) && edges.get(n).size > 1,
    );
    if (candidates.length < 30) return null;
    const nearest = (x, y) =>
      candidates.reduce(
        (best, k) =>
          Math.hypot(nodes.get(k)[0] - x, nodes.get(k)[1] - y) <
          Math.hypot(nodes.get(best)[0] - x, nodes.get(best)[1] - y)
            ? k
            : best,
        candidates[0],
      );
    const targets = [
      [0.3, 0.29],
      [0.72, 0.29],
      [0.7, 0.66],
      [0.44, 0.73],
      [0.29, 0.51],
    ].map(([x, y]) => nearest(x * W, y * H));
    targets.push(targets[0]);
    const used = new Set(),
      edgeKey = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
    // Binary min-heap Dijkstra with a reuse penalty to favor a loop.
    function shortest(start, end) {
      const dist = new Map([[start, 0]]),
        prev = new Map(),
        heap = [];
      function push(item) {
        let i = heap.length;
        heap.push(item);
        while (i) {
          let p = (i - 1) >> 1;
          if (heap[p][0] <= item[0]) break;
          heap[i] = heap[p];
          i = p;
        }
        heap[i] = item;
      }
      function pop() {
        const first = heap[0],
          last = heap.pop();
        if (heap.length) {
          let i = 0;
          while (i * 2 + 1 < heap.length) {
            let j = i * 2 + 1;
            if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++;
            if (heap[j][0] >= last[0]) break;
            heap[i] = heap[j];
            i = j;
          }
          heap[i] = last;
        }
        return first;
      }
      push([0, start]);
      while (heap.length) {
        const [d, u] = pop();
        if (d !== dist.get(u)) continue;
        if (u === end) break;
        for (const [v, w] of edges.get(u)) {
          const cost =
            d +
            w *
              (used.has(edgeKey(u, v)) ? 4 : 1) *
              (inner(nodes.get(v)) ? 1 : 5);
          if (cost < (dist.get(v) ?? Infinity)) {
            dist.set(v, cost);
            prev.set(v, u);
            push([cost, v]);
          }
        }
      }
      if (!dist.has(end)) return [];
      const path = [end];
      while (path.at(-1) !== start) path.push(prev.get(path.at(-1)));
      return path.reverse();
    }
    const route = [];
    for (let i = 1; i < targets.length; i++) {
      const path = shortest(targets[i - 1], targets[i]);
      if (!path.length) return null;
      for (let j = 1; j < path.length; j++)
        used.add(edgeKey(path[j - 1], path[j]));
      route.push(...(i === 1 ? path : path.slice(1)));
    }
    return route.length > 12 ? rounded(route.map((k) => nodes.get(k))) : null;
  }
  async function load() {
    const ctrl = new AbortController(),
      timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const sets = await Promise.allSettled(
        [5, 3, 1].map((l) => fetchRoads(l, ctrl.signal)),
      );
      const roads = sets.flatMap((r) =>
        r.status === "fulfilled" ? r.value : [],
      );
      if (sets[0].status !== "fulfilled" || roads.length < 50) return;
      const route = connectedRoute(roads);
      if (route)
        render({
          roads,
          route,
          source: "Denton street network, U.S. Census Bureau TIGERweb",
        });
    } catch (e) {
      /* Keep the local fallback. */
    } finally {
      clearTimeout(timer);
    }
  }
  load();
})();
