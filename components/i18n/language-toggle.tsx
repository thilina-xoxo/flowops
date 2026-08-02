"use client";

import { useState } from "react";
import { Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getStoredLanguage, setStoredLanguage } from "@/components/i18n/ui-language-runtime";

export function LanguageToggle() {
  const [language, setLanguage] = useState<"en" | "de">(
    () => getStoredLanguage() as "en" | "de"
  );

  function toggleLanguage() {
    const nextLanguage = language === "en" ? "de" : "en";

    setLanguage(nextLanguage);
    setStoredLanguage(nextLanguage);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={language === "en" ? "Switch language to German" : "Switch language to English"}
      onClick={toggleLanguage}
    >
      <Languages />
      {language === "en" ? "DE" : "EN"}
    </Button>
  );
}
