// Comportamiento de la tarjeta: abrir/cerrar, velas, confeti, vibración y canción.
// Los textos de cada persona llegan en window.TARJETA desde datos.js, que
// preparar-sitio.ps1 genera a partir de personas/<persona>.json.

const TARJETA = window.TARJETA;
if (!TARJETA) {
  throw new Error("Falta datos.js: genera el sitio con preparar-sitio.ps1 <persona>.");
}

const $ = (id) => document.getElementById(id);
const card = $("card");
const cover = $("cover");
const wish = $("wish");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Contenido (textContent: el texto nunca se interpreta como HTML)
// "para <nombre>" va en la portada de libro y en la etiqueta del regalo (data-para)
document.querySelectorAll("[data-para]").forEach((el) => { el.textContent = "para " + TARJETA.nombre; });
// Portada y decoración elegidas en el JSON (el script las pone en <html data-...>)
const esRegalo = document.documentElement.dataset.portada === "regalo";
const esNavidad = document.documentElement.dataset.decoracion === "navidad";
const esSobre = document.documentElement.dataset.portada === "sobre";
const conFlores = document.documentElement.dataset.decoracion === "flores";
const finalFlores = TARJETA.final === "flores";
document.documentElement.dataset.final = TARJETA.final || "confeti"; // para estilos.css (foto entre flores)
if (esRegalo) $("cover").setAttribute("aria-label", "Abrir el regalo");
if (esSobre) {
  $("cover").setAttribute("aria-label", "Abrir la carta");
  // el sello de lacre lleva la inicial del nombre
  const inicial = TARJETA.nombre.trim().charAt(0).toUpperCase();
  document.querySelectorAll(".lacre-mitad").forEach((m) => { m.textContent = inicial; });
}
if (esSobre || conFlores || finalFlores) Flores.simbolos(); // girasoles y lirios (flores.js)
if (finalFlores) Flores.jardin($("jardin"));
$("greeting").textContent = TARJETA.saludo;
$("signature").textContent = TARJETA.firma;
for (const parrafo of TARJETA.mensaje) {
  const p = document.createElement("p");
  p.textContent = parrafo;
  $("body").appendChild(p);
}

// Foto opcional (campo "foto"): el script la deja limpia y reducida como foto.jpg.
// Aparece como polaroid al apagar las velas; tocándola se cierra.
const polaroid = $("polaroid");
let fotoTimer = null;
if (TARJETA.foto) {
  polaroid.hidden = false; // sigue invisible hasta tener la clase "visible"
  $("polaroidImg").src = "foto.jpg";
  $("polaroidImg").alt = "Foto de " + TARJETA.nombre + " con " + TARJETA.firma;
  $("polaroidPie").textContent = TARJETA.pieFoto || "";
  polaroid.addEventListener("click", ocultarFoto);
}
function mostrarFoto() {
  polaroid.classList.add("visible");
  card.classList.add("con-foto"); // atenúa la carta de atrás (estilos.css)
  polaroid.focus({ preventScroll: true });
}
function ocultarFoto() {
  clearTimeout(fotoTimer);
  polaroid.classList.remove("visible");
  card.classList.remove("con-foto");
}

// Velas: con "numero" (ej. 18) una vela por cifra; si no, "velas" velas normales.
const candlesEl = $("candles");
const cakeEl = $("cake");
const cifras = TARJETA.numero ? String(TARJETA.numero).split("") : null;
candlesEl.classList.toggle("numbers", !!cifras);
function buildCandles() {
  candlesEl.textContent = "";
  const total = cifras ? cifras.length : TARJETA.velas;
  for (let i = 0; i < total; i++) {
    const c = document.createElement("button");
    c.type = "button";
    c.className = "candle";
    if (cifras) {
      c.classList.add("digit");
      c.textContent = cifras[i];
      c.setAttribute("aria-label", "Apagar la vela del " + cifras[i]);
    } else {
      c.setAttribute("aria-label", "Apagar vela " + (i + 1));
    }
    const smoke = document.createElement("span");
    smoke.className = "smoke";
    c.appendChild(smoke);
    c.addEventListener("click", () => blowOut(c));
    candlesEl.appendChild(c);
  }
  wish.textContent = "Toca cada vela para apagarla.";
  wish.classList.remove("done");
  cakeEl.classList.add("lit"); // velas encendidas: su luz se refleja en el glaseado
  cakeEl.classList.remove("celebrate");
  $("tree").classList.remove("lit"); // el arbolito vuelve a quedar apagado
  $("gatito").classList.remove("feliz");
  card.classList.remove("florece"); // el jardín vuelve a guardarse
}

