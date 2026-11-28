import { act, renderHook } from '@testing-library/react'
import { useNavigate } from 'react-router'
import { envoltorio } from '../../test/renderizar.jsx'
import { useTituloPagina } from './useTituloPagina.js'

/** Monta el hook con un <h1 tabIndex=-1> real conectado a su ref; devuelve navigate(). */
function renderizar(titulo) {
  const h1 = document.createElement('h1')
  h1.tabIndex = -1
  document.body.append(h1)
  const resultado = renderHook(
    (props) => {
      const ref = useTituloPagina(props.titulo)
      ref.current = h1
      return useNavigate()
    },
    { initialProps: { titulo }, wrapper: envoltorio() },
  )
  return { ...resultado, h1 }
}

afterEach(() => document.body.replaceChildren())

describe('useTituloPagina', () => {
  test('pone el título de la pestaña con el nombre del sitio', () => {
    const { rerender } = renderizar('Destinos')
    expect(document.title).toBe('Destinos | Rumbo')

    rerender({ titulo: 'Cusco' })
    expect(document.title).toBe('Cusco | Rumbo')
  })

  test('no mueve el foco en la primera carga, pero sí al navegar', () => {
    const { result, h1 } = renderizar('Destinos')
    expect(h1).not.toHaveFocus()

    act(() => result.current('/mi-viaje'))
    expect(h1).toHaveFocus()
  })
})
