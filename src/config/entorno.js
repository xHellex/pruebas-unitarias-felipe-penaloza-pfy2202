/*
 * Único módulo que lee import.meta.env (variables de Vite). Jest no entiende import.meta:
 * en las pruebas este archivo se reemplaza por test/entorno.jest.js (moduleNameMapper).
 */

/** Base del sitio: "/" en desarrollo, "/<repositorio>/" en GitHub Pages. */
export const BASE_URL = import.meta.env.BASE_URL

/** URL absoluta de la API (REST y GraphQL), que cuelga de la base del sitio. */
export const API_BASE = import.meta.env.VITE_API_BASE ?? new URL(BASE_URL, window.location.origin).href

/** "development", "production" o "test". */
export const MODO = import.meta.env.MODE

export const ES_PRODUCCION = import.meta.env.PROD
