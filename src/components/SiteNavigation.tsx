import { useEffect, useRef } from 'react'

export type AppPage = 'inicio' | 'avance' | 'metas' | 'disponibilidad'

type Props = {
  activePage: AppPage
  onNavigate: (page: AppPage) => void
}

const items: Array<{ id: AppPage; label: string; description: string }> = [
  { id: 'inicio', label: 'Inicio', description: '' },
  { id: 'avance', label: 'Avance', description: 'Avance regional y municipal' },
  { id: 'metas', label: 'Metas por frente temático', description: 'Detalle de las metas' },
  { id: 'disponibilidad', label: 'Mapa de disponibilidad', description: 'Disponibilidad documental' },
]

export function SiteNavigation({ activePage, onNavigate }: Props) {
  const activeTabRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' })
  }, [activePage])

  return (
    <header className="site-navigation">
      <div className="site-navigation__inner page-width">
        <nav className="site-navigation__tabs" aria-label="Navegación principal">
          {items.map((item) => (
            <button
              type="button"
              className={`site-navigation__tab${activePage === item.id ? ' is-active' : ''}`}
              aria-current={activePage === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
              ref={activePage === item.id ? activeTabRef : undefined}
              key={item.id}
            >
              <span>{item.label}</span>
              {item.description ? <small>{item.description}</small> : null}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
