// Nieve de la portada "regalo" con decoración "navidad": copos dibujados en un <canvas>.
//
// - La mayoría son copos suaves (círculos difuminados) de tamaños distintos: los grandes
//   parecen más cerca, así que caen más rápido y son más opacos (sensación de profundidad).
// - Unos pocos son cristales de seis puntas que giran despacio.
// - Cada copo se mece de lado a lado y hay un poco de viento.
// Los dibujos se preparan una vez en lienzos pequeños ("sprites") y luego solo se copian:
// así cada fotograma es barato aunque haya muchos copos.
// Uso: Nieve.start(canvas) para empezar (o reanudar) y Nieve.stop() para pausar.

const Nieve = (() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let canvas = null;
  let ctx = null;
  let copos = [];
  let rafId = null;
  let ultimo = 0;
  let ancho = 0;
  let alto = 0;

  // Sprite de copo suave: degradado radial blanco que se desvanece hacia el borde
  function spriteSuave(r) {
    const c = document.createElement("canvas");
    c.width = c.height = Math.ceil(r * 2);
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.8)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // Sprite de cristal: seis brazos con dos ramitas cada uno
  function spriteCristal(r) {
    const c = document.createElement("canvas");
    c.width = c.height = Math.ceil(r * 2 + 4);
    const g = c.getContext("2d");
    g.translate(c.width / 2, c.height / 2);
    g.strokeStyle = "rgba(255,255,255,0.95)";
    g.lineWidth = Math.max(1, r / 7);
    g.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -r);
      for (const pos of [0.45, 0.7]) { // ramitas en forma de V
        g.moveTo(0, -r * pos);
        g.lineTo(-r * 0.22, -r * (pos + 0.18));
        g.moveTo(0, -r * pos);
        g.lineTo(r * 0.22, -r * (pos + 0.18));
      }
      g.stroke();
      g.restore();
    }
    return c;
  }

  const SUAVES = [spriteSuave(2), spriteSuave(3.5), spriteSuave(5)];
  const CRISTALES = [spriteCristal(6), spriteCristal(9)];

  function nuevoCopo(enCualquierAltura) {
    const cristal = Math.random() < 0.12;
    const cerca = Math.random(); // 0 = lejos, 1 = cerca
    const sprite = cristal
      ? CRISTALES[cerca > 0.5 ? 1 : 0]
      : SUAVES[cerca < 0.5 ? 0 : cerca < 0.85 ? 1 : 2];
    return {
      sprite,
      cristal,
      x: Math.random() * ancho,
      y: enCualquierAltura ? Math.random() * alto : -sprite.height,
      vy: 14 + cerca * 34 + (cristal ? -6 : 0),      // px por segundo
      mecido: 6 + Math.random() * 14,                // amplitud del vaivén (px)
      fase: Math.random() * Math.PI * 2,
      ritmo: 0.6 + Math.random() * 1.1,              // velocidad del vaivén
      alfa: cristal ? 0.85 : 0.35 + cerca * 0.6,
      giro: Math.random() * Math.PI,
      vgiro: (Math.random() - 0.5) * 0.8             // radianes por segundo
    };
  }

  function medir() {
    const dpr = window.devicePixelRatio || 1;
    // clientWidth/Height: tamaño sin la reducción de escala de la tarjeta (--fit),
    // que es en el que se dibuja; getBoundingClientRect daría el tamaño ya reducido.
    ancho = canvas.clientWidth;
    alto = canvas.clientHeight;
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // densidad: un copo cada ~1800 px² de escena
    const total = Math.round((ancho * alto) / 1800);
    copos = Array.from({ length: total }, () => nuevoCopo(true));
  }

  function dibujar(t) {
    ctx.clearRect(0, 0, ancho, alto);
    for (const c of copos) {
      const x = c.x + Math.sin(t * c.ritmo + c.fase) * c.mecido;
      const w = c.sprite.width;
      ctx.globalAlpha = c.alfa;
      if (c.cristal) {
        ctx.save();
        ctx.translate(x, c.y);
        ctx.rotate(c.giro);
        ctx.drawImage(c.sprite, -w / 2, -w / 2);
        ctx.restore();
      } else {
        ctx.drawImage(c.sprite, x - w / 2, c.y - w / 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - ultimo) / 1000); // tope: si la pestaña se pausó, no salta
    ultimo = now;
    const viento = 8; // px por segundo hacia la derecha
    for (let i = 0; i < copos.length; i++) {
      const c = copos[i];
      c.y += c.vy * dt;
      c.x += viento * dt;
      c.giro += c.vgiro * dt;
      if (c.y > alto + c.sprite.height) copos[i] = nuevoCopo(false);
      else if (c.x > ancho + 20) c.x = -20;
    }
    dibujar(now / 1000);
    rafId = requestAnimationFrame(frame);
  }

  function start(el) {
    if (el && el !== canvas) {
      canvas = el;
      ctx = canvas.getContext("2d");
      medir();
      new ResizeObserver(medir).observe(canvas);
    }
    if (!canvas || rafId) return;
    if (reduceMotion) { dibujar(0); return; } // sin movimiento: nieve quieta
    ultimo = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  return { start, stop };
})();
