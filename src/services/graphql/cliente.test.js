import { crearClienteApollo } from './cliente.js'
import { OPCIONES_VIAJE } from './operaciones.js'

describe('crearClienteApollo', () => {
  test('crea un cliente nuevo con su propia caché cada vez que se llama', () => {
    const uno = crearClienteApollo()
    const otro = crearClienteApollo()

    expect(uno).not.toBe(otro)
    expect(uno.cache).not.toBe(otro.cache)
  })

  test('consulta GraphQL en la URL de la API (respondida por MSW)', async () => {
    const { data } = await crearClienteApollo().query({
      query: OPCIONES_VIAJE,
      variables: { destinoId: 'cusco' },
    })

    expect(data.opcionesViaje.vuelos.length).toBeGreaterThan(0)
  })
})
