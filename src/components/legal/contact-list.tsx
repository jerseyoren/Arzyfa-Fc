import type { ReactNode } from "react";
import type { ContactContent } from "@/lib/content/schema";
import { getAdminWhatsAppNumber, siteConfig } from "@/lib/site-config";

/** "628111123038" → "0811-1123-038" */
const localPhone = (number: string) => `0${number.slice(2)}`.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");

/** Official contact details. Fields the admin hasn't filled in are left out. */
export function ContactList({ contact }: { contact: ContactContent }) {
  const whatsapp = getAdminWhatsAppNumber();
  const rows: Array<[string, ReactNode]> = [["Pengelola", contact.ownerName ? `${siteConfig.name}, dikelola oleh ${contact.ownerName}` : siteConfig.name]];
  rows.push(["Alamat", contact.address || siteConfig.city]);
  rows.push(["Email", <a key="email" href={`mailto:${contact.email}`}>{contact.email}</a>]);
  if (whatsapp) {
    rows.push([
      "WhatsApp",
      <a key="wa" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
        {localPhone(whatsapp)}
      </a>,
    ]);
  }
  if (contact.instagram) {
    rows.push([
      "Instagram",
      <a key="ig" href={contact.instagram} target="_blank" rel="noopener noreferrer">
        @{contact.instagram.replace(/\/$/, "").split("/").pop()}
      </a>,
    ]);
  }
  if (contact.hours) rows.push(["Jam layanan", contact.hours]);

  return (
    <dl className="divide-y divide-paper-line border-y border-paper-line">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-3 sm:grid-cols-[160px_1fr]">
          <dt className="text-sm text-mute">{label}</dt>
          <dd className="break-words font-medium text-night">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
