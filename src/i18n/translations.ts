type Translations = {
  [key: string]: {
    en: string;
    bn: string;
  };
};

export const translations: Translations = {
  // Sidebar
  home: { en: "Home", bn: "হোম" },
  settings: { en: "Settings", bn: "সেটিংস" },
  about: { en: "About", bn: "পরিচিতি" },

  // Search
  searchPlaceholder: { en: "Search the laws", bn: "আইন খুঁজুন" },
  search: { en: "Search", bn: "খুঁজুন" },
  searching: { en: "Searching…", bn: "খোঁজা হচ্ছে…" },
  searchFailed: { en: "The search did not work", bn: "খোঁজা যায়নি" },
  noResultsFor: { en: "No results for “{query}”", bn: "“{query}”-এর জন্য কোনো ফলাফল পাওয়া যায়নি" },
  tryDifferentKeywords: { en: "Try different keywords, a shorter phrase, or check your spelling.", bn: "ভিন্ন মূলশব্দ, একটি ছোট বাক্য, অথবা বানান পরীক্ষা করে দেখুন।" },
  resultsCount: { en: "{count} result{s} for “{query}”", bn: "“{query}”-এর জন্য {count} টি ফলাফল" },

  // Pagination & Lists
  previous: { en: "Previous", bn: "পূর্ববর্তী" },
  next: { en: "Next", bn: "পরবর্তী" },
  pageOf: { en: "Page {page} of {total}", bn: "পৃষ্ঠা {page} / {total}" },
  noLawsFound: { en: "No laws found", bn: "কোন আইন পাওয়া যায়নি" },
  somethingWentWrong: { en: "Something went wrong", bn: "কিছু একটা ভুল হয়েছে" },
  retry: { en: "Retry", bn: "পুনরায় চেষ্টা করুন" },

  // States
  loading: { en: "Loading...", bn: "লোড হচ্ছে..." },

  // Year & Volume Grid
  allActs: { en: "Laws", bn: "আইন" },
  lawsFromYear: { en: "Laws from {year}", bn: "{year}-এর আইনসমূহ" },
  volume: { en: "Volume", bn: "ভলিউম" },
  year: { en: "Year", bn: "বছর" },
  failedToLoadVolumes: { en: "Could not load the volumes", bn: "ভলিউমগুলো আনা যায়নি" },
  failedToLoadYears: { en: "Could not load the years", bn: "সালগুলো আনা যায়নি" },

  // Act Detail
  askAI: { en: "Open in AI", bn: "এআইতে খুলুন" },
  openInChatGPT: { en: "ChatGPT", bn: "ChatGPT" },
  openInClaude: { en: "Claude", bn: "Claude" },
  openInPerplexity: { en: "Perplexity", bn: "Perplexity" },
  viewMarkdown: { en: "Markdown text", bn: "মার্কডাউন লেখা" },
  viewOriginal: { en: "Official page", bn: "সরকারি পাতা" },
  status: { en: "Status", bn: "অবস্থা" },
  dateOfPublication: { en: "Date of Publication", bn: "প্রকাশনার তারিখ" },
  actNo: { en: "Act No", bn: "আইন নং" },
  language: { en: "Language", bn: "ভাষা" },

  // Settings
  theme: { en: "Theme", bn: "থিম" },
  lightTheme: { en: "Light Theme", bn: "লাইট থিম" },
  darkTheme: { en: "Dark Theme", bn: "ডার্ক থিম" },
  fontPreference: { en: "Font Preference", bn: "ফন্ট পছন্দ" },
  databaseUpdateSuccess: { en: "Database updated successfully!", bn: "ডাটাবেস সফলভাবে আপডেট হয়েছে!" },
  downloadSize: { en: "42 MB to download, about 195 MB on your device.", bn: "ডাউনলোড ৪২ মেগাবাইট, ডিভাইসে জায়গা লাগবে প্রায় ১৯৫ মেগাবাইট।" },
  checkingForUpdates: { en: "Checking for updates...", bn: "আপডেট আছে কি না দেখা হচ্ছে..." },
  databaseUpToDate: { en: "You already have the latest database.", bn: "আপনার কাছে সর্বশেষ ডাটাবেসই আছে।" },
  databaseUpdateFailed: { en: "Failed to update database.", bn: "ডাটাবেস আপডেট ব্যর্থ হয়েছে।" },
  appearance: { en: "Appearance", bn: "চেহারা" },
  appFont: { en: "Font", bn: "ফন্ট" },
  databaseUpdate: { en: "Law database", bn: "আইনের ডাটাবেস" },
  databaseUpdateDesc: { en: "The app looks for a newer database once a day and tells you. It downloads one only when you choose to.", bn: "অ্যাপ দিনে একবার নতুন ডাটাবেস আছে কি না দেখে এবং আপনাকে জানায়। আপনি চাইলেই কেবল ডাউনলোড হয়।" },
  checkForUpdates: { en: "Check for Updates", bn: "আপডেটের জন্য চেক করুন" },
  updateAvailableSize: { en: "A newer law database is ready ({size} MB).", bn: "আইনের নতুন ডাটাবেস এসেছে ({size} MB)।" },
  exportSQLite: { en: "Save a copy (SQLite)", bn: "কপি সংরক্ষণ করুন (SQLite)" },
  exportFailed: { en: "Failed to export database: ", bn: "ডাটাবেস এক্সপোর্ট করতে ব্যর্থ হয়েছে: " },

  // About
  appSubtitle: { en: "Search and read the laws of Bangladesh without internet.", bn: "ইন্টারনেট ছাড়াই বাংলাদেশের আইন খুঁজুন ও পড়ুন।" },

  lawsWebsite: { en: "Website of the laws", bn: "আইনের ওয়েবসাইট" },
  sourceCode: { en: "Source code", bn: "সোর্স কোড" },
  developerBio: { en: "Makes small, ad-free apps, mostly for Bangla.", bn: "ছোট ও বিজ্ঞাপনমুক্ত অ্যাপ বানান, বেশির ভাগই বাংলা ভাষার জন্য।" },
  disclaimer: { en: "An independent app, not affiliated with the Government of Bangladesh. Check the official text before relying on it.", bn: "এটি একটি স্বাধীন অ্যাপ, বাংলাদেশ সরকারের সঙ্গে সম্পর্কিত নয়। নির্ভর করার আগে সরকারি পাঠ্য মিলিয়ে নিন।" },

  // Settings: AI assistants
  mcpTitle: { en: "Connect an AI assistant (MCP)", bn: "এআই সহকারী যুক্ত করুন (MCP)" },
  mcpDesc: { en: "Your AI assistant can search and read these laws by itself. It is free and needs no account with us.", bn: "আপনার এআই সহকারী নিজেই এই আইনগুলো খুঁজে পড়তে পারবে। এটি বিনামূল্যে, আমাদের কোনো অ্যাকাউন্ট লাগে না।" },
  mcpAddress: { en: "Claude, ChatGPT and others", bn: "Claude, ChatGPT ও অন্যান্য" },
  mcpAddressHelp: { en: "In the assistant's settings, find Connectors, add a custom connector (MCP server) and paste this address. Some assistants allow this only on paid plans.", bn: "সহকারীর সেটিংসে Connectors খুঁজে একটি custom connector (MCP server) যোগ করুন এবং এই ঠিকানা পেস্ট করুন। কিছু সহকারীতে এর জন্য পেইড প্ল্যান লাগে।" },
  mcpClaudeCodeHelp: { en: "Run this command in a terminal.", bn: "টার্মিনালে এই কমান্ডটি চালান।" },
  mcpConfigHelp: { en: "Add this to the app's MCP settings file. Key names can differ between apps.", bn: "অ্যাপের MCP সেটিংস ফাইলে এটি যোগ করুন। অ্যাপভেদে নামগুলো আলাদা হতে পারে।" },
  mcpNote: { en: "The assistant reads the laws from laws.sayed.app over the internet. AI answers can be wrong, so check the law itself.", bn: "সহকারী ইন্টারনেটে laws.sayed.app থেকে আইন পড়ে। এআইয়ের উত্তর ভুল হতে পারে, তাই মূল আইন মিলিয়ে নিন।" },
  copy: { en: "Copy", bn: "কপি" },
  copied: { en: "Copied", bn: "কপি হয়েছে" },
  copyFailed: { en: "Select it", bn: "নির্বাচন করুন" },

  volumes: { en: "Volumes", bn: "ভলিউম" },
  years: { en: "Years", bn: "সাল" },
  back: { en: "Back", bn: "ফিরে যান" },
  later: { en: "Later", bn: "পরে" },
  openSettings: { en: "Open Settings", bn: "সেটিংস খুলুন" },
  repealed: { en: "Repealed", bn: "রহিত" },
  repealedNotice: { en: "This law has been repealed. It is no longer in force.", bn: "এই আইনটি রহিত করা হয়েছে। এটি আর বলবৎ নেই।" },
  contents: { en: "Contents ({count})", bn: "ধারার তালিকা ({count})" },
  filterContents: { en: "Find a section", bn: "ধারা খুঁজুন" },
  readingSize: { en: "Text size in laws", bn: "আইনের লেখার আকার" },
  small: { en: "Small", bn: "ছোট" },
  normal: { en: "Normal", bn: "মাঝারি" },
  large: { en: "Large", bn: "বড়" },
  readingSample: { en: "All citizens are equal before law and are entitled to equal protection of law.", bn: "সকল নাগরিক আইনের দৃষ্টিতে সমান এবং আইনের সমান আশ্রয় লাভের অধিকারী।" },
  unpacking: { en: "Unpacking. This takes a moment.", bn: "ফাইল খোলা হচ্ছে। একটু সময় লাগবে।" },
  appVersion: { en: "Version {version}", bn: "সংস্করণ {version}" },
  aboutApp: { en: "About the app", bn: "অ্যাপ সম্পর্কে" },
  privacyPolicy: { en: "Privacy policy", bn: "গোপনীয়তা নীতি" },
  authorWebsite: { en: "Website and other apps", bn: "ওয়েবসাইট ও অন্যান্য অ্যাপ" },
  help: { en: "Help and feedback", bn: "সাহায্য ও মতামত" },
  // First Launch
  lawsOfBD: { en: "Laws of Bangladesh", bn: "বাংলাদেশের আইন" },
  downloadingDesc: { en: "Download all the laws once. After that you can search and read them without internet.", bn: "সব আইন একবার ডাউনলোড করুন। এরপর ইন্টারনেট ছাড়াই খুঁজতে ও পড়তে পারবেন।" },
  downloadingState: { en: "Downloading the laws", bn: "আইনগুলো ডাউনলোড হচ্ছে" },
  databaseReady: { en: "All the laws are now on this device.", bn: "সব আইন এখন এই ডিভাইসে আছে।" },
  startDownload: { en: "Download the laws", bn: "আইনগুলো ডাউনলোড করুন" },
  downloadFailed: { en: "Download failed", bn: "ডাউনলোড ব্যর্থ হয়েছে" },
  continueBtn: { en: "Continue", bn: "চালিয়ে যান" },

  // Toast
  dismiss: { en: "Dismiss", bn: "বাতিল করুন" }
};