function blowOut(candle) {
  if (candle.classList.contains("out")) return;
  candle.classList.add("out");
  candle.setAttribute("aria-label", "Vela apagada");
  const left = candlesEl.querySelectorAll(".candle:not(.out)").length;
  if (left === 0) {
    wish.textContent = "¡Que se cumpla tu deseo!";
    wish.classList.add("done");
    // Final elegido en el JSON: "fuegos" (cielo estrellado y fuegos) o confeti (por defecto)
    // Final elegido en el JSON: "fuegos", "flores" (jardín y pétalos) o confeti (por defecto)
    if (TARJETA.final === "fuegos") Fuegos.start({ onBurst: playBoom });
    else if (finalFlores) {
      card.classList.add("florece");
      Flores.start($("petalos"), { reducido: reduceMotion });
    } else launchConfetti();
    if (conFlores) $("gatito").classList.add("feliz"); // el gato da un saltito
    vibrate();
    cakeEl.classList.remove("lit");
    cakeEl.classList.add("celebrate"); // saltito del pastel (estilos.css)
    if (esNavidad) $("tree").classList.add("lit"); // se encienden las luces y la estrella
    // la foto cae cuando el árbol ya terminó de encenderse (luces y estrella, ~1,5 s)
    // con el final "flores", cuando ya se abrieron (~1,9 s)
    if (TARJETA.foto) fotoTimer = setTimeout(mostrarFoto, finalFlores ? 2300 : 1800);
  } else {
    wish.textContent = left === 1 ? "Queda 1 vela." : "Quedan " + left + " velas.";
  }
}

// Vibración al saltar el confeti, solo en pantallas táctiles (celulares).
// Android la admite; Safari en iPhone no tiene esta API y simplemente no vibra.
function vibrate() {
  if (!("vibrate" in navigator) || !window.matchMedia("(pointer: coarse)").matches) return;
  try {
    navigator.vibrate([90, 50, 140]); // vibra, pausa, vibra
  } catch (e) {
    // algunos navegadores o marcos incrustados la bloquean: no pasa nada
  }
}

// Abrir / cerrar
// Cuánto tarda en cerrarse la portada (igual que sus transiciones en estilos.css):
// el libro gira en 1,1 s; el regalo (carta, caja, tapa, lazo, regreso a la base) en ~1,35 s.
// El sobre: la tarjeta se dobla, la carta entra, la solapa cierra y el sello se pega (~2,25 s).
const TURN_MS = reduceMotion ? 200 : esRegalo ? 1500 : esSobre ? 2350 : 1100;
let resetTimer = null;
// Cuándo ya se ve el interior: el libro al terminar de girar; con el regalo, cuando la
// carta salió de la caja (ver retrasos en estilos.css).
const INTERIOR_MS = reduceMotion ? 50 : esRegalo ? 1300 : esSobre ? 2400 : 900;
const conNieve = esRegalo && esNavidad;
let openTimer = null;
function openCard() {
  clearTimeout(resetTimer);
  card.classList.add("open");
  if (esSobre) abrirCarta();
  playSong();
  openTimer = setTimeout(() => {
    const first = candlesEl.querySelector(".candle");
    if (first) first.focus({ preventScroll: true });
    if (conNieve) Nieve.stop(); // la escena ya no se ve: no gastar batería dibujando nieve
  }, INTERIOR_MS);
}
function closeCard() {
  clearTimeout(openTimer);
  ocultarFoto();
  if (esSobre) cerrarCarta(); // antes de quitar "open": copia la tarjeta tal como se ve
  card.classList.remove("open");
  if (conNieve) Nieve.start(); // la escena vuelve: la nieve sigue cayendo
  stopSong();
  Fuegos.stop(); // si estaba la noche de fuegos, el fondo vuelve a la normalidad
  Flores.stop();  // y si estaban cayendo pétalos, se detienen
  cover.focus({ preventScroll: true });
  // Reencender las velas cuando la portada ya tapó el interior, no a la vista
  resetTimer = setTimeout(buildCandles, TURN_MS);
}
cover.addEventListener("click", openCard);
// Cerrar: un clic en cualquier parte del interior, salvo en una vela (esas se apagan).
$("inside").addEventListener("click", (e) => {
  if (!card.classList.contains("open") || e.target.closest(".candle")) return;
  closeCard();
});
// Con teclado: Escape cierra.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && card.classList.contains("open")) closeCard();
});

