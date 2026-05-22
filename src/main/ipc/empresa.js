import { ipcMain } from 'electron'

function registerEmpresaHandlers({ db }) {
  ipcMain.handle('empresa:get', () => {
    return db.prepare('SELECT * FROM empresa_perfil WHERE id = 1').get()
  })

  ipcMain.handle('empresa:save', (_, data) => {
    const {
      nombre, rif, direccion, ciudad, telefono, email,
      representante_legal, cargo_representante, registro_mercantil, logo_path
    } = data

    db.prepare(`
      UPDATE empresa_perfil SET
        nombre = ?, rif = ?, direccion = ?, ciudad = ?, telefono = ?, email = ?,
        representante_legal = ?, cargo_representante = ?, registro_mercantil = ?,
        logo_path = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `).run(nombre, rif, direccion, ciudad, telefono, email,
      representante_legal, cargo_representante, registro_mercantil, logo_path || '')

    return { success: true }
  })
}

export { registerEmpresaHandlers }
