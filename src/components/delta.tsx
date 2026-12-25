import { signedMoney } from "@/lib/format";

/** Money gained or lost. The arrow, the sign and the shade all say which. */
export function Delta({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`delta num ${className}`} data-down={value < 0 || undefined}>
      {value !== 0 && <svg aria-hidden="true" viewBox="0 0 10 10" fill={value < 0 ? "none" : "currentColor"} stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round">
        <path d={value < 0 ? "M1 2h8L5 9Z" : "M1 8h8L5 1Z"} />
      </svg>}
      {signedMoney(value)}
    </span>
  );
}