// Canción (sintetizada con Web Audio). Los navegadores solo dejan sonar audio
// después de un gesto del usuario; por eso arranca en el mismo clic que abre la tarjeta
// y se detiene al cerrarla.
let audioCtx = null;
let master = null;   // ganancia de la reproducción actual; desconectarla la silencia
let songTimer = null;

function stopSong() {
  clearTimeout(songTimer);
  if (master) {
    const m = master;
    m.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03); // fundido corto, sin "clic"
    setTimeout(() => m.disconnect(), 200);
    master = null;
  }
}

// Frecuencias (Hz) de las notas que usan las canciones
const NOTAS = {
  G4: 392, A4: 440, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99
};
const CUMPLEANOS = [
  ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
  ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
  ["G4", .75], ["G4", .25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
  ["F5", .75], ["F5", .25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 2.5]
];

// Canciones (campo "cancion" del JSON). Ambas son de dominio público.
// melodia: [nota, duración en pulsos]; pulso: segundos por pulso.
const CANCIONES = {
  // "Cumpleaños feliz"
  cumpleanos: {
    pulso: 0.42,
    timbre: "suave",
    melodia: CUMPLEANOS
  },
  // "Cumpleaños feliz" como caja musical: una octava más aguda, notas que suenan como
  // púas de metal (tono puro con armónicos que se apagan solos) y un poco de eco.
  cajamusical: {
    pulso: 0.46,
    timbre: "caja",
    octava: 2,
    eco: true,
    melodia: CUMPLEANOS
  },
  // "Jingle Bells" (estribillo, J. L. Pierpont, 1857), con campanitas y cascabeles
  navidad: {
    pulso: 0.3,
    timbre: "campana",
    cascabeles: true,
    melodia: [
      ["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["E5", 1], ["E5", 2],
      ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", .5], ["E5", 4],
      ["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", .5], ["F5", 1], ["E5", 1], ["E5", 1], ["E5", .5], ["E5", .5],
      ["E5", 1], ["D5", 1], ["D5", 1], ["E5", 1], ["D5", 2], ["G5", 2],
      ["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["E5", 1], ["E5", 2],
      ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", .5], ["E5", 4],
      ["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", .5], ["F5", 1], ["E5", 1], ["E5", 1], ["E5", .5], ["E5", .5],
      ["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1], ["C5", 4]
    ]
  }
};

// 1 s de ruido blanco, se crea una vez: lo usan los cascabeles y los fuegos
let noiseBuffer = null;
function getNoise() {
  if (!noiseBuffer) {
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

// Una nota. "suave": triángulo (la de siempre). "campana": tono puro más su octava,
// que se apaga rápido, como una campanita. "caja": púa de caja musical: el tono, unos
// armónicos inarmónicos (como una lámina de metal) y una cola larga que se apaga sola.
const PARCIALES = {
  suave: [[1, 0.22]],
  campana: [[1, 0.2], [2, 0.07]],
  caja: [[1, 0.17], [2.76, 0.045], [5.4, 0.018]]
};
function nota(freq, t, len, timbre) {
  const parciales = PARCIALES[timbre] || PARCIALES.suave;
  for (const [mult, vol] of parciales) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = timbre === "suave" ? "triangle" : "sine";
    osc.frequency.value = freq * mult;
    const fin = timbre === "campana" ? Math.min(len * 0.95, 0.9)
      : timbre === "caja" ? 1.6 / Math.sqrt(mult) // los armónicos altos se apagan antes
      : len * 0.95;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + fin);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + Math.max(len, fin));
  }
}

// Cascabeles de trineo: un chasquido agudo y corto de ruido
function cascabel(t, vol) {
  const src = audioCtx.createBufferSource();
  src.buffer = getNoise();
  const filtro = audioCtx.createBiquadFilter();
  filtro.type = "highpass";
  filtro.frequency.value = 7000;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  src.connect(filtro).connect(gain).connect(master);
  src.start(t, Math.random() * 0.8, 0.1);
}

function playSong() {
  stopSong();
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume();
  } catch (e) {
    return;
  }
  master = audioCtx.createGain();
  master.connect(audioCtx.destination);
  const cancion = CANCIONES[TARJETA.cancion] || CANCIONES.cumpleanos;
  if (cancion.eco) {
    // eco suave: la señal vuelve 0,23 s después, cada vez más baja (como en una sala)
    const retraso = audioCtx.createDelay(1);
    const vuelta = audioCtx.createGain();
    retraso.delayTime.value = 0.23;
    vuelta.gain.value = 0.28;
    master.connect(retraso).connect(vuelta).connect(retraso);
    vuelta.connect(audioCtx.destination);
  }
  const inicio = audioCtx.currentTime + 0.05;
  let t = inicio;
  for (const [n, dur] of cancion.melodia) {
    const len = dur * cancion.pulso;
    nota(NOTAS[n] * (cancion.octava || 1), t, len, cancion.timbre);
    t += len;
  }
  if (cancion.cascabeles) {
    // en cada pulso, más fuerte en el primero y tercero de cada compás
    for (let p = 0, tp = inicio; tp < t; p++, tp += cancion.pulso) {
      cascabel(tp, p % 2 === 0 ? 0.05 : 0.03);
    }
  }
  const cola = cancion.timbre === "caja" ? 1.8 : 0; // deja sonar la última nota y su eco
  songTimer = setTimeout(stopSong, (t - audioCtx.currentTime + cola) * 1000);
}

// Sonido de los estallidos de los fuegos (también sintetizado). Mientras la canción
// suena (master != null) van de fondo, más bajos que ella; cuando termina, suenan fuerte.
// Las notas de la canción llegan a 0.22, así que 0.07 queda claramente por debajo.
const BOOM_VOL_CON_CANCION = 0.07;
const BOOM_VOL_SOLO = 0.45;

function playBoom(posX) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return; // sin Web Audio: fuegos sin sonido
  }
  const noise = getNoise();
  const vol = (master ? BOOM_VOL_CON_CANCION : BOOM_VOL_SOLO) * (0.75 + Math.random() * 0.5);
  const t = audioCtx.currentTime;

  // Se oye a la izquierda o a la derecha según dónde estalla
  const out = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : audioCtx.createGain();
  if (out.pan) out.pan.value = (posX * 2 - 1) * 0.6;
  out.connect(audioCtx.destination);

  // 1. Golpe grave: tono que cae de 110 a 40 Hz
  const thump = audioCtx.createOscillator();
  const thumpGain = audioCtx.createGain();
  thump.frequency.setValueAtTime(110, t);
  thump.frequency.exponentialRampToValueAtTime(40, t + 0.3);
  thumpGain.gain.setValueAtTime(vol, t);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  thump.connect(thumpGain).connect(out);
  thump.start(t);
  thump.stop(t + 0.5);

  // 2. Estruendo: ruido que se oscurece y se apaga
  const boom = audioCtx.createBufferSource();
  boom.buffer = noise;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2200, t);
  filter.frequency.exponentialRampToValueAtTime(250, t + 0.9);
  const boomGain = audioCtx.createGain();
  boomGain.gain.setValueAtTime(0, t);
  boomGain.gain.linearRampToValueAtTime(vol, t + 0.01);
  boomGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
  boom.connect(filter).connect(boomGain).connect(out);
  boom.start(t);
  boom.stop(t + 1.1);

  // 3. A veces, chisporroteo: chasquidos cortos y agudos que llegan después
  if (Math.random() < 0.5) {
    for (let i = 0; i < 10; i++) {
      const at = t + 0.3 + Math.random() * 0.7;
      const crackle = audioCtx.createBufferSource();
      crackle.buffer = noise;
      const high = audioCtx.createBiquadFilter();
      high.type = "highpass";
      high.frequency.value = 3000;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(vol * 0.5, at);
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.04);
      crackle.connect(high).connect(g).connect(out);
      crackle.start(at, Math.random() * 0.9, 0.05);
    }
  }
}

