import { screen, waitFor, within } from '@testing-library/react'
import { graphql, HttpResponse } from 'msw'
import { renderizarApp } from '../../test/renderizar.jsx'
import { destinos } from '../mocks/datos/destinos.js'
import { servidor } from '../mocks/node.js'

const cusco = destinos.find((d) => d.id === 'cusco')
const region = (nombre) => screen.getByRole('region', { name: nombre })
const ubicacion = () => screen.getByTestId('ubicacion').textContent

/** Cuenta las peticiones GraphQL que llegan a MSW durante la prueba. */
function contarGraphql() {
  const pedidos = []
  const anotar = ({ request }) => {
    if (request.url.endsWith('/graphql')) pedidos.push(request)
  }
  servidor.events.on('request:start', anotar)
  return { pedidos, dejar: () => servidor.events.removeListener('request:start', anotar) }
}

describe('PaginaDestino (REST + GraphQL en la misma vista)', () => {
  test('/destinos/:id abre la pestaña Vuelos', async () => {
    renderizarApp('/destinos/cusco')

    await waitFor(() => expect(ubicacion()).toBe('/destinos/cusco/vuelos'))
  })

  test('muestra la información del destino (REST) y sus vuelos (GraphQL)', async () => {
    renderizarApp('/destinos/cusco/vuelos')

    expect(await screen.findByRole('heading', { level: 1, name: 'Cusco' })).toBeInTheDocument()
    const info = region('Información del destino')
    for (const actividad of cusco.actividades) {
      expect(within(info).getByText(actividad.nombre)).toBeInTheDocument()
    }
    expect(within(info).getByText(cusco.mejorEpoca)).toBeInTheDocument()

    await waitFor(() => expect(within(region('Vuelos disponibles')).getAllByRole('article')).toHaveLength(3))
    for (const vuelo of within(region('Vuelos disponibles')).getAllByRole('article')) {
      expect(vuelo).toHaveTextContent('SCL → Cusco')
    }
    expect(document.title).toBe('Cusco | Rumbo')
  })

  test('cambiar a la pestaña Hoteles no repite la consulta GraphQL (caché de Apollo)', async () => {
    const graphql = contarGraphql()
    const { usuario } = renderizarApp('/destinos/cusco/vuelos')
    await waitFor(() => expect(within(region('Vuelos disponibles')).getAllByRole('article')).toHaveLength(3))

    await usuario.click(screen.getByRole('link', { name: 'Hoteles' }))

    expect(ubicacion()).toBe('/destinos/cusco/hoteles')
    expect(within(region('Hoteles disponibles')).getAllByRole('article')).toHaveLength(3)
    expect(graphql.pedidos).toHaveLength(1)
    graphql.dejar()
  })

  test('"Solo con disponibilidad" vuelve a consultar y oculta los agotados', async () => {
    const graphql = contarGraphql()
    const { usuario } = renderizarApp('/destinos/cusco/vuelos')
    expect(await screen.findByText('Agotado')).toBeInTheDocument()

    await usuario.click(screen.getByRole('checkbox', { name: 'Solo con disponibilidad' }))

    await waitFor(() => expect(within(region('Vuelos disponibles')).getAllByRole('article')).toHaveLength(2))
    expect(screen.queryByText('Agotado')).not.toBeInTheDocument()
    expect(await graphql.pedidos[1].clone().json()).toMatchObject({ variables: { destinoId: 'cusco', soloDisponibles: true } })
    graphql.dejar()
  })

  test('si todo está agotado, "Solo con disponibilidad" deja un mensaje para ver los agotados', async () => {
    const { usuario } = renderizarApp('/destinos/isla-de-pascua/vuelos')
    await screen.findAllByText('Agotado')

    await usuario.click(screen.getByRole('checkbox', { name: 'Solo con disponibilidad' }))
    expect(await screen.findByText('No quedan vuelos con asientos para Isla de Pascua')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Ver también los agotados' }))
    expect(screen.getByRole('checkbox', { name: 'Solo con disponibilidad' })).not.toBeChecked()
    expect(await screen.findAllByText('Agotado')).not.toHaveLength(0)
  })

  test('un error GraphQL queda en la sección de opciones y la información REST sigue visible', async () => {
    renderizarApp('/destinos/cusco/vuelos?simular=graphql')

    const alerta = await within(region('Vuelos disponibles')).findByRole('alert')
    expect(alerta).toHaveTextContent('El proveedor de vuelos y hoteles no responde.')
    expect(within(alerta).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Cusco' })).toBeInTheDocument()
    expect(within(region('Información del destino')).queryByRole('alert')).not.toBeInTheDocument()
  })

  test('Reintentar en la sección de opciones vuelve a consultar GraphQL y muestra los vuelos', async () => {
    servidor.use(
      graphql.query('OpcionesViaje', () => HttpResponse.json({ errors: [{ message: 'El proveedor de vuelos y hoteles no responde.' }] }), { once: true }),
    )
    const { usuario } = renderizarApp('/destinos/cusco/vuelos')
    const alerta = await within(region('Vuelos disponibles')).findByRole('alert')

    await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

    await waitFor(() => expect(within(region('Vuelos disponibles')).getAllByRole('article')).toHaveLength(3))
    expect(within(region('Vuelos disponibles')).queryByRole('alert')).not.toBeInTheDocument()
  })

  test('un destino inexistente no ofrece Reintentar ni pestañas, solo otros destinos', async () => {
    renderizarApp('/destinos/no-existe/vuelos')

    expect(await screen.findByRole('heading', { level: 1, name: 'Destino no encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('no existe')
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Vuelos' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver otros destinos' })).toHaveAttribute('href', '/destinos')
  })
})
