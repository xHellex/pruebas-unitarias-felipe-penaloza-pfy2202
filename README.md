# Pruebas unitarias · Rumbo Viajes

**Actividad formativa 4: "Desarrollando y ejecutando pruebas unitarias"**, Desarrollo Frontend II (PFY2202), semana 6.
Autor: Felipe Peñaloza.

Este repositorio es la aplicación **Rumbo** de la sumativa anterior, con una batería de pruebas unitarias y de integración hecha con **Jest** y **React Testing Library**. **MSW** simula **todas** las integraciones con el backend: la API REST de destinos y la API GraphQL de vuelos y hoteles.

| | |
| :--- | :--- |
| **Aplicación original (S5)** | <https://github.com/xHellex/viajes-felipe-penaloza-pfy2202> · sitio: <https://xhellex.github.io/viajes-felipe-penaloza-pfy2202/> |
| **Este repositorio** | <https://github.com/xHellex/pruebas-unitarias-felipe-penaloza-pfy2202> |

---

## Resultado

Registro del **27-11-2026**: `npm run test:coverage`, con Jest 30.5.2 y Node 22.23.2.

**25 archivos de prueba y 139 pruebas, todas aprobadas.**

| Métrica | Cobertura | Exigido |
| :--- | :-: | :-: |
| **Sentencias (% Stmts)** | **99,52 %** (418/420) | 50 % |
| Ramas (% Branch) | 97,25 % (389/400) | 50 % |
| **Funciones (% Funcs)** | **99,39 %** (163/164) | 50 % |
| **Líneas (% Lines)** | **100 %** (359/359) | 50 % |

| Carpeta | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :-: | :-: | :-: | :-: |
| `src/components/atoms` | 100 | 94,44 | 100 | 100 |
| `src/components/molecules` | 100 | 98,59 | 100 | 100 |
| `src/components/organisms` | 100 | 95,34 | 100 | 100 |
| `src/context` | 100 | 97,36 | 100 | 100 |
| `src/hooks` | 100 | 100 | 95 | 100 |
| `src/pages` | 98,82 | 97,29 | 100 | 100 |
| `src/services` (REST y GraphQL) | 97,29 a 100 | 94,59 a 100 | 100 | 100 |
| `src/mocks` (handlers y datos) | 100 | 95,65 | 100 | 100 |

El umbral del **50 %** está configurado en `jest.config.js` (`coverageThreshold`) para las cuatro métricas. Si alguna baja de ahí, `npm run test:coverage` falla. Lo comprobé exigiendo 99 % en ramas: el comando terminó con error, *"Coverage for branches (97.25%) does not meet global threshold (99%)"*.

![Reporte HTML de cobertura](docs/capturas/cobertura-html.png)

*Reporte HTML de cobertura (`coverage/index.html`), abierto en Chromium 159 con una ventana de 1100 × 800 px. Generado el 27-11-2026.*

---

## Cómo ejecutar las pruebas

Requisitos: **Node 22** (también sirve Node 20.19 o superior).

```bash
npm install
npm test                  # Jest: las 139 pruebas
npm run test:coverage     # pruebas + tabla de cobertura en la consola + reporte HTML
npm test -- --coverage    # lo mismo, con el comando de la guía de la semana
npm run test:watch        # modo observador mientras se desarrolla
npm run lint              # ESLint, incluidas las pruebas
```

El reporte HTML queda en **`coverage/index.html`**: se abre en el navegador y permite ver línea por línea qué se ejecutó. La carpeta `coverage/` no se sube al repositorio.

Además, **GitHub Actions** ejecuta `npm ci`, `lint` y `test:coverage` en cada push (`.github/workflows/pruebas.yml`) y deja el reporte como artefacto descargable (`cobertura`).

La aplicación se sigue usando igual que en S5:

- `npm run dev` levanta la app en <http://localhost:5173> con las APIs simuladas;
- `npm run build` compila;
- `npm run e2e` corre las pruebas de navegador con Playwright.

---

## Stack de pruebas y por qué

