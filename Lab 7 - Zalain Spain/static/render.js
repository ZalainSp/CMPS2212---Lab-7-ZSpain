import { state }   from './state.js'
import { emitter } from './event-emitter.js'

function validate(payload) {
  const errors = {}

  //Must be a future date
  if (!payload.event_date) {
    errors.event_date = 'Event date is required.'
  } else {
    const chosen = new Date(payload.event_date + 'T00:00:00')
    const today  = new Date()
    today.setHours(0, 0, 0, 0)
    if (chosen <= today) {
      errors.event_date = 'Date must be in the future.'
    }
  }

  //Must be between 1 and 5
  const t = parseInt(payload.tickets, 10)
  if (isNaN(t) || t < 1 || t > 5) {
    errors.tickets = 'Must be between 1 and 5.'
  }

  //Must be checked
  if (!payload.terms) {
    errors.terms = 'You must accept the terms to continue.'
  }

  return errors
}

function renderForm(errors = {}) {
  return `
    <div class="form-card">
      <h2>Register for an event</h2>
      <form id="reg-form" class="ui-form" novalidate>

        <input
          class="ui-input ${errors.event_date ? 'error' : ''}"
          name="event_date"
          type="date"
          required
        />
        ${errors.event_date ? `<span class="field-error">${errors.event_date}</span>` : ''}

        <input
          class="ui-input ${errors.tickets ? 'error' : ''}"
          name="tickets"
          type="number"
          min="1"
          max="5"
          placeholder="Number of tickets (1–5)"
          required
        />
        ${errors.tickets ? `<span class="field-error">${errors.tickets}</span>` : ''}

        <label class="ui-checkbox ${errors.terms ? 'error' : ''}">
          <input name="terms" type="checkbox" />
          I accept the Terms &amp; Conditions
        </label>
        ${errors.terms ? `<span class="field-error">${errors.terms}</span>` : ''}

        <button class="ui-btn" type="submit">Register</button>
      </form>
    </div>`
}

function renderList() {
  if (state.loading) {
    return `<div class="status-loading"><span class="spinner"></span> Loading…</div>`
  }

  if (!state.registrations.length) {
    return `<p class="status-empty">No registrations yet.</p>`
  }

  const items = state.registrations.map(r => `
    <div class="user-card ${r.optimistic ? 'optimistic' : ''}">
      <div class="user-info">
        <span class="user-name">${r.event_date}</span>
        <span class="user-email">${r.tickets} ticket${r.tickets === 1 ? '' : 's'}</span>
        ${r.optimistic ? `<span class="badge-saving">saving…</span>` : ''}
      </div>
    </div>`).join('')

  return `<div class="user-list">${items}</div>`
}

function handleSubmit(e) {
  e.preventDefault()

  const data    = new FormData(e.target)
  const payload = {
    event_date: data.get('event_date'),
    tickets:    parseInt(data.get('tickets'), 10),
    terms:      data.get('terms') === 'on',
  }

  const errors = validate(payload)

  if (Object.keys(errors).length > 0) {
    const app = document.querySelector('#app')
    if (app) {
      app.innerHTML = renderForm(errors) + renderList()
      //restore field values so the user doesn't have to retype
      const dateEl    = app.querySelector('[name="event_date"]')
      const ticketsEl = app.querySelector('[name="tickets"]')
      const termsEl   = app.querySelector('[name="terms"]')
      if (dateEl    && payload.event_date)  dateEl.value    = payload.event_date
      if (ticketsEl && !isNaN(payload.tickets)) ticketsEl.value = payload.tickets
      if (termsEl   && payload.terms)       termsEl.checked = true
      attachForm()
    }
    return
  }

  emitter.emit('registration:submit', {
    event_date: payload.event_date,
    tickets:    payload.tickets,
  })
}

function attachForm() {
  const form = document.querySelector('#reg-form')
  if (form) form.addEventListener('submit', handleSubmit)
}

export function render() {
  const app = document.querySelector('#app')
  if (!app) return

  app.innerHTML = renderForm() + renderList()
  attachForm()
}