// Confeti
const canvas = $("confetti");
const ctx = canvas.getContext("2d");
const css = getComputedStyle(document.documentElement);
const colors = ["--accent", "--marigold", "--mint", "--paper"].map((v) => css.getPropertyValue(v).trim());
let pieces = [];
let rafId = null;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);
resize();

function launchConfetti() {
  const count = reduceMotion ? 40 : 160;
  for (let i = 0; i < count; i++) {
    pieces.push({
      x: innerWidth / 2 + (Math.random() - 0.5) * 80,
      y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 12 - 4,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length],
      life: 0
    });
  }
  if (!rafId) rafId = requestAnimationFrame(tick);
}

function tick() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of pieces) {
    p.vy += 0.28;
    p.vx *= 0.99;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.life++;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life * 0.1)));
    ctx.restore();
  }
  pieces = pieces.filter((p) => p.y < innerHeight + 40);
  rafId = pieces.length ? requestAnimationFrame(tick) : null;
  if (!rafId) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

drawCake($("cake"), { decoracion: TARJETA.decoracion }); // con "flores" usa los símbolos de flores.js
if (esNavidad) drawTree($("tree"));
if (conNieve) {
  drawTree($("treeBig")); // el árbol grande de la portada, siempre encendido
  Nieve.start($("snow"));
}
buildCandles();

