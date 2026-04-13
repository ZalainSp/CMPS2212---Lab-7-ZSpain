import { emitter } from './event-emitter.js'

const BASE = '/api'

export const DataService = {

  async listRegistrations() {
    try {
      const res = await fetch(`${BASE}/registrations`)
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
      const list = await res.json()
      emitter.emit('registrations:loaded', list)
    } catch (err) {
      console.error(`Error loading registrations: ${err.message}`)
      emitter.emit('registrations:loaded', [])
    }
  },

  async createRegistration(payload) {
    try {
      const res = await fetch(`${BASE}/registrations`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
      const reg = await res.json()
      emitter.emit('registration:created', reg)
    } catch (err) {
      console.error(`Error creating registration: ${err.message}`)
      emitter.emit('registration:failed', err.message)
    }
  },
}
