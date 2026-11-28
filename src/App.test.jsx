import { screen, within } from '@testing-library/react'
import { renderizarApp } from '../test/renderizar.jsx'

const menu = () => within(screen.getByRole('navigation', { name: 'Menú principal' }))
const ubicacion = () => screen.getByTestId('ubicacion').textContent

describe('App (prueba de humo de la configuración)', () => {
  test('muestra la lista de destinos que entrega la API REST simulada con MSW', async () => {
    renderizarApp('/destinos')

    expect(screen.getByRole('heading', { level: 1, name: 'Destinos' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Cusco' })).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(8)
  })
})

describe('App (rutas y navegación)', () => {
  test('una ruta inexistente muestra la página 404 de la aplicación', () => {
    renderizarApp('/ruta-inexistente')

    expect(screen.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver destinos' })).toHaveAttribute('href', '/destinos')
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/')
  })

  test('el menú marca la sección actual y "Inicio" solo en la portada', () => {
    renderizarApp('/destinos')

    expect(menu().getByRole('link', { name: 'Destinos' })).toHaveAttribute('aria-current', 'page')
    expect(menu().getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current')
  })

  test('Inicio → Destinos → detalle con clics, como lo haría una persona', async () => {
    const { usuario } = renderizarApp('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Planifica tu próximo viaje')

    await usuario.click(screen.getByRole('link', { name: 'Explorar destinos' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Destinos' })).toHaveFocus()

    await usuario.click(await screen.findByRole('link', { name: 'Tokio' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Tokio' })).toBeInTheDocument()
    expect(ubicacion()).toBe('/destinos/tokio/vuelos')

    await usuario.click(screen.getByRole('link', { name: '← Todos los destinos' }))
    expect(ubicacion()).toBe('/destinos')
  })

  test('el enlace "Saltar al contenido" es lo primero al navegar con teclado', async () => {
    const { usuario } = renderizarApp('/')

    await usuario.tab()

    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveFocus()
  })
})
