/* Wayfree website
   1. A small playable board on the home page (same rules as the app).
   2. Current year in the footer. */

(function () {
  "use strict";

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- Demo board ---------- */
  var mount = document.getElementById("demo-board");
  if (!mount) return;

  var SIZE = 6;          // 6 x 6 grid
  var CELL = 60;         // SVG units per cell
  var W = SIZE * CELL;
  var NS = "http://www.w3.org/2000/svg";

  // Each arrow is a list of [col, row] cells. The last cell is the head;
  // it points the way the last step goes. Hand-made and solvable in 4 rounds.
  var LEVEL = [
    [[2, 5], [3, 5], [4, 5], [5, 5]],
    [[3, 3], [2, 3], [1, 3], [1, 4], [1, 5]],
    [[0, 2], [0, 3], [0, 4], [0, 5]],
    [[5, 3], [5, 4], [4, 4], [3, 4], [2, 4]],
    [[3, 2], [2, 2], [1, 2]],
    [[4, 0], [4, 1], [4, 2], [4, 3]],
    [[5, 0], [5, 1], [5, 2]],
    [[0, 1], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [3, 0]]
  ];

  var countEl = document.getElementById("demo-count");
  var heartsEl = document.getElementById("demo-hearts");
  var statusEl = document.getElementById("demo-status");
  var removed, owner, groups, hearts;

  function dirOf(cells) {
    var a = cells[cells.length - 2], b = cells[cells.length - 1];
    return [b[0] - a[0], b[1] - a[1]];
  }

  function centre(c) {
    return [c[0] * CELL + CELL / 2, c[1] * CELL + CELL / 2];
  }

  function el(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // Is the straight line from this arrow's head to the edge empty?
  function pathClear(i) {
    var cells = LEVEL[i], d = dirOf(cells), h = cells[cells.length - 1];
    var c = h[0] + d[0], r = h[1] + d[1];
    while (c >= 0 && r >= 0 && c < SIZE && r < SIZE) {
      var o = owner[r * SIZE + c];
      if (o !== -1 && !removed[o]) return false;
      c += d[0];
      r += d[1];
    }
    return true;
  }

  function arrowsLeft() {
    return removed.filter(function (x) { return !x; }).length;
  }

  function setStatus(html) { statusEl.innerHTML = html; }

  function updateCount() {
    var n = arrowsLeft();
    countEl.textContent = String(n);
    countEl.parentNode.setAttribute("aria-label", n + (n === 1 ? " arrow left" : " arrows left"));
  }

  function drawHearts() {
    if (!heartsEl) return;
    heartsEl.querySelectorAll("svg").forEach(function (h, k) {
      h.classList.toggle("lost", k >= hearts);
    });
    heartsEl.setAttribute("aria-label", hearts + (hearts === 1 ? " heart left" : " hearts left"));
  }

  function build() {
    removed = LEVEL.map(function () { return false; });
    owner = new Array(SIZE * SIZE).fill(-1);
    groups = [];
    hearts = 3;
    drawHearts();

    var svg = el("svg", {
      viewBox: "0 0 " + W + " " + W,
      role: "group",
      "aria-label": "Demo puzzle board with " + LEVEL.length + " arrows"
    });

    // Arrow colour: cyan at the top to indigo at the bottom, like the app.
    var defs = el("defs", {});
    var grad = el("linearGradient", {
      id: "wf-arrow", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: W
    });
    [["0", "#32B8FF"], ["0.5", "#248AF5"], ["1", "#3B5BDB"]].forEach(function (s) {
      grad.appendChild(el("stop", { offset: s[0], "stop-color": s[1] }));
    });
    defs.appendChild(grad);
    svg.appendChild(defs);

    // Grey dots on every grid point (they show once arrows leave).
    for (var r = 0; r < SIZE; r++) {
      for (var c = 0; c < SIZE; c++) {
        var p = centre([c, r]);
        svg.appendChild(el("circle", { cx: p[0], cy: p[1], r: 3, fill: "#C9D3DF" }));
      }
    }

    LEVEL.forEach(function (cells, i) {
      cells.forEach(function (cell) { owner[cell[1] * SIZE + cell[0]] = i; });

      var d = dirOf(cells);
      var pts = cells.map(centre);
      var head = pts[pts.length - 1];
      // Line stops a little behind the head so the triangle sits on it.
      var end = [head[0] - d[0] * 6, head[1] - d[1] * 6];
      var line = pts.slice(0, -1).concat([end]);
      var dAttr = "M" + line.map(function (q) { return q[0] + " " + q[1]; }).join(" L");

      var tip = [head[0] + d[0] * 24, head[1] + d[1] * 24];
      var base = [head[0] - d[0] * 8, head[1] - d[1] * 8];
      var px = -d[1], py = d[0];
      var tri = [
        tip,
        [base[0] + px * 19, base[1] + py * 19],
        [base[0] - px * 19, base[1] - py * 19]
      ].map(function (q) { return q[0] + "," + q[1]; }).join(" ");

      var names = { "1,0": "right", "-1,0": "left", "0,1": "down", "0,-1": "up" };
      var g = el("g", {
        class: "arrow",
        tabindex: "0",
        role: "button",
        "aria-label": "Arrow pointing " + names[d[0] + "," + d[1]]
      });
      g.style.setProperty("--dx", d[0]);
      g.style.setProperty("--dy", d[1]);
      g.appendChild(el("path", {
        class: "body", d: dAttr, fill: "none", stroke: "url(#wf-arrow)",
        "stroke-width": 22, "stroke-linecap": "round", "stroke-linejoin": "round"
      }));
      g.appendChild(el("polygon", {
        class: "head", points: tri, fill: "url(#wf-arrow)",
        "stroke-linejoin": "round", stroke: "url(#wf-arrow)", "stroke-width": 6
      }));
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(i); }
      });
      svg.appendChild(g);
      groups.push(g);
    });

    // Tap anywhere on a cell: find which arrow owns it (big, easy targets).
    svg.addEventListener("click", function (e) {
      var pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      var m = svg.getScreenCTM();
      if (!m) return;
      var loc = pt.matrixTransform(m.inverse());
      var c = Math.floor(loc.x / CELL), r = Math.floor(loc.y / CELL);
      if (c < 0 || r < 0 || c >= SIZE || r >= SIZE) return;
      var i = owner[r * SIZE + c];
      if (i !== -1 && !removed[i]) tap(i);
    });

    mount.innerHTML = "";
    mount.appendChild(svg);
    updateCount();
    setStatus("<span>Tap an arrow whose path to the edge is clear</span>");
  }

  function tap(i) {
    if (removed[i] || hearts <= 0) return;
    var g = groups[i];
    if (pathClear(i)) {
      removed[i] = true;
      var d = dirOf(LEVEL[i]);
      g.style.transform = "translate(" + d[0] * W * 1.1 + "px," + d[1] * W * 1.1 + "px)";
      g.classList.add("gone");
      g.setAttribute("tabindex", "-1");
      updateCount();
      if (arrowsLeft() === 0) {
        setTimeout(function () {
          setStatus(
            '<span class="win-text">Board clear. That is the whole game</span>' +
            '<button type="button" class="btn btn-quiet btn-sm" id="demo-again">Play again</button>'
          );
          document.getElementById("demo-again").addEventListener("click", build);
        }, 450);
      } else {
        setStatus("<span>Nice. " + arrowsLeft() + " to go</span>");
      }
    } else {
      g.classList.remove("bad");
      // Restart the animation even on quick repeat taps.
      void g.getBoundingClientRect();
      g.classList.add("bad");
      setTimeout(function () { g.classList.remove("bad"); }, 420);
      hearts--;
      drawHearts();
      if (hearts <= 0) {
        setStatus(
          '<span class="bad-text">Out of hearts. Give it another go</span>' +
          '<button type="button" class="btn btn-quiet btn-sm" id="demo-again">Try again</button>'
        );
        document.getElementById("demo-again").addEventListener("click", build);
      } else {
        setStatus('<span class="bad-text">Blocked, another arrow is in its way. ' + hearts +
          (hearts === 1 ? ' heart' : ' hearts') + ' left</span>');
      }
    }
  }

  build();
})();

/* ---------- Screens showcase (tabs) ---------- */
(function () {
  "use strict";
  var img = document.getElementById("show-img");
  if (!img) return;
  var items = Array.prototype.slice.call(document.querySelectorAll(".show-item"));

  // Load the other screens early so switching is instant.
  items.forEach(function (b) { var p = new Image(); p.src = b.dataset.src; });

  function select(btn) {
    items.forEach(function (b) {
      var on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.setAttribute("tabindex", on ? "0" : "-1");
    });
    if (img.getAttribute("src") === btn.dataset.src) return;
    // On small screens the phone sits above the list: bring it into view.
    if (window.innerWidth < 992) {
      img.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    img.classList.add("fading");
    setTimeout(function () {
      img.src = btn.dataset.src;
      img.alt = btn.dataset.alt;
      img.classList.remove("fading");
    }, 160);
  }

  items.forEach(function (b, k) {
    b.setAttribute("tabindex", b.classList.contains("active") ? "0" : "-1");
    b.addEventListener("click", function () { select(b); });
    b.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") next = items[(k + 1) % items.length];
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = items[(k - 1 + items.length) % items.length];
      if (next) { e.preventDefault(); next.focus(); select(next); }
    });
  });
})();
