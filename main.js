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
  $('#hint').textContent = v > 97 ? 'Готово. Так же будет и в вашей машине' : 'Потяните ползунок, чтобы перевести экран. Меню тоже работает'
}
let frame
wipe.addEventListener('input', () => { cancelAnimationFrame(frame); setWipe(wipe.value) })
wipe.addEventListener('pointerdown', () => cancelAnimationFrame(frame))

const slideTo = (to, delay = 0) => {
  cancelAnimationFrame(frame)
  if (!motion) return setWipe(to)
  const from = +wipe.value
  let start
  const step = (now) => {
    start ??= now + delay
    const t = Math.min(Math.max((now - start) / 1700, 0), 1)
    setWipe(from + (to - from) * (1 - (1 - t) ** 4))
    if (t < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}
if (motion) { setWipe(0); slideTo(58, 500) }

// Ручку можно тянуть и над кнопками меню
const knob = $('.handle i')
knob.addEventListener('pointerdown', (e) => { cancelAnimationFrame(frame); knob.setPointerCapture(e.pointerId) })
knob.addEventListener('pointermove', (e) => {
  if (!knob.hasPointerCapture(e.pointerId)) return
  const box = wipe.getBoundingClientRect()
  setWipe(Math.min(Math.max((e.clientX - box.left) / box.width * 100, 0), 100))
})

// Меню экрана: одно состояние на оба языка, тексты парами [русский, китайский]
const TRACKS = [['Дорога на Иссык-Куль', '伊塞克湖之路'], ['Утро в горах', '山中清晨'], ['Огни проспекта', '大道灯火']]
const HELLO = {
  nav: ['Слушаю вас. Куда едем?', '你好，想去哪儿？'],
  music: ['Что включить?', '想听什么？'],
  climate: ['Вам тепло?', '温度合适吗？'],
  car: ['С машиной всё в порядке', '车辆状态正常'],
  settings: ['Что настроить?', '需要设置什么？'],
}
const car = { tab: 'nav', track: 0, play: false, temp: 22, fan: 2, auto: true, glass: false, heat: true, lock: true, trunk: false, say: HELLO.nav }
const onOff = (v) => v ? ['Включён', '已开启'] : ['Выключен', '已关闭']
const flip = (key, on, off) => () => { car[key] = !car[key]; car.say = car[key] ? on : off }
const warm = (d) => () => {
  car.temp = Math.min(Math.max(car.temp + d, 16), 30)
  car.auto = false
  car.say = [`Ставлю ${car.temp}°`, `已调到 ${car.temp} 度`]
}
const skip = (d) => () => {
  car.track = (car.track + d + TRACKS.length) % TRACKS.length
  car.play = true
  car.say = ['Включаю', '正在播放']
  document.querySelectorAll('.bar i').forEach((el) => el.getAnimations().forEach((a) => { a.currentTime = 0 }))
}
const ACTIONS = {
  prev: skip(-1),
  next: skip(1),
  play: flip('play', ['Включаю музыку', '正在播放音乐'], ['Поставил на паузу', '音乐已暂停']),
  cooler: warm(-1),
  warmer: warm(1),
  fan: () => { car.fan = car.fan % 5 + 1; car.auto = false; car.say = [`Обдув на ${car.fan}`, `风量 ${car.fan} 档`] },
  auto: flip('auto', ['Климат сам держит температуру', '空调已设为自动'], ['Климат на ручном', '空调已设为手动']),
  glass: flip('glass', ['Грею стёкла', '正在除雾'], ['Стёкла больше не грею', '除雾已关闭']),
  heat: flip('heat', ['Включил подогрев', '座椅加热已开启'], ['Выключил подогрев', '座椅加热已关闭']),
  lock: flip('lock', ['Двери закрыты', '车门已上锁'], ['Двери открыты', '车门已解锁']),
  trunk: flip('trunk', ['Открываю багажник', '正在打开后备箱'], ['Закрываю багажник', '正在关闭后备箱']),
  ru: () => { car.say = ['Теперь говорю по-русски', '已切换为俄语']; slideTo(100) },
  zh: () => { car.say = ['Переключаю на китайский', '已切换为中文']; slideTo(0) },
}
const drawCar = () => {
  const out = {
    track: TRACKS[car.track],
    temp: [`${car.temp}°`, `${car.temp}°`],
    fan: [car.fan, car.fan],
    heat: onOff(car.heat),
    lock: car.lock ? ['закрыты', '已上锁'] : ['открыты', '已解锁'],
    trunk: car.trunk ? ['открыт', '已打开'] : ['закрыт', '已关闭'],
    say: car.say,
  }
  ;[$('#ui-ru'), zh].forEach((ui, lang) => {
    ui.classList.toggle('playing', car.play)
    ui.querySelectorAll('[data-out]').forEach((el) => {
      const text = String(out[el.dataset.out][lang])
      if (el.textContent !== text) el.textContent = text
    })
    ui.querySelectorAll('[data-panel]').forEach((el) => { el.hidden = el.dataset.panel !== car.tab })
    ui.querySelectorAll('[data-tab]').forEach((el) => el.setAttribute('aria-pressed', el.dataset.tab === car.tab))
    ui.querySelectorAll('[data-do][aria-pressed]').forEach((el) => el.setAttribute('aria-pressed', car[el.dataset.do]))
  })
}
zh.querySelectorAll('button').forEach((el) => { el.tabIndex = -1 })
screen.addEventListener('click', (e) => {
  const { tab, do: action } = e.target.closest('button')?.dataset ?? {}
  if (tab) { car.tab = tab; car.say = HELLO[tab] }
  else if (action) ACTIONS[action]()
  else return
  drawCar()
})
drawCar()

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
