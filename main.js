import { BRANDS, buildMessage, whatsappUrl } from './message.js'

const $ = (s) => document.querySelector(s)
const motion = matchMedia('(prefers-reduced-motion: no-preference)').matches
document.documentElement.classList.add('js')

// Экран: китайский слой — копия русского с текстами из data-zh
const screen = $('#screen')
const wipe = $('#wipe')
const zh = $('#ui-ru').cloneNode(true)
zh.removeAttribute('id')
zh.classList.add('ui-zh')
zh.lang = 'zh-CN'
zh.setAttribute('aria-hidden', 'true')
zh.querySelectorAll('[data-zh]').forEach((el) => { el.textContent = el.dataset.zh })
$('#ui-ru').after(zh)

const setWipe = (v) => {
  wipe.value = v
  screen.style.setProperty('--x', `${v}%`)
  wipe.setAttribute('aria-valuetext', `Переведено ${Math.round(v)}%`)
  $('#hint').textContent = v > 97 ? 'Готово. Так же будет и в вашей машине' : 'Потяните по экрану, чтобы перевести его'
}
let frame
wipe.addEventListener('input', () => { cancelAnimationFrame(frame); setWipe(wipe.value) })
wipe.addEventListener('pointerdown', () => cancelAnimationFrame(frame))

if (motion) {
  let start
  setWipe(0)
  const step = (now) => {
    start ??= now + 500
    const t = Math.min(Math.max((now - start) / 1700, 0), 1)
    setWipe(58 * (1 - (1 - t) ** 4))
    if (t < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

// Шапка получает фон, когда до неё доходит заголовок
new IntersectionObserver(([e]) => $('.top').classList.toggle('solid', e.intersectionRatio < 1), { rootMargin: '-72px 0px 0px', threshold: 1 }).observe($('h1'))

// Этапы появляются один раз, когда список виден
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return
  e.target.classList.add('in')
  io.disconnect()
}, { threshold: 0.25 }).observe($('.steps ol'))

// Горы: без WebGL, при экономии трафика или движения остаётся обычная картинка
if (motion && !navigator.connection?.saveData) import('./peaks.js').then(({ startPeaks }) => startPeaks($('.peaks'))).catch(() => {})

// Заявка
const form = $('#form')
const read = () => {
  const d = new FormData(form)
  return { brand: d.get('brand'), model: d.get('model'), year: d.get('year'), services: d.getAll('service') }
}
const render = () => {
  const data = read()
  $('#preview').textContent = buildMessage(data)
  form.model.placeholder = `Например, ${BRANDS[data.brand].models[0]}`
  $('#models').replaceChildren(...BRANDS[data.brand].models.map((m) => new Option(m, m)))
}
form.addEventListener('input', render)
form.addEventListener('submit', (e) => {
  e.preventDefault()
  const data = read()
  location.href = whatsappUrl(data.brand, buildMessage(data))
})
document.querySelectorAll('[data-brand]').forEach((a) => a.addEventListener('click', () => {
  form.brand.value = a.dataset.brand
  render()
}))
render()
