type Translations = {
  [key: string]: {
    en: string;
    bn: string;
  };
};

export const translations: Translations = {
  // Sidebar
  collapse: { en: "Collapse", bn: "সংকোচন" },
  home: { en: "Home", bn: "হোম" },
  settings: { en: "Settings", bn: "সেটিংস" },
  about: { en: "About", bn: "পরিচিতি" },
  
  // Home Tabs
  browseByYear: { en: "Browse by Year", bn: "বছর অনুযায়ী ব্রাউজ করুন" },
  browseByVolume: { en: "Browse by Volume", bn: "ভলিউম অনুযায়ী ব্রাউজ করুন" },
  
  // Search
  searchTitle: { en: "Search the Laws of Bangladesh", bn: "বাংলাদেশের আইন অনুসন্ধান করুন" },
  searchDesc: { en: "Search across the full offline database of acts and sections.", bn: "আইন এবং ধারার পূর্ণ অফলাইন ডাটাবেস অনুসন্ধান করুন।" },
  searchPlaceholder: { en: "Search by title, section, or keyword…", bn: "শিরোনাম, ধারা, বা মূলশব্দ দিয়ে খুঁজুন…" },
  search: { en: "Search", bn: "অনুসন্ধান" },
  searching: { en: "Searching…", bn: "অনুসন্ধান হচ্ছে…" },
  backToBrowse: { en: "Back to browse", bn: "ব্রাউজে ফিরে যান" },
  searchFailed: { en: "Search failed", bn: "অনুসন্ধান ব্যর্থ হয়েছে" },
  noResultsFor: { en: "No results for “{query}”", bn: "“{query}”-এর জন্য কোনো ফলাফল পাওয়া যায়নি" },
  tryDifferentKeywords: { en: "Try different keywords, a shorter phrase, or check your spelling.", bn: "ভিন্ন মূলশব্দ, একটি ছোট বাক্য, অথবা বানান পরীক্ষা করে দেখুন।" },
  resultsCount: { en: "{count} result{s} for “{query}”", bn: "“{query}”-এর জন্য {count} টি ফলাফল" },
  
  // Pagination & Lists
  previous: { en: "Previous", bn: "পূর্ববর্তী" },
  next: { en: "Next", bn: "পরবর্তী" },
  pageOf: { en: "Page {page} of {total}", bn: "পৃষ্ঠা {page} / {total}" },
  noLawsFound: { en: "No laws found", bn: "কোন আইন পাওয়া যায়নি" },
  tryDifferentSearch: { en: "Try a different search or filter.", bn: "ভিন্ন অনুসন্ধান বা ফিল্টার ব্যবহার করুন।" },
  somethingWentWrong: { en: "Something went wrong", bn: "কিছু একটা ভুল হয়েছে" },
  retry: { en: "Retry", bn: "পুনরায় চেষ্টা করুন" },
  english: { en: "English", bn: "ইংরেজি" },
  bengali: { en: "Bengali", bn: "বাংলা" },
  
  // States
  loading: { en: "Loading...", bn: "লোড হচ্ছে..." },
  noActsFound: { en: "No acts found matching your search.", bn: "আপনার অনুসন্ধানের সাথে মিলে এমন কোন আইন পাওয়া যায়নি।" },
  noActsInYear: { en: "No acts found for this year.", bn: "এই বছরের জন্য কোন আইন পাওয়া যায়নি।" },
  
  // Year & Volume Grid
  allActs: { en: "All Acts", bn: "সকল আইন" },
  allVolumes: { en: "All volumes", bn: "সকল ভলিউম" },
  volumeTitle: { en: "Volume {number} — {title}", bn: "ভলিউম {number} — {title}" },
  allYears: { en: "All years", bn: "সকল বছর" },
  lawsFromYear: { en: "Laws from {year}", bn: "{year}-এর আইনসমূহ" },
  actsCount: { en: "{count} Acts", bn: "{count} আইন" },
  acts: { en: "Acts", bn: "আইন" },
  volume: { en: "Volume", bn: "ভলিউম" },
  volumeX: { en: "Volume {number}", bn: "ভলিউম {number}" },
  year: { en: "Year", bn: "বছর" },
  failedToLoadVolumes: { en: "Failed to load volumes", bn: "ভলিউম লোড করতে ব্যর্থ হয়েছে" },
  noVolumesFound: { en: "No volumes found.", bn: "কোন ভলিউম পাওয়া যায়নি।" },
  failedToLoadYears: { en: "Failed to load years", bn: "বছর লোড করতে ব্যর্থ হয়েছে" },
  noYearsFound: { en: "No years found.", bn: "কোন বছর পাওয়া যায়নি।" },
  
  // Act Detail
  askAI: { en: "Ask AI", bn: "AI কে জিজ্ঞাসা করুন" },
  openInChatGPT: { en: "ChatGPT", bn: "ChatGPT" },
  openInClaude: { en: "Claude", bn: "Claude" },
  openInPerplexity: { en: "Perplexity", bn: "Perplexity" },
  viewMarkdown: { en: "View Markdown", bn: "মার্কডাউন দেখুন" },
  viewOriginal: { en: "View Original", bn: "মূল উৎস দেখুন" },
  status: { en: "Status", bn: "অবস্থা" },
  dateOfPublication: { en: "Date of Publication", bn: "প্রকাশনার তারিখ" },
  actNo: { en: "Act No", bn: "আইন নং" },
  language: { en: "Language", bn: "ভাষা" },
  
  // Settings
  theme: { en: "Theme", bn: "থিম" },
  lightTheme: { en: "Light Theme", bn: "লাইট থিম" },
  darkTheme: { en: "Dark Theme", bn: "ডার্ক থিম" },
  fontPreference: { en: "Font Preference", bn: "ফন্ট পছন্দ" },
  primaryFont: { en: "Primary Font", bn: "প্রাথমিক ফন্ট" },
  database: { en: "Database", bn: "ডাটাবেস" },
  databaseStatus: { en: "Database is loaded and ready.", bn: "ডাটাবেস লোড হয়েছে এবং প্রস্তুত।" },
  refreshDatabase: { en: "Refresh Database", bn: "ডাটাবেস রিফ্রেশ করুন" },
  databaseUpdating: { en: "Updating database, please wait...", bn: "ডাটাবেস আপডেট হচ্ছে, দয়া করে অপেক্ষা করুন..." },
  databaseUpdateSuccess: { en: "Database updated successfully!", bn: "ডাটাবেস সফলভাবে আপডেট হয়েছে!" },
  databaseUpdateFailed: { en: "Failed to update database.", bn: "ডাটাবেস আপডেট ব্যর্থ হয়েছে।" },
  settingsDesc: { en: "Customize app appearance and update the law database.", bn: "অ্যাপের চেহারা কাস্টমাইজ করুন এবং আইন ডাটাবেস আপডেট করুন।" },
  appearance: { en: "Appearance", bn: "চেহারা" },
  appearanceDesc: { en: "Customize the font used for displaying laws.", bn: "আইন প্রদর্শনের জন্য ব্যবহৃত ফন্ট কাস্টমাইজ করুন।" },
  appFont: { en: "App Font", bn: "অ্যাপ ফন্ট" },
  databaseUpdate: { en: "Database Update", bn: "ডাটাবেস আপডেট" },
  databaseUpdateDesc: { en: "Check for the latest version of the Bangladesh law database. Your existing data will be preserved until the update is verified.", bn: "বাংলাদেশ আইন ডাটাবেসের সর্বশেষ সংস্করণের জন্য চেক করুন। আপডেট যাচাই না হওয়া পর্যন্ত আপনার বিদ্যমান ডেটা সংরক্ষিত থাকবে।" },
  parsingActs: { en: "Parsing {parsed} of {total} acts", bn: "{total} টি আইনের মধ্যে {parsed} টি পার্স করা হচ্ছে" },
  updating: { en: "Updating...", bn: "আপডেট হচ্ছে..." },
  checkForUpdates: { en: "Check for Updates", bn: "আপডেটের জন্য চেক করুন" },
  databaseStatusTitle: { en: "Database Status", bn: "ডাটাবেস অবস্থা" },
  databaseStatusDesc: { en: "The app checks for database updates automatically every 2 weeks. You'll see a notification when a newer version is available. You can also manually export your active SQLite database below.", bn: "অ্যাপটি স্বয়ংক্রিয়ভাবে প্রতি ২ সপ্তাহ অন্তর ডাটাবেস আপডেটের জন্য চেক করে। নতুন সংস্করণ উপলব্ধ হলে আপনি একটি বিজ্ঞপ্তি দেখতে পাবেন। আপনি নিচে আপনার সক্রিয় SQLite ডাটাবেস ম্যানুয়ালি এক্সপোর্ট করতে পারেন।" },
  databaseUpdateTitle: { en: "Database Update", bn: "ডাটাবেস আপডেট" },
  databaseUpdateAvailableTitle: { en: "Database Update Available", bn: "ডাটাবেস আপডেট উপলব্ধ" },
  updateAvailableSize: { en: "An updated database may be available ({size} MB). Go to Settings to update.", bn: "একটি আপডেট করা ডাটাবেস উপলব্ধ হতে পারে ({size} MB)। আপডেট করতে সেটিংসে যান।" },
  updateAvailable: { en: "Check Settings to update the law database.", bn: "আইন ডাটাবেস আপডেট করতে সেটিংস চেক করুন।" },
  updateAvailableManual: { en: "A newer version of the law database may be available. Go to Settings → Update to refresh.", bn: "আইন ডাটাবেসের একটি নতুন সংস্করণ উপলব্ধ হতে পারে। রিফ্রেশ করতে সেটিংস → আপডেট এ যান।" },
  exportSQLite: { en: "Export SQLite Database", bn: "SQLite ডাটাবেস এক্সপোর্ট করুন" },
  exportFailed: { en: "Failed to export database: ", bn: "ডাটাবেস এক্সপোর্ট করতে ব্যর্থ হয়েছে: " },

  // About
  appSubtitle: { en: "Offline-first Bangladeshi law reference app.", bn: "অফলাইন-ফার্স্ট বাংলাদেশি আইন রেফারেন্স অ্যাপ।" },
  lawsSourcedFrom: { en: "Laws sourced from ", bn: "আইনের উৎস " },
  developerTitle: { en: "Civil Engineer & Developer", bn: "সিভিল ইঞ্জিনিয়ার ও ডেভেলপার" },
  developerBio: { en: "Civil Engineering graduate from CUET with a specialization in Structural Engineering and a strong interest in seismic-related research. Combining engineering knowledge with programming skills to develop practical solutions and contribute to research-driven projects.", bn: "চুয়েট থেকে সিভিল ইঞ্জিনিয়ারিংয়ে স্নাতক, স্ট্রাকচারাল ইঞ্জিনিয়ারিংয়ে বিশেষীকরণ এবং সিসমিক-সম্পর্কিত গবেষণায় দৃঢ় আগ্রহ। ব্যবহারিক সমাধান তৈরি করতে এবং গবেষণা-চালিত প্রকল্পগুলোতে অবদান রাখতে প্রোগ্রামিং দক্ষতার সাথে প্রকৌশল জ্ঞানের সমন্বয় করছেন।" },
  
  // First Launch
  welcome: { en: "Welcome to BDLaws Offline", bn: "বিডি লজ অফলাইনে স্বাগতম" },
  lawsOfBD: { en: "Laws of BD", bn: "বাংলাদেশের আইন" },
  downloadingDesc: { en: "Download the Bangladesh Law Database to get started.", bn: "শুরু করতে বাংলাদেশ আইন ডাটাবেস ডাউনলোড করুন।" },
  downloadingState: { en: "Downloading law database...", bn: "আইন ডাটাবেস ডাউনলোড হচ্ছে..." },
  databaseReady: { en: "Database ready! All laws are now available offline.", bn: "ডাটাবেস প্রস্তুত! সমস্ত আইন এখন অফলাইনে উপলব্ধ।" },
  startDownload: { en: "Start Download", bn: "ডাউনলোড শুরু করুন" },
  downloadFailed: { en: "Download failed", bn: "ডাউনলোড ব্যর্থ হয়েছে" },
  continueBtn: { en: "Continue", bn: "চালিয়ে যান" },
  downloadingDb: { en: "Downloading Database...", bn: "ডাটাবেস ডাউনলোড হচ্ছে..." },
  extractingDb: { en: "Extracting...", bn: "এক্সট্রাক্ট করা হচ্ছে..." },
  finishingUp: { en: "Finishing up...", bn: "শেষ করা হচ্ছে..." },
  ready: { en: "Ready to use!", bn: "ব্যবহারের জন্য প্রস্তুত!" },
  downloadSize: { en: "(~60MB, may take a few moments)", bn: "(~৬০MB, কিছুটা সময় নিতে পারে)" },
  
  // Toast
  dismiss: { en: "Dismiss", bn: "বাতিল করুন" }
};
