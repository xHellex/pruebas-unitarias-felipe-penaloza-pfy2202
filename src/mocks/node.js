import { setupServer } from 'msw/node'
import { handlers } from './handlers/index.js'

/** Servidor MSW para las pruebas en Node (Jest). */
export const servidor = setupServer(...handlers)
