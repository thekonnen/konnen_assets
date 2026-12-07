// Animação Canvas 2D do wordmark "konnen.": a bolinha quica sobre cada letra e cai onde fica o ponto final.
// Usa konnen-wordmark-sans-color-square.png (686×686). O ponto é apagado da imagem e redesenhado como círculo.
// KonnenWordmarkBounce.load(src) -> { duration, draw(ctx, x, y, size, ms) }  (x, y, size = quadrado de destino)
(() => {
  const SRC = 686;
  const DOT = { cx: 662, cy: 391, r: 18.5, color: 'rgb(85,106,36)' };
  // Topo de cada letra (centro x, y do topo) na imagem original: k, o, n, n, e, n.
  const LETTERS = [[55, 275], [155, 307], [261, 307], [373, 306], [479, 307], [586, 307]];
  const ENTRY = 360, HOP = 290, FALL = 400, SETTLE = 240, HOLD = 500;
  const duration = ENTRY + HOP * (LETTERS.length - 1) + FALL + SETTLE + HOLD;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const arc = (a, b, u, peak) => lerp(a, b, u) - 4 * peak * u * (1 - u);

  // Retorna { x, y (centro), squash (0..1), land (ms desde o último toque) } em coordenadas da imagem.
  function dotAt(ms) {
    const r = DOT.r, tops = LETTERS.map(([x, y]) => [x, y - r]);
    let t = ms;
    if (t < ENTRY) {
      const u = clamp(t / ENTRY);
      return { x: tops[0][0], y: lerp(-80, tops[0][1], u * u), land: -1 };
    }
    t -= ENTRY;
    for (let i = 0; i < tops.length - 1; i++) {
      if (t < HOP) {
        const u = t / HOP, [x0, y0] = tops[i], [x1, y1] = tops[i + 1];
        return { x: lerp(x0, x1, u), y: arc(y0, y1, u, 70), land: i === 0 || u > 0 ? -1 : t };
      }
      t -= HOP;
    }
    const last = tops[tops.length - 1], endY = DOT.cy;
    if (t < FALL) {
      const u = t / FALL;
      return { x: lerp(last[0], DOT.cx, u), y: arc(last[1], endY, u, 45), land: -1 };
    }
    t -= FALL;
    if (t < SETTLE) return { x: DOT.cx, y: endY - 4 * 14 * (t / SETTLE) * (1 - t / SETTLE), land: -1 };
    return { x: DOT.cx, y: endY, land: -1 };
  }

  // Instantes de pouso (ms) para achatar a bolinha.
  const landings = [ENTRY];
  for (let i = 1; i < LETTERS.length; i++) landings.push(ENTRY + HOP * i);
  landings.push(ENTRY + HOP * (LETTERS.length - 1) + FALL, ENTRY + HOP * (LETTERS.length - 1) + FALL + SETTLE);

  function squashAt(ms) {
    let s = 0;
    for (const L of landings) {
      const d = ms - L;
      if (d >= 0 && d < 160) s = Math.max(s, 0.28 * Math.exp(-d / 45) * (d < 40 ? d / 40 : 1));
    }
    return s;
  }

  async function load(src) {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(`Não foi possível carregar ${src}`));
      i.src = src;
    });
    const text = document.createElement('canvas');
    text.width = text.height = SRC;
    const g = text.getContext('2d');
    g.drawImage(img, 0, 0, SRC, SRC);
    g.clearRect(DOT.cx - DOT.r - 4, DOT.cy - DOT.r - 4, DOT.r * 2 + 8, DOT.r * 2 + 8);

    function draw(ctx, x, y, size, ms) {
      const k = size / SRC, t = clamp(ms, 0, duration);
      ctx.drawImage(text, x, y, size, size);
      if (ms <= 0) return; // antes de começar, a bolinha ainda está fora de cena
      const p = dotAt(t), sq = squashAt(t);
      const sx = 1 + sq, sy = 1 - sq;
      ctx.save();
      ctx.translate(x + p.x * k, y + (p.y + DOT.r) * k); // âncora na base: achata contra a letra
      ctx.scale(sx, sy);
      ctx.fillStyle = DOT.color;
      ctx.beginPath();
      ctx.arc(0, -DOT.r * k, DOT.r * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return { duration, draw };
  }

  window.KonnenWordmarkBounce = { load, duration, DOT, LETTERS };
})();
