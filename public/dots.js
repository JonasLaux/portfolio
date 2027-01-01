// The browser's half. All pictures and movement are Blood, compiled to dots.wasm.
// This file only does what Blood can't reach: the screen, the mouse and the scroll position.
const canvas = document.querySelector('canvas'), sections = [...document.querySelectorAll('main > *')];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)');
const isPhone = () => innerWidth <= 832; // same width as in style.css and sheet.blood
let lit = -1, dots;

/* ---------- The sentence you are reading is lit, and the dots become what it is about ---------- */
function read() {
  const eye = innerHeight * (isPhone() ? 0.68 : 0.5);
  const away = sections.map((el) => { const b = el.getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - eye); });
  const best = away.indexOf(Math.min(...away));
  if (best === lit) return;
  const way = best > lit ? 1 : -1;
  lit = best;
  sections.forEach((el, i) => { el.classList.toggle('lit', i === lit); el.classList.toggle('past', i < lit); });
  dots?.show(way);
}

/* ---------- The joke types itself once ---------- */
function tellJoke() {
  if (calm.matches) return;
  const joke = sections[0], bits = [...joke.querySelectorAll('ins i')];
  joke.style.minHeight = joke.offsetHeight + 'px'; // nothing below may jump while it types
  joke.classList.add('typing');
  for (const b of bits) b.hidden = true;
  setTimeout(() => joke.classList.remove('typing'), 1100);
  bits.forEach((b, i) => setTimeout(() => { b.hidden = false; if (i === bits.length - 1) joke.style.minHeight = ''; }, 1480 + i * 130));
}

/* ---------- Drawing: one WebGL call for all dots ---------- */
function pen() {
  const gl = canvas.getContext('webgl', { antialias: false }), prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, `attribute vec4 d; uniform vec3 v; varying float a, r;
      void main() { gl_Position = vec4(d.x / v.x * 2. - 1., 1. - d.y / v.y * 2., 0, 1); r = max(d.z * v.z, 1.) + 1.; gl_PointSize = r; a = d.w * min(d.z * v.z, 1.); }`],
    [gl.FRAGMENT_SHADER, `precision mediump float; uniform vec3 c; varying float a, r;
      void main() { float k = a * clamp(r * (.5 - length(gl_PointCoord - .5)), 0., 1.); gl_FragColor = vec4(c * k, k); }`],
  ]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.bindAttribLocation(prog, 0, 'd'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    size() { const k = Math.min(devicePixelRatio, 2); canvas.width = innerWidth * k; canvas.height = innerHeight * k; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform3f(gl.getUniformLocation(prog, 'v'), innerWidth, innerHeight, k); },
    ink() { const [r, g, b] = pixels(1, 1, (c) => { c.fillStyle = getComputedStyle(canvas).color; c.fillRect(0, 0, 1, 1); }); gl.uniform3f(gl.getUniformLocation(prog, 'c'), r / 255, g / 255, b / 255); },
    draw(numbers) { gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, numbers.length / 4); },
  };
}
function pixels(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
  c.imageSmoothingQuality = 'high'; draw(c);
  return c.getImageData(0, 0, w, h).data;
}

/* ---------- The Blood side: it keeps the dots, we hand in the time and get back where to draw ---------- */
function bloodDots(blood, photo) {
  const wide = 900, me = photo ? pixels(wide, Math.round(wide * photo.height / photo.width), (c) => c.drawImage(photo, 0, 0, c.canvas.width, c.canvas.height)) : [];
  const mePlace = me.length && blood.blood_alloc(me.length, 16) >>> 0;
  new Uint8Array(blood.memory.buffer).set(me, mePlace);
  const gl = pen(), look = { x: 0, y: 0 };
  let sheet, count, place, last, picture;
  const paint = (now) => {
    blood.dots_draw(sheet, now / 1000, Math.min((now - last) / 1000, 0.034), look.x, look.y, calm.matches, place, count * 4);
    last = now;
    gl.draw(new Float32Array(blood.memory.buffer, place, count * 4));
  };
  const show = (way) => {
    picture = sections[lit].dataset.picture;
    blood.dots_show(sheet, picture, way, mePlace, me.length, wide, dark.matches);
    if (calm.matches) paint(performance.now());
  };
  const build = () => {
    if (sheet) { blood.dots_close(sheet); blood.blood_free(place, count * 16); }
    sheet = blood.dots_open(innerWidth, innerHeight, BigInt(Date.now()));
    count = blood.dots_count(sheet);
    place = blood.blood_alloc(count * 16, 16) >>> 0;
    last = performance.now();
    gl.size(); gl.ink(); show(1);
  };
  build();
  requestAnimationFrame(function loop(now) { if (!calm.matches) paint(now); requestAnimationFrame(loop); });

  let later, before = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === before && isPhone()) return; // phones resize when the address bar hides
    before = innerWidth; clearTimeout(later); later = setTimeout(build, 120);
  });
  dark.addEventListener('change', () => { gl.ink(); show(1); });
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { look.x = e.clientX / innerWidth - 0.5; look.y = e.clientY / innerHeight - 0.5; } });
  document.documentElement.addEventListener('pointerleave', () => { look.x = look.y = 0; });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('a') && !calm.matches) blood.dots_hit(sheet, e.clientX); });
  return { show(way) { if (sections[lit].dataset.picture !== picture) show(way); } };
}

async function start() {
  const load = async (src) => { const photo = new Image(); photo.src = src; await photo.decode(); return photo; };
  const [{ instance }, photo] = await Promise.all([
    WebAssembly.instantiateStreaming(fetch('dots.wasm')),
    load('me.webp').catch(() => load('me.webp?again')).catch(() => null), // one more try, then Blood shows the drop instead
    document.fonts.load('600 20px "Familjen Grotesk"'),
  ]);
  instance.exports.__wasm_call_ctors?.();
  tellJoke();
  dots = bloodDots(instance.exports, photo);
}

read();
addEventListener('scroll', read, { passive: true });
addEventListener('resize', read);
addEventListener('focusin', (e) => { if (e.target.matches('main a:focus-visible')) e.target.closest('main > *').scrollIntoView({ block: 'center' }); });
start();
