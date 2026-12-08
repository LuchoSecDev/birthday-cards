// Flores: girasoles y lirios para la portada "sobre" y el final "flores".
//
// - Flores.simbolos(): crea una vez los dibujos de las cabezas de girasol y de lirio
//   (<symbol id="cabeza-girasol"> y <symbol id="cabeza-lirio">); los demás SVG los
//   reutilizan con <use href="#cabeza-...">. Los colores salen de tokens.css (--girasol,
//   --lirio, --tallo...), así que siguen el tema.
// - Flores.jardin(contenedor): las flores con tallo que crecen a los lados de la carta.
//   Están ocultas (escala 0) hasta que la tarjeta tiene la clase "florece" (estilos.css).
// - Flores.start(canvas) / Flores.stop(): lluvia suave de pétalos al apagar las velas.
const Flores = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // ---------- Dibujos (símbolos) ----------
  // Buscan parecerse a la flor real, no a un dibujo plano: degradados en cada pétalo,
  // nervaduras, y en el girasol las semillas siguen la espiral de Fibonacci (ángulo
  // áureo, 137,5°), que es como crecen en la flor de verdad.
  function grad(defs, tag, id, stops, attrs = {}) {
    const g = el(tag, { id, ...attrs }, defs);
    for (const [o, c, a = 1] of stops) el("stop", { offset: o, style: `stop-color: ${c}; stop-opacity: ${a}` }, g);
  }
  // Pseudoaleatorio fijo: pétalos un poco distintos entre sí, pero siempre los mismos
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

  function simbolos() {
    if (document.getElementById("cabeza-girasol")) return;
    const svg = el("svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" }, document.body);
    const defs = el("defs", {}, svg);
    // Pétalo de girasol: de la base anaranjada a la punta amarilla clara
    grad(defs, "linearGradient", "gPetaloGirasol", [[0, "color-mix(in srgb, var(--girasol) 65%, #a8430a)"], [0.45, "var(--girasol)"], [1, "color-mix(in srgb, var(--girasol) 70%, #fff6c8)"]], { x1: 0, y1: 1, x2: 0, y2: 0 });
    grad(defs, "radialGradient", "gCentroGirasol", [[0, "#5b4a1c"], [0.35, "#3d2612"], [0.8, "var(--girasol-centro)"], [1, "#2a160a"]]);
    grad(defs, "radialGradient", "gSombraCentro", [[0.75, "#000", 0], [1, "#000", 0.35]]);
    // Pétalo de lirio: borde casi blanco, cuerpo rosa y garganta magenta
    grad(defs, "radialGradient", "gPetaloLirio", [[0, "var(--lirio-centro)"], [0.35, "color-mix(in srgb, var(--lirio-centro) 55%, var(--lirio))"], [0.75, "var(--lirio)"], [1, "#fffafc"]], { cx: 0.5, cy: 1, r: 1.05, fx: 0.5, fy: 1 });
    grad(defs, "radialGradient", "gGargantaLirio", [[0, "#cfe3a2"], [1, "#cfe3a2", 0]]);

    // ---- Girasol ----
    const g = el("symbol", { id: "cabeza-girasol", viewBox: "-30 -30 60 60" }, svg);
    const petaloG = (largo, ancho) => `M0 -9 C ${ancho} -13, ${ancho * 1.1} -${largo - 6}, 0.6 -${largo} C -${ancho * 0.9} -${largo - 7}, -${ancho} -13, 0 -9 Z`;
    for (const [n, desfase, largo, sombra] of [[22, 8.2, 26, 0.75], [21, 0, 24.5, 1]]) {
      for (let i = 0; i < n; i++) {
        const rot = (i * 360) / n + desfase + (azar() - 0.5) * 6;
        const l = largo + (azar() - 0.5) * 3.5;
        const grupo = el("g", { transform: `rotate(${rot})`, style: `opacity: ${sombra < 1 ? 0.95 : 1}` }, g);
        el("path", { d: petaloG(l, 4.3 + azar() * 0.8), fill: "url(#gPetaloGirasol)", style: sombra < 1 ? "filter: brightness(0.8)" : "" }, grupo);
        el("path", { d: `M0 -10 Q 0.4 -${l * 0.6}, 0.5 -${l - 2}`, style: "fill: none; stroke: #8a4a08; stroke-opacity: 0.3; stroke-width: 0.45" }, grupo);
      }
    }
    el("circle", { r: 11.5, fill: "url(#gCentroGirasol)" }, g);
    for (let i = 1; i < 190; i++) { // espiral de Fibonacci
      const radio = 0.78 * Math.sqrt(i);
      const a = i * 2.39996; // ángulo áureo en radianes
      if (radio > 11) break;
      const tono = radio < 4 ? "#7a6a2a" : radio < 8.5 ? "#4a2c12" : "#2c180b";
      el("circle", { cx: Math.cos(a) * radio, cy: Math.sin(a) * radio, r: 0.32 + radio * 0.035, style: `fill: ${tono}` }, g);
    }
    el("circle", { r: 11.5, fill: "url(#gSombraCentro)" }, g);
    for (let i = 0; i < 30; i++) { // florecillas del borde del disco, amarillentas
      const a = (i / 30) * Math.PI * 2;
      el("circle", { cx: Math.cos(a) * 11.2, cy: Math.sin(a) * 11.2, r: 0.55, style: "fill: #c98a2c; opacity: 0.8" }, g);
    }

    // ---- Lirio (tipo Stargazer) ----
    const l = el("symbol", { id: "cabeza-lirio", viewBox: "-30 -30 60 60" }, svg);
    // pétalo en punta con la punta un poco doblada hacia atrás (el lado claro del final)
    const petaloL = (largo, ancho) => `M0 0 C ${ancho} -6, ${ancho * 1.05} -${largo * 0.62}, 0.8 -${largo} C 0 -${largo - 1.5}, -0.6 -${largo - 1}, -0.8 -${largo + 0.4} C -${ancho * 1.05} -${largo * 0.62}, -${ancho} -6, 0 0 Z`;
    for (let i = 0; i < 6; i++) {
      const atras = i % 2 === 1;
      const rot = i * 60 + 30 + (azar() - 0.5) * 8;
      const largo = atras ? 27 : 28.5;
      const grupo = el("g", { transform: `rotate(${rot})` }, l);
      el("path", { d: petaloL(largo, atras ? 7 : 8), fill: "url(#gPetaloLirio)", style: atras ? "filter: brightness(0.82)" : "" }, grupo);
      // nervio central y dos venas
      el("path", { d: `M0 -2 Q 0.5 -${largo * 0.5}, 0.3 -${largo - 3}`, style: "fill: none; stroke: var(--lirio-centro); stroke-opacity: 0.55; stroke-width: 0.8; stroke-linecap: round" }, grupo);
      for (const lado of [-1, 1]) {
        el("path", { d: `M${lado * 1.2} -4 Q ${lado * 4.5} -${largo * 0.45}, ${lado * 2.2} -${largo * 0.8}`, style: "fill: none; stroke: #fff; stroke-opacity: 0.35; stroke-width: 0.4" }, grupo);
      }
      // pecas de la garganta, más densas cerca del centro
      for (let k = 0; k < 7; k++) {
        const py = -4 - azar() * largo * 0.42, px = (azar() - 0.5) * (2 + (-py) * 0.28);
        el("ellipse", { cx: px, cy: py, rx: 0.45, ry: 0.75, style: "fill: color-mix(in srgb, var(--lirio-centro) 70%, #4a0a22)" }, grupo);
      }
    }
    el("circle", { r: 7, fill: "url(#gGargantaLirio)" }, l);
    // estambres (filamentos claros con anteras marrón anaranjado) y el pistilo
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3 + (azar() - 0.5) * 0.3;
      const r = 13 + azar() * 3;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      el("path", { d: `M0 0 Q ${x * 0.5 + 1} ${y * 0.5 - 1}, ${x} ${y}`, style: "fill: none; stroke: #e9f0d4; stroke-width: 0.7" }, l);
      el("ellipse", { cx: x, cy: y, rx: 0.9, ry: 2.4, transform: `rotate(${(a * 180) / Math.PI + 90} ${x} ${y})`, style: "fill: #a5531c" }, l);
    }
    el("path", { d: "M0 0 Q 3 -6, 2 -14", style: "fill: none; stroke: #b9d48a; stroke-width: 1.2; stroke-linecap: round" }, l);
    el("circle", { cx: 2, cy: -14.5, r: 1.5, style: "fill: #8fae5a" }, l);
  }
  // ---------- Ramilletes en las esquinas de la carta ----------
  // Cada flor se coloca respecto a una esquina (pos: left/right/top/bottom en px; los
  // negativos sobresalen de la tarjeta). La esquina de abajo a la derecha queda casi libre
  // porque ahí va la firma. d: retraso al abrirse; r: giro; tam: tamaño en px.
  const RAMILLETES = [
    { tipo: "hojas",   pos: { left: -30, top: -30 },     tam: 96, r: -20, d: 0 },
    { tipo: "girasol", pos: { left: -24, top: -22 },     tam: 80, r: -8,  d: 0.1 },
    { tipo: "lirio",   pos: { left: 34,  top: -30 },     tam: 62, r: 14,  d: 0.3 },
    { tipo: "hojas",   pos: { right: -32, top: -28 },    tam: 90, r: 70,  d: 0.15 },
    { tipo: "lirio",   pos: { right: -22, top: -20 },    tam: 76, r: -10, d: 0.25 },
    { tipo: "girasol", pos: { right: 38, top: -28 },     tam: 54, r: 12,  d: 0.45 },
    { tipo: "hojas",   pos: { left: -34, bottom: -32 },  tam: 92, r: 200, d: 0.3 },
    { tipo: "girasol", pos: { left: -22, bottom: -20 },  tam: 72, r: 6,   d: 0.4 },
    { tipo: "lirio",   pos: { left: 36,  bottom: -30 },  tam: 58, r: -16, d: 0.6 },
    { tipo: "lirio",   pos: { right: -24, bottom: -24 }, tam: 52, r: 24,  d: 0.7 },
  ];

  function hojasSimbolo() {
    if (document.getElementById("ramito-hojas")) return;
    const svg = document.querySelector("#cabeza-girasol").ownerSVGElement;
    const defs = svg.querySelector("defs");
    grad(defs, "linearGradient", "gHoja", [[0, "color-mix(in srgb, var(--tallo) 60%, #000)"], [0.5, "var(--tallo)"], [1, "color-mix(in srgb, var(--tallo) 70%, #e8f5c8)"]], { x1: 0, y1: 1, x2: 0, y2: 0 });
    const h = el("symbol", { id: "ramito-hojas", viewBox: "-30 -30 60 60" }, svg);
    for (const [rot, largo] of [[-40, 27], [15, 29], [70, 24]]) {
      const grupo = el("g", { transform: `rotate(${rot})` }, h);
      el("path", { d: `M0 0 C 7 -6, 7 -${largo * 0.7}, 0 -${largo} C -7 -${largo * 0.7}, -7 -6, 0 0 Z`, fill: "url(#gHoja)" }, grupo);
      el("path", { d: `M0 -1 Q 0.8 -${largo * 0.5}, 0 -${largo - 2}`, style: "fill: none; stroke: #e8f5c8; stroke-opacity: 0.45; stroke-width: 0.7" }, grupo);
      for (let k = 1; k < 4; k++) {
        const y = -(largo * k) / 4.2;
        el("path", { d: `M0 ${y} L 3.5 ${y - 4} M0 ${y} L -3.5 ${y - 4}`, style: "fill: none; stroke: #e8f5c8; stroke-opacity: 0.25; stroke-width: 0.45" }, grupo);
      }
    }
  }

  function jardin(contenedor) {
    simbolos();
    hojasSimbolo();
    contenedor.textContent = "";
    RAMILLETES.forEach((p, i) => {
      const svg = el("svg", { class: "flor " + p.tipo, viewBox: "-30 -30 60 60", width: p.tam, height: p.tam }, contenedor);
      for (const lado in p.pos) svg.style.setProperty(lado, p.pos[lado] + "px");
      svg.style.setProperty("--d", p.d + "s");
      svg.style.setProperty("--r", p.r + "deg");
      svg.style.setProperty("--mece", (3 + (i % 3) * 0.6) + "s");
      const mece = el("g", { class: "mece" }, svg);
      el("use", { href: p.tipo === "hojas" ? "#ramito-hojas" : "#cabeza-" + p.tipo, x: -30, y: -30, width: 60, height: 60, class: "cabeza" }, mece);
    });
  }
  // ---------- Lluvia de pétalos ----------
  let canvas = null, ctx = null, petalos = [], raf = null, hasta = 0, colores = [];

  function medir() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function nuevo(yInicial) {
    return {
      x: Math.random() * innerWidth,
      y: yInicial,
      vy: 0.7 + Math.random() * 0.9,              // caen despacio
      fase: Math.random() * Math.PI * 2,
      amp: 0.5 + Math.random() * 1.1,             // vaivén de lado a lado
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.05,
      giro: Math.random() * Math.PI * 2,          // dan vueltas sobre sí mismos
      w: 7 + Math.random() * 6,
      h: 11 + Math.random() * 8,
      color: colores[Math.floor(Math.random() * colores.length)],
    };
  }

  function cuadro() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const sigue = performance.now() < hasta;
    if (sigue && petalos.length < 55 && Math.random() < 0.45) petalos.push(nuevo(-20));
    for (const p of petalos) {
      p.fase += 0.03; p.giro += 0.06; p.rot += p.vr;
      p.y += p.vy; p.x += Math.sin(p.fase) * p.amp;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(p.giro)));
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); // pétalo: gota redondeada
      ctx.moveTo(0, -p.h / 2);
      ctx.bezierCurveTo(p.w / 2, -p.h / 4, p.w / 2, p.h / 3, 0, p.h / 2);
      ctx.bezierCurveTo(-p.w / 2, p.h / 3, -p.w / 2, -p.h / 4, 0, -p.h / 2);
      ctx.fill();
      ctx.restore();
    }
    petalos = petalos.filter((p) => p.y < innerHeight + 30);
    raf = petalos.length || sigue ? requestAnimationFrame(cuadro) : null;
    if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function start(c, { duracion = 7000, reducido = false } = {}) {
    if (reducido) return; // sin movimiento: el jardín basta
    canvas = c;
    ctx = c.getContext("2d");
    medir();
    const css = getComputedStyle(document.documentElement);
    colores = ["--lirio", "--accent", "--girasol", "--mint"].map((v) => css.getPropertyValue(v).trim());
    hasta = performance.now() + duracion;
    for (let i = 0; i < 22; i++) petalos.push(nuevo(-20 - Math.random() * innerHeight * 0.7));
    if (!raf) raf = requestAnimationFrame(cuadro);
  }

  function stop() {
    hasta = 0;
    petalos = [];
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    if (ctx) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  addEventListener("resize", () => { if (canvas) medir(); });
  return { simbolos, jardin, start, stop };
})();
