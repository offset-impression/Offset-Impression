import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";
import { Missing } from "@/components/site/missing";

export const metadata: Metadata = {
  title: "Terms & conditions",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms & conditions" updated="Draft">
      <p>
        These terms apply to quotations, orders and the use of offsetimpression.com. Specific terms
        in a written quotation take priority.
      </p>
      <h2>Quotations and prices</h2>
      <ul>
        <li>
          Prices are given in a written quotation and depend on the specification, quantity and
          finish.
        </li>
        <li>
          Quotations are valid for the period stated on them.{" "}
          <Missing what="standard validity period" />
        </li>
        <li>Prices shown on the website, if any, are indicative until confirmed in a quotation.</li>
        <li>
          Taxes are shown separately where applicable. <Missing what="sales tax treatment" />
        </li>
      </ul>
      <h2>Orders and payment</h2>
      <ul>
        <li>
          An order is confirmed when the quotation is accepted and the advance payment is received
          and verified. <Missing what="advance payment %" />
        </li>
        <li>
          A payment counts as received only after we confirm it, not when a receipt is uploaded.
        </li>
        <li>
          The remaining balance is due <Missing what="when the final balance is due" />.
        </li>
      </ul>
      <h2>Artwork and approval</h2>
      <ul>
        <li>
          You are responsible for the content of the artwork you supply, including spelling, and for
          having the right to use any logos, trademarks and images.
        </li>
        <li>
          Production starts after you approve the proof. Errors in an approved proof are the
          customer&rsquo;s responsibility.
        </li>
        <li>Colours may vary slightly between screen proofs, materials and print runs.</li>
      </ul>
      <h2>Quantities and delivery</h2>
      <ul>
        <li>
          Printing and packaging runs can vary slightly in final quantity.{" "}
          <Missing what="accepted over/under-run tolerance, if any" />
        </li>
        <li>
          Delivery dates in a quotation are estimates and depend on timely artwork approval and
          payment.
        </li>
        <li>
          <Missing what="delivery, collection and courier terms" />
        </li>
      </ul>
      <h2>Problems with an order</h2>
      <p>
        Please inspect your order on delivery and tell us about any problem within{" "}
        <Missing what="number of days" />, with photos. We will review it and agree a fair solution.
      </p>
      <h2>Cancellations</h2>
      <p>
        <Missing what="cancellation terms once production has started" />
      </p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of Pakistan.</p>
    </LegalPage>
  );
}
