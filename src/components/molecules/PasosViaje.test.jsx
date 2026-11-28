import { render, screen } from '@testing-library/react'
import PasosViaje from './PasosViaje.jsx'

const pasos = (hechos) => ['Destino', 'Vuelo', 'Hotel', 'Resumen'].map((texto, i) => ({ texto, hecho: i < hechos }))

describe('PasosViaje', () => {
  test('marca como paso actual el primero sin hacer', () => {
    render(<PasosViaje pasos={pasos(1)} />)

    const items = screen.getAllByRole('listitem')
    expect(items[1]).toHaveAttribute('aria-current', 'step')
    expect(items.filter((li) => li.hasAttribute('aria-current'))).toHaveLength(1)
  })

  test('anuncia los pasos listos a los lectores de pantalla', () => {
    render(<PasosViaje pasos={pasos(2)} />)

    expect(screen.getByRole('list', { name: 'Pasos de tu viaje' })).toHaveTextContent('Destino (listo)')
    expect(screen.getByText('3.')).toBeInTheDocument()
  })

  test('sin pasos pendientes no hay paso actual', () => {
    render(<PasosViaje pasos={pasos(4)} />)

    expect(screen.getAllByRole('listitem').some((li) => li.hasAttribute('aria-current'))).toBe(false)
  })
})
