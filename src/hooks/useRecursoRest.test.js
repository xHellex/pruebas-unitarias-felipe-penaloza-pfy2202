import { act, renderHook, waitFor } from '@testing-library/react'
import { useRecursoRest } from './useRecursoRest.js'

/** Promesa que la prueba resuelve o rechaza cuando quiere. */
function diferida() {
  let resolver, rechazar
  const promesa = new Promise((res, rej) => {
    resolver = res
    rechazar = rej
  })
  return { promesa, resolver, rechazar }
}

describe('useRecursoRest', () => {
  test('pasa de cargando a datos cuando la carga termina', async () => {
    const carga = diferida()
    const { result } = renderHook(() => useRecursoRest('destinos', () => carga.promesa))

    expect(result.current).toMatchObject({ cargando: true, actualizando: false, datos: null, error: null })

    await act(async () => carga.resolver(['cusco']))
    expect(result.current).toMatchObject({ cargando: false, actualizando: false, datos: ['cusco'], error: null })
  })

  test('recargar() muestra actualizando y conserva los datos si la recarga falla', async () => {
    const cargar = jest.fn().mockResolvedValueOnce(['cusco'])
    const { result } = renderHook(() => useRecursoRest('destinos', cargar))
    await waitFor(() => expect(result.current.datos).toEqual(['cusco']))

    const recarga = diferida()
    cargar.mockReturnValueOnce(recarga.promesa)
    act(() => result.current.recargar())
    expect(result.current).toMatchObject({ cargando: false, actualizando: true, datos: ['cusco'] })

    const fallo = new Error('El servidor respondió con un error interno.')
    await act(async () => recarga.rechazar(fallo))
    expect(result.current).toMatchObject({ actualizando: false, datos: ['cusco'], error: fallo })
    expect(cargar).toHaveBeenCalledTimes(2)
  })

  test('al cambiar de clave no muestra los datos del recurso anterior', async () => {
    const cargar = jest.fn().mockResolvedValueOnce({ id: 'cusco' }).mockReturnValueOnce(new Promise(() => {}))
    const { result, rerender } = renderHook(({ clave }) => useRecursoRest(clave, cargar), {
      initialProps: { clave: 'destino:cusco' },
    })
    await waitFor(() => expect(result.current.datos).toEqual({ id: 'cusco' }))

    rerender({ clave: 'destino:madrid' })
    expect(result.current).toMatchObject({ cargando: true, datos: null })
  })

  test('al desmontar cancela la petición pendiente', () => {
    let senal
    const cargar = jest.fn((signal) => {
      senal = signal
      return new Promise((_, rechazar) => {
        signal.addEventListener('abort', () => rechazar(new DOMException('Cancelada', 'AbortError')))
      })
    })
    const { unmount } = renderHook(() => useRecursoRest('destinos', cargar))

    expect(senal.aborted).toBe(false)
    unmount()
    expect(senal.aborted).toBe(true)
  })
})