| Pieza | Para qué | Decisión |
| :--- | :--- | :--- |
| **Jest 30** | Ejecuta las pruebas, las aserciones (`expect`), los mocks (`jest.fn`, `jest.spyOn`) y la cobertura | Lo pide la actividad. Las 51 pruebas de S5, que estaban en Vitest, se migraron a Jest, y se retiró Vitest para que haya un solo ejecutor |
| **babel-jest** | Transforma JSX y módulos ES a CommonJS para Jest | El proyecto es Vite (ESM) y no create-react-app como en la guía, así que Jest necesita su propia configuración: `babel.config.cjs`. Vite no la lee, así que `dev` y `build` no cambian |
| **jest-fixed-jsdom** | Navegador simulado (DOM) para React | Es el entorno que recomienda MSW. El `jsdom` normal no trae `fetch`, `Response`, `TextEncoder` ni los *streams* que usan MSW 2, Apollo y React Router |
| **React Testing Library** + **user-event** | Renderizar componentes y usarlos como una persona: buscar por rol y texto, hacer clic, escribir y elegir opciones | Las pruebas no miran el estado interno, solo lo que se ve en pantalla |
| **@testing-library/jest-dom** | Aserciones del DOM: `toBeInTheDocument`, `toBeDisabled`, `toHaveFocus`, `toHaveAttribute`… | |
| **MSW 2** (`setupServer`) | Simular el backend REST y GraphQL en las pruebas | Se usan **los mismos handlers** que en el navegador (`src/mocks/handlers`) |
| **Apollo Client real** | Consultas GraphQL en las pruebas | La guía usa `MockedProvider`, que reemplaza la red. Aquí Apollo hace la petición real y **MSW la responde**, porque la actividad pide MSW para todas las integraciones. Así también se prueban el `fetch`, las variables, la caché y los errores HTTP |

### Detalles de la configuración (`jest.config.js`)

- **`import.meta.env`**: Jest no lo entiende. Toda la app lo lee desde un solo módulo, `src/config/entorno.js`, y en las pruebas `moduleNameMapper` lo cambia por `test/entorno.jest.js`, con la API en `http://localhost/`.
- **Paquetes publicados solo como ESM**: `transformIgnorePatterns` deja que Babel convierta únicamente los paquetes que fallaban:
  - `rettime`, `until-async` y `@open-draft/deferred-promise`, dependencias de MSW;
  - `react-router`, `@remix-run/route-pattern` y `cookie-es`, de React Router 8.
  - Además, `transform` incluye los `.mjs`.
- **`import.meta.hot` dentro de React Router 8**: aparece en su modo *framework* (SSR), que la app no usa. Un plugin de Babel de pocas líneas lo reemplaza solo dentro de `node_modules`.
- **`<dialog>`**: jsdom no implementa `showModal()` ni `close()`. `test/polyfills.js` los agrega para probar el diálogo de confirmación.
- **Zona horaria fija** (`America/Santiago`): las fechas de vuelos y hoteles dan el mismo resultado en cualquier PC y en GitHub Actions.
- **`restoreMocks: true`**: los `jest.spyOn` se deshacen después de cada prueba, aunque la prueba falle.

---

## MSW: todas las integraciones simuladas

`test/setup.js` levanta un servidor MSW para toda la batería:

```js
beforeAll(() => servidor.listen({ onUnhandledRequest: 'error' }))
afterEach(() => { servidor.resetHandlers(); localStorage.clear() })
afterAll(() => servidor.close())
```

- **`onUnhandledRequest: 'error'`**: cualquier petición que no esté simulada **hace fallar la prueba**. Es la garantía de que ninguna prueba toca un backend real.
- **Los mismos handlers del navegador** (`src/mocks/handlers/rest.js` y `graphql.js`) responden en las pruebas. Las pruebas usan el mismo contrato que la aplicación.
- **Escenarios especiales** dentro de cada prueba con `servidor.use(...)`, y `resetHandlers()` los borra al terminar:
  - error 500 con `{ once: true }`, para probar que **Reintentar** recupera la lista;
  - falla de red (`HttpResponse.error()`);
  - 404 en HTML (servicio simulado inactivo);
  - errores GraphQL;
  - respuestas con forma inválida.
- **Peticiones contadas** con `servidor.events.on('request:start')`, para comprobar que la pestaña Hoteles sale de la caché de Apollo (una sola petición GraphQL) y qué variables se enviaron.

---

## Organización de las pruebas

Cada prueba va **junto a lo que prueba** (`TarjetaVuelo.test.jsx` al lado de `TarjetaVuelo.jsx`), como en la guía. Las utilidades compartidas están en `test/`.

```text
jest.config.js          configuración (entorno, mapeos, cobertura y umbral)
babel.config.cjs        Babel solo para Jest
test/
  setup.js              jest-dom + ciclo de vida del servidor MSW
  polyfills.js          <dialog>.showModal()/close() para jsdom
  entorno.jest.js       reemplazo de src/config/entorno.js
  renderizar.jsx        renderizarConProveedores, renderizarApp y envoltorio
src/**/*.test.js(x)     25 archivos de prueba
```

**`test/renderizar.jsx`** monta lo que la app necesita:

- `ApolloProvider` con un **cliente nuevo en cada prueba**, para que la caché de una prueba no afecte a la siguiente;
- `MemoryRouter` en la ruta pedida;
- `PlanViajeProvider`, con un plan inicial opcional;
- un `<output>` oculto con la ruta actual, para comprobar redirecciones y `?continente=`.

