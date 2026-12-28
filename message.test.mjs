// node message.test.mjs
import assert from 'node:assert/strict'
import { buildMessage, whatsappUrl } from './message.js'

const full = buildMessage({ brand: 'li', model: ' L7 ', year: '2024', services: ['русификация', 'ИИ-помощник'] })
assert.match(full, /У меня Li Auto L7 2024\.\nНужно: русификация, ИИ-помощник\./)
assert.match(buildMessage({ brand: 'changan', model: '', year: '', services: [] }), /У меня Changan\.\nПодскажите/)

const url = new URL(whatsappUrl('changan', 'a&b #1\nя'))
assert.equal(url.pathname, '/996707762555')
assert.equal(url.searchParams.get('text'), 'a&b #1\nя')
assert.equal(new URL(whatsappUrl('li', '')).pathname, '/996771025211')
console.log('ok')
