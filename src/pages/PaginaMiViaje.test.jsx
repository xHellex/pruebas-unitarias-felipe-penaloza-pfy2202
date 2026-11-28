import { screen, waitFor, within } from '@testing-library/react'
import { renderizarApp } from '../../test/renderizar.jsx'
import { CLAVE_PLAN, cargarPlan } from '../context/planViaje.js'
import { opcionesPorDestino } from '../mocks/datos/opciones.js'

const destinoCusco = { id: 'cusco', nombre: 'Cusco', pais: 'Perú' }
const [latam, , jetsmart] = opcionesPorDestino.cusco.vuelos
const [casaAndina, palacioInka] = opcionesPorDestino.cusco.hoteles
const planCusco = { destino: destinoCusco, vuelo: latam, hotel: casaAndina }

const tarjeta = (texto) => screen.getByRole('article', { name: (_, el) => el.textContent.includes(texto) })
const total = () => screen.getByTestId('total').textContent
const planGuardado = () => cargarPlan(localStorage.getItem(CLAVE_PLAN))

describe('Planificador "Mi viaje" (flujo completo)', () => {
  test('elegir vuelo y hotel en Cusco lleva a un resumen con noches y total correctos', async () => {
    const { usuario } = renderizarApp('/destinos/cusco/vuelos')
    await screen.findAllByRole('article')

    await usuario.click(within(tarjeta('LATAM')).getByRole('button', { name: 'Elegir este vuelo' }))
    expect(within(tarjeta('LATAM')).getByRole('button', { name: /Vuelo elegido/ })).toBeDisabled()
    expect(screen.getByRole('link', { name: /Mi viaje/ })).toHaveTextContent('1')

    await usuario.click(screen.getByRole('link', { name: 'Hoteles' }))
    await usuario.click(within(tarjeta('Casa Andina')).getByRole('button', { name: 'Elegir este hotel' }))
    expect(screen.getByRole('link', { name: /Mi viaje/ })).toHaveTextContent('2')

    await usuario.click(screen.getByRole('link', { name: 'Ver resumen de mi viaje' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Mi viaje' })).toBeInTheDocument()
    expect(screen.getByText('7 noches')).toBeInTheDocument()
    expect(screen.getByText('Hotel (7 × $68.000)')).toBeInTheDocument()
    // 289.000 + 7 × 68.000
    expect(total()).toBe('$765.000')
    expect(planGuardado()).toMatchObject({ destino: { id: 'cusco' }, vuelo: { id: latam.id }, hotel: { id: casaAndina.id } })
  })

  test('el plan guardado se recupera al volver a abrir la aplicación', () => {
    renderizarApp('/mi-viaje', { plan: planCusco })

    expect(screen.getByRole('heading', { name: 'Cusco, Perú' })).toBeInTheDocument()
    expect(total()).toBe('$765.000')
    expect(screen.getByRole('link', { name: /Mi viaje/ })).toHaveTextContent('2')
  })

  test('elegir en otro destino pide confirmación y, al aceptar, limpia la selección anterior', async () => {
    const { usuario } = renderizarApp('/destinos/madrid/vuelos', { plan: planCusco })
    await screen.findAllByRole('article')

    await usuario.click(within(tarjeta('Iberia')).getByRole('button', { name: 'Elegir este vuelo' }))
    const dialogo = screen.getByRole('dialog', { name: '¿Cambiar tu viaje a Madrid?' })
    expect(dialogo).toHaveTextContent('Tu plan tiene opciones de Cusco')

    await usuario.click(within(dialogo).getByRole('button', { name: 'Cambiar a Madrid' }))
    await usuario.click(screen.getByRole('link', { name: /Mi viaje/ }))

    expect(screen.getByRole('heading', { name: 'Madrid, España' })).toBeInTheDocument()
    expect(screen.getByText('Aún no eliges hotel.')).toBeInTheDocument()
    expect(planGuardado()).toMatchObject({ destino: { id: 'madrid' }, hotel: null })
  })

  test('cancelar el cambio de destino deja el plan como estaba', async () => {
    const { usuario } = renderizarApp('/destinos/madrid/vuelos', { plan: planCusco })
    await screen.findAllByRole('article')

    await usuario.click(within(tarjeta('Iberia')).getByRole('button', { name: 'Elegir este vuelo' }))
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(planGuardado()).toEqual(planCusco)
  })

  test('quitar el vuelo deja el hotel y avisa que sin vuelo no se calculan las noches', async () => {
    const { usuario } = renderizarApp('/mi-viaje', { plan: planCusco })

    await usuario.click(within(screen.getByRole('region', { name: 'Vuelo' })).getByRole('button', { name: 'Quitar' }))

    expect(screen.getByText('Aún no eliges vuelo.')).toBeInTheDocument()
    expect(screen.getByText('Elige un vuelo para calcular las noches de hotel.')).toBeInTheDocument()
    expect(total()).toBe('$0')
  })

  test('quitar el hotel deja el vuelo y el total pasa a ser solo el vuelo', async () => {
    const { usuario } = renderizarApp('/mi-viaje', { plan: planCusco })

    await usuario.click(within(screen.getByRole('region', { name: 'Hotel' })).getByRole('button', { name: 'Quitar' }))

    expect(screen.getByText('Aún no eliges hotel.')).toBeInTheDocument()
    expect(total()).toBe('$289.000')
  })

  test('cancelar el vaciado conserva el plan', async () => {
    const { usuario } = renderizarApp('/mi-viaje', { plan: planCusco })

    await usuario.click(screen.getByRole('button', { name: 'Vaciar plan' }))
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(total()).toBe('$765.000')
  })

  test('con el almacenamiento bloqueado (modo privado) parte vacío y se puede planificar igual', async () => {
    const bloqueado = () => {
      throw new DOMException('El almacenamiento está bloqueado', 'SecurityError')
    }
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado)
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado)
    const { usuario } = renderizarApp('/destinos/cusco/vuelos')

    await usuario.click(within(await screen.findByRole('article', { name: (_, el) => el.textContent.includes('LATAM') })).getByRole('button', { name: 'Elegir este vuelo' }))

    expect(screen.getByRole('link', { name: /Mi viaje/ })).toHaveTextContent('1')
  })

  test('avisa si el hotel no está disponible en todas las fechas del vuelo', () => {
    // JetSMART vuelve el 27 de febrero; este hotel solo está disponible hasta el 21
    renderizarApp('/mi-viaje', { plan: { destino: destinoCusco, vuelo: jetsmart, hotel: { ...palacioInka, disponibleHasta: '2027-02-21' } } })

    expect(screen.getByRole('alert')).toHaveTextContent('El hotel no está disponible en todas las fechas de tu vuelo')
  })

  test('vaciar el plan pide confirmación y deja la página en su estado vacío', async () => {
    const { usuario } = renderizarApp('/mi-viaje', { plan: planCusco })

    await usuario.click(screen.getByRole('button', { name: 'Vaciar plan' }))
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Vaciar plan' }))

    expect(screen.getByText('Aún no planificas un viaje')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Elegir un destino' })).toHaveAttribute('href', '/destinos')
    await waitFor(() => expect(planGuardado().destino).toBeNull())
  })
})
