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
function drawCake(svg, opciones = {}) {
  const navidad = opciones.decoracion === "navidad";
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

// Arbolito de Navidad (decoración "navidad"), en un <svg viewBox="0 0 80 150">.
// Las luces (clase "luz") llevan --i para encenderse una tras otra y la estrella
// (clase "estrella") brilla al final; las animaciones están en estilos.css.
function drawTree(svg) {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent = svg) => {
    const node = document.createElementNS(NS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    parent.appendChild(node);
    return node;
  };

  el("rect", { x: 34, y: 128, width: 12, height: 18, rx: 2, class: "tronco" });

  // Tres pisos de follaje (de abajo arriba); la mitad izquierda más clara da volumen
  const pisos = [
    { top: 70, bottom: 132, half: 38 },
    { top: 42, bottom: 98, half: 30 },
    { top: 16, bottom: 66, half: 21 }
  ];
  for (const p of pisos) {
    el("path", { d: `M40 ${p.top} L${40 + p.half} ${p.bottom} Q40 ${p.bottom + 6} ${40 - p.half} ${p.bottom} Z`, class: "follaje-sombra" });
    el("path", { d: `M40 ${p.top} L40 ${p.bottom + 3} Q${40 - p.half * 0.5} ${p.bottom + 4} ${40 - p.half} ${p.bottom} Z`, class: "follaje" });
  }

  // Guirnaldas doradas en diagonal
  el("path", { d: "M20 120 Q44 118 66 104", class: "guirnalda" });
  el("path", { d: "M24 88 Q42 86 58 76", class: "guirnalda" });
  el("path", { d: "M30 58 Q42 56 52 48", class: "guirnalda" });

  // Bolas fijas
  for (const [x, y, c] of [[30, 112, ""], [56, 122, "b2"], [46, 92, "b3"], [28, 80, "b2"], [52, 64, ""], [36, 50, "b3"]]) {
    el("circle", { cx: x, cy: y, r: 3.4, class: `bola ${c}` });
  }

  // Luces, numeradas de abajo arriba para encenderse en ese orden
  const luces = [
    [18, 128], [32, 124], [46, 120], [60, 112], [70, 106],
    [24, 96], [38, 90], [50, 84], [60, 78],
    [30, 64], [42, 58], [50, 52],
    [36, 38], [44, 32]
  ];
  luces.forEach(([x, y], i) => {
    el("circle", { cx: x, cy: y, r: 2.2, class: `luz c${(i % 3) + 1}`, style: `--i: ${i}` });
  });

  // Estrella de 5 puntas en la punta
  const puntas = [];
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? 9 : 4;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    puntas.push(`${(40 + r * Math.cos(a)).toFixed(1)},${(12 + r * Math.sin(a)).toFixed(1)}`);
  }
  el("polygon", { points: puntas.join(" "), class: "estrella" });
}