import { renderHook, waitFor } from '@testing-library/react'
import { graphql, HttpResponse } from 'msw'
import { envoltorio } from '../../test/renderizar.jsx'
import { servidor } from '../mocks/node.js'
import { permiteReintento } from '../services/mensajes.js'
import { useOpcionesViaje } from './useOpcionesViaje.js'

const renderizar = (destinoId, opciones) =>
  renderHook((props) => useOpcionesViaje(props.destinoId, props.opciones), {
    initialProps: { destinoId, opciones },
    wrapper: envoltorio(),
  })

describe('useOpcionesViaje', () => {
  test('trae por GraphQL los vuelos y hoteles del destino pedido', async () => {
    const { result } = renderizar('cusco')
    expect(result.current.cargando).toBe(true)

    await waitFor(() => expect(result.current.opciones).not.toBeNull())
    const { vuelos, hoteles } = result.current.opciones
    expect(vuelos).toHaveLength(3)
    expect(hoteles).toHaveLength(3)
    expect([...vuelos, ...hoteles].every((opcion) => opcion.destinoId === 'cusco')).toBe(true)
  })

  test('soloDisponibles pide de nuevo y mantiene las opciones anteriores mientras actualiza', async () => {
    const { result, rerender } = renderizar('cusco')
    await waitFor(() => expect(result.current.opciones?.vuelos).toHaveLength(3))

    rerender({ destinoId: 'cusco', opciones: { soloDisponibles: true } })
    expect(result.current.actualizando).toBe(true)
    expect(result.current.opciones.vuelos).toHaveLength(3)

    await waitFor(() => expect(result.current.opciones.vuelos).toHaveLength(2))
    expect(result.current.opciones.vuelos.every((vuelo) => vuelo.asientosDisponibles > 0)).toBe(true)
  })

  test('un destino inexistente (opcionesViaje: null) es no-encontrado', async () => {
    const { result } = renderizar('no-existe')

    await waitFor(() => expect(result.current.error).toMatchObject({ tipo: 'no-encontrado' }))
    expect(result.current.opciones).toBeNull()
  })

  test('un error GraphQL del proveedor es de servidor y permite reintentar', async () => {
    const { result } = renderizar('cusco', { simular: 'graphql' })

    await waitFor(() => expect(result.current.error).toMatchObject({ tipo: 'servidor' }))
    expect(result.current.error.message).toMatch(/proveedor/)
    expect(permiteReintento(result.current.error)).toBe(true)
  })

  test('una respuesta con forma inesperada es un error de respuesta', async () => {
    servidor.use(
      graphql.query('OpcionesViaje', () =>
        HttpResponse.json({ data: { opcionesViaje: { __typename: 'OpcionesViaje', destino: null, vuelos: null, hoteles: [] } } }),
      ),
    )
    const { result } = renderizar('cusco')

    await waitFor(() => expect(result.current.error).toMatchObject({ tipo: 'respuesta' }))
  })
})