// Que la tarjeta quepa entera en la pantalla, sin scroll vertical ni horizontal.
// Si (aun con el diseño compacto de pantallas bajas) es más alta o más ancha que el
// espacio libre, se reduce con --fit (transform: scale en .stage, ver estilos.css).
// offsetWidth/offsetHeight miden el tamaño sin escalar, así que el cálculo no se
// retroalimenta. Se recalcula al girar el celular, al cambiar el tamaño y al cargar
// las fuentes (que cambian el alto del texto).
// ---------- Portada "sobre": la carta doblada que se abre ----------
// La carta que sale del sobre (.sobre-carta) es la tarjeta doblada por la mitad. Ya afuera,
// .despliegue (dos mitades con una copia visual del interior) toma su sitio y su tamaño,
// la mitad de arriba gira sobre el doblez y todo crece hasta el tamaño real. Al terminar se
// muestra el interior de verdad (clase "desplegada"), idéntico a la copia. Al cerrar, al revés.
const despliegue = $("despliegue");
const mitadArriba = despliegue.querySelector(".arriba");
let carta = null;          // dónde queda la carta fuera del sobre (medirCarta)
let desplegarTimer = null;
const APARECE_MS = 1350;   // cuando la carta ya salió (estilos.css: sube de 0,8 s a 1,4 s)

// Sitio y tamaño de la carta ya fuera del sobre, relativos a la tarjeta. Se mide con
// offsetTop/offsetWidth, que no incluyen transformaciones (ni el --fit de ajustarTamano).
function medirCarta() {
  if (!esSobre) return;
  const sobre = document.querySelector(".sobre");
  const papel = document.querySelector(".sobre-carta");
  const inside = $("inside");
  const subida = 0.68; // translateY(-68%) de .card.open .sobre-carta
  carta = {
    left: sobre.offsetLeft - sobre.offsetWidth / 2 + papel.offsetLeft,   // el sobre va centrado con translate(-50%, -50%)
    top: sobre.offsetTop - sobre.offsetHeight / 2 + papel.offsetTop - subida * papel.offsetHeight,
    w: papel.offsetWidth,
    h: papel.offsetHeight,
  };
  despliegue.style.width = inside.offsetWidth + "px";
  despliegue.style.height = inside.offsetHeight + "px";
}

