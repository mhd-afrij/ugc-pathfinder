export type Locale = "en" | "ta" | "si";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  ta: "தமிழ்",
  si: "සිංහල",
};

export interface Dictionary {
  appName: string;
  cycleBadge: string;
  nav: {
    home: string;
    explorer: string;
    cutoffs: string;
    eligibility: string;
    zscore: string;
    preferences: string;
    dashboard: string;
    admin: string;
    about: string;
    methodology: string;
    faq: string;
    login: string;
    register: string;
    logout: string;
  };
  hero: {
    headline: string;
    subheadline: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  disclaimer: string;
  eligibility: {
    title: string;
    ELIGIBLE: string;
    NOT_ELIGIBLE: string;
    ADDITIONAL_REQUIREMENT: string;
    MANUAL_VERIFICATION_REQUIRED: string;
    INSUFFICIENT_INFORMATION: string;
  };
  zscore: {
    title: string;
    studentZScore: string;
    historicalCutoff: string;
    difference: string;
    noVerifiedData: string;
    nqcLabel: string;
  };
  common: {
    search: string;
    filter: string;
    district: string;
    stream: string;
    university: string;
    faculty: string;
    programme: string;
    uniCode: string;
    admissionYear: string;
    save: string;
    exportPdf: string;
    loading: string;
    sourcePage: string;
    verified: string;
    pending: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: {
    appName: "UGC Pathfinder",
    cycleBadge: "2026/2027 Admission Guidance",
    nav: {
      home: "Home",
      explorer: "University Explorer",
      cutoffs: "Cut-Off Explorer",
      eligibility: "Eligibility Checker",
      zscore: "Z-Score Comparison",
      preferences: "Preference Builder",
      dashboard: "Dashboard",
      admin: "Admin Portal",
      about: "About",
      methodology: "Methodology",
      faq: "FAQ",
      login: "Sign In",
      register: "Register",
      logout: "Sign Out",
    },
    hero: {
      headline: "Know where you stand before results change your plans.",
      subheadline:
        "Explore Sri Lankan state universities, verify A/L subject eligibility, compare your official Z-Score against verified UGC historical cut-offs, and build your preference list with confidence.",
      ctaPrimary: "Check My Eligibility",
      ctaSecondary: "Explore Universities",
    },
    disclaimer:
      "UGC Pathfinder provides historical admission information and eligibility guidance for educational decision support. Historical cut-off marks are not guarantees of future admission. Final selection is determined by the official University Grants Commission admission process.",
    eligibility: {
      title: "A/L Eligibility Checker",
      ELIGIBLE: "Eligible",
      NOT_ELIGIBLE: "Not Eligible",
      ADDITIONAL_REQUIREMENT: "Additional Requirement",
      MANUAL_VERIFICATION_REQUIRED: "Manual Verification Required",
      INSUFFICIENT_INFORMATION: "Insufficient Information",
    },
    zscore: {
      title: "Historical Z-Score Comparison",
      studentZScore: "Your Official Z-Score",
      historicalCutoff: "Historical Cut-Off",
      difference: "Z-Score Difference",
      noVerifiedData: "No verified historical cut-off data available for this selection.",
      nqcLabel: "NQC (No Qualified Candidates)",
    },
    common: {
      search: "Search",
      filter: "Filter",
      district: "District",
      stream: "A/L Stream",
      university: "University",
      faculty: "Faculty",
      programme: "Degree Programme",
      uniCode: "Uni-Code",
      admissionYear: "Admission Year",
      save: "Save",
      exportPdf: "Export PDF",
      loading: "Loading...",
      sourcePage: "Source Page",
      verified: "Verified",
      pending: "Pending Review",
    },
  },
  ta: {
    appName: "UGC Pathfinder",
    cycleBadge: "2026/2027 பல்கலைக்கழக அனுமதி வழிகாட்டி",
    nav: {
      home: "முகப்பு",
      explorer: "பல்கலைக்கழகங்கள்",
      cutoffs: "வெட்டுப்புள்ளிகள்",
      eligibility: "தகுதி சரிபார்ப்பு",
      zscore: "Z-புள்ளி ஒப்பீடு",
      preferences: "விருப்பப் பட்டியல்",
      dashboard: "மாணவர் பக்கம்",
      admin: "நிர்வாகம்",
      about: "எம்மைப் பற்றி",
      methodology: "வழிமுறை",
      faq: "வினாக்கள்",
      login: "உள்நுழைக",
      register: "பதிவு செய்க",
      logout: "வெளியேறு",
    },
    hero: {
      headline: "முடிவுகள் உங்கள் திட்டங்களை மாற்றும் முன் உங்கள் நிலையை அறிந்துகொள்ளுங்கள்.",
      subheadline:
        "இலங்கை அரச பல்கலைக்கழகங்களை ஆராயுங்கள், உ.தர பாடத் தகுதியைச் சரிபார்க்கவும், உங்கள் உத்தியோகபூர்வ Z-புள்ளியை சரிபார்க்கப்பட்ட UGC வரலாற்று வெட்டுப்புள்ளிகளுடன் ஒப்பிடுங்கள்.",
      ctaPrimary: "எனது தகுதியைச் சரிபார்க்கவும்",
      ctaSecondary: "பல்கலைக்கழகங்களை ஆராய்க",
    },
    disclaimer:
      "UGC Pathfinder கல்வித் தீர்மான ஆதரவிற்காக வரலாற்று அனுமதி தகவல்களையும் தகுதி வழிகாட்டலையும் வழங்குகிறது. வரலாற்று வெட்டுப்புள்ளிகள் எதிர்கால அனுமதிக்கான உத்தரவாதம் அல்ல. இறுதித் தெரிவு உத்தியோகபூர்வ பல்கலைக்கழக மானியங்கள் ஆணைக்குழுவின் (UGC) அனுமதி செயல்முறையால் தீர்மானிக்கப்படுகிறது.",
    eligibility: {
      title: "உ.தர தகுதிச் சரிபார்ப்பு",
      ELIGIBLE: "தகுதியானது",
      NOT_ELIGIBLE: "தகுதியற்றது",
      ADDITIONAL_REQUIREMENT: "கூடுதல் தேவை",
      MANUAL_VERIFICATION_REQUIRED: "கைமுறை சரிபார்ப்பு தேவை",
      INSUFFICIENT_INFORMATION: "போதுமான தகவல் இல்லை",
    },
    zscore: {
      title: "வரலாற்று Z-புள்ளி ஒப்பீடு",
      studentZScore: "உங்கள் உத்தியோகபூர்வ Z-புள்ளி",
      historicalCutoff: "வரலாற்று வெட்டுப்புள்ளி",
      difference: "Z-புள்ளி வித்தியாசம்",
      noVerifiedData: "இந்தத் தெரிவிற்கு சரிபார்க்கப்பட்ட வரலாற்று வெட்டுப்புள்ளித் தரவு இல்லை.",
      nqcLabel: "NQC (தகுதியான விண்ணப்பதாரர்கள் இல்லை)",
    },
    common: {
      search: "தேடுக",
      filter: "வடிகட்டு",
      district: "மாவட்டம்",
      stream: "உ.தர பிரிவு",
      university: "பல்கலைக்கழகம்",
      faculty: "பீடம்",
      programme: "பட்டப்படிப்பு",
      uniCode: "யுனி-குறியீடு",
      admissionYear: "அனுமதி ஆண்டு",
      save: "சேமி",
      exportPdf: "PDF ஏற்றுமதி",
      loading: "ஏற்றுகிறது...",
      sourcePage: "மூலப் பக்கம்",
      verified: "சரிபார்க்கப்பட்டது",
      pending: "மதிப்பாய்வில்",
    },
  },
  si: {
    appName: "UGC Pathfinder",
    cycleBadge: "2026/2027 විශ්වවිද්‍යාල ප්‍රවේශ මාර්ගෝපදේශය",
    nav: {
      home: "මුල් පිටුව",
      explorer: "විශ්වවිද්‍යාල",
      cutoffs: "කඩඉම් ලකුණු",
      eligibility: "සුදුසුකම් පරීක්ෂාව",
      zscore: "Z-ලකුණු සැසඳුම",
      preferences: "මනාප ලැයිස්තුව",
      dashboard: "ශිෂ්‍ය පුවරුව",
      admin: "පරිපාලන",
      about: "අප ගැන",
      methodology: "ක්‍රමවේදය",
      faq: "නිතර අසන ප්‍රශ්න",
      login: "පිවිසෙන්න",
      register: "ලියාපදිංචි වන්න",
      logout: "පිටවන්න",
    },
    hero: {
      headline: "ප්‍රතිඵල ඔබේ සැලසුම් වෙනස් කිරීමට පෙර ඔබ සිටින තැන දැනගන්න.",
      subheadline:
        "ශ්‍රී ලංකාවේ රාජ්‍ය විශ්වවිද්‍යාල ගවේෂණය කරන්න, උසස් පෙළ විෂය සුදුසුකම් පරීක්ෂා කරන්න, සහ ඔබේ නිල Z-ලකුණු තහවුරු කළ UGC ඓතිහාසික කඩඉම් ලකුණු සමඟ සසඳන්න.",
      ctaPrimary: "මගේ සුදුසුකම් පරීක්ෂා කරන්න",
      ctaSecondary: "විශ්වවිද්‍යාල ගවේෂණය කරන්න",
    },
    disclaimer:
      "UGC Pathfinder අධ්‍යාපනික තීරණ ගැනීමේ සහාය සඳහා ඓතිහාසික ප්‍රවේශ තොරතුරු සහ සුදුසුකම් මාර්ගෝපදේශ සපයයි. ඓතිහාසික කඩඉම් ලකුණු අනාගත ප්‍රවේශය සඳහා සහතිකයක් නොවේ. අවසන් තේරීම නිල විශ්වවිද්‍යාල ප්‍රතිපාදන කොමිෂන් සභා (UGC) ප්‍රවේශ ක්‍රියාවලිය මගින් තීරණය වේ.",
    eligibility: {
      title: "උසස් පෙළ සුදුසුකම් පරීක්ෂාව",
      ELIGIBLE: "සුදුසුයි",
      NOT_ELIGIBLE: "සුදුසු නැත",
      ADDITIONAL_REQUIREMENT: "අමතර අවශ්‍යතාවක් ඇත",
      MANUAL_VERIFICATION_REQUIRED: "අතින් සත්‍යාපනය අවශ්‍යයි",
      INSUFFICIENT_INFORMATION: "ප්‍රමාණවත් තොරතුරු නොමැත",
    },
    zscore: {
      title: "ඓතිහාසික Z-ලකුණු සැසඳුම",
      studentZScore: "ඔබේ නිල Z-ලකුණ",
      historicalCutoff: "ඓතිහාසික කඩඉම් ලකුණ",
      difference: "Z-ලකුණු වෙනස",
      noVerifiedData: "මෙම තේරීම සඳහා තහවුරු කළ ඓතිහාසික කඩඉම් දත්ත නොමැත.",
      nqcLabel: "NQC (සුදුසුකම් ලත් අපේක්ෂකයින් නොමැත)",
    },
    common: {
      search: "සොයන්න",
      filter: "පෙරහන්",
      district: "දිස්ත්‍රික්කය",
      stream: "උසස් පෙළ විෂය ධාරාව",
      university: "විශ්වවිද්‍යාලය",
      faculty: "පීඨය",
      programme: "උපාධි පාඨමාලාව",
      uniCode: "යුනි-කේතය",
      admissionYear: "ප්‍රවේශ වර්ෂය",
      save: "සුරකින්න",
      exportPdf: "PDF බාගන්න",
      loading: "පූරණය වෙමින්...",
      sourcePage: "මූලාශ්‍ර පිටුව",
      verified: "තහවුරු කළ",
      pending: "සමාලෝචනයට",
    },
  },
};
