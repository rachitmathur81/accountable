import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'
import type { FunnelStage, MonthWon } from '../../api/types'
import { longMonth, money, plural, shortMoney, shortMonth } from '../../lib/format'
import { STAGE_FILL, stageName } from '../../lib/stages'

const INK = 'var(--color-ink)'
const NOW = 'var(--color-green)'
const GRID = <CartesianGrid vertical={false} stroke="var(--color-lost-tint)" />
const TICK = { fill: 'var(--color-muted)', fontSize: 12 }
const MONO = { ...TICK, fontFamily: 'var(--font-mono)' }
const MARGIN = { top: 24, right: 24, bottom: 0, left: 0 }

type Point = MonthWon & { fill: string }

const withColors = (months: MonthWon[]): Point[] =>
  months.map((month, i) => ({ ...month, fill: i === months.length - 1 ? NOW : INK }))

interface HoverProps {
  active?: boolean
  payload?: readonly { payload?: MonthWon }[]
}

function Hover({ active, payload }: HoverProps) {
  const month = payload?.[0]?.payload
  if (!active || !month) return null
  return (
    <div className="rounded-lg bg-ink px-3 py-2 text-[13px] text-white">
      <p>
        {longMonth(month.month)} {month.month.slice(0, 4)}
      </p>
      <p className="num font-semibold">{money(month.revenue_cents)}</p>
      <p>{plural(month.deal_count, 'deal')} won</p>
    </div>
  )
}

const months = (
  <XAxis dataKey="month" tickFormatter={shortMonth} tick={TICK} tickLine={false} axisLine={false} interval={0} padding={{ left: 8, right: 8 }} />
)

const summary = (all: MonthWon[], say: (month: MonthWon) => string) =>
  all.map((month) => `${longMonth(month.month)} ${month.month.slice(0, 4)}, ${say(month)}`).join('. ')

interface DotProps {
  cx?: number
  cy?: number
  index?: number
  payload?: Point
}

export function RevenueChart({ data }: { data: MonthWon[] }) {
  const last = data.length - 1
  const best = data.reduce((top, month, i) => (i < last && month.revenue_cents > data[top].revenue_cents ? i : top), 0)

  // The latest month and the best before it carry their figure. The rest show it on hover.
  const dot = ({ cx = 0, cy = 0, index = 0, payload }: DotProps) => (
    <g key={index}>
      <circle cx={cx} cy={cy} r={index === last ? 6 : 4} fill={payload!.fill} stroke="#fff" strokeWidth={2} />
      {(index === last || index === best) && payload!.revenue_cents > 0 && (
        <text x={cx} y={cy - 12} textAnchor="middle" fill={INK} fontSize={13} fontWeight={600} fontFamily="var(--font-mono)">
          {shortMoney(payload!.revenue_cents)}
        </text>
      )}
    </g>
  )

  return (
    <figure>
      <figcaption className="sr-only">Revenue won. {summary(data, (month) => money(month.revenue_cents))}.</figcaption>
      <div aria-hidden>
        <LineChart responsive style={{ width: '100%', height: 335 }} data={withColors(data)} margin={MARGIN} accessibilityLayer={false}>
          {GRID}
          {months}
          <YAxis width={52} tickFormatter={shortMoney} tick={MONO} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip content={<Hover />} cursor={{ stroke: 'var(--color-line)' }} isAnimationActive={false} />
          <Line dataKey="revenue_cents" stroke={INK} strokeWidth={2.5} dot={dot} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </div>
    </figure>
  )
}

export function DealsWonChart({ data }: { data: MonthWon[] }) {
  return (
    <figure>
      <figcaption className="sr-only">Deals won. {summary(data, (month) => plural(month.deal_count, 'deal'))}.</figcaption>
      <div aria-hidden>
        <BarChart responsive style={{ width: '100%', height: 285 }} data={withColors(data)} margin={MARGIN} accessibilityLayer={false}>
          {GRID}
          {months}
          <YAxis width={52} tick={MONO} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip content={<Hover />} cursor={{ fill: 'var(--color-page)' }} isAnimationActive={false} />
          <Bar dataKey="deal_count" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </div>
    </figure>
  )
}

const HEIGHT = 190
const WIDTH = 100
const GAP = 1

/** One band that narrows from stage to stage. Its height at each stage is the value that got there. */
export function FunnelBand({ funnel }: { funnel: FunnelStage[] }) {
  const most = Math.max(...funnel.map((stage) => stage.reached_cents), 1)
  // A stage with a little value keeps a visible sliver.
  const half = funnel.map(({ reached_cents: value }) => (value ? Math.max(1.5, ((value / most) * HEIGHT) / 2) : 0.5))
  const middle = HEIGHT / 2
  return (
    <svg
      viewBox={`0 0 ${WIDTH * funnel.length} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="mt-3.5 block h-[190px] w-full"
      role="img"
      aria-label={`Sales funnel. ${funnel.map((s) => `${stageName(s.stage)}, ${money(s.reached_cents)}`).join('. ')}.`}
    >
      {funnel.map((stage, i) => {
        const left = i * WIDTH
        const right = left + WIDTH - (i < funnel.length - 1 ? GAP : 0)
        const bend = left + WIDTH / 2
        const control = (bend + right) / 2
        const here = half[i]
        const next = half[i + 1] ?? here
        return (
          <path
            key={stage.stage}
            fill={stage.reached_cents ? STAGE_FILL[stage.stage] : 'var(--color-line)'}
            d={`M${left},${middle - here}H${bend}C${control},${middle - here} ${control},${middle - next} ${right},${middle - next}V${middle + next}C${control},${middle + next} ${control},${middle + here} ${bend},${middle + here}H${left}Z`}
          >
            <title>{`${stageName(stage.stage)}: ${money(stage.reached_cents)}, ${plural(stage.reached_count, 'deal')}`}</title>
          </path>
        )
      })}
    </svg>
  )
}
