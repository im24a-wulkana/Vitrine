import type { CSSProperties } from "react";
import bagDry from "./cases/bag-dry.webp";
import bagWet from "./cases/bag-wet.webp";
import coatDry from "./cases/coat-dry.webp";
import coatWet from "./cases/coat-wet.webp";
import knitDry from "./cases/knit-dry.webp";
import knitWet from "./cases/knit-wet.webp";
import leatherDry from "./cases/leather-dry.webp";
import leatherWet from "./cases/leather-wet.webp";
import scarfDry from "./cases/scarf-dry.webp";
import scarfWet from "./cases/scarf-wet.webp";
import shirtDry from "./cases/shirt-dry.webp";
import shirtWet from "./cases/shirt-wet.webp";
import trousersDry from "./cases/trousers-dry.webp";
import trousersWet from "./cases/trousers-wet.webp";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

/** Left to right. The coat hangs in the middle. */
const CASES = [
  { name: "bag", dry: bagDry, wet: bagWet },
  { name: "shirt", dry: shirtDry, wet: shirtWet },
  { name: "trousers", dry: trousersDry, wet: trousersWet },
  { name: "coat", dry: coatDry, wet: coatWet },
  { name: "leather", dry: leatherDry, wet: leatherWet },
  { name: "knit", dry: knitDry, wet: knitWet },
  { name: "scarf", dry: scarfDry, wet: scarfWet },
];
const MIDDLE = 3;

/** A hall of closed cases, one piece in each, behind wet glass. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const { google } = await searchParams;
  return (
    <main className="hall">
      <div aria-hidden className="hall-row">
        {CASES.map(({ name, dry, wet }, i) => (
          <div key={name} className="hall-case" data-far={Math.abs(i - MIDDLE)} style={{ "--far": Math.abs(i - MIDDLE), backgroundImage: `url(${dry.src})` } as CSSProperties}>
            <div className="hall-glass" style={{ backgroundImage: `url(${wet.src})` }} />
          </div>
        ))}
      </div>
      <div className="hall-door">
        <div>
          <h1 className="hall-name">Vitrine</h1>
          <p className="mt-3 text-[#aab6b9]">Closed. You have the key.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:max-w-[18rem]">
          <LoginForm googleFailed={google === "failed"} />
          <a href="/demo" className="inline-flex min-h-11 items-center self-start text-sm text-[#aab6b9] underline underline-offset-4 hover:text-[#e6eced]">
            Look around without signing in
          </a>
        </div>
      </div>
    </main>
  );
}
