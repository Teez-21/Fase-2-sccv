export type FollowupView = 'map' | 'detail'

export interface FollowupRoute {
  municipalityId: string | null
  view: FollowupView
}

export function readFollowupRoute(): FollowupRoute {
  const params = new URLSearchParams(window.location.search)
  return {
    municipalityId: params.get('planMunicipio'),
    view: params.get('planVista') === 'detalle' ? 'detail' : 'map',
  }
}

export function writeFollowupRoute(route: FollowupRoute, historyMode: 'push' | 'replace' = 'replace'): void {
  const params = new URLSearchParams(window.location.search)
  if (route.municipalityId) params.set('planMunicipio', route.municipalityId)
  else params.delete('planMunicipio')
  if (route.view === 'detail') params.set('planVista', 'detalle')
  else params.delete('planVista')

  const query = params.toString()
  const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
  if (historyMode === 'push') window.history.pushState(window.history.state, '', url)
  else window.history.replaceState(window.history.state, '', url)
}
