import { PageHeader } from '../components/PageHeader'

// Stands in for module screens until they are built
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="card">
        <p className="muted">This screen is coming next.</p>
      </div>
    </>
  )
}
