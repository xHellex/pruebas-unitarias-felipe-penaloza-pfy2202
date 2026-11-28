import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { opcionesPorDestino } from '../../mocks/datos/opciones.js'
import TarjetaVuelo from './TarjetaVuelo.jsx'

const [latam, sky, jetsmart] = opcionesPorDestino.cusco.vuelos

describe('TarjetaVuelo', () => {
  test('muestra aerolínea, ruta, fechas en hora de Chile, duración, escalas y precio', () => {
    render(<TarjetaVuelo vuelo={latam} nombreDestino="Cusco" />)

    expect(screen.getByRole('heading', { name: 'LATAM' })).toBeInTheDocument()
    expect(screen.getByText(/SCL → Cusco/)).toBeInTheDocument()
    expect(screen.getByText(/12 dic\.?,? 06:15/)).toHaveAttribute('dateTime', latam.salida)
    expect(screen.getByText('3 h 45 min · 1 escala')).toBeInTheDocument()
    expect(screen.getByText('$289.000')).toBeInTheDocument()
    expect(screen.getByText('6 asientos disponibles')).toBeInTheDocument()
  })

  test('llama a onElegir con el vuelo cuando se presiona "Elegir este vuelo"', async () => {
    const usuario = userEvent.setup()
    const onElegir = jest.fn()
    render(<TarjetaVuelo vuelo={latam} nombreDestino="Cusco" onElegir={onElegir} />)

    await usuario.click(screen.getByRole('button', { name: 'Elegir este vuelo' }))

    expect(onElegir).toHaveBeenCalledTimes(1)
    expect(onElegir).toHaveBeenCalledWith(latam)
  })

  test('deshabilita el botón y muestra "Agotado" cuando no quedan asientos', async () => {
    const usuario = userEvent.setup()
    const onElegir = jest.fn()
    render(<TarjetaVuelo vuelo={sky} nombreDestino="Cusco" onElegir={onElegir} />)

    expect(screen.getByText('Agotado')).toBeInTheDocument()
    const boton = screen.getByRole('button', { name: 'Sin asientos' })
    expect(boton).toBeDisabled()
    await usuario.click(boton)
    expect(onElegir).not.toHaveBeenCalled()
  })

  test('avisa que quedan pocos asientos cuando hay 3 o menos', () => {
    render(<TarjetaVuelo vuelo={jetsmart} nombreDestino="Cusco" />)

    expect(screen.getByText('Quedan 3 asientos')).toBeInTheDocument()
  })

  test('marca el vuelo elegido y no permite elegirlo de nuevo', () => {
    render(<TarjetaVuelo vuelo={latam} nombreDestino="Cusco" elegido onElegir={jest.fn()} />)

    expect(screen.getByRole('button', { name: /Vuelo elegido/ })).toBeDisabled()
  })

  test('indica "Directo" sin escalas y usa el plural con más de una', () => {
    const { rerender } = render(<TarjetaVuelo vuelo={{ ...latam, escalas: 0 }} nombreDestino="Cusco" />)
    expect(screen.getByText(/Directo/)).toBeInTheDocument()

    rerender(<TarjetaVuelo vuelo={{ ...latam, escalas: 2 }} nombreDestino="Cusco" />)
    expect(screen.getByText(/2 escalas/)).toBeInTheDocument()
  })

  test('no muestra botón cuando la tarjeta es solo informativa (sin onElegir)', () => {
    render(<TarjetaVuelo vuelo={latam} nombreDestino="Cusco" />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
