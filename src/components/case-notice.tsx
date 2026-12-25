/** An empty case with a line of text: nothing here, still loading, or something broke. */
export function CaseNotice({ title, children, waking = false, role }: { title: string; children?: React.ReactNode; waking?: boolean; role?: "status" | "alert" }) {
  return (
    <div role={role} className="flex flex-col items-start gap-5 py-14 md:py-24 md:pl-[12%]">
      <div aria-hidden className="dead-case" data-waking={waking || undefined} />
      <p className="page-title max-w-[12ch]">{title}</p>
      {children && <div className="flex max-w-sm flex-col items-start gap-4 text-muted-foreground">{children}</div>}
    </div>
  );
}
