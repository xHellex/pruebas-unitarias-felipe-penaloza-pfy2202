import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import FiltrosDestinos from './FiltrosDestinos.jsx'

const CONTINENTES = ['América', 'Europa', 'Asia']

/** Los filtros son controlados: este contenedor guarda el estado como lo hace la página. */
function ConEstado({ onContinente, onTexto }) {
  const [continente, setContinente] = useState('')
  const [texto, setTexto] = useState('')
  return (
    <FiltrosDestinos
      continentes={CONTINENTES}
      continente={continente}
      onContinente={(valor) => { setContinente(valor); onContinente(valor) }}
      texto={texto}
      onTexto={(valor) => { setTexto(valor); onTexto(valor) }}
    />
  )
}

describe('FiltrosDestinos', () => {
  test('ofrece "Todos" y los continentes recibidos', () => {
    render(<ConEstado onContinente={jest.fn()} onTexto={jest.fn()} />)

    const opciones = screen.getAllByRole('option').map((opcion) => opcion.textContent)
    expect(opciones).toEqual(['Todos', ...CONTINENTES])
  })

  test('avisa el continente elegido', async () => {
    const usuario = userEvent.setup()
    const onContinente = jest.fn()
    render(<ConEstado onContinente={onContinente} onTexto={jest.fn()} />)

    await usuario.selectOptions(screen.getByLabelText('Continente'), 'Asia')

    expect(onContinente).toHaveBeenLastCalledWith('Asia')
    expect(screen.getByLabelText('Continente')).toHaveValue('Asia')
  })

  test('avisa cada cambio del texto de búsqueda', async () => {
    const usuario = userEvent.setup()
    const onTexto = jest.fn()
    render(<ConEstado onContinente={jest.fn()} onTexto={onTexto} />)

    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar destino o país' }), 'peru')

    expect(onTexto).toHaveBeenCalledTimes(4)
    expect(onTexto).toHaveBeenLastCalledWith('peru')
  })

  test('presionar Enter en la búsqueda no recarga la página', async () => {
    const usuario = userEvent.setup()
    render(<ConEstado onContinente={jest.fn()} onTexto={jest.fn()} />)
    let envio
    // React escucha en la raíz, después de este listener: se revisa el evento al terminar
    screen.getByRole('search').addEventListener('submit', (evento) => { envio = evento })

    await usuario.type(screen.getByRole('searchbox'), 'tokio{Enter}')

    expect(envio.defaultPrevented).toBe(true)
  })
})
