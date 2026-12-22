import { Clock3 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { ContactStatus, StageId } from '../api/types'
import { STAGE_TINT, STATUS_NAME, STATUS_TINT, stageName } from '../lib/stages'

const BUTTON = {
  primary: 'bg-green text-ink hover:bg-[#05c391] px-[18px] py-[11px]',
  plain: 'bg-white text-ink hover:bg-lost-tint px-4 py-[9px]',
  soft: 'bg-page text-ink hover:bg-lost-tint px-4 py-[9px]',
  danger: 'bg-raspberry-text text-white hover:bg-[#9d1738] px-[18px] py-[11px]',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: keyof typeof BUTTON
}

export function Button({ look = 'plain', className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors disabled:opacity-60 ${BUTTON[look]} ${className}`}
      {...rest}
    />
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Said by screen readers and shown on hover. */
  label: string
}

export function IconButton({ label, className = '', type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-page hover:text-ink ${className}`}
      {...rest}
    />
  )
}

export function Panel({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-[20px] bg-white px-[22px] py-5 ${className}`} aria-label={title}>
      {title && <h2 className="mb-3 text-[17px]">{title}</h2>}
      {children}
    </section>
  )
}

const BADGE = 'inline-block rounded-full px-3 py-[3px] text-[13px] font-semibold whitespace-nowrap'

export const StageBadge = ({ stage }: { stage: StageId }) => (
  <span className={`${BADGE} ${STAGE_TINT[stage]}`}>{stageName(stage)}</span>
)

export const StatusBadge = ({ status }: { status: ContactStatus }) => (
  <span className={`${BADGE} ${STATUS_TINT[status]}`}>{STATUS_NAME[status]}</span>
)

export const LateLabel = () => (
  <span className="inline-flex items-center gap-1 rounded-md bg-raspberry-tint px-[7px] py-0.5 font-sans text-[12.5px] font-semibold tracking-normal text-raspberry-text">
    <Clock3 size={13} aria-hidden />
    Late
  </span>
)
