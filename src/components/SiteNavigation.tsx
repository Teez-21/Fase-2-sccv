import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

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
  const tabsRef = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const updatePill = () => {
      const tabs = tabsRef.current
      const activeTab = activeTabRef.current
      if (!tabs || !activeTab) return
      const tabsRect = tabs.getBoundingClientRect()
      const tabRect = activeTab.getBoundingClientRect()
      setPill({ left: tabRect.left - tabsRect.left + tabs.scrollLeft, width: tabRect.width })
    }
    updatePill()
    window.addEventListener('resize', updatePill)
    return () => window.removeEventListener('resize', updatePill)
  }, [activePage])

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' })
  }, [activePage])

  return (
    <header className="site-navigation">
      <div className="site-navigation__inner page-width">
        <nav className="site-navigation__tabs" aria-label="Navegación principal" ref={tabsRef}>
          {pill ? (
            <span
              className="site-navigation__pill"
              aria-hidden="true"
              style={{ '--pill-left': `${pill.left}px`, '--pill-width': `${pill.width}px` } as CSSProperties}
            />
          ) : null}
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
