import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { renderizarApp } from '../../test/renderizar.jsx'
import { servidor } from '../mocks/node.js'

const tarjetas = () => screen.getAllByRole('article')
const ubicacion = () => screen.getByTestId('ubicacion').textContent

describe('PaginaDestinos (flujo de consulta REST con filtros)', () => {
  test('muestra el aviso de carga y luego los 8 destinos de la API', async () => {
    renderizarApp('/destinos')

    expect(screen.getByText('Cargando destinos…')).toBeInTheDocument()
    expect(await screen.findAllByRole('article')).toHaveLength(8)
    expect(screen.getByText('8 destinos')).toBeInTheDocument()
    expect(document.title).toBe('Destinos | Rumbo')
  })

  test('filtrar por continente actualiza la URL y pide la lista filtrada al servidor', async () => {
    const { usuario } = renderizarApp('/destinos')
    await screen.findAllByRole('article')

    await usuario.selectOptions(screen.getByLabelText('Continente'), 'Asia')

    expect(ubicacion()).toBe('/destinos?continente=Asia')
    await waitFor(() => expect(tarjetas()).toHaveLength(1))
    expect(screen.getByRole('heading', { name: 'Tokio' })).toBeInTheDocument()
    expect(screen.getByText('1 destino')).toBeInTheDocument()
  })

  test('la búsqueda ignora tildes y, si nada coincide, ofrece borrarla', async () => {
    const { usuario } = renderizarApp('/destinos')
    await screen.findAllByRole('article')
    const buscador = screen.getByRole('searchbox', { name: 'Buscar destino o país' })

    await usuario.type(buscador, 'peru')
    expect(tarjetas()).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Cusco' })).toBeInTheDocument()

    await usuario.clear(buscador)
    await usuario.type(buscador, 'atlántida')
    expect(screen.getByText('Ningún destino coincide con «atlántida»')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Borrar búsqueda' }))
    expect(tarjetas()).toHaveLength(8)
    expect(buscador).toHaveValue('')
  })

  test('un continente sin destinos muestra el estado vacío y permite volver a todos', async () => {
    const { usuario } = renderizarApp('/destinos?continente=África')

    expect(await screen.findByText('Aún no tenemos destinos en África')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Ver todos los destinos' }))

    expect(ubicacion()).toBe('/destinos')
    expect(await screen.findAllByRole('article')).toHaveLength(8)
  })

  test('un error 500 ofrece Reintentar y, con el servicio repuesto, muestra la lista', async () => {
    servidor.use(
      http.get('*/api/destinos', () => HttpResponse.json({ mensaje: 'El servicio de destinos no está disponible.' }, { status: 500 }), { once: true }),
    )
    const { usuario } = renderizarApp('/destinos')

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('El servicio tuvo un problema')
    expect(alerta).toHaveTextContent('El servicio de destinos no está disponible.')

    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findAllByRole('article')).toHaveLength(8)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('una falla de red se informa con su sugerencia', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.error()))
    renderizarApp('/destinos')

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('No hay conexión con el servidor')
    expect(alerta).toHaveTextContent('Revisa tu conexión a internet')
  })

  test('el modo demostración (?simular=servidor) muestra el aviso y el error', async () => {
    renderizarApp('/destinos?simular=servidor')

    expect(screen.getByText(/Modo demostración/)).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('El servicio tuvo un problema')
  })

  test('si el servicio simulado no responde (404 en HTML) lo dice, en vez de "no existe"', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.html('<!doctype html><p>404</p>', { status: 404 })))
    renderizarApp('/destinos')

    expect(await screen.findByRole('alert')).toHaveTextContent('El servicio simulado no está activo')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})
