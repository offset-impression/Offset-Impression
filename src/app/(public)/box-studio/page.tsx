import type { Metadata } from "next";

import { Accent } from "@/components/site/section";
import { Container, Eyebrow } from "@/components/ui/container";
import { BoxStudio } from "@/features/box-studio/studio";
import { getCompanyProfile } from "@/lib/site/company";

export const metadata: Metadata = {
  title: "Design your box in 3D",
  description:
    "Choose the size, colour and finish, put your logo on the box and turn it around in 3D. Then ask Offset Impression, Karachi, for a quotation.",
  alternates: { canonical: "/box-studio" },
};

export default async function BoxStudioPage() {
  const company = await getCompanyProfile();
  return (
    <div className="paper-grain">
      <Container className="pt-10 pb-20 md:pt-16 md:pb-28">
        <Eyebrow>3D box studio</Eyebrow>
        <h1 className="mt-4 mb-8 text-headline font-semibold md:mb-12">
          See your box <Accent>before we print it.</Accent>
        </h1>
        <BoxStudio whatsapp={company.whatsapp} />
      </Container>
    </div>
  );
}
