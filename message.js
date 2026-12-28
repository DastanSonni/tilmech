export const BRANDS = {
  changan: { name: 'Changan', phone: '996707762555', models: ['UNI-K', 'UNI-V', 'UNI-T', 'UNI-Z', 'CS55 Plus', 'CS75 Plus', 'CS95', 'Deepal S05', 'Deepal S07', 'Deepal L07', 'Nevo A07', 'Nevo Q07'] },
  li: { name: 'Li Auto', phone: '996771025211', models: ['L6', 'L7', 'L8', 'L9', 'MEGA', 'i6', 'i8', 'Li ONE'] },
}

export function buildMessage({ brand, model, year, services }) {
  const car = [BRANDS[brand].name, model.trim(), year.trim()].filter(Boolean).join(' ')
  const need = services.length ? `Нужно: ${services.join(', ')}.` : 'Подскажите, что можно сделать.'
  return `Здравствуйте! У меня ${car}.\n${need}\nСколько это стоит и когда можно приехать?`
}

export const whatsappUrl = (brand, text) => `https://wa.me/${BRANDS[brand].phone}?text=${encodeURIComponent(text)}`