`renderizarApp('/destinos/cusco')` monta **las rutas reales** de la aplicación.

**Convenciones:**

- `describe('<Componente o módulo>')`;
- `test('<qué hace> cuando <condición>')`, en español;
- se busca por rol y texto visible (`getByRole`, `findByText`);
- lo que llega por la red se espera con `findBy…` o `waitFor`, nunca con `setTimeout`;
- los valores esperados salen de los mismos datos del mock (`src/mocks/datos`).

---

## Qué cubre cada grupo

| Grupo | Archivos | Pruebas | Casos clave | Criterio de la pauta |
| :--- | :--- | :-: | :--- | :--- |
| **Flujos completos** (rutas reales + Apollo + MSW + plan) | `pages/PaginaDestinos`, `PaginaDestino`, `PaginaMiViaje`, `App` | 31 | Ver la sección siguiente | RTL: interacciones y flujos de datos en componentes complejos |
| **Componentes** | `TarjetaVuelo`, `TarjetaHotel`, `TarjetaDestino`, `MensajeEstado`, `FiltrosDestinos`, `PasosViaje`, `DialogoConfirmacion` | 31 | Ver la sección siguiente | RTL |
| **Hooks** (`renderHook`) | `useRecursoRest`, `useDestinos`/`useDestino`, `useOpcionesViaje`, `useTituloPagina` | 16 | Ver la sección siguiente | Jest y cobertura |
| **Servicios y contrato del mock** | `clienteRest`, `destinosApi`, `cliente` (Apollo), `errores`, `opciones`, `mensajes`, `handlers/rest`, `handlers/graphql` | 43 | Ver la sección siguiente | Jest y MSW |
| **Lógica pura** | `planViaje`, `formato` | 18 | Ver la sección siguiente | Jest |

**Flujos completos (31 pruebas):**

- filtrar por continente, con el cambio en la URL;
- buscar sin tildes;
- estados vacíos;
- error 500 → Reintentar → lista;
- falla de red;
- `/destinos/cusco` → Vuelos;
- REST y GraphQL en la misma vista;
- la caché de Apollo entre pestañas;
- "Solo con disponibilidad";
- un error GraphQL aislado y su Reintentar;
- un destino inexistente;
- elegir vuelo y hotel → **7 noches y $765.000**;
- confirmación al cambiar de destino;
- quitar y vaciar;
- plan guardado en `localStorage` o con el almacenamiento bloqueado;
- la página 404;
- el menú activo;
- la navegación con clics.

**Componentes (31 pruebas):**

- fechas en hora de Chile;
- disponibilidad: agotado, quedan pocos, singular y plural;
- botón deshabilitado, y `onElegir` recibe la opción;
- Reintentar solo cuando corresponde;
- `aria-current="step"`;
- en el diálogo: foco en Cancelar, confirmar, cancelar, clic en el fondo y Esc.

**Hooks (16 pruebas):**

- cargando → datos;
- `recargar()` con *actualizando* y conservando los datos si falla;
- cambio de clave;
- **cancelación al desmontar** (`AbortController`);
- 404 sin reintento;
- `soloDisponibles` con las opciones anteriores visibles;
- `null` → no encontrado;
- error GraphQL → servidor;
- forma inválida → respuesta;
- `document.title` y el foco del título.

**Servicios y contrato del mock (43 pruebas):**

- 200, 400, 404 con JSON y en HTML, 500, red, cuerpo no JSON y cancelación;
- la URL lleva `?continente=` sin parámetros vacíos y el id va codificado;
- la validación de la forma de las respuestas;
- todo destino REST tiene opciones en GraphQL.

**Lógica pura (18 pruebas):**

- elegir y cambiar de destino;
- noches por fecha de Chile;
- total;
- disponibilidad del hotel;
- `localStorage` dañado;
- formato CLP;
- una fecha sin hora no se corre un día.

---

## Exclusiones de cobertura

Se mide **todo `src/`**, también los archivos que ninguna prueba importa. Solo hay 3 exclusiones, en `collectCoverageFrom`:

| Archivo | Por qué se excluye |
| :--- | :--- |
| `src/main.jsx` | Arranque en el navegador: registra el Service Worker de MSW y llama a `createRoot`. No corre en Node; lo cubren las pruebas e2e de Playwright de S5 |
| `src/mocks/browser.js` | Crea el worker de MSW **solo para el navegador**. En las pruebas se usa `src/mocks/node.js` (`setupServer`) con los mismos handlers |
| `src/config/entorno.js` | Lee `import.meta.env` de Vite. En Jest se reemplaza por `test/entorno.jest.js` |

