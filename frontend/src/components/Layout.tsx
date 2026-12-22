import { createContext, useContext, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, Outlet } from 'react-router'

const SECTIONS = [
  ['/', 'Dashboard'],
  ['/organizations', 'Organizations'],
  ['/contacts', 'Contacts'],
  ['/deals', 'Deals'],
  ['/pipeline', 'Pipeline'],
]

const ActionSlot = createContext<HTMLElement | null>(null)

/** Puts the page's main action at the right of the top bar. */
export function MainAction({ children }: { children: ReactNode }) {
  const slot = useContext(ActionSlot)
  return slot && createPortal(children, slot)
}

export function Layout() {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  return (
    <ActionSlot value={slot}>
      <header className="flex h-20 items-center gap-7 px-9">
        <span className="text-[21px] font-bold tracking-[-0.03em]">Accountable</span>
        <nav aria-label="Sections" className="flex gap-0.5 rounded-full bg-white p-[5px]">
          {SECTIONS.map(([path, name]) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className="rounded-full px-4 py-2 font-medium text-muted transition-colors hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-white"
            >
              {name}
            </NavLink>
          ))}
        </nav>
        <div ref={setSlot} className="ml-auto" />
      </header>
      <main className="px-9 pb-10">
        <Outlet />
      </main>
    </ActionSlot>
  )
}

interface PageHeadingProps {
  title: string
  /** For the browser tab, if it's not the same as the title. */
  tab?: string
  children?: ReactNode
  note?: ReactNode
}

export function PageHeading({ title, tab = title, children, note }: PageHeadingProps) {
  return (
    <div className="mt-2 mb-5 flex items-end justify-between gap-8">
      <title>{`${tab} | Accountable`}</title>
      <div className="min-w-0">
        <h1 className="font-serif text-[42px] leading-[1.08] font-normal tracking-[-0.015em] break-words">{title}</h1>
        {note && <div className="mt-1.5 text-muted">{note}</div>}
      </div>
      {children}
    </div>
  )
}

/** Figures at the right of a page heading. */
export function Figures({ items }: { items: [name: string, value: string][] }) {
  return (
    <dl className="flex shrink-0 gap-8 text-right">
      {items.map(([name, value]) => (
        <div key={name}>
          <dt className="text-sm text-muted">{name}</dt>
          <dd className="num text-[25px] font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
