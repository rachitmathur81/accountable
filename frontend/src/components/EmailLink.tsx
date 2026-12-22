/** An email address that can break before the @ when there isn't room. */
export function EmailLink({ email, className = '' }: { email: string; className?: string }) {
  const at = email.lastIndexOf('@')
  return (
    <a href={`mailto:${email}`} className={`text-cerulean-text underline-offset-3 [overflow-wrap:anywhere] ${className}`}>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </a>
  )
}
