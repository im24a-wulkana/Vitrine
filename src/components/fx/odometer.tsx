"use client";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** A whole number whose digits roll when it changes. Screen readers get the plain number. */
export function Odometer({ value }: { value: number }) {
  const digits = String(Math.max(0, Math.round(value))).split("").map(Number);
  return (
    <span className="odo">
      <span className="sr-only">{value}</span>
      <span aria-hidden className="odo-digits">
        {digits.map((digit, i) => (
          // Counted from the right, so units stay units when a digit is added.
          <span key={digits.length - i} className="odo-col">
            <span style={{ transform: `translateY(${digit * -10}%)` }}>
              {DIGITS.map((d) => <span key={d}>{d}</span>)}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
