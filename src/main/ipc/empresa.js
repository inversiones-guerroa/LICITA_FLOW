import { ipcMain } from 'electron'

function registerEmpresaHandlers({ db }) {
  ipcMain.handle('empresa:get', () => {
    return db.prepare('SELECT * FROM empresa_perfil WHERE id = 1').get()
  })

  ipcMain.handle('empresa:save', (_, data) => {
    const {
      nombre, rif, direccion, ciudad, telefono, email,
      representante_legal, cargo_representante, representante_cedula,
      representante_nacionalidad, representante_estado_civil,
      representante_profesion, representante_domicilio,
      registro_mercantil, registro_numero, registro_tomo, registro_expediente,
      registro_folios, registro_fecha, registro_circunscripcion, registro_clausula,
      modificaciones_estatutarias, contribuyente_especial, nil, afiliacion_patronal,
      logo_path, hoja_membretada_path
    } = data

    db.prepare(`
      UPDATE empresa_perfil SET
        nombre = ?, rif = ?, direccion = ?, ciudad = ?, telefono = ?, email = ?,
        representante_legal = ?, cargo_representante = ?, representante_cedula = ?,
        representante_nacionalidad = ?, representante_estado_civil = ?,
        representante_profesion = ?, representante_domicilio = ?,
        registro_mercantil = ?, registro_numero = ?, registro_tomo = ?, registro_expediente = ?,
        registro_folios = ?, registro_fecha = ?, registro_circunscripcion = ?, registro_clausula = ?,
        modificaciones_estatutarias = ?, contribuyente_especial = ?, nil = ?, afiliacion_patronal = ?,
        logo_path = ?, hoja_membretada_path = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `).run(
      nombre || '', rif || '', direccion || '', ciudad || '', telefono || '', email || '',
      representante_legal || '', cargo_representante || '', representante_cedula || '',
      representante_nacionalidad || '', representante_estado_civil || '',
      representante_profesion || '', representante_domicilio || '',
      registro_mercantil || '', registro_numero || '', registro_tomo || '', registro_expediente || '',
      registro_folios || '', registro_fecha || '', registro_circunscripcion || '', registro_clausula || '',
      modificaciones_estatutarias || '', contribuyente_especial || '', nil || '', afiliacion_patronal || '',
      logo_path || '', hoja_membretada_path || ''
    )

    return { success: true }
  })
}

export { registerEmpresaHandlers }
