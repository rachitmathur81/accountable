import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd'
import { Plus } from 'lucide-react'
import { memo, useState } from 'react'
import type { Deal, Stage, StageId } from '../../api/types'
import { Figures, PageHeading } from '../../components/Layout'
import { RecordLink } from '../../components/links'
import { AddAction } from '../../components/RecordActions'
import { Ready } from '../../components/states'
import { IconButton, LateLabel, StageBadge } from '../../components/ui'
import { inStage, totals } from '../../lib/board'
import { formatDate, money, plural } from '../../lib/format'
import { STAGE_FILL, STAGE_TINT } from '../../lib/stages'
import { DealForm } from '../deals/dialogs'
import { LostReason } from './LostReason'
import { useBoard } from './useBoard'

export function PipelinePage() {
  const board = useBoard()
  const [adding, setAdding] = useState<StageId | null>(null)
  const [lost, setLost] = useState<Deal | null>(null)

  const drop = ({ draggableId, source, destination }: DropResult) => {
    if (!destination) return
    const to = destination.droppableId as StageId
    if (to === source.droppableId && destination.index === source.index) return
    const id = Number(draggableId)
    board.move(id, to, destination.index)
    if (to === 'lost' && source.droppableId !== 'lost') setLost(board.deals!.find((deal) => deal.id === id)!)
  }

  return (
    // The board fills the window, and each column scrolls by itself.
    <div className="flex -mb-10 h-[calc(100vh-80px)] min-h-[420px] flex-col">
      <AddAction what="deal" onClick={() => setAdding('new')} />
      <Ready queries={board.queries}>
        {() => {
          const deals = board.deals!
          const stages = board.stages!
          const open = stages.filter((stage) => stage.is_open)
          const all = totals(deals.filter((deal) => open.some((stage) => stage.id === deal.stage)))
          return (
            <>
              <PageHeading title="Pipeline" note="All amounts in US dollars">
                <Figures
                  items={[
                    ['Open deals', String(all.count)],
                    ['Open pipeline', money(all.value)],
                    ['Expected revenue', money(all.expected)],
                  ]}
                />
              </PageHeading>
              <OpenValue deals={deals} stages={open} />
              <DragDropContext onDragEnd={drop}>
                <div className="grid min-h-0 flex-1 grid-cols-[repeat(4,minmax(0,1.2fr))_repeat(2,minmax(0,1fr))] gap-3 max-[1200px]:gap-2">
                  {stages.map((stage) => (
                    <Column key={stage.id} stage={stage} deals={inStage(deals, stage.id)} onAdd={() => setAdding(stage.id)} />
                  ))}
                </div>
              </DragDropContext>
            </>
          )
        }}
      </Ready>
      {adding && <DealForm stage={adding} onClose={() => setAdding(null)} />}
      {lost && <LostReason name={lost.name} onSave={(reason) => board.saveReason(lost.id, reason)} onClose={() => setLost(null)} />}
    </div>
  )
}

/** A slim bar showing how the open value divides between the stages. */
function OpenValue({ deals, stages }: { deals: Deal[]; stages: Stage[] }) {
  const parts = stages.map((stage) => ({ stage, value: totals(inStage(deals, stage.id)).value })).filter((part) => part.value)
  return (
    <div
      role="img"
      aria-label={`Open value: ${parts.map(({ stage, value }) => `${stage.name} ${money(value)}`).join(', ') || 'none'}`}
      className="mb-4 flex h-4 shrink-0 gap-[3px] overflow-hidden rounded-full bg-lost-tint"
    >
      {parts.map(({ stage, value }) => (
        <div
          key={stage.id}
          title={`${stage.name}, ${money(value)}`}
          className="rounded-[4px] transition-[flex-grow] duration-300"
          style={{ flex: `${value} 0 0`, background: STAGE_FILL[stage.id] }}
        />
      ))}
    </div>
  )
}

function Column({ stage, deals, onAdd }: { stage: Stage; deals: Deal[]; onAdd: () => void }) {
  const { count, value, expected } = totals(deals)
  return (
    <section aria-label={stage.name} className="flex min-h-0 flex-col rounded-[20px] bg-white px-2.5 pt-3.5 max-[1200px]:px-1.5">
      <div className="px-1.5 pb-3">
        <div className="flex items-center justify-between">
          <h2>
            <StageBadge stage={stage.id} />
          </h2>
          <IconButton label={`Add deal at ${stage.name}`} className={`!size-7 ${STAGE_TINT[stage.id]}`} onClick={onAdd}>
            <Plus size={16} />
          </IconButton>
        </div>
        <p className="num mt-2 text-xl font-semibold max-[1200px]:text-[17px]">{money(value)}</p>
        <p className="text-[13px] whitespace-nowrap text-muted max-[1200px]:text-xs">{money(expected)} expected</p>
        <p className="text-[13px] text-muted">{plural(count, 'deal')}</p>
      </div>
      <Droppable droppableId={stage.id}>
        {(drop, { isDraggingOver }) => (
          <div
            ref={drop.innerRef}
            {...drop.droppableProps}
            className={`min-h-0 flex-1 overflow-y-auto rounded-t-[14px] pb-3 transition-colors [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] ${isDraggingOver ? STAGE_TINT[stage.id] : ''}`}
          >
            {deals.map((deal, index) => (
              <Card key={deal.id} deal={deal} index={index} />
            ))}
            {drop.placeholder}
          </div>
        )}
      </Droppable>
    </section>
  )
}

const Card = memo(function Card({ deal, index }: { deal: Deal; index: number }) {
  return (
    <Draggable draggableId={String(deal.id)} index={index}>
      {(drag, { isDragging }) => (
        <article
          ref={drag.innerRef}
          {...drag.draggableProps}
          {...drag.dragHandleProps}
          role="article"
          aria-roledescription="Card you can move"
          aria-label={deal.name}
          className={`mb-2 rounded-[14px] bg-page px-3.5 py-3 text-ink -outline-offset-2 max-[1200px]:px-2.5 ${isDragging ? 'shadow-[0_10px_26px_rgb(7_59_76/0.25)]' : ''}`}
        >
          <RecordLink to="deals" id={deal.id} className="block text-[14.5px] leading-tight font-semibold">
            {deal.name}
          </RecordLink>
          {deal.organization_name && <p className="text-[13.5px] break-words text-muted">{deal.organization_name}</p>}
          <p className="num mt-2 flex items-center justify-between gap-1 text-[13.5px]">
            <span className="text-[15px] font-semibold max-[1200px]:text-sm">{money(deal.value_cents)}</span>
            {deal.probability}%
          </p>
          <p className="num mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[13px] text-muted">
            {formatDate(deal.close_date)}
            {deal.is_late && <LateLabel />}
          </p>
        </article>
      )}
    </Draggable>
  )
})
