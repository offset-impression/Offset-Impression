import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";
import { Missing } from "@/components/site/missing";

export const metadata: Metadata = {
  title: "Privacy policy",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="Draft">
      <p>
        This policy explains what personal information Offset Impression (&ldquo;we&rdquo;) collects
        through offsetimpression.com, why, and how we look after it.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>
          Contact details you give us: name, company, email, phone or WhatsApp number, city and
          country.
        </li>
        <li>
          Order information: product requirements, quantities, delivery details, artwork and
          reference files.
        </li>
        <li>
          Account information if you register: your login email and a securely stored password (we
          never see your password).
        </li>
        <li>
          Payment records: amounts, dates, references and receipts you upload. We do not collect or
          store card numbers.
        </li>
        <li>
          Basic technical data needed to run the website securely, such as cookies that keep you
          logged in.
        </li>
      </ul>
      <h2>Why we use it</h2>
      <ul>
        <li>To answer enquiries, prepare quotations and fulfil orders.</li>
        <li>To keep records of orders, invoices and payments.</li>
        <li>To contact you about your enquiry or order.</li>
        <li>To keep the website and your account secure.</li>
      </ul>
      <p>
        We do not sell your information. We only send marketing messages if you have agreed to
        receive them.
      </p>
      <h2>Who we share it with</h2>
      <p>
        Only with service providers that help us run the website and our business, for example our
        hosting, database, file storage and email providers, and production partners or couriers
        when they need details to complete your order. They may process data outside Pakistan, with
        appropriate safeguards.
      </p>
      <h2>How long we keep it</h2>
      <p>
        Enquiry and order records are kept for as long as needed for business, accounting and legal
        purposes. <Missing what="retention period (e.g. years for financial records)" />
      </p>
      <h2>Your choices</h2>
      <p>
        You can ask us to see, correct or delete your personal information, subject to records we
        must keep by law. Registered customers can update their details in their account.
      </p>
      <h2>Contact</h2>
      <p>
        Questions about this policy: <Missing what="privacy contact email" />
      </p>
    </LegalPage>
  );
}
