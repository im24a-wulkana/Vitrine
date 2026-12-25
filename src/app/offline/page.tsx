import { CaseNotice } from "@/components/case-notice";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="px-6">
      <CaseNotice title="Power&#39;s out.">
        <p>You&apos;re offline. Vitrine needs a connection to show your things. Try again when it&apos;s back.</p>
      </CaseNotice>
    </main>
  );
}
