import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DialogoConfirmacion from './DialogoConfirmacion.jsx'

function renderizar(props) {
  const callbacks = { onConfirmar: jest.fn(), onCancelar: jest.fn() }
  const ui = (abierto) => (
    <DialogoConfirmacion
      abierto={abierto}
      titulo="¿Cambiar de destino?"
      mensaje="Tu plan tiene opciones de Cusco."
      textoConfirmar="Cambiar a Madrid"
      {...callbacks}
      {...props}
    />
  )
  const resultado = render(ui(true))
  return { ...resultado, ...callbacks, cerrar: () => resultado.rerender(ui(false)) }
}

describe('DialogoConfirmacion', () => {
  test('se abre como diálogo con su título y mensaje, y el foco queda en Cancelar', () => {
    renderizar()

    const dialogo = screen.getByRole('dialog', { name: '¿Cambiar de destino?' })
    expect(dialogo).toHaveAccessibleDescription('Tu plan tiene opciones de Cusco.')
    expect(dialogo).toHaveAttribute('open')
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
  })

  test('el botón de confirmación llama a onConfirmar', async () => {
    const usuario = userEvent.setup()
    const { onConfirmar, onCancelar } = renderizar()

    await usuario.click(screen.getByRole('button', { name: 'Cambiar a Madrid' }))

    expect(onConfirmar).toHaveBeenCalledTimes(1)
    expect(onCancelar).not.toHaveBeenCalled()
  })

  test('Cancelar y un clic en el fondo llaman a onCancelar', async () => {
    const usuario = userEvent.setup()
    const { onCancelar } = renderizar()

    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    await usuario.click(screen.getByRole('dialog'))

    expect(onCancelar).toHaveBeenCalledTimes(2)
  })

  test('si el navegador lo cierra (tecla Esc) cuenta como cancelación', () => {
    const { onCancelar } = renderizar()

    screen.getByRole('dialog').close()

    expect(onCancelar).toHaveBeenCalledTimes(1)
  })

  test('al cerrarlo desde React no vuelve a llamar a onCancelar', () => {
    const { onCancelar, cerrar } = renderizar()

    cerrar()

    expect(screen.getByRole('dialog', { hidden: true })).not.toHaveAttribute('open')
    expect(onCancelar).not.toHaveBeenCalled()
  })
})
