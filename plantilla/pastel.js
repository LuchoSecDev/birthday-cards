// Dibuja el pastel dentro de un <svg viewBox="0 0 260 150">. Lo usan la tarjeta y la
// vista previa, para que ambas muestren exactamente el mismo pastel.
//
// Cada piso es un cilindro visto un poco desde arriba: costado con sombra en los bordes
// y brillo, cara superior elíptica glaseada, glaseado que gotea siguiendo la curva del
// frente y un borde de crema en la base. Los colores salen de pastel.css (clases y
// var(--...)), no de aquí; las animaciones también están en CSS.
//
// La cara de arriba del piso alto está centrada en y = 12: ahí se apoyan las velas.
// opciones.decoracion === "navidad": ramitas de acebo en lugar de frutos con crema.
// opciones.decoracion === "flores": girasoles y lirios de azúcar (usa los símbolos
// #cabeza-girasol y #cabeza-lirio de flores.js, que deben existir en la página).
function drawCake(svg, opciones = {}) {
  const navidad = opciones.decoracion === "navidad";
  const flores = opciones.decoracion === "flores";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent = svg) => {
    const node = document.createElementNS(NS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    parent.appendChild(node);
    return node;
  };

  // ---------- Degradados ----------
  const defs = el("defs", {});
  function gradient(tag, id, stops, attrs = {}) {
    const g = el(tag, { id, ...attrs }, defs);
    for (const [offset, color, opacity] of stops) {
      el("stop", { offset, style: `stop-color: ${color}; stop-opacity: ${opacity}` }, g);
    }
  }
  // Sombra de cilindro: los bordes se oscurecen, el centro no.
  gradient("linearGradient", "cakeShade", [[0, "var(--ink)", 0.4], [0.28, "var(--ink)", 0], [0.62, "var(--ink)", 0], [1, "var(--ink)", 0.48]]);
  // Brillo fijo (la luz viene de la izquierda) y reflejo que recorre el pastel.
  gradient("linearGradient", "cakeShine", [[0, "#fff", 0], [0.5, "#fff", 0.26], [1, "#fff", 0]]);
  gradient("linearGradient", "cakeSheen", [[0, "#fff", 0], [0.5, "#fff", 0.38], [1, "#fff", 0]]);
  // Luz suave sobre el glaseado de arriba y luz de las velas.
  gradient("radialGradient", "frostingLight", [[0, "#fff", 0.55], [1, "#fff", 0]], { cx: "0.38", cy: "0.35", r: "0.6" });
  gradient("radialGradient", "candleLight", [[0, "var(--flame)", 0.6], [1, "var(--flame)", 0]]);

  // y del borde delantero de una elipse (cx, cy, rx, ry) en la posición x
  const frontY = (cx, cy, rx, ry, x) => cy + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));

  // ---------- Un piso ----------
  function tier({ id, cx, rx, ry, top, h, sponge, frosting, drips, decorate }) {
    const x0 = cx - rx, x1 = cx + rx, bottom = top + h;
    const side = `M${x0} ${top} V${bottom} A${rx} ${ry} 0 0 0 ${x1} ${bottom} V${top} Z`;
    el("path", { d: side }, el("clipPath", { id: id + "Clip" }, defs));
    const g = el("g", {});

    // Costado: color, sombra de cilindro, brillo fijo y reflejo animado
    el("path", { d: side, class: sponge }, g);
    if (decorate) decorate(g);
    el("path", { d: side, fill: "url(#cakeShade)" }, g);
    const clipped = el("g", { "clip-path": `url(#${id}Clip)` }, g);
    el("rect", { x: x0 + rx * 0.3, y: top, width: rx * 0.24, height: h + ry, fill: "url(#cakeShine)" }, clipped);
    el("rect", {
      x: x0 - 36, y: top - ry, width: 36, height: h + 2 * ry, fill: "url(#cakeSheen)",
      class: "sheen", style: `--d: ${2 * rx + 36}px`
    }, clipped);

    // Glaseado que gotea: franja que sigue el borde delantero curvo y gotas redondeadas
    const band = 7;
    const n = drips.length;
    const w = (x1 - x0) / n;
    const r = w * 0.3;
    const edge = (x) => frontY(cx, top, rx, ry, x) + band;
    const dripGroup = el("g", { class: "drips" }, g);
    const glosses = [];
    let d = `M${x1} ${top} L${x1} ${edge(x1)}`;
    for (let i = n - 1; i >= 0; i--) {
      const a = x0 + w * i, b = a + w, c = a + w / 2;
      const tip = Math.max(edge(c - r), edge(c + r)) + drips[i];
      const right = (b + c + r) / 2, left = (a + c - r) / 2;
      d += ` L${right} ${edge(right)} L${c + r} ${edge(c + r)} V${tip}`;
      d += ` A${r} ${r} 0 0 1 ${c - r} ${tip} V${edge(c - r)}`;
      d += ` L${left} ${edge(left)} L${a} ${edge(a)}`;
      if (drips[i] > 10) glosses.push([c - r * 0.35, tip - 2, r * 0.28]);
    }
    d += ` L${x0} ${top} Z`;
    el("path", { d, class: frosting }, dripGroup);
    for (const [gx, gy, gr] of glosses) {
      el("ellipse", { cx: gx, cy: gy, rx: gr, ry: 2.4, class: "gloss" }, dripGroup);
    }

    // Cara de arriba glaseada, con su luz
    el("ellipse", { cx, cy: top, rx, ry, class: frosting }, g);
    el("ellipse", { cx, cy: top, rx, ry, fill: "url(#frostingLight)" }, g);

    return { g, x0, x1, bottom };
  }

  // Borde de crema (bolitas con brillo) a lo largo del frente de la base de un piso
  function piping(cx, rx, ry, y, count, cls, parent) {
    for (let k = 0; k < count; k++) {
      const x = cx - rx + 4 + (k / (count - 1)) * (2 * rx - 8);
      const py = frontY(cx, y, rx, ry, x);
      el("circle", { cx: x, cy: py, r: 5.4, class: cls }, parent);
      el("circle", { cx: x - 1.6, cy: py - 1.8, r: 1.7, class: "gloss" }, parent);
    }
  }

  // ---------- Plato ----------
  el("ellipse", { cx: 130, cy: 140, rx: 126, ry: 10, class: "plate" });
  el("ellipse", { cx: 130, cy: 137, rx: 121, ry: 8, class: "plate-rim" });
  el("ellipse", { cx: 130, cy: 133, rx: 110, ry: 8, class: "shade" }); // sombra del pastel

  // ---------- Piso de abajo, con chispas ----------
  // Posiciones fijas (no aleatorias) para que el pastel se vea igual siempre.
  const sprinkles = [
    [42, 112, -30], [60, 126, 20], [78, 108, 60], [98, 122, -10], [118, 114, 45],
    [140, 128, -50], [160, 110, 15], [182, 122, 70], [204, 112, -25], [220, 124, 35],
    [52, 98, 80], [210, 100, -60]
  ];
  const lower = tier({
    id: "tierBottom", cx: 130, rx: 106, ry: 12, top: 70, h: 58,
    sponge: "sponge-bottom", frosting: "frosting",
    drips: [10, 18, 8, 22, 12, 6, 16, 24, 9, 14],
    decorate: (g) => sprinkles.forEach(([sx, sy, rot], i) => el("rect", {
      x: sx - 4, y: sy - 1.5, width: 8, height: 3, rx: 1.5,
      class: "s" + ((i % 3) + 1), transform: `rotate(${rot} ${sx} ${sy})`
    }, g))
  });
  piping(130, 106, 12, 128, 15, "frosting", lower.g);

  // Sombra que proyecta el piso de arriba sobre el de abajo
  el("ellipse", { cx: 130, cy: 74, rx: 80, ry: 8, class: "shade" });

  // ---------- Piso de arriba, con una fila de puntos ----------
  const upper = tier({
    id: "tierTop", cx: 130, rx: 74, ry: 9, top: 12, h: 56,
    sponge: "sponge-top", frosting: "frosting-pink",
    drips: [14, 7, 18, 10, 20, 8, 15],
    decorate: (g) => {
      for (let i = 0; i < 9; i++) {
        const x = 70 + i * 15;
        el("circle", { cx: x, cy: frontY(130, 48, 74, 9, x), r: 3, class: i % 2 ? "s2" : "s1" }, g);
      }
    }
  });
  piping(130, 74, 9, 68, 11, "frosting-pink", upper.g);

  // Adornos sobre el borde de arriba (detrás y a los lados de las velas):
  // frutos con crema, o ramitas de acebo en la decoración "navidad"
  for (const angle of [200, 235, 305, 340, 25, 155]) {
    const t = (angle * Math.PI) / 180;
    const x = 130 + 74 * 0.8 * Math.cos(t);
    const y = 12 + 9 * 0.8 * Math.sin(t);
    if (navidad) holly(x, y);
    else if (flores) flor(angle % 2 ? "lirio" : "girasol", x, y - 2, 15);
    else {
      el("circle", { cx: x, cy: y, r: 5, class: "frosting" });
      el("circle", { cx: x, cy: y - 4, r: 3.8, class: "berry" });
      el("circle", { cx: x - 1.2, cy: y - 5.4, r: 1.2, class: "gloss" });
    }
  }
  if (navidad) {
    // una ramita más grande al frente de cada piso
    holly(130, frontY(130, 12, 74, 9, 130) + 4, 1.3);
    holly(130, frontY(130, 70, 106, 12, 130) + 4, 1.4);
  }

  if (flores) {
    // al frente: un girasol grande en el piso de arriba y un ramito en el de abajo
    hojas(130, frontY(130, 34, 74, 9, 130), 1);
    flor("girasol", 130, frontY(130, 34, 74, 9, 130), 26);
    hojas(130, frontY(130, 98, 106, 12, 130), 1.2);
    flor("lirio", 114, frontY(130, 98, 106, 12, 114), 26);
    flor("girasol", 145, frontY(130, 100, 106, 12, 145), 24);
  }

  // Flor de azúcar centrada en (x, y), de tamaño "tam", con una sombra suave debajo
  function flor(tipo, x, y, tam) {
    el("ellipse", { cx: x + 1, cy: y + tam * 0.36, rx: tam * 0.4, ry: tam * 0.12, class: "shade" });
    el("use", { href: "#cabeza-" + tipo, x: x - tam / 2, y: y - tam / 2, width: tam, height: tam });
  }
  // Dos hojas que asoman detrás de las flores del frente
  function hojas(x, y, s) {
    for (const [dx, rot] of [[-15, -28], [15, 28]]) {
      el("ellipse", { cx: x + dx * s, cy: y + 3 * s, rx: 9 * s, ry: 3.4 * s, class: "hoja", transform: `rotate(${rot} ${x + dx * s} ${y + 3 * s})` });
    }
  }

  // Ramita de acebo: dos hojas y tres frutos rojos, centrada en (x, y)
  function holly(x, y, s = 1) {
    el("ellipse", { cx: x - 5 * s, cy: y - 1 * s, rx: 6 * s, ry: 2.6 * s, class: "holly", transform: `rotate(-22 ${x - 5 * s} ${y - 1 * s})` });
    el("ellipse", { cx: x + 5 * s, cy: y - 1 * s, rx: 6 * s, ry: 2.6 * s, class: "holly", transform: `rotate(22 ${x + 5 * s} ${y - 1 * s})` });
    for (const [dx, dy] of [[-1.8, -2.6], [1.8, -2.6], [0, -5]]) {
      el("circle", { cx: x + dx * s, cy: y + dy * s, r: 2 * s, class: "holly-berry" });
    }
    el("circle", { cx: x - 0.6 * s, cy: y - 5.6 * s, r: 0.7 * s, class: "gloss" });
  }

  // Luz de las velas sobre el glaseado (se apaga al soplar: clase "lit" en el <svg>)
  el("ellipse", { cx: 130, cy: 12, rx: 64, ry: 9, fill: "url(#candleLight)", class: "candlelight" });
}

