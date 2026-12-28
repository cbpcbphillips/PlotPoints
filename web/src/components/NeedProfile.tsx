import { Navigate, useLocation } from 'react-router-dom'

/** Send a visitor with no profile to the import form, remembering the page they asked for. */
export function NeedProfile() {
  const { pathname, search } = useLocation()
  return <Navigate to="/" replace state={{ from: pathname + search }} />
}
