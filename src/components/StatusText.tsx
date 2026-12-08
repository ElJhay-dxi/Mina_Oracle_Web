// Status shown as a small coloured dot and plain text (no pill clutter)

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'grey'

const tones: Record<string, Tone> = {
  // money
  Paid: 'green', PartiallyPaid: 'amber', Open: 'blue', Void: 'grey', Overdue: 'red',
  // orders
  Draft: 'grey', Approved: 'blue', Confirmed: 'blue', Received: 'green', Shipped: 'green', Cancelled: 'grey',
  // people, projects, assets
  Active: 'green', OnLeave: 'amber', Terminated: 'grey', Planned: 'blue', OnHold: 'amber', Completed: 'green',
  FullyDepreciated: 'grey', Disposed: 'grey',
  // quality, service, risk
  Pass: 'green', Fail: 'red', InProgress: 'amber', Resolved: 'green', Closed: 'grey',
  Low: 'grey', Medium: 'amber', High: 'red', Urgent: 'red',
  Inactive: 'grey', LowStock: 'red', InStock: 'green',
}

const labels: Record<string, string> = {
  PartiallyPaid: 'Part paid', OnLeave: 'On leave', OnHold: 'On hold', InProgress: 'In progress',
  FullyDepreciated: 'Fully depreciated', LowStock: 'Low stock', InStock: 'In stock',
}

export function StatusText({ status, tone }: { status: string; tone?: Tone }) {
  const t = tone ?? tones[status] ?? 'grey'
  return (
    <span className={`status status-${t}`}>
      <span className="dot" />
      {labels[status] ?? status.replace(/([a-z])([A-Z])/g, '$1 $2')}
    </span>
  )
}
