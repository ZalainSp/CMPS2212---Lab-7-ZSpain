import { emitter }     from './event-emitter.js'
import { state }       from './state.js'
import { DataService } from './data-service.js'
import { render }      from './render.js'

emitter.on('registration:submit', (payload) => {
  state.registrations.unshift({ ...payload, optimistic: true })
  render()
  DataService.createRegistration(payload)
})

emitter.on('registration:created', (reg) => {
  const idx = state.registrations.findIndex(r => r.optimistic)
  if (idx !== -1) state.registrations.splice(idx, 1, reg)
  render()
})

emitter.on('registration:failed', (msg) => {
  state.registrations = state.registrations.filter(r => !r.optimistic)
  state.error = msg
  render()
})

emitter.on('registrations:loaded', (list) => {
  state.registrations = list ?? []
  state.loading = false
  render()
})

//boot
state.loading = true
render()
DataService.listRegistrations()
