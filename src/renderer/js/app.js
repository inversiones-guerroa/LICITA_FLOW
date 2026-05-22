// LicitaFlow — Main App Entry Point
import { router } from './router.js'
import { toast } from './components/toast.js'
import { initModal } from './components/modal.js'

// --- Titlebar Controls ---
document.getElementById('btn-minimize')?.addEventListener('click', () => window.api.window.minimize())
document.getElementById('btn-maximize')?.addEventListener('click', () => window.api.window.maximize())
document.getElementById('btn-close')?.addEventListener('click', () => window.api.window.close())

// --- Sidebar Navigation ---
document.querySelectorAll('.nav-item[data-view]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault()
    const view = link.dataset.view
    router.navigate(view)
  })
})

// Click on company footer → navigate to empresa
document.getElementById('sidebar-company')?.addEventListener('click', () => {
  router.navigate('empresa')
})

// --- Init Modal System ---
initModal()

// --- Load initial data for sidebar ---
async function initSidebar() {
  try {
    const empresa = await window.api.empresa.get()
    if (empresa?.nombre) {
      const nameEl = document.getElementById('sidebar-company-name')
      if (nameEl) nameEl.textContent = empresa.nombre
    }
    if (empresa?.logo_path) {
      const logoEl = document.getElementById('sidebar-logo')
      if (logoEl) {
        logoEl.innerHTML = `<img src="file://${empresa.logo_path}" alt="Logo" />`
      }
    }

    // Check for expired documents
    const stats = await window.api.documentos.stats()
    const badge = document.getElementById('badge-vencidos')
    if (badge) {
      const count = (stats.vencidos || 0) + (stats.por_vencer || 0)
      if (count > 0) {
        badge.textContent = count
        badge.style.display = 'inline-flex'
      } else {
        badge.style.display = 'none'
      }
    }
  } catch (err) {
    console.warn('[Sidebar] Error loading data:', err)
  }
}

// --- Router init ---
router.onNavigate((view) => {
  // Update sidebar active state
  document.querySelectorAll('.nav-item[data-view]').forEach(link => {
    link.classList.toggle('active', link.dataset.view === view)
  })
})

// --- Start app ---
async function main() {
  await initSidebar()
  router.navigate('dashboard')
}

main().catch(console.error)

// Expose toast globally for views
window.toast = toast
window.router = router
