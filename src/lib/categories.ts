import type { Category } from "./types";

export interface CategoryInfo {
  label: string;
  hindi: string;
  emoji: string;
  department: string;
  /** Words in English, romanised Hindi/Marathi and Devanagari that point to this category. */
  keywords: string[];
  baseUrgency: number;
}

export const CATEGORIES: Record<Category, CategoryInfo> = {
  water: {
    label: "Water supply",
    hindi: "पानी",
    emoji: "💧",
    department: "Municipal Water Supply Department",
    keywords: ["water", "paani", "pani", "nal", "tap", "supply", "tanker", "pipeline", "pipe", "leak", "पानी", "नल", "पाणी", "ನೀರು"],
    baseUrgency: 4,
  },
  electricity: {
    label: "Electricity",
    hindi: "बिजली",
    emoji: "⚡",
    department: "State Electricity Distribution Company",
    keywords: ["electricity", "bijli", "light", "current", "power", "transformer", "wire", "streetlight", "बिजली", "लाइट", "वीज", "khamba", "jal rahi", "jal raha", "jalti", "jalta", "ಕರೆಂಟ್", "ವಿದ್ಯುತ್", "ಲೈಟ್"],
    baseUrgency: 3,
  },
  roads: {
    label: "Roads",
    hindi: "सड़क",
    emoji: "🛣️",
    department: "Municipal Roads Department",
    keywords: ["road", "sadak", "pothole", "gaddha", "gadda", "khadda", "footpath", "सड़क", "गड्ढा", "रस्ता", "rasta", "ರಸ್ತೆ", "ಗುಂಡಿ"],
    baseUrgency: 2,
  },
  sanitation: {
    label: "Sanitation",
    hindi: "सफ़ाई",
    emoji: "🗑️",
    department: "Municipal Solid Waste Management Department",
    keywords: ["garbage", "kachra", "kachara", "drain", "naali", "nali", "sewage", "gutter", "safai", "toilet", "कचरा", "नाली", "गटर", "smell", "badbu", "ಕಸ", "ಚರಂಡಿ", "kachre", "kachre", "kooda", "kuda", "कूड़ा", "कचरे"],
    baseUrgency: 3,
  },
  ration: {
    label: "Ration (PDS)",
    hindi: "राशन",
    emoji: "🌾",
    department: "Food & Civil Supplies Department",
    keywords: ["ration", "pds", "rashan", "anaj", "wheat", "gehu", "chawal", "rice", "राशन", "अनाज", "kotedar", "ಪಡಿತರ", "ರೇಷನ್"],
    baseUrgency: 4,
  },
  pension: {
    label: "Pension",
    hindi: "पेंशन",
    emoji: "👵",
    department: "Social Welfare Department",
    keywords: ["pension", "pension", "vridha", "widow", "vidhwa", "पेंशन", "old age"],
    baseUrgency: 3,
  },
  health: {
    label: "Health",
    hindi: "स्वास्थ्य",
    emoji: "🏥",
    department: "District Health Office",
    keywords: ["hospital", "doctor", "dawai", "medicine", "health", "aspatal", "phc", "ambulance", "bimar", "अस्पताल", "दवाई", "डॉक्टर", "ಆಸ್ಪತ್ರೆ", "ವೈದ್ಯ"],
    baseUrgency: 4,
  },
  other: {
    label: "Other",
    hindi: "अन्य",
    emoji: "📌",
    department: "Municipal Grievance Cell",
    keywords: [],
    baseUrgency: 2,
  },
};

export const URGENT_WORDS = [
  "bimar", "sick", "bachche", "children", "khatra", "danger", "accident", "emergency", "turant",
  "jaldi", "urgent", "current lag", "shock", "aag", "fire", "बीमार", "खतरा", "बच्चे",
];
