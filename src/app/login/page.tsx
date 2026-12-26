import type { CSSProperties } from "react";
import bag from "./cases/bag.webp";
import coat from "./cases/coat.webp";
import knit from "./cases/knit.webp";
import leather from "./cases/leather.webp";
import scarf from "./cases/scarf.webp";
import shirt from "./cases/shirt.webp";
import trousers from "./cases/trousers.webp";
import { loginStart } from "@/lib/email-login";
import { EmailLogin } from "./email-login";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

/** Left to right. The coat hangs in the middle. */
const CASES = [
  { name: "bag", picture: bag },
  { name: "shirt", picture: shirt },
  { name: "trousers", picture: trousers },
  { name: "coat", picture: coat },
  { name: "leather", picture: leather },
  { name: "knit", picture: knit },
  { name: "scarf", picture: scarf },
];
const MIDDLE = 3;

/** A curved front of closed cases, one piece in each. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  return (
    <main className="hall">
      <div aria-hidden className="hall-row">
        {CASES.map(({ name, picture }, i) => (
          <div key={name} className="hall-case" data-far={Math.abs(i - MIDDLE)} style={{ "--far": Math.abs(i - MIDDLE), backgroundImage: `url(${picture.src})` } as CSSProperties}>
            <div className="hall-shade" />
          </div>
        ))}
      </div>
      <div className="hall-door">
        <div>
          <h1 className="hall-name">Vitrine</h1>
          <p className="mt-3 text-[#aab6b9]">Closed. You have the key.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:max-w-[18rem]">
          <LoginForm googleFailed={params.google === "failed"} />
          <EmailLogin {...loginStart(params)} />
          <a href="/demo" className="inline-flex min-h-11 items-center self-start text-sm text-[#aab6b9] underline underline-offset-4 hover:text-[#e6eced]">
            Look around without signing in
          </a>
        </div>
      </div>
    </main>
  );
}
