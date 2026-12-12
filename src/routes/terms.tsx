import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";

export const Route = createFileRoute("/terms")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Terms of Service — CardPulse" },
      { name: "description", content: "Terms for using CardPulse’s sports card collection, scanning and valuation tools." },
      { property: "og:title", content: "Terms of Service — CardPulse" },
      { property: "og:description", content: "Read the terms for CardPulse accounts, card estimates and collection sharing." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://cardpulse.app/terms" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://cardpulse.app/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Terms of Service" intro="The terms below describe responsible use of CardPulse at cardpulse.app.">
      <section><h2>1. About CardPulse</h2><p>CardPulse is operated by Jolman Press. It helps sports card collectors photograph and identify cards, organize a Vault, track estimated values, inspect condition, and share or export collection information. Creating a Vault and scanning cards are free. CardPulse runs in your browser.</p></section>
      <section><h2>2. Your account</h2><p>Provide accurate account information and keep your sign-in credentials private. Use only your own account or an account you are authorized to access. You are responsible for the information you upload and the sharing choices you make.</p></section>
      <section><h2>3. Estimates, not appraisals</h2><p>AI identification, valuations, pre-grade results and Vault Advisor recommendations can be incomplete or incorrect. Values labeled AI estimates are not professional appraisals, investment advice, guaranteed sale prices or an insurer’s valuation. eBay asking prices are sellers’ listed prices, not completed-sale prices.</p><p>Pre-grade checks are guides, not official grades or authentication. CardPulse does not authenticate cards; an “Authenticated” status requires a trusted third-party source. Verify card details, condition, fees and market information independently before buying, selling, trading, grading or obtaining insurance.</p></section>
      <section><h2>4. Your photos and collection information</h2><p>You retain any rights you hold in your uploaded photos and collection information. Upload only material you are permitted to use. To provide the features you request, CardPulse needs permission to store, display and process that material, including sending relevant photos or card details to AI services when you use identification, valuation or inspection tools.</p><p>Do not upload passwords, payment details, identity documents or other sensitive information in card photos or notes. The <Link to="/privacy">Privacy Policy</Link> explains these data flows.</p></section>
      <section><h2>5. Sharing and connected tools</h2><p>If you enable a public collection link, anyone who receives it may view the shared information and pass the link on. You can revoke that link, but revocation does not remove copies or screenshots already saved by others. Shared images, spreadsheets and PDF reports may include collection details and values; review them before distributing them.</p><p>Authorize external agents or connected tools only if you trust them. Third-party services, including eBay and Google, have their own terms and policies. CardPulse is not an official grading service or an endorsement by a card manufacturer or marketplace.</p></section>
      <section><h2>6. Acceptable use</h2><ul><li>Do not access another collector’s private information without permission.</li><li>Do not upload unlawful material or infringe another person’s rights.</li><li>Do not disrupt the service, bypass access controls or misuse connected tools.</li><li>Do not present estimates as verified sales, guaranteed returns or official grades.</li></ul></section>
      <section><h2>7. Availability and changes</h2><p>Features depend on camera permissions, your internet connection and third-party services. Results and availability may vary. Keep your own copies of collection records you need. Changes to these terms will be reflected on this page with an updated date.</p></section>
      <section><h2>8. Questions</h2><p>Contact Jolman Press at <a href="mailto:jolmanpress@gmail.com">jolmanpress@gmail.com</a> for terms and account questions. Please do not send passwords or private account information through public collection links.</p></section>
    </LegalPage>
  );
}