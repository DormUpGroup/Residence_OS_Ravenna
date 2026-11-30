import type { Contract, Locale, ResidenceState } from "@/lib/types";
import { getBedContext } from "@/lib/selectors";
import { formatEuro } from "@/lib/utils";

/**
 * The contract as an attached file. The prototype has no storage, so the PDF is generated on
 * demand from the contract record; the card in the UI behaves like an uploaded document
 * (name, size, open, download).
 */
export type ContractFile = {
  fileName: string;
  title: string;
  lines: string[];
};

const slug = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function contractFile(
  state: ResidenceState,
  contract: Contract,
  locale: Locale,
): ContractFile {
  const resident = state.residents.find((r) => r.id === contract.residentId);
  const applicant = state.applicants.find((a) => a.id === contract.applicantId);
  const person = resident ?? applicant;
  const name = person ? `${person.firstName} ${person.lastName}` : (contract.residentId ?? contract.id);
  const ctx = getBedContext(state, contract.bedId);
  const unit = `${ctx?.apartment?.code ?? "-"} / ${ctx?.room?.code ?? "-"} / ${ctx?.bed?.code ?? "-"}`;
  const it = locale === "it";
  return {
    fileName: `${it ? "Contratto" : "Lease"}-${slug(name)}-${contract.id}.pdf`,
    title: it ? "Contratto di locazione" : "Lease agreement",
    lines: [
      `Via Marconi - A Student Place  |  ${state.property.operator}`,
      "",
      `${it ? "Locatario" : "Tenant"}: ${name}`,
      `${it ? "Alloggio (appartamento / camera / posto)" : "Unit (apartment / room / bed)"}: ${unit}`,
      `${it ? "Periodo" : "Term"}: ${contract.startDate} - ${contract.endDate}`,
      `${it ? "Canone mensile" : "Monthly rent"}: ${formatEuro(contract.monthlyRent, locale)}`,
      `${it ? "Deposito cauzionale" : "Security deposit"}: ${formatEuro(contract.deposit, locale)}`,
      "",
      `${it ? "ID contratto" : "Contract ID"}: ${contract.id}`,
    ],
  };
}

// Characters outside Latin-1 that WinAnsi (the PDF base encoding) still has.
const WIN_ANSI: Record<string, number> = { "€": 0x80, "–": 0x96, "—": 0x97, "“": 0x93, "”": 0x94, "’": 0x92 };

function encode(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 63;
    const byte = WIN_ANSI[ch] ?? (code <= 0xff ? code : 63);
    out += String.fromCharCode(byte);
  }
  return out;
}

const pdfText = (text: string) => encode(text).replace(/([\\()])/g, "\\$1");

/** Minimal one-page PDF (Helvetica) with a title and lines of text. */
export function buildContractPdf(file: ContractFile): Uint8Array {
  const content: string[] = ["BT", "/F2 18 Tf", "56 780 Td", `(${pdfText(file.title)}) Tj`, "/F1 11 Tf", "0 -30 Td", "16 TL"];
  for (const line of file.lines) content.push(`(${pdfText(line)}) Tj`, "T*");
  content.push("ET");
  const stream = content.join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}

/** An applicant's uploaded document as a viewable PDF (the prototype stores no real files). */
export function documentFile(
  doc: { fileName: string; title: string; uploadedAt: string; reviewStatus: string; previewBody?: string },
  ownerName: string,
  locale: Locale,
): ContractFile {
  const it = locale === "it";
  return {
    fileName: doc.fileName,
    title: doc.title,
    lines: [
      `${it ? "Intestatario" : "Owner"}: ${ownerName}`,
      `${it ? "File" : "File"}: ${doc.fileName}`,
      `${it ? "Caricato il" : "Uploaded"}: ${doc.uploadedAt.slice(0, 16).replace("T", " ")}`,
      `${it ? "Stato" : "Status"}: ${doc.reviewStatus}`,
      "",
      doc.previewBody ?? "",
    ],
  };
}