Lo que queda sin cubrir es mínimo:

- un `.catch()` que solo corre si `refetch` de Apollo rechaza su promesa;
- algunas ramas de valores por defecto, por ejemplo `className=''` en `Esqueleto`.

No se excluyeron archivos ni se forzaron pruebas para subir el número.

---

## Cómo se comprobó que las pruebas detectan errores

Una prueba que nunca falla no sirve. En cada grupo cambié el código **a propósito**, confirmé que la prueba fallaba y después restauré el código:

| Cambio a propósito en el código | Prueba que falló |
| :--- | :--- |
| Cambiar el nombre "Cusco" en los datos del mock | Prueba de humo de `App` (no encuentra el destino) |
| Sumar el hotel cuando no hay vuelo (`totalPlan`) | `planViaje`: "sin vuelo el total es 0…" |
| Quitar `encodeURIComponent` del id del destino | `destinosApi`: "codifica el id en la URL…" |
| Tratar un 400 como error de servidor | `clienteRest`: "otro 4xx → respuesta" |
| Quitar `control.abort()` al desmontar | `useRecursoRest`: "al desmontar cancela la petición pendiente" |
| No mostrar las opciones anteriores mientras se actualiza | `useOpcionesViaje`: "soloDisponibles… mantiene las opciones anteriores" |
| Habilitar el botón de un vuelo agotado | `TarjetaVuelo`: "deshabilita el botón… cuando no quedan asientos" |
| Mostrar Reintentar en un 404 | `MensajeEstado`: "con un 404 no ofrece Reintentar" |
| Cambiar la caché de Apollo a `network-only` | `PaginaDestino`: "cambiar a la pestaña Hoteles no repite la consulta GraphQL" |
| No pedir confirmación al cambiar de destino | `PaginaMiViaje`: "elegir en otro destino pide confirmación…" |
| Guardar el continente con otro nombre en la URL | `PaginaDestinos`: "filtrar por continente actualiza la URL…" |
| Contar las noches con otro redondeo | `PaginaMiViaje`: "…7 noches y $765.000" |

Además, la batería completa se ejecutó 4 veces seguidas (una de ellas en serie, con `--runInBand`) sin fallas intermitentes, y no muestra advertencias de `act()` en la consola.

---

## Capturas

**Cobertura:**

![Salida de npm run test:coverage](docs/capturas/cobertura-consola.png)

*Salida de `npm run test:coverage` en la terminal, con Jest 30.5.2 y Node 22.23.2, en Windows 10. Es el texto de la consola presentado como imagen, con un ancho de 1100 px. Generada el 27-11-2026.*

**Aplicación probada** (capturas de S5):

| Captura | Navegador | Tamaño de pantalla |
| :--- | :--- | :--- |
| [Inicio](docs/capturas/01-inicio.png) · [Destinos (REST)](docs/capturas/02-destinos-rest.png) · [Vuelos (GraphQL)](docs/capturas/03-destino-vuelos-graphql.png) · [Hoteles (GraphQL)](docs/capturas/04-destino-hoteles-graphql.png) · [Mi viaje](docs/capturas/05-mi-viaje.png) | Chromium 159 (Playwright) | Escritorio, 1280 × 800 px, página completa |
| [Vacío "Solo con disponibilidad"](docs/capturas/06-vacio-solo-disponibles.png) · [Error 500 con Reintentar](docs/capturas/07-error-servidor-reintentar.png) · [Error GraphQL aislado](docs/capturas/08-error-graphql-aislado.png) · [Destino inexistente](docs/capturas/09-destino-inexistente.png) | Chromium 159 (Playwright) | Escritorio, 1280 × 800 px, página completa |
| [Destinos en móvil](docs/capturas/10-movil-destinos.png) · [Hoteles en móvil](docs/capturas/11-movil-hoteles.png) | Chromium 159 (Playwright) | Móvil, 375 × 812 px |

Los flujos de estas capturas son los mismos que verifican las pruebas de `src/pages/*.test.jsx`.

---

## Cambios respecto de S5

No cambió el comportamiento de la aplicación. Para poder probarla hubo dos ajustes:

1. **`src/config/entorno.js`**: un solo lugar para `import.meta.env`, que antes estaba repartido en 4 archivos.
2. **`crearClienteApollo()`**: una fábrica del cliente Apollo, para crear uno nuevo en cada prueba. La app sigue usando un cliente único.

Además:

- se reemplazó **Vitest** por **Jest** y se migraron sus 51 pruebas;
- el workflow de despliegue a Pages se reemplazó por el de pruebas.

Esta entrega no pide Pages; la app publicada sigue en el repositorio de S5.
