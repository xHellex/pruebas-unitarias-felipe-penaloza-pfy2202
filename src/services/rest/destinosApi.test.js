import { http, HttpResponse } from 'msw'
import { servidor } from '../../mocks/node.js'
import { listarDestinos, obtenerDestino } from './destinosApi.js'

/** URLs que llegan a MSW mientras corre `accion`. */
async function urlsPedidas(accion) {
  const urls = []
  const anotar = ({ request }) => urls.push(new URL(request.url))
  servidor.events.on('request:start', anotar)
  try {
    await accion()
  } finally {
    servidor.events.removeListener('request:start', anotar)
  }
  return urls
}

describe('listarDestinos', () => {
  test('envía el continente como parámetro y omite los parámetros vacíos', async () => {
    const [url] = await urlsPedidas(() => listarDestinos({ continente: 'Asia', simular: undefined }))

    expect(url.pathname).toBe('/api/destinos')
    expect(url.search).toBe('?continente=Asia')
  })

  test('entrega los destinos y reenvía el filtro al servidor', async () => {
    expect(await listarDestinos()).toHaveLength(8)
    expect((await listarDestinos({ continente: 'Europa' })).map((d) => d.id)).toEqual(['madrid'])
  })

  test('rechaza una respuesta que no es un arreglo', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.json({ destinos: [] })))
    await expect(listarDestinos()).rejects.toMatchObject({ tipo: 'respuesta' })
  })

  test('rechaza destinos sin país o sin actividades', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.json([{ id: 'x', nombre: 'X', actividades: [] }])))
    await expect(listarDestinos()).rejects.toMatchObject({ tipo: 'respuesta' })
  })
})

describe('obtenerDestino', () => {
  test('codifica el id en la URL (una / no cambia la ruta) y un destino inexistente es no-encontrado', async () => {
    let error
    const [url] = await urlsPedidas(() => obtenerDestino('a/b').catch((e) => { error = e }))

    expect(url.pathname).toBe('/api/destinos/a%2Fb')
    expect(error).toMatchObject({ tipo: 'no-encontrado', status: 404 })
  })

  test('entrega el detalle validado', async () => {
    const destino = await obtenerDestino('madrid')
    expect(destino).toMatchObject({ id: 'madrid', pais: 'España' })
  })

  test('rechaza un detalle con actividades sin descripción', async () => {
    servidor.use(http.get('*/api/destinos/:id', () => HttpResponse.json({ id: 'x', nombre: 'X', pais: 'Y', descripcion: 'Z', actividades: ['a'] })))
    await expect(obtenerDestino('x')).rejects.toMatchObject({ tipo: 'respuesta' })
  })
})
