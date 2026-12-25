import Link from "next/link";
import { CaseNotice } from "@/components/case-notice";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="px-6">
      <CaseNotice title="Wrong floor.">
        <p>There&apos;s no page here.</p>
        <Button asChild><Link href="/closet">Back to closet</Link></Button>
      </CaseNotice>
    </main>
  );
}
