import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { opcionesPorDestino } from '../../mocks/datos/opciones.js'
import TarjetaHotel from './TarjetaHotel.jsx'

const [casaAndina, palacioInka] = opcionesPorDestino.cusco.hoteles

describe('TarjetaHotel', () => {
  test('muestra nombre, estrellas, fechas disponibles, servicios y precio por noche', () => {
    render(<TarjetaHotel hotel={casaAndina} />)

    expect(screen.getByRole('heading', { name: 'Casa Andina San Blas' })).toBeInTheDocument()
    expect(screen.getByText('3 de 5 estrellas')).toBeInTheDocument()
    // Fecha sin hora: el 1 de diciembre no se corre al 30 de noviembre por la zona horaria
    expect(screen.getByText(/1 dic\.? 2026/)).toHaveAttribute('dateTime', '2026-12-01')
    const servicios = within(screen.getByRole('list', { name: 'Servicios' })).getAllByRole('listitem')
    expect(servicios.map((li) => li.textContent)).toEqual(['Desayuno', 'Wifi', 'Oxígeno'])
    expect(screen.getByText('$68.000')).toBeInTheDocument()
    expect(screen.getByText('por noche')).toBeInTheDocument()
  })

  test('llama a onElegir con el hotel cuando se presiona "Elegir este hotel"', async () => {
    const usuario = userEvent.setup()
    const onElegir = jest.fn()
    render(<TarjetaHotel hotel={casaAndina} onElegir={onElegir} />)

    await usuario.click(screen.getByRole('button', { name: 'Elegir este hotel' }))

    expect(onElegir).toHaveBeenCalledWith(casaAndina)
  })

  test('deshabilita el botón y muestra "Agotado" cuando no hay habitaciones', () => {
    render(<TarjetaHotel hotel={palacioInka} onElegir={jest.fn()} />)

    expect(screen.getByText('Agotado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sin habitaciones' })).toBeDisabled()
  })

  test('usa el singular cuando queda una habitación', () => {
    render(<TarjetaHotel hotel={{ ...casaAndina, habitacionesDisponibles: 1 }} />)

    expect(screen.getByText('Quedan 1 habitación')).toBeInTheDocument()
  })

  test('marca el hotel elegido', () => {
    render(<TarjetaHotel hotel={casaAndina} elegido onElegir={jest.fn()} />)

    expect(screen.getByRole('button', { name: /Hotel elegido/ })).toBeDisabled()
  })
})
