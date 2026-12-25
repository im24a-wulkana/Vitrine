import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

/** The closed case. One coat inside, behind fogged glass. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const { google } = await searchParams;
  return (
    <main className="hall">
      <div aria-hidden className="hall-dark -left-[17vmin]" />
      <div aria-hidden className="hall-dark -right-[15vmin]" />
      <div aria-hidden className="hall-dark right-[15vmin] hidden xl:block" />
      <div className="relative z-10 mx-auto grid w-full max-w-5xl content-center justify-items-center gap-x-24 gap-y-10 px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] lg:grid-cols-[auto_18rem] lg:items-end lg:justify-start lg:pl-[8%]">
        <div className="shrine">
          <div className="shrine-case case relic">
            <div aria-hidden className="shrine-tube" />
            <svg aria-hidden="true" viewBox="0 0 240 400" className="shrine-relic" preserveAspectRatio="xMidYMid meet">
              <path d="M120 0v22" stroke="#5d6a6d" strokeWidth="1.5" />
              <path d="M120 40c0-9 13-8 13-17a13 13 0 0 0-26 0" fill="none" stroke="#5d6a6d" strokeWidth="2.5" />
              <path d="M96 48 120 40l24 8 44 22 26 150-26 8-18-88 10 232H64l10-232-18 88-26-8L56 70Z" fill="#12181a" />
              <path d="m96 48 24 62 24-62-24 14Z" fill="#070a0b" />
              <path d="M120 110v262M100 60l-8 60 28 22M140 60l8 60-28 22M84 150l-4 222M156 150l4 222" fill="none" stroke="#3a474b" strokeWidth="1.5" />
            </svg>
            <div aria-hidden className="shrine-frost" />
            <div aria-hidden className="shrine-frost" />
            <h1 className="shrine-name">Vitrine</h1>
          </div>
        </div>
        <div className="flex w-full max-w-[18rem] flex-col gap-4 lg:pb-6">
          <p className="text-[#aab6b9]">Closed. You have the key.</p>
          <LoginForm googleFailed={google === "failed"} />
          <a href="/demo" className="inline-flex min-h-11 items-center self-start text-sm text-[#aab6b9] underline underline-offset-4 hover:text-[#e6eced]">
            Look around without signing in
          </a>
        </div>
      </div>
    </main>
  );
}
