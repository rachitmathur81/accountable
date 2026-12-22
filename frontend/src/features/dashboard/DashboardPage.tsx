import { useState } from 'react'
import { useDashboard } from '../../api/queries'
import type { Dashboard, FunnelStage, MonthWon, TimelineEntry } from '../../api/types'
import { DoneCheckbox, KindIcon } from '../../components/activities'
import { Figures, PageHeading } from '../../components/Layout'
import { RecordLink } from '../../components/links'
import { AddAction } from '../../components/RecordActions'
import { Empty, Ready } from '../../components/states'
import { Button, Panel } from '../../components/ui'
import { formatDate, formatMoment, longMonth, money, plural } from '../../lib/format'
import { STAGE_TINT, stageName } from '../../lib/stages'
import { DealForm } from '../deals/dialogs'
import { DealsWonChart, FunnelBand, RevenueChart } from './charts'

export function DashboardPage() {
  const query = useDashboard()
  const [adding, setAdding] = useState(false)
  return (
    <>
      <AddAction what="deal" onClick={() => setAdding(true)} />
      <Ready queries={[query]}>{() => <Contents data={query.data!} />}</Ready>
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </>
  )
}

/** "Up 68% on November" */
export function compare(now: MonthWon, before: MonthWon) {
  const name = longMonth(before.month)
  if (!before.revenue_cents) return `Nothing was won in ${name}`
  const change = Math.round((now.revenue_cents / before.revenue_cents - 1) * 100)
  if (!change) return `About the same as ${name}`
  return `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)}% on ${name}`
}

function Contents({ data }: { data: Dashboard }) {
  const [before, now] = data.months.slice(-2)
  return (
    <>
      <PageHeading
        title={`${money(now.revenue_cents)} won so far this month`}
        tab="Dashboard"
        note={`${compare(now, before)}. All amounts in US dollars.`}
      >
        <Figures
          items={[
            ['Deals won this month', String(now.deal_count)],
            ['Open pipeline', money(data.open_cents)],
            ['Expected revenue', money(data.expected_cents)],
          ]}
        />
      </PageHeading>
      <Funnel data={data} won={now} />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-5">
        <FollowUps entries={data.follow_ups} />
        <div className="grid gap-5">
          <Panel title="Revenue won by month">
            <RevenueChart data={data.months} />
          </Panel>
          <Panel title="Deals won by month">
            <DealsWonChart data={data.months} />
          </Panel>
        </div>
        <Recent entries={data.recent} />
      </div>
    </>
  )
}

function Funnel({ data, won }: { data: Dashboard; won: MonthWon }) {
  return (
    <section aria-label="Sales funnel and open pipeline" className="mb-5 rounded-[28px] bg-white px-7 pt-6 pb-[22px]">
      <h2 className="text-[17px]">
        Sales funnel and open pipeline
        {data.late_count > 0 && <span className="ml-3 text-sm font-medium text-raspberry-text">{plural(data.late_count, 'open deal')} running late</span>}
      </h2>
      <div className="mt-3.5 grid grid-cols-5">
        {data.funnel.map((stage) => (
          <div key={stage.stage}>
            <h3 className="text-[15px]">{stageName(stage.stage)}</h3>
            <p className="num text-[22px] font-semibold tracking-[-0.04em] max-[1200px]:text-lg">{money(stage.reached_cents)}</p>
            <p className="text-sm text-muted">{plural(stage.reached_count, 'deal')} reached this</p>
          </div>
        ))}
      </div>
      <FunnelBand funnel={data.funnel} />
      <div className="mt-3 grid grid-cols-5 gap-2">
        {data.funnel.map((stage) => (
          <StageNow key={stage.stage} stage={stage} won={won} />
        ))}
      </div>
    </section>
  )
}

function StageNow({ stage, won }: { stage: FunnelStage; won: MonthWon }) {
  const isWon = stage.stage === 'won'
  const figures = isWon
    ? [['Value', won.revenue_cents] as const]
    : [['Value', stage.open_cents] as const, ['Expected', stage.expected_cents] as const]
  return (
    <div className={`rounded-[14px] px-3.5 py-[11px] text-[13.5px] ${STAGE_TINT[stage.stage]} !text-ink`}>
      <p className="text-[14.5px] font-semibold">{isWon ? `${won.deal_count} won this month` : `${stage.open_count} open now`}</p>
      {figures.map(([name, cents]) => (
        <p key={name} className="flex flex-wrap justify-between gap-x-2">
          {name} <span className="num">{money(cents)}</span>
        </p>
      ))}
    </div>
  )
}

/** The contact or deal an entry is about. */
const About = ({ entry }: { entry: TimelineEntry }) =>
  entry.deal_id ? (
    <RecordLink to="deals" id={entry.deal_id} className="text-sm text-muted">
      {entry.deal_name}
    </RecordLink>
  ) : (
    <RecordLink to="contacts" id={entry.contact_id!} className="text-sm text-muted">
      {entry.contact_name}
    </RecordLink>
  )

const GROUPS = [
  ['overdue', 'Overdue', 'text-raspberry-text'],
  ['today', 'Due today', 'text-muted'],
  ['upcoming', 'Upcoming', 'text-muted'],
] as const

const FIRST_SHOWN = 10

function FollowUps({ entries }: { entries: TimelineEntry[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? entries : entries.slice(0, FIRST_SHOWN)
  return (
    <Panel title="Follow-ups">
      {!entries.length && <Empty>Nothing to follow up.</Empty>}
      {GROUPS.map(([state, title, look]) => {
        const group = shown.filter((entry) => entry.follow_up_state === state)
        return (
          group.length > 0 && (
            <section key={state} aria-label={title} className="mb-3 last:mb-0">
              <h3 className={`text-sm ${look}`}>{title}</h3>
              <ul>
                {group.map((entry) => (
                  <li key={entry.id} className="flex gap-3 py-2">
                    <span className="pt-0.5">
                      <DoneCheckbox entry={entry} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium break-words">{entry.description}</p>
                      <About entry={entry} />
                    </div>
                    <span className={`num pt-0.5 text-[13px] whitespace-nowrap ${state === 'overdue' ? 'font-semibold text-raspberry-text' : 'text-muted'}`}>
                      {formatDate(entry.follow_up_date!)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )
        )
      })}
      {entries.length > FIRST_SHOWN && (
        <Button look="soft" className="mt-2" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show all ${entries.length}`}
        </Button>
      )}
    </Panel>
  )
}

function Recent({ entries }: { entries: TimelineEntry[] }) {
  return (
    <Panel title="Recent activity">
      {!entries.length && <Empty>Nothing has happened yet.</Empty>}
      <ul>
        {entries.map((entry) => (
          <li key={`${entry.kind}-${entry.id}`} className="flex gap-3 py-2">
            <KindIcon entry={entry} />
            <div className="min-w-0 flex-1">
              <p className="font-medium break-words">{entry.description}</p>
              <About entry={entry} />
              <p className="text-[13px] text-muted">{formatMoment(entry.at)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
