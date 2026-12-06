/** Public factual copy shared by metadata, visible FAQs and JSON-LD. */
export const VERIFICATION_ORIGIN = "https://kigalisafetyacademy.com";
export const VERIFICATION_URL = `${VERIFICATION_ORIGIN}/verify`;
export const VERIFICATION_TITLE = "KSA Certificate Verification | Kigali Safety Academy Rwanda";
export const VERIFICATION_DESCRIPTION =
  "Verify Kigali Safety Academy certificates online in Rwanda. Search by certificate number or holder name, scan a QR code, and check the current certificate status.";

export const VERIFICATION_FAQS = [
  {
    lang: "en",
    question: "How do I verify a Kigali Safety Academy certificate?",
    answer:
      "Enter the printed certificate number or paste the verification link, then open the matching record. Compare the holder name, course and issue date, and check the current status before relying on the certificate.",
  },
  {
    lang: "en",
    question: "Can I search for a certificate holder by name?",
    answer:
      "Yes. Enter at least three characters of the full or partial name, then select the matching course and certificate reference. A name match only identifies a possible record; it is not proof of identity or certification.",
  },
  {
    lang: "en",
    question: "Where can I scan a KSA certificate QR code?",
    answer:
      "Choose Scan Certificate QR Code on this page and allow camera access. Point the camera at the printed QR code to check the academy record. If camera access is unavailable, use the certificate number or holder name instead.",
  },
  {
    lang: "en",
    question: "Which safety training certificates can I check?",
    answer:
      "You can check certificates issued by Kigali Safety Academy for Construction Safety, First Aid, Fire Fighting (fire safety), Occupational Safety and Health (OSH), and Rigger training. This service verifies KSA records, not certificates issued by other organizations.",
  },
  {
    lang: "en",
    question: "What do VALID, REVOKED and INVALID mean?",
    answer:
      "VALID means the certificate exists in the KSA record and has not been revoked. REVOKED means KSA has withdrawn it. INVALID or not found means the reference does not match a current record; check the details or contact KSA. Under the current academy policy, certificates do not expire, so EXPIRED is not a status used by this portal.",
  },
  {
    lang: "en",
    question: "How do I check a First Aid certificate in Rwanda?",
    answer:
      "For a Kigali Safety Academy First Aid certificate, use its number, holder name or QR code here. Confirm that the selected record is for First Aid and check its current status. For questions about authenticity or a missing record, contact KSA on +250 794 420 003.",
  },
  {
    lang: "fr",
    question: "Comment vérifier un certificat de formation de Kigali Safety Academy au Rwanda ?",
    answer:
      "Saisissez le numéro du certificat ou recherchez le nom du titulaire, puis sélectionnez la formation correspondante pour consulter le statut actuel. Vous pouvez aussi scanner le code QR. Une correspondance de nom ne suffit pas à prouver la certification.",
  },
  {
    lang: "rw",
    question: "Nigute ngenzura icyemezo cy’amahugurwa cya Kigali Safety Academy?",
    answer:
      "Andika nimero y’icyemezo cyangwa izina ry’uwagiherewe, uhitemo amahugurwa ajyanye na cyo, hanyuma urebe uko icyemezo gihagaze. Ushobora no gusikana kode QR iri ku cyemezo. Ukeneye ubufasha, hamagara +250 794 420 003.",
  },
] as const;

export const verificationPageSchema = {
  "@context": "https://schema.org",
  "@type": ["WebPage", "FAQPage"],
  "@id": `${VERIFICATION_URL}#webpage`,
  url: VERIFICATION_URL,
  name: VERIFICATION_TITLE,
  description: VERIFICATION_DESCRIPTION,
  inLanguage: ["en", "fr", "rw"],
  about: { "@id": `${VERIFICATION_ORIGIN}/#organization` },
  publisher: { "@id": `${VERIFICATION_ORIGIN}/#organization` },
  mainEntity: VERIFICATION_FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    inLanguage: faq.lang,
    acceptedAnswer: { "@type": "Answer", text: faq.answer, inLanguage: faq.lang },
  })),
};
