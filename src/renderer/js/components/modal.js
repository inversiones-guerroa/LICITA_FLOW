// Modal System
let resolveModal = null

export function initModal() {
  const overlay = document.getElementById('modal-overlay')
  const closeBtn = document.getElementById('modal-close')

  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal()
  })
  closeBtn?.addEventListener('click', () => closeModal())

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal()
  })
}

export function openModal({ title, body, footer, size = '' }) {
  const overlay = document.getElementById('modal-overlay')
  if (!overlay) return Promise.resolve(null)
  const modal = document.getElementById('modal')
  const titleEl = document.getElementById('modal-title')
  const bodyEl = document.getElementById('modal-body')
  const footerEl = document.getElementById('modal-footer')

  titleEl.textContent = title
  bodyEl.innerHTML = typeof body === 'string' ? body : ''
  if (body instanceof HTMLElement) bodyEl.appendChild(body)

  footerEl.innerHTML = ''
  if (footer) {
    if (typeof footer === 'string') footerEl.innerHTML = footer
    else if (footer instanceof HTMLElement) footerEl.appendChild(footer)
  }

  modal.className = `modal ${size ? 'modal--' + size : ''}`
  overlay.classList.add('is-open')
  overlay.setAttribute('aria-hidden', 'false')

  return new Promise(resolve => { resolveModal = resolve })
}

export function closeModal(value = null) {
  const overlay = document.getElementById('modal-overlay')
  if (!overlay) return
  overlay.classList.remove('is-open')
  overlay.setAttribute('aria-hidden', 'true')
  if (resolveModal) {
    resolveModal(value)
    resolveModal = null
  }
}

export function confirmModal(message, title = 'Confirmar acción') {
  const footer = `
    <button class="btn btn-secondary" id="confirm-cancel">Cancelar</button>
    <button class="btn btn-danger" id="confirm-ok">Eliminar</button>
  `
  return openModal({ title, body: `<p style="color:var(--text-secondary)">${message}</p>`, footer })
    .then((result) => result)
    .finally(() => {
      document.getElementById('confirm-cancel')?.addEventListener('click', () => closeModal(false))
      document.getElementById('confirm-ok')?.addEventListener('click', () => closeModal(true))
    })
}

// Shorthand confirm
export async function confirm(message, title) {
  return new Promise(resolve => {
    const footer = `
      <button class="btn btn-secondary" id="m-cancel">Cancelar</button>
      <button class="btn btn-danger" id="m-ok">Confirmar</button>
    `
    openModal({ title: title || 'Confirmar', body: `<p style="color:var(--text-secondary)">${message}</p>`, footer })

    setTimeout(() => {
      document.getElementById('m-cancel')?.addEventListener('click', () => { closeModal(); resolve(false) })
      document.getElementById('m-ok')?.addEventListener('click', () => { closeModal(); resolve(true) })
    }, 0)
  })
}
