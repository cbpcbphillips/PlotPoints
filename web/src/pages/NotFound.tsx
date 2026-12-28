import { Link } from 'react-router-dom'
import { Shell } from '../components/Shell'
import { PageTitle } from '../components/States'
import { useProfile } from '../lib/profile'

export function NotFound() {
  const { profile } = useProfile()
  return (
    <Shell title="Page not found" nav={profile != null} ads={false}>
      <PageTitle title="Page not found">
        There is nothing at this address. <Link to="/">Back to PlotPoints</Link>
      </PageTitle>
    </Shell>
  )
}
