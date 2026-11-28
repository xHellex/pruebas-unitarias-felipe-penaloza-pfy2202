import { ApolloProvider } from '@apollo/client/react'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../src/App.jsx'
import PlanViajeProvider from '../src/context/PlanViajeProvider.jsx'
import { CLAVE_PLAN, serializarPlan } from '../src/context/planViaje.js'
import { crearClienteApollo } from '../src/services/graphql/cliente.js'

/**
 * MemoryRouter no cambia window.location: este elemento oculto muestra la ruta actual
 * para comprobar redirecciones y parámetros (?continente=…) con getByTestId('ubicacion').
 */
function Ubicacion() {
  const { pathname, search } = useLocation()
  return (
    <output data-testid="ubicacion" hidden>
      {pathname + search}
    </output>
  )
}

/** Proveedores de la app: Apollo (cliente nuevo), router en memoria y plan de viaje. */
function crearProveedores({ ruta = '/', plan } = {}) {
  // El plan se lee de localStorage al montar, igual que en el navegador
  if (plan) localStorage.setItem(CLAVE_PLAN, serializarPlan(plan))
  const cliente = crearClienteApollo()

  function Proveedores({ children }) {
    return (
      <ApolloProvider client={cliente}>
        <MemoryRouter initialEntries={[ruta]}>
          <PlanViajeProvider>
            {children}
            <Ubicacion />
          </PlanViajeProvider>
        </MemoryRouter>
      </ApolloProvider>
    )
  }
  return { Proveedores, cliente }
}

/**
 * Renderiza `ui` con los proveedores de la app. Devuelve lo de render() más
 * `usuario` (userEvent) y el `cliente` de Apollo usado.
 */
export function renderizarConProveedores(ui, opciones) {
  const { Proveedores, cliente } = crearProveedores(opciones)
  return { usuario: userEvent.setup(), cliente, ...render(ui, { wrapper: Proveedores }) }
}

/** Monta las rutas reales de la app en `ruta`. */
export function renderizarApp(ruta = '/', opciones) {
  return renderizarConProveedores(<App />, { ...opciones, ruta })
}

/** wrapper para renderHook con los mismos proveedores. */
export function envoltorio(opciones) {
  return crearProveedores(opciones).Proveedores
}
