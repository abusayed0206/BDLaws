import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import FirstLaunch from "./components/FirstLaunch";
import MainApp from "./components/MainApp";
import { LanguageProvider } from "./i18n/LanguageContext";
import { applyFont, applyReadingSize, applyTheme, savedFont, savedReadingSize, savedTheme } from "./preferences";

applyTheme(savedTheme());
applyFont(savedFont());
applyReadingSize(savedReadingSize());

export default function App() {
  const [dbReady, setDbReady] = useState<boolean | null>(null);

  useEffect(() => {
    invoke<boolean>("check_db_ready").then(setDbReady, () => setDbReady(false));
  }, []);

  if (dbReady === null) return null;
  return <LanguageProvider>{dbReady ? <MainApp /> : <FirstLaunch onComplete={() => setDbReady(true)} />}</LanguageProvider>;
}