// Transformación que convierte la tarjeta doblada (su mitad de abajo, con la de arriba
// volteada encima) en el rectángulo de la carta que sale del sobre.
function doblada() {
  const iw = despliegue.offsetWidth, ih = despliegue.offsetHeight;
  const sx = carta.w / iw, sy = carta.h / (ih / 2);
  return `translate(${carta.left}px, ${carta.top - (ih / 2) * sy}px) scale(${sx}, ${sy})`;
}

// Copia el interior tal como se ve ahora (velas encendidas o apagadas) en las dos mitades.
// Sin ids (no pueden repetirse) e inerte: es solo imagen, no se puede tocar ni leer.
function copiarInterior() {
  const inside = $("inside");
  despliegue.querySelectorAll(".copia").forEach((hueco, i) => {
    hueco.textContent = "";
    const copia = inside.cloneNode(true);
    copia.removeAttribute("id");
    copia.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    copia.classList.add("inside-copia");
    copia.inert = true;
    copia.style.width = inside.offsetWidth + "px";
    copia.style.height = inside.offsetHeight + "px";
    hueco.style.top = i === 0 ? -(inside.offsetHeight / 2) + "px" : "0"; // la primera es la mitad de abajo
    hueco.appendChild(copia);
  });
}

function detenerDespliegue() {
  clearTimeout(desplegarTimer);
  for (const a of despliegue.getAnimations({ subtree: true })) a.cancel();
}

function abrirCarta() {
  detenerDespliegue();
  if (reduceMotion) { card.classList.add("desplegada"); return; }
  medirCarta();
  copiarInterior();
  const plegada = doblada();
  // visible desde que la carta salió hasta que la reemplaza el interior real
  despliegue.animate([{ opacity: 1 }, { opacity: 1 }], { delay: APARECE_MS, duration: 1100 });
  despliegue.animate([{ transform: plegada }, { transform: "none" }],
    { delay: APARECE_MS, duration: 1000, easing: "cubic-bezier(0.45, 0.05, 0.25, 1)", fill: "both" });
  mitadArriba.animate([{ transform: "rotateX(-180deg)" }, { transform: "rotateX(0deg)" }],
    { delay: APARECE_MS + 120, duration: 880, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "both" });
  desplegarTimer = setTimeout(() => card.classList.add("desplegada"), APARECE_MS + 1000);
}

function cerrarCarta() {
  detenerDespliegue();
  if (reduceMotion) { card.classList.remove("desplegada"); return; }
  medirCarta();
  copiarInterior();
  card.classList.remove("desplegada");
  // se dobla (0 s) y se encoge hasta ser la carta (0,25 s); a los 0,85 s la carta del sobre la reemplaza
  despliegue.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 850 });
  mitadArriba.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-180deg)" }],
    { duration: 550, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "both" });
  despliegue.animate([{ transform: "none" }, { transform: doblada() }],
    { delay: 250, duration: 600, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "both" });
}

function ajustarTamano() {
  medirCarta();
  const stage = document.querySelector(".stage");
  const raiz = getComputedStyle(document.documentElement);
  const cuerpo = getComputedStyle(document.body);
  const libreAlto = innerHeight
    - parseFloat(raiz.paddingTop) - parseFloat(raiz.paddingBottom)       // muesca del celular
    - parseFloat(cuerpo.paddingTop) - parseFloat(cuerpo.paddingBottom);
  const libreAncho = innerWidth - parseFloat(cuerpo.paddingLeft) - parseFloat(cuerpo.paddingRight);
  const fit = Math.min(1, libreAlto / stage.offsetHeight, libreAncho / stage.offsetWidth);
  stage.style.setProperty("--fit", fit.toFixed(3));
}
addEventListener("resize", ajustarTamano);
new ResizeObserver(ajustarTamano).observe(card);
document.fonts.ready.then(ajustarTamano);
ajustarTamano();