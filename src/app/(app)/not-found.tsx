import Link from "next/link";
import { CaseNotice } from "@/components/case-notice";
import { Button } from "@/components/ui/button";

export default function Missing() {
  return (
    <CaseNotice title="Empty case.">
      <p>Whatever was here is gone.</p>
      <Button asChild><Link href="/closet">Back to closet</Link></Button>
    </CaseNotice>
  );
}
