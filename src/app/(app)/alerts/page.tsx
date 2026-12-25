import Link from "next/link";
import { CaseNotice } from "@/components/case-notice";
import { AlertRow } from "@/components/alert-row";
import { localDate } from "@/lib/format";
import { getAgingAlerts, getSettings } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Aging listings" };

export default async function AlertsPage() {
  const { db, user } = await requireUser();
  const settings = await getSettings(db, user.id);
  const alerts = await getAgingAlerts(db, settings, localDate());

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="page-title">Aging listings</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Listed or last repriced <span className="num">{settings.aging_threshold_days}</span>+ days ago. Each suggestion takes <span className="num">{Number(settings.markdown_percent)}%</span> off. <Link href="/settings" className="underline underline-offset-4">Change these</Link>
        </p>
      </header>
      {alerts.length === 0 ? (
        <CaseNotice title="Nothing is gathering dust."><p>Listings that sit too long show up here.</p></CaseNotice>
      ) : (
        <ul>{alerts.map((a) => <AlertRow key={a.listing_id} alert={a} />)}</ul>
      )}
    </div>
  );
}
