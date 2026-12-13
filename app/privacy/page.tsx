import { DeveloperLegalNotice } from "@/components/developers/legal-notice";
import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for Auronix Commerce LLC.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <DeveloperLegalNotice privacy />
      <section className="mx-auto max-w-4xl px-6 py-6"><h2 className="text-xl font-semibold">AIO diagnostics</h2><p>We retain operational model and request metadata for 48 hours. If you opt in to share conversation diagnostics, authorized Auronix administrators can review redacted questions and answers for troubleshooting. Content is encrypted and excluded when history is disabled. Do not enter credentials or sensitive personal information.</p></section>
      <LegalPage
        slug="privacy"
        eyebrow="Legal"
        title="Privacy Policy"
        description="How Auronix Commerce LLC collects, uses, and protects information."
      />
    </>
  );
}
