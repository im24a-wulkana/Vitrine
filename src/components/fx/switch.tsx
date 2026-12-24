"use client";

/** An on/off setting. Wrap it in a <label> with its text, or pass aria-label. */
export function Switch({ checked, onChange, ...props }: { checked: boolean; onChange: (checked: boolean) => void; "aria-label"?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch" onClick={() => onChange(!checked)} {...props}>
      <span className="switch-thumb" />
    </button>
  );
}
