// Панорама с картой глубины: параллакс хребтов, туман в долинах, закат темнеет при прокрутке.
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0,1);}'
const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D photo, depth;
uniform vec2 cover, look;
uniform vec4 crop;
uniform float time, scroll, fade;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 19.) * .15; }
float dep(vec2 p){ return texture2D(depth, crop.xy + p * crop.zw).r; }

void main(){
  vec2 uv = vec2(.5, 1.) + (v - vec2(.5, 1.)) * cover * (1. - .04 * fade);
  vec2 shift = vec2(look.x * .022, look.y * .010 - scroll * .10) * fade;
  // идём от ближних слоёв к дальним: ближний хребет закрывает дальний
  vec2 q = uv; float d = 0.;
  for (int i = 0; i < 12; i++) {
    float layer = 1. - float(i) / 11.;
    q = uv + shift * layer;
    d = dep(q);
    if (d >= layer - .045) break;
  }
  vec3 c = texture2D(photo, q).rgb;
  float valley = smoothstep(.16, .42, d) * (1. - smoothstep(.5, .95, d));
  float mist = fbm(vec2(q.x * 5. + time * .035 + d * 3., q.y * 11. - time * .008));
  c = mix(c, vec3(.93, .60, .55), valley * smoothstep(.38, .85, mist) * .62 * fade);
  c *= mix(vec3(1), vec3(.34, .27, .42), scroll * .9);
  gl_FragColor = vec4(c, 1);
}`

const loadImage = (src) => { const img = new Image(); img.src = src; return img.decode().then(() => img) }

export async function startPeaks(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' })
  if (!gl) return
  const mobile = matchMedia('(max-width: 760px)').matches
  const [photo, depth] = await Promise.all([loadImage(mobile ? 'assets/ala-too-m.webp' : 'assets/ala-too.webp'), loadImage('assets/ala-too-depth.webp')])

  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)

  ;[photo, depth].forEach((img, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  })
  const u = (name) => gl.getUniformLocation(program, name)
  const U = { cover: u('cover'), look: u('look'), time: u('time'), scroll: u('scroll'), fade: u('fade') }
  gl.uniform1i(u('photo'), 0)
  gl.uniform1i(u('depth'), 1)
  // мобильная картинка вырезана из панорамы: 1050–2050 px из 2400
  gl.uniform4fv(u('crop'), mobile ? [1050 / 2400, 0, 1000 / 2400, 1] : [0, 0, 1, 1])

  let quality = Math.min(devicePixelRatio, 1.25)
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    canvas.width = w * quality
    canvas.height = h * quality
    gl.viewport(0, 0, canvas.width, canvas.height)
    const ratio = w / h / (photo.width / photo.height)
    gl.uniform2f(U.cover, Math.min(ratio, 1), Math.min(1 / ratio, 1))
  }
  new ResizeObserver(resize).observe(canvas)
  resize()

  const target = [0, 0]
  const look = [0, 0]
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    target[0] = e.clientX / innerWidth * 2 - 1
    target[1] = e.clientY / innerHeight * 2 - 1
  }, { passive: true })

  let frame = 0
  let start
  let last
  let slow = 0
  const draw = (now) => {
    start ??= now
    // слабое устройство: сначала снижаем разрешение, затем остаётся картинка из CSS.
    // интервалы больше 200 мс — это фоновая вкладка, а не медленная графика
    const gap = now - (last ?? now)
    last = now
    slow = gap > 32 && gap < 200 ? slow + 1 : Math.max(slow - 1, 0)
    if (slow > 40) {
      if (quality < 0.7) return canvas.remove()
      quality *= 0.6
      slow = 0
      resize()
    }
    const t = (now - start) / 1000
    look[0] += (target[0] - look[0]) * 0.05
    look[1] += (target[1] - look[1]) * 0.05
    gl.uniform2f(U.look, look[0] + Math.sin(t * 0.15) * 0.35, look[1])
    gl.uniform1f(U.time, t)
    gl.uniform1f(U.scroll, Math.min(scrollY / canvas.clientHeight, 1))
    gl.uniform1f(U.fade, 1 - (1 - Math.min(t / 2.5, 1)) ** 3)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    frame = requestAnimationFrame(draw)
  }
  // вне экрана не рисуем
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame)
    last = undefined
    if (e.isIntersecting) frame = requestAnimationFrame(draw)
  }).observe(canvas)
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); canvas.remove() })
  canvas.classList.add('on')
}
