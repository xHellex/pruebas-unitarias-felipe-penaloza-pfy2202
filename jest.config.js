import process from 'node:process'

// Misma zona horaria en cualquier PC y en CI: las fechas de vuelos se muestran en hora de Chile
process.env.TZ = 'America/Santiago'

/** @type {import('jest').Config} */
export default {
  // jsdom con fetch, Response, TextEncoder y streams de Node: lo que necesitan MSW 2, Apollo y React Router
  testEnvironment: 'jest-fixed-jsdom',
  setupFiles: ['<rootDir>/test/polyfills.js'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.js'],
  // jest.spyOn se deshace después de cada prueba, aunque la prueba falle
  restoreMocks: true,
  moduleNameMapper: {
    // Jest no entiende import.meta.env: el único módulo que lo lee se cambia por su versión de pruebas
    '/config/entorno(\\.js)?$': '<rootDir>/test/entorno.jest.js',
  },
  // También .mjs: algunas dependencias de MSW se publican así
  transform: { '\\.[mc]?jsx?$': 'babel-jest' },
  // Paquetes publicados solo como ESM: babel-jest los pasa a CommonJS (solo los que fallaban)
  transformIgnorePatterns: ['/node_modules/(?!(rettime|until-async|@open-draft/deferred-promise|react-router|@remix-run/route-pattern|cookie-es)/)'],
  // Las pruebas e2e son de Playwright (npm run e2e)
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/e2e/', '<rootDir>/dist/'],

  // Cobertura de todo src, también de los archivos que ninguna prueba importa
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/**/*.test.{js,jsx}',
    // Arranque en el navegador (Service Worker y createRoot): lo cubren las pruebas e2e
    '!src/main.jsx',
    // Worker de MSW solo para el navegador; en Node se usa src/mocks/node.js
    '!src/mocks/browser.js',
    // Lee import.meta.env; en Jest se reemplaza por test/entorno.jest.js
    '!src/config/entorno.js',
  ],
  coverageReporters: ['text', 'text-summary', 'html', 'lcov'],
  // La pauta pide más del 50 %: si alguna métrica baja de ahí, npm run test:coverage falla
  coverageThreshold: {
    global: { statements: 50, branches: 50, functions: 50, lines: 50 },
  },
}
