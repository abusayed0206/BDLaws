const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function localizeNumber(num: string | number | null | undefined, lang: "en" | "bn"): string {
  if (num === null || num === undefined) return "";
  const strNum = String(num);
  if (lang === "en") return strNum;
  
  return strNum.replace(/[0-9]/g, (digit) => bengaliDigits[parseInt(digit, 10)]);
}
