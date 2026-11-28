import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client'
import { API_BASE } from '../../config/entorno.js'

/** Cliente con su propia caché. Las pruebas crean uno por render para no compartir datos entre casos. */
export function crearClienteApollo() {
  return new ApolloClient({
    link: new HttpLink({ uri: new URL('graphql', API_BASE).href }),
    cache: new InMemoryCache(),
  })
}

/** Cliente único de la aplicación (main.jsx). */
export const clienteApollo = crearClienteApollo()
