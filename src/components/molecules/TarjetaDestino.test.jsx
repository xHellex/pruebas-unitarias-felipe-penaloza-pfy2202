import { screen, within } from '@testing-library/react'
import { renderizarConProveedores } from '../../../test/renderizar.jsx'
import { destinos } from '../../mocks/datos/destinos.js'
import TarjetaDestino from './TarjetaDestino.jsx'

// El listado REST entrega solo los nombres de 3 actividades
const cusco = { ...destinos.find((d) => d.id === 'cusco') }
cusco.actividades = cusco.actividades.slice(0, 3).map((a) => a.nombre)

describe('TarjetaDestino', () => {
  test('muestra país, nombre, actividades populares y precio desde', () => {
    renderizarConProveedores(<TarjetaDestino destino={cusco} />)

    expect(screen.getByText('Perú')).toBeInTheDocument()
    const actividades = within(screen.getByRole('list', { name: 'Actividades populares en Cusco' })).getAllByRole('listitem')
    expect(actividades.map((li) => li.textContent)).toEqual(cusco.actividades)
    expect(screen.getByText('$289.000')).toBeInTheDocument()
  })

  test('enlaza al detalle del destino y conserva el modo demostración', () => {
    renderizarConProveedores(<TarjetaDestino destino={cusco} busqueda="?simular=graphql" />)

    expect(screen.getByRole('link', { name: 'Cusco' })).toHaveAttribute('href', '/destinos/cusco?simular=graphql')
  })
})
