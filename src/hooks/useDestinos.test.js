import { renderHook, waitFor } from '@testing-library/react'
import { permiteReintento } from '../services/mensajes.js'
import { useDestino } from './useDestino.js'
import { useDestinos } from './useDestinos.js'

describe('useDestinos', () => {
  test('entrega los 8 destinos de la API simulada', async () => {
    const { result } = renderHook(() => useDestinos({}))

    await waitFor(() => expect(result.current.datos).toHaveLength(8))
  })

  test('filtra por continente en el servidor', async () => {
    const { result } = renderHook(() => useDestinos({ continente: 'Asia' }))

    await waitFor(() => expect(result.current.datos?.map((d) => d.id)).toEqual(['tokio']))
  })

  test('un error 500 llega como error de servidor que permite reintentar', async () => {
    const { result } = renderHook(() => useDestinos({ simular: 'servidor' }))

    await waitFor(() => expect(result.current.error).toMatchObject({ tipo: 'servidor', status: 500 }))
    expect(permiteReintento(result.current.error)).toBe(true)
  })
})

describe('useDestino', () => {
  test('entrega la información completa del destino', async () => {
    const { result } = renderHook(() => useDestino('cusco'))

    await waitFor(() => expect(result.current.datos).toMatchObject({ id: 'cusco', pais: 'Perú' }))
    expect(result.current.datos.actividades.length).toBeGreaterThan(0)
  })

  test('un destino inexistente es no-encontrado y no permite reintentar', async () => {
    const { result } = renderHook(() => useDestino('no-existe'))

    await waitFor(() => expect(result.current.error).toMatchObject({ tipo: 'no-encontrado', status: 404 }))
    expect(permiteReintento(result.current.error)).toBe(false)
  })
})