// Árbol de Navidad (decoración "navidad"), en un <svg viewBox="0 0 80 150">.
// Se usa dos veces: el arbolito junto al pastel y el árbol grande de la portada "regalo",
// por eso los degradados llevan el id del <svg> como prefijo (si se repitieran, el
// navegador usaría siempre los del primero).
//
// Realismo: cuatro pisos de ramas que terminan en puntas, luz desde la izquierda
// (degradado de verde claro a oscuro), sombra de cada piso sobre el de abajo, trazos
// de agujas, nieve en las puntas, bolas con brillo y una estrella facetada de dos tonos.
// Las luces (clase "luz", con --i para encenderse en orden) y la estrella (clase
// "estrella") se animan desde estilos.css.
function drawTree(svg) {
  const NS = "http://www.w3.org/2000/svg";
  const id = svg.id || "arbol";
  const el = (tag, attrs, parent = svg) => {
    const node = document.createElementNS(NS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    parent.appendChild(node);
    return node;
  };

  // ---------- Degradados ----------
  const defs = el("defs", {});
  const grad = (tag, nombre, stops, attrs = {}) => {
    const g = el(tag, { id: `${id}-${nombre}`, ...attrs }, defs);
    for (const [offset, color, opacity = 1] of stops) {
      el("stop", { offset, style: `stop-color: ${color}; stop-opacity: ${opacity}` }, g);
    }
    return `url(#${id}-${nombre})`;
  };
  // Follaje: claro a la izquierda (de donde viene la luz), oscuro a la derecha
  const follaje = grad("linearGradient", "follaje", [
    [0, "color-mix(in srgb, var(--holly) 70%, #e8ffd8)"],
    [0.45, "var(--holly)"],
    [1, "var(--holly-deep)"]
  ]);
  const tronco = grad("linearGradient", "tronco", [
    [0, "color-mix(in srgb, var(--trunk) 70%, white)"],
    [1, "color-mix(in srgb, var(--trunk) 70%, black)"]
  ]);
  const bola = grad("radialGradient", "bola", [[0, "#fff", 0.75], [0.35, "#fff", 0], [1, "#000", 0.25]],
    { cx: "0.35", cy: "0.3", r: "0.75" });
  const brillo = grad("radialGradient", "brillo", [[0, "var(--flame)", 0.85], [1, "var(--flame)", 0]]);

  // ---------- Tronco ----------
  el("path", { d: "M35 126 L34 147 Q40 149 46 147 L45 126 Z", fill: tronco, class: "tronco-real" });

  // ---------- Pisos de ramas (de abajo arriba: los de arriba tapan a los de abajo) ----------
  // Cada piso: vértice arriba y borde inferior con "puntas" de ramas que caen un poco.
  const pisos = [
    { top: 66, bottom: 132, half: 38, puntas: 7 },
    { top: 46, bottom: 106, half: 31, puntas: 6 },
    { top: 28, bottom: 80, half: 23, puntas: 5 },
    { top: 14, bottom: 54, half: 15, puntas: 4 }
  ];
  function contorno({ top, bottom, half, puntas }, dy = 0) {
    const y0 = top + dy, y1 = bottom + dy;
    let d = `M40 ${y0} Q${40 + half * 0.45} ${y0 + (y1 - y0) * 0.55} ${40 + half} ${y1}`;
    // borde de abajo, de derecha a izquierda: cada punta baja y vuelve a subir
    const paso = (2 * half) / puntas;
    for (let k = 0; k < puntas; k++) {
      const xa = 40 + half - k * paso;
      const xb = xa - paso;
      d += ` Q${xa - paso * 0.5} ${y1 + 5} ${xb} ${y1 - (k === puntas - 1 ? 0 : 2.5)}`;
    }
    d += ` Q${40 - half * 0.45} ${y0 + (y1 - y0) * 0.55} 40 ${y0} Z`;
    return d;
  }
  pisos.forEach((p, i) => {
    el("path", { d: contorno(p), fill: follaje });
    // agujas: trazos cortos y oscuros en diagonal, repartidos por el piso
    for (let k = 0; k < 4 + i; k++) {
      const t = (k + 1) / (5 + i);
      const y = p.top + (p.bottom - p.top) * (0.35 + 0.55 * t);
      const ancho = p.half * ((y - p.top) / (p.bottom - p.top)) * 0.8;
      const x = 40 + (k % 2 ? 1 : -1) * ancho * (0.3 + 0.5 * ((k * 37) % 10) / 10);
      el("path", { d: `M${x} ${y} l${k % 2 ? 3 : -3} 3`, class: "aguja" });
    }
    // nieve en algunas puntas
    const paso = (2 * p.half) / p.puntas;
    for (let k = 0; k < p.puntas; k += 2) {
      const x = 40 + p.half - k * paso - paso * 0.5;
      el("ellipse", { cx: x, cy: p.bottom + 2.6, rx: paso * 0.28, ry: 1.3, class: "nieve-rama" });
    }
    // sombra que el piso de arriba (el siguiente de la lista) proyecta sobre este:
    // su misma silueta, corrida hacia abajo; luego ese piso se dibuja encima
    const siguiente = pisos[i + 1];
    if (siguiente) el("path", { d: contorno(siguiente, 4), class: "sombra-piso" });
  });

  // ---------- Guirnaldas de cuentas doradas ----------
  // Cada vuelta va de un borde del árbol al otro (más alta a la derecha, como si subiera
  // en espiral) y cae un poco al centro, que es el frente del cono. Se recorta con la
  // silueta del árbol para que nunca se salga de él.
  const silueta = el("clipPath", { id: `${id}-silueta` }, defs);
  pisos.forEach((p) => el("path", { d: contorno(p) }, silueta));

  // medio ancho del árbol a la altura y (el piso más ancho que pasa por ahí)
  const medioAncho = (y) => Math.max(0, ...pisos
    .filter((p) => y >= p.top && y <= p.bottom)
    .map((p) => p.half * ((y - p.top) / (p.bottom - p.top))));

  // [altura a la izquierda, altura a la derecha], de abajo arriba
  const vueltas = [[124, 112], [100, 89], [77, 66], [54, 46]];
  const curvas = vueltas.map(([yIzq, yDer]) => {
    const p0 = [40 - medioAncho(yIzq) * 0.95, yIzq];
    const p2 = [40 + medioAncho(yDer) * 0.95, yDer];
    const p1 = [40, Math.max(yIzq, yDer) + 8]; // la caída al frente
    return { p0, p1, p2 };
  });
  // punto de una curva cuadrática en t (0..1)
  const enCurva = ({ p0, p1, p2 }, t) => [0, 1].map((k) =>
    (1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * p1[k] + t ** 2 * p2[k]);

  const guirnaldas = el("g", { "clip-path": `url(#${id}-silueta)` });
  for (const c of curvas) {
    const d = `M${c.p0[0]} ${c.p0[1]} Q${c.p1[0]} ${c.p1[1]} ${c.p2[0]} ${c.p2[1]}`;
    el("path", { d, class: "guirnalda-cordon" }, guirnaldas);  // el hilo
    el("path", { d, class: "guirnalda-cuentas" }, guirnaldas); // las cuentas (trazo punteado redondo)
  }

  // ---------- Bolas con brillo ----------
  for (const [x, y, c] of [[24, 112, ""], [56, 120, "b2"], [44, 96, "b3"], [24, 86, "b2"],
                           [54, 78, ""], [34, 66, "b3"], [48, 52, "b2"], [30, 104, "b3"]]) {
    el("circle", { cx: x, cy: y, r: 3.3, class: `bola ${c}` });
    el("circle", { cx: x, cy: y, r: 3.3, fill: bola });
    el("rect", { x: x - 1, y: y - 4.6, width: 2, height: 1.6, class: "bola-gancho" });
  }

  // ---------- Luces colgadas de las guirnaldas ----------
  // Repartidas a lo largo de cada vuelta, de abajo arriba y de izquierda a derecha:
  // en ese orden se encienden (--i). Más luces en las vueltas largas de abajo.
  const porVuelta = [6, 5, 4, 3];
  let i = 0;
  curvas.forEach((c, v) => {
    const n = porVuelta[v];
    for (let k = 0; k < n; k++) {
      const [x, y] = enCurva(c, 0.12 + (0.76 * k) / (n - 1));
      el("circle", { cx: x, cy: y + 1.2, r: 2.3, class: `luz c${(i % 3) + 1}`, style: `--i: ${i}` });
      i++;
    }
  });
  // una más justo debajo de la estrella
  el("circle", { cx: 40, cy: 30, r: 2.1, class: `luz c${(i % 3) + 1}`, style: `--i: ${i}` });

  // ---------- Estrella facetada ----------
  // Cada punta se parte en dos triángulos (centro, punta, vértice interior): uno claro y
  // otro oscuro, como si la luz llegara de la izquierda. Encima, un halo de luz.
  const cx = 40, cy = 11, R = 9.5, r = 4;
  const g = el("g", { class: "estrella" });
  el("circle", { cx, cy, r: 15, fill: brillo, class: "estrella-halo" }, g);
  const punto = (k, rad) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
  };
  for (let k = 0; k < 10; k += 2) {
    const [px, py] = punto(k, R);
    const [ax, ay] = punto(k - 1, r);
    const [bx, by] = punto(k + 1, r);
    el("polygon", { points: `${cx},${cy} ${ax},${ay} ${px},${py}`, class: "faceta-clara" }, g);
    el("polygon", { points: `${cx},${cy} ${px},${py} ${bx},${by}`, class: "faceta-oscura" }, g);
  }
}
