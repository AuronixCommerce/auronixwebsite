import { PageHeader } from "@/components/site/page-header";
import { Section } from "@/components/site/section";
import { PartnershipBooking } from "@/components/partner/booking";
export const metadata = {
  title: "Book a Partnership Call",
  description:
    "Choose an available Auronix partnership call time and confirm with your verified email.",
};
export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="LET’S TALK"
        title={<>Make your next connection.</>}
        description="Choose an available time, share a few details, and verify your email. If no times are open, ask our team to arrange a call."
      />
      <Section>
        <PartnershipBooking />
      </Section>
    </>
  );
}
