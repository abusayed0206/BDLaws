import React, { createContext, useContext, useState, useEffect } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { translations } from "./translations";
import { localizeNumber } from "../utils/number";

type Language = "en" | "bn";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  n: (num: string | number | null | undefined) => string;
  translateTitle: (title: string | null | undefined) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("languagePreference");
    return (saved as Language) || "bn";
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("languagePreference", lang);
  };
  
  // Set global HTML lang attribute and window title
  useEffect(() => {
    document.documentElement.lang = language;
    getCurrentWindow().setTitle(language === "bn" ? "বাংলাদেশের আইনসমূহ" : "Laws of Bangladesh").catch(console.error);
  }, [language]);

  const t = (key: string, params?: Record<string, string | number>): string => {
    const entry = translations[key];
    let str = entry ? entry[language] : key;
    
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        str = str.replace(`{${k}}`, n(v));
      });
    }
    
    return str;
  };
  
  const n = (num: string | number | null | undefined): string => {
    return localizeNumber(num, language);
  };

  const translateTitle = (title: string | null | undefined): string => {
    if (!title) return "";
    if (language !== "bn") return title;
    
    let translated = title.replace(/Volume/gi, "ভলিউম").replace(/Part/gi, "পার্ট");
    return translated.replace(/\d+/g, (match) => n(match));
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, n, translateTitle }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
