import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorApi } from '../../services/mensajes.js'
import MensajeEstado from './MensajeEstado.jsx'

describe('MensajeEstado', () => {
  test('con un error de servidor muestra el título, el detalle y Reintentar', async () => {
    const usuario = userEvent.setup()
    const onReintentar = jest.fn()
    render(<MensajeEstado error={new ErrorApi('servidor', { mensaje: 'El servicio de destinos no está disponible.' })} onReintentar={onReintentar} />)

    const alerta = screen.getByRole('alert')
    expect(alerta).toHaveTextContent('El servicio tuvo un problema')
    expect(alerta).toHaveTextContent('El servicio de destinos no está disponible.')
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onReintentar).toHaveBeenCalledTimes(1)
  })

  test('con un 404 no ofrece Reintentar, solo las alternativas que recibe', () => {
    render(
      <MensajeEstado error={new ErrorApi('no-encontrado')} onReintentar={jest.fn()}>
        <a href="/destinos">Ver otros destinos</a>
      </MensajeEstado>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('No encontramos lo que buscas')
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver otros destinos' })).toBeInTheDocument()
  })

  test('sin onReintentar no muestra el botón aunque el error lo permita', () => {
    render(<MensajeEstado error={new ErrorApi('red')} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  test('un tipo de error desconocido usa los textos de respuesta inválida', () => {
    const error = Object.assign(new Error('Algo raro'), { tipo: 'otro' })
    render(<MensajeEstado error={error} />)

    expect(screen.getByRole('alert')).toHaveTextContent('La respuesta del servidor no es válida')
  })

  test('sin error muestra el estado vacío con su título, detalle y acción', () => {
    render(
      <MensajeEstado titulo="Aún no tenemos destinos en África" detalle="Prueba con otro continente.">
        <button type="button">Ver todos los destinos</button>
      </MensajeEstado>,
    )

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Aún no tenemos destinos en África')).toBeInTheDocument()
    expect(screen.getByText('Prueba con otro continente.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver todos los destinos' })).toBeInTheDocument()
  })
})
