"use client";

import { CaseNotice } from "@/components/case-notice";
import { Button } from "@/components/ui/button";

export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <CaseNotice role="alert" title="The glass is stuck.">
      <p>This page didn&apos;t load. It may be the connection.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </CaseNotice>
  );
}
