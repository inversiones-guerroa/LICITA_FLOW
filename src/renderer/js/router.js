// LicitaFlow — Client-side Router
import { renderDashboard } from './views/dashboard.js'
import { renderEmpresa } from './views/empresa.js'
import { renderBoveda } from './views/boveda.js'
import { renderEntes } from './views/entes.js'
import { renderLicitaciones } from './views/licitaciones.js'
import { renderNuevaLicitacion } from './views/nueva-licitacion.js'

const VIEWS = {
  'dashboard': renderDashboard,
  'empresa': renderEmpresa,
  'boveda': renderBoveda,
  'entes': renderEntes,
  'licitaciones': renderLicitaciones,
  'nueva-licitacion': renderNuevaLicitacion,
}

const mainContent = document.getElementById('main-content')
let currentView = null
let navigateCallbacks = []

export const router = {
  navigate(view, params = {}) {
    const renderFn = VIEWS[view]
    if (!renderFn) {
      console.warn(`[Router] Unknown view: ${view}`)
      return
    }

    currentView = view
    mainContent.innerHTML = ''

    try {
      renderFn(mainContent, params)
    } catch (err) {
      console.error(`[Router] Error rendering view "${view}":`, err)
      mainContent.innerHTML = `
        <div class="view">
          <div class="alert alert--danger">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <div>Error cargando la vista: ${err.message}</div>
          </div>
        </div>
      `
    }

    navigateCallbacks.forEach(cb => cb(view, params))
  },

  getCurrent() { return currentView },

  onNavigate(callback) {
    navigateCallbacks.push(callback)
    return () => {
      navigateCallbacks = navigateCallbacks.filter(cb => cb !== callback)
    }
  }
}
