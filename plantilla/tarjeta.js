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
if (esRegalo) $("cover").setAttribute("aria-label", "Abrir el regalo");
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
    if (TARJETA.final === "fuegos") Fuegos.start({ onBurst: playBoom });
    else launchConfetti();
    vibrate();
    cakeEl.classList.remove("lit");
    cakeEl.classList.add("celebrate"); // saltito del pastel (estilos.css)
    if (esNavidad) $("tree").classList.add("lit"); // se encienden las luces y la estrella
    // la foto cae cuando el árbol ya terminó de encenderse (luces y estrella, ~1,5 s)
    if (TARJETA.foto) fotoTimer = setTimeout(mostrarFoto, 1800);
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
const TURN_MS = reduceMotion ? 200 : esRegalo ? 1500 : 1100;
let resetTimer = null;
// Cuándo ya se ve el interior: el libro al terminar de girar; con el regalo, cuando la
// carta salió de la caja (ver retrasos en estilos.css).
const INTERIOR_MS = reduceMotion ? 50 : esRegalo ? 1300 : 900;
const conNieve = esRegalo && esNavidad;
let openTimer = null;
function openCard() {
  clearTimeout(resetTimer);
  card.classList.add("open");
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
  card.classList.remove("open");
  if (conNieve) Nieve.start(); // la escena vuelve: la nieve sigue cayendo
  stopSong();
  Fuegos.stop(); // si estaba la noche de fuegos, el fondo vuelve a la normalidad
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

// Canciones (campo "cancion" del JSON). Ambas son de dominio público.
// melodia: [nota, duración en pulsos]; pulso: segundos por pulso.
const CANCIONES = {
  // "Cumpleaños feliz"
  cumpleanos: {
    pulso: 0.42,
    timbre: "suave",
    melodia: [
      ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
      ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
      ["G4", .75], ["G4", .25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
      ["F5", .75], ["F5", .25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 2.5]
    ]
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
// que se apaga rápido, como una campanita.
function nota(freq, t, len, timbre) {
  const parciales = timbre === "campana" ? [[1, 0.2], [2, 0.07]] : [[1, 0.22]];
  for (const [mult, vol] of parciales) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = timbre === "campana" ? "sine" : "triangle";
    osc.frequency.value = freq * mult;
    const fin = timbre === "campana" ? Math.min(len * 0.95, 0.9) : len * 0.95;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + fin);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + len);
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
  const inicio = audioCtx.currentTime + 0.05;
  let t = inicio;
  for (const [n, dur] of cancion.melodia) {
    const len = dur * cancion.pulso;
    nota(NOTAS[n], t, len, cancion.timbre);
    t += len;
  }
  if (cancion.cascabeles) {
    // en cada pulso, más fuerte en el primero y tercero de cada compás
    for (let p = 0, tp = inicio; tp < t; p++, tp += cancion.pulso) {
      cascabel(tp, p % 2 === 0 ? 0.05 : 0.03);
    }
  }
  songTimer = setTimeout(stopSong, (t - audioCtx.currentTime) * 1000);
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

drawCake($("cake"), { decoracion: TARJETA.decoracion });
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
function ajustarTamano() {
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