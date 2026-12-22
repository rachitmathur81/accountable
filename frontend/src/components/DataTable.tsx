import {
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type Row,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Pencil, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { plural } from '../lib/format'
import { Empty } from './states'
import { Button, IconButton } from './ui'

export const tableParts = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})

const PAGE_SIZE = 25
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })

/** Sorts text without minding capitals. */
export function byText<T extends object>(a: Row<typeof tableParts, T>, b: Row<typeof tableParts, T>, column: string) {
  return collator.compare(String(a.getValue(column)), String(b.getValue(column)))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each column has its own type of value
export type Columns<T extends object> = ColumnDef<typeof tableParts, T, any>[]

interface DataTableProps<T extends { id: number; name: string }> {
  rows: T[]
  columns: Columns<T>
  /** The text a search looks through. */
  searchable: (row: T) => (string | null)[]
  /** A column to start sorted by, smallest first. */
  sortedBy: string
  /** What the rows are: "contact" */
  what: string
  /** Numeric columns, lined up on the right. */
  numeric?: string[]
  filter?: ReactNode
  isFiltered?: boolean
  onAdd: () => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
}

/**
 * A table with search, sorting and pages. What it's showing is kept in the web address, so coming
 * back to it from a record shows the same thing.
 */
export function DataTable<T extends { id: number; name: string }>({
  rows, columns, searchable, sortedBy, what, numeric = [], filter, isFiltered, onAdd, onEdit, onDelete,
}: DataTableProps<T>) {
  const [params, setParams] = useSearchParams()
  const change = (changes: Record<string, string | null>) =>
    setParams(
      (current) => {
        for (const [name, value] of Object.entries(changes)) value ? current.set(name, value) : current.delete(name)
        return current
      },
      { replace: true },
    )

  // The box keeps its own text so that typing never waits for the address to change.
  const inAddress = params.get('search') ?? ''
  const [search, setSearch] = useState(inAddress)
  const written = useRef(inAddress)
  useEffect(() => {
    if (inAddress !== written.current) setSearch(inAddress)
    written.current = inAddress
  }, [inAddress])

  const found = useMemo(() => {
    const wanted = search.trim().toLowerCase()
    return wanted ? rows.filter((row) => searchable(row).some((text) => text?.toLowerCase().includes(wanted))) : rows
  }, [rows, search, searchable])

  const sort = params.get('sort') ?? sortedBy
  const sorting = useMemo(() => [{ id: sort.replace(/^-/, ''), desc: sort.startsWith('-') }], [sort])
  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const page = Math.min(lastPage, Math.max(1, Math.floor(Number(params.get('page'))) || 1))
  const pagination = useMemo(() => ({ pageIndex: page - 1, pageSize: PAGE_SIZE }), [page])

  const table = useTable({
    features: tableParts,
    columns,
    data: found,
    getRowId: (row) => String(row.id),
    state: { sorting, pagination },
    autoResetPageIndex: false,
    defaultColumn: { sortUndefined: 'last' },
  })

  return (
    <div className="rounded-[20px] bg-white px-2 pt-4 pb-3">
      <div className="mb-2 flex items-center gap-4 px-4">
        <label className="relative">
          <span className="sr-only">Search {what}s</span>
          <Search size={17} aria-hidden className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            placeholder={`Search ${what}s`}
            onChange={(event) => {
              const text = event.target.value
              setSearch(text)
              written.current = text
              change({ search: text, page: null })
            }}
            className="w-72 rounded-full bg-page py-2.5 pr-4 pl-10 placeholder:text-muted"
          />
        </label>
        {filter}
        <p role="status" className="ml-auto text-muted">
          {plural(found.length, what)}
        </p>
      </div>
      <table className="w-full text-left">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const { id } = header.column
                const [active] = sorting
                const direction = active.id === id ? (active.desc ? 'descending' : 'ascending') : undefined
                return (
                  <th key={id} aria-sort={direction} className={`px-1 py-1 ${numeric.includes(id) ? 'text-right' : ''}`}>
                    <button
                      type="button"
                      onClick={() => change({ sort: direction === 'ascending' ? `-${id}` : id, page: null })}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[13.5px] font-semibold whitespace-nowrap text-muted hover:text-ink"
                    >
                      <table.FlexRender header={header} />
                      {direction === 'ascending' && <ArrowUp size={14} aria-hidden />}
                      {direction === 'descending' && <ArrowDown size={14} aria-hidden />}
                    </button>
                  </th>
                )
              })}
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="group hover:bg-page">
              {row.getAllCells().map((cell) => (
                <td
                  key={cell.id}
                  className={`px-4 py-2.5 first:rounded-l-xl ${numeric.includes(cell.column.id) ? 'num text-right text-sm' : ''}`}
                >
                  <table.FlexRender cell={cell} />
                </td>
              ))}
              <td className="rounded-r-xl py-1.5 pr-3 text-right whitespace-nowrap">
                <IconButton label={`Edit ${row.original.name}`} className="hover:bg-white" onClick={() => onEdit(row.original)}>
                  <Pencil size={16} />
                </IconButton>
                <IconButton
                  label={`Delete ${row.original.name}`}
                  className="hover:bg-white hover:text-raspberry-text"
                  onClick={() => onDelete(row.original)}
                >
                  <Trash2 size={16} />
                </IconButton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!found.length && (
        <Empty>
          {search || isFiltered ? (
            `No ${what}s match your search.`
          ) : (
            <span className="grid justify-items-center gap-3">
              There are no {what}s yet.
              <Button look="soft" onClick={onAdd}>
                Add {what}
              </Button>
            </span>
          )}
        </Empty>
      )}
      {lastPage > 1 && (
        <nav aria-label="Pages" className="mt-2 flex items-center justify-end gap-2 px-4 text-muted">
          <IconButton label="Previous page" disabled={page === 1} className="disabled:opacity-35" onClick={() => change({ page: page > 2 ? String(page - 1) : null })}>
            <ChevronLeft size={18} />
          </IconButton>
          <span>
            Page {page} of {lastPage}
          </span>
          <IconButton label="Next page" disabled={page === lastPage} className="disabled:opacity-35" onClick={() => change({ page: String(page + 1) })}>
            <ChevronRight size={18} />
          </IconButton>
        </nav>
      )}
    </div>
  )
}
