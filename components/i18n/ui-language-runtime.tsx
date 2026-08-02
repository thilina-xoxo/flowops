"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const storageKey = "hanseport-language";

const germanTranslations: Record<string, string> = {
  "Dashboard": "Dashboard",
  "My Invoices": "Meine Rechnungen",
  "My Approvals": "Meine Freigaben",
  "Approval Rules": "Freigaberegeln",
  "Administration": "Administration",
  "Sign out": "Abmelden",
  "Create Invoice": "Rechnung erstellen",
  "Create your first maritime supplier invoice when it is ready for approval.": "Erstellen Sie die erste maritime Lieferantenrechnung, sobald sie zur Freigabe bereit ist.",
  "Invoice Dashboard": "Rechnungs-Dashboard",
  "Manager Approvals": "Manager-Freigaben",
  "Finance Review": "Finanzpruefung",
  "Director Approvals": "Geschaeftsfuehrungs-Freigaben",
  "Recent invoices": "Aktuelle Rechnungen",
  "Recent invoice records": "Aktuelle Rechnungsdaten",
  "Invoices requiring your attention": "Rechnungen mit Rueckfrage",
  "Invoices requiring review": "Rechnungen zur Pruefung",
  "Draft invoices": "Rechnungsentwuerfe",
  "Awaiting approval": "Warten auf Freigabe",
  "Approved for payment": "Zur Zahlung freigegeben",
  "Rejected": "Abgelehnt",
  "Total invoices": "Rechnungen gesamt",
  "Pending invoices": "Offene Rechnungen",
  "Invoice details": "Rechnungsdetails",
  "Invoice title": "Rechnungstitel",
  "Invoice category": "Rechnungskategorie",
  "Business justification": "Geschaeftliche Begruendung",
  "Supplier and payment information": "Dienstleister- und Zahlungsdaten",
  "Invoice amount": "Rechnungsbetrag",
  "Currency": "Waehrung",
  "Supplier name": "Dienstleister",
  "Service provider / supplier": "Dienstleister / Lieferant",
  "Cost centre": "Kostenstelle",
  "Invoice number": "Rechnungsnummer",
  "Authorisation details": "Freigabedaten",
  "Department": "Abteilung",
  "Payment due date": "Faelligkeitsdatum",
  "Save draft": "Entwurf speichern",
  "Submit for Approval": "Zur Freigabe senden",
  "Search invoices": "Rechnungen suchen",
  "All statuses": "Alle Status",
  "All categories": "Alle Kategorien",
  "Reset filters": "Filter zuruecksetzen",
  "Open": "Oeffnen",
  "Previous": "Zurueck",
  "Next": "Weiter",
  "Review Invoice": "Rechnung pruefen",
  "Approve Invoice": "Rechnung freigeben",
  "Reject Invoice": "Rechnung ablehnen",
  "Request Information": "Information anfordern",
  "Request information": "Information anfordern",
  "Information type": "Art der Information",
  "Allowed Purchasing Officer response": "Erlaubte Antwort des Einkaufs",
  "Written clarification only": "Nur schriftliche Klaerung",
  "Upload supporting documents only": "Nur Belege hochladen",
  "Correct selected invoice fields only": "Nur ausgewaehlte Felder korrigieren",
  "Correct selected fields and upload documents": "Felder korrigieren und Belege hochladen",
  "Fields permitted for correction": "Zur Korrektur freigegebene Felder",
  "Message": "Nachricht",
  "Cancel": "Abbrechen",
  "Send request": "Anfrage senden",
  "Additional information required": "Zusaetzliche Informationen erforderlich",
  "Purchasing Officer response": "Antwort des Einkaufs",
  "Permitted field corrections": "Erlaubte Feldkorrekturen",
  "Response attachments": "Antwortbelege",
  "Submit response": "Antwort senden",
  "Invoice documents": "Rechnungsdokumente",
  "Upload invoice document": "Rechnungsdokument hochladen",
  "Choose a file or drop it here": "Datei auswaehlen oder hier ablegen",
  "Upload": "Hochladen",
  "Download": "Herunterladen",
  "No invoice documents yet.": "Noch keine Rechnungsdokumente.",
  "Additional information responses": "Antworten auf Rueckfragen",
  "Invoice overview": "Rechnungsuebersicht",
  "Financial details": "Finanzdetails",
  "Submission details": "Einreichungsdaten",
  "Comments": "Kommentare",
  "Discussion": "Diskussion",
  "Back to invoices": "Zurueck zu Rechnungen",
  "Back to My Invoices": "Zurueck zu Meine Rechnungen",
  "Sign in to HansePort": "Bei HansePort anmelden",
  "Email": "E-Mail",
  "Password": "Passwort",
  "Signing in...": "Anmeldung...",
  "Invalid email or password.": "Ungueltige E-Mail oder Passwort.",
  "Port agency": "Hafenagentur",
  "Vessel maintenance": "Schiffswartung",
  "Marine supplies": "Marinebedarf",
  "Bunker coordination": "Bunkerkoordination",
  "Crew logistics": "Crew-Logistik",
  "Customs documentation": "Zolldokumentation",
  "Other maritime service": "Sonstige maritime Leistung",
};

function translateVisibleText(root: ParentNode) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];

  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const text = node.textContent?.trim();

    if (text && germanTranslations[text]) {
      nodes.push(node);
    }
  }

  nodes.forEach((node) => {
    const text = node.textContent?.trim();

    if (text && germanTranslations[text]) {
      node.textContent = node.textContent?.replace(text, germanTranslations[text]) ?? "";
    }
  });
}

export function getStoredLanguage() {
  if (typeof window === "undefined") return "en";

  return window.localStorage.getItem(storageKey) === "de" ? "de" : "en";
}

export function setStoredLanguage(language: "en" | "de") {
  window.localStorage.setItem(storageKey, language);
  window.dispatchEvent(new CustomEvent("hanseport-language-change", { detail: language }));
}

export function UiLanguageRuntime() {
  const pathname = usePathname();

  useEffect(() => {
    let frameId: number | null = null;

    function scheduleLanguageApply() {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }

      frameId = requestAnimationFrame(() => {
        frameId = null;
        applyLanguage();
      });
    }

    function applyLanguage() {
      const language = getStoredLanguage();

      document.documentElement.lang = language;

      if (language === "de") {
        translateVisibleText(document.body);
      }
    }

    scheduleLanguageApply();

    window.addEventListener("hanseport-language-change", scheduleLanguageApply);

    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
      window.removeEventListener("hanseport-language-change", scheduleLanguageApply);
    };
  }, [pathname]);

  return null;
}
