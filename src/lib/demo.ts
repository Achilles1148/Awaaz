import { randomUUID } from "node:crypto";
import { CATEGORIES } from "./categories";
import { placeToCoords } from "./geo";
import type { Category, Extracted, HistoryEvent, Issue, Lang, Report } from "./types";
import { reliabilityScore } from "./score";

/**
 * Demo data for presentations: a realistic trail for each Bengaluru problem, with residents
 * speaking in Hindi, Kannada, English and Tamil, "Me too"s, officer actions and photos.
 * Everything here is illustrative: the people are invented and the photos are labelled
 * "DEMO IMAGE". Real BBMP data can be loaded instead with AWAAZ_DATA=bbmp.
 */

type DemoReport = {
  /** Hours before now. */
  h: number;
  text: string;
  lang: Lang;
  photos?: string[];
  gps?: boolean;
};

type DemoIssue = {
  category: Category;
  summary: string;
  place: string;
  duration: string;
  urgency: number;
  reports: DemoReport[];
  /** "Me too" taps, spread across the trail. */
  meToo: number;
  events?: { h: number; event: string }[];
  status?: Issue["status"];
};

const img = (name: string) => `/demo/${name}.jpg`;

const DEMO: DemoIssue[] = [
  {
    category: "water",
    summary: "4th Cross mein teen din se paani nahi aa raha",
    place: "4th Cross, Koramangala",
    duration: "3 days",
    urgency: 4,
    meToo: 6,
    reports: [
      { h: 74, lang: "hi", text: "Koramangala 4th Cross mein subah se paani nahi aaya, tanker wale 1500 rupaye maang rahe hain", photos: [img("water-1")], gps: true },
      { h: 70, lang: "kn", text: "ನಾಲ್ಕನೇ ಕ್ರಾಸ್‌ನಲ್ಲಿ ನಿನ್ನೆಯಿಂದ ನೀರು ಬರ್ತಾ ಇಲ್ಲ, ಸಂಪ್ ಖಾಲಿ ಆಗಿದೆ" },
      { h: 52, lang: "en", text: "Still no water on 4th Cross. The water board helpline says valve work, but gave no timeline.", gps: true },
      { h: 30, lang: "hi", text: "हमारी गली में तीन दिन से पानी नहीं आ रहा, बच्चे बिना नहाए स्कूल जा रहे हैं" },
      { h: 8, lang: "en", text: "Day 3. Elderly neighbours can't carry tanker water upstairs. Please send someone today." },
    ],
    events: [{ h: 50, event: "Formal complaint sent to the Water Supply Department" }],
  },
  {
    category: "sanitation",
    summary: "Lake road corner pe kachra dher, gaadi nahi aa rahi",
    place: "Bellandur",
    duration: "8 days",
    urgency: 4,
    meToo: 24,
    reports: [
      { h: 192, lang: "hi", text: "Bellandur lake road ke corner pe kachra dher ban gaya hai, gaadi nahi aa rahi", photos: [img("garbage-1")], gps: true },
      { h: 160, lang: "kn", text: "ಬೆಳ್ಳಂದೂರು ಕೆರೆ ರಸ್ತೆಯಲ್ಲಿ ಎಂಟು ದಿನದಿಂದ ಕಸ ತೆಗೆದಿಲ್ಲ, ನಾಯಿಗಳು ಎಲ್ಲಾ ಕಡೆ ಹರಡುತ್ತಿವೆ" },
      { h: 120, lang: "en", text: "The pile is now spilling onto the footpath. Children walk past this to school every morning.", photos: [img("garbage-2")], gps: true },
      { h: 72, lang: "hi", text: "Kal raat kisi ne kachre mein aag laga di, poore area mein dhuan bhar gaya" },
      { h: 20, lang: "en", text: "Officer marked this resolved yesterday but nothing was picked up. Photo from this morning.", photos: [img("garbage-cleared")], gps: true },
    ],
    events: [
      { h: 96, event: "Escalated to the Zonal Health Officer: 20+ people, 4 days" },
      { h: 30, event: "Officer marked resolved. Awaaz is asking residents to confirm." },
      { h: 20, event: 'Resident said: "Kaam nahi hua." Reopened and escalated.' },
    ],
  },
  {
    category: "electricity",
    summary: "11th Main ki saari street light band, raat ko andhera",
    place: "Jayanagar 4th Block",
    duration: "6 days",
    urgency: 3,
    meToo: 9,
    reports: [
      { h: 140, lang: "hi", text: "Jayanagar 4th block mein 11th main ki saari street light band hai, raat ko darr lagta hai", photos: [img("streetlight-1")], gps: true },
      { h: 110, lang: "en", text: "Women avoid this stretch after 8 pm now. Three lights are out near the bus stop." },
      { h: 60, lang: "kn", text: "ಜಯನಗರ 4ನೇ ಬ್ಲಾಕ್‌ನಲ್ಲಿ ಬೀದಿ ದೀಪ ಆರು ದಿನದಿಂದ ಆಫ್ ಆಗಿದೆ", gps: true },
    ],
  },
  {
    category: "electricity",
    summary: "Bridge ke paas transformer roz shaam ko trip hota hai",
    place: "Marathahalli",
    duration: "2 weeks",
    urgency: 4,
    meToo: 12,
    reports: [
      { h: 96, lang: "hi", text: "Marathahalli bridge ke paas transformer roz shaam ko trip ho jaata hai, do hafte se", photos: [img("transformer-1")], gps: true },
      { h: 70, lang: "kn", text: "ಮಾರತಹಳ್ಳಿಯಲ್ಲಿ ದಿನಾ ಸಂಜೆ ಕರೆಂಟ್ ಹೋಗುತ್ತೆ, ನಮ್ಮ ಫ್ರಿಡ್ಜ್ ಹಾಳಾಯ್ತು" },
      { h: 40, lang: "en", text: "Sparks came from the transformer last night around 9. This is dangerous, please act.", gps: true },
    ],
  },
  {
    category: "roads",
    summary: "Junction pe bada gaddha, two-wheeler gir rahe hain",
    place: "Silk Board",
    duration: "1 week",
    urgency: 3,
    meToo: 7,
    reports: [
      { h: 50, lang: "hi", text: "Silk Board junction pe bada gaddha hai, kal ek scooter wala gir gaya", photos: [img("pothole-1")], gps: true },
      { h: 30, lang: "en", text: "It fills with water when it rains, so you can't see how deep it is.", photos: [img("pothole-2")] },
      { h: 6, lang: "ta", text: "சில்க் போர்டு அருகே பெரிய குழி இருக்கு, பைக்கில் போக பயமா இருக்கு", gps: true },
    ],
  },
  {
    category: "ration",
    summary: "Ration dukaan do mahine se chawal nahi de rahi",
    place: "KR Puram",
    duration: "2 months",
    urgency: 5,
    meToo: 8,
    reports: [
      { h: 430, lang: "hi", text: "KR Puram ki ration dukaan do mahine se chawal nahi de rahi, bolte hain stock nahi hai", photos: [img("ration-1")] },
      { h: 48, lang: "kn", text: "ಕೆ.ಆರ್.ಪುರಂ ನ್ಯಾಯಬೆಲೆ ಅಂಗಡಿ ವಾರದಲ್ಲಿ ಎರಡು ದಿನ ಮಾತ್ರ ತೆರೆಯುತ್ತೆ" },
    ],
  },
  {
    category: "health",
    summary: "PHC mein ek mahine se doctor nahi aate",
    place: "Yelahanka",
    duration: "1 month",
    urgency: 4,
    meToo: 4,
    reports: [
      { h: 26, lang: "hi", text: "Yelahanka PHC mein ek mahine se doctor nahi aate, dawai bhi nahi milti", photos: [img("phc-1")], gps: true },
      { h: 10, lang: "en", text: "Took my mother at 10 am, the centre stayed locked till noon." },
    ],
  },
  {
    category: "pension",
    summary: "Vridha pension teen mahine se nahi aayi",
    place: "Malleshwaram",
    duration: "3 months",
    urgency: 3,
    meToo: 2,
    status: "resolved_pending",
    reports: [
      { h: 504, lang: "kn", text: "ನನ್ನ ವೃದ್ಧಾಪ್ಯ ಪಿಂಚಣಿ ಮೂರು ತಿಂಗಳಿಂದ ಬಂದಿಲ್ಲ" },
      { h: 180, lang: "hi", text: "Meri maa ki vridha pension bhi teen mahine se nahi aayi, bank wale bolte hain upar se nahi aayi" },
    ],
    events: [{ h: 12, event: "Officer marked resolved. Awaaz is asking residents to confirm." }],
  },
  {
    category: "sanitation",
    summary: "27th Main pe naali jam, gandha paani sadak par",
    place: "HSR Layout",
    duration: "4 days",
    urgency: 3,
    meToo: 1,
    reports: [
      { h: 30, lang: "hi", text: "HSR Layout 27th Main pe naali jam hai, gandha paani road pe aa raha hai", photos: [img("drain-1")], gps: true },
      { h: 14, lang: "en", text: "Mosquitoes everywhere since the drain blocked. Two dengue cases on our street already." },
    ],
  },
  {
    category: "water",
    summary: "12th Main pe pipeline leak, paani barbaad",
    place: "Indiranagar",
    duration: "1 week",
    urgency: 2,
    meToo: 5,
    status: "fixed",
    reports: [
      { h: 290, lang: "hi", text: "Indiranagar 12th Main pe pipeline leak hai, ek hafte se paani beh raha hai", photos: [img("leak-1")], gps: true },
      { h: 250, lang: "en", text: "Thousands of litres wasted daily while our area gets water only twice a week." },
    ],
    events: [
      { h: 60, event: "Officer marked resolved. Awaaz is asking residents to confirm." },
      { h: 40, event: 'Resident confirmed: "Haan, kaam ho gaya." Verified fixed.' },
    ],
  },
  {
    category: "electricity",
    summary: "Sector 2 ki street light band thi",
    place: "HSR Layout Sector 2",
    duration: "2 days",
    urgency: 3,
    meToo: 3,
    status: "fixed",
    reports: [
      { h: 300, lang: "en", text: "Two street lights out on 14th Cross, HSR Sector 2. Very dark near the park gate.", gps: true },
      { h: 290, lang: "hi", text: "HSR sector 2 mein park ke paas light band hai, bachche shaam ko khelne nahi ja paate" },
    ],
    events: [
      { h: 262, event: "Officer marked resolved. Awaaz is asking residents to confirm." },
      { h: 250, event: 'Resident confirmed: "Haan, kaam ho gaya." Verified fixed.' },
    ],
  },
  {
    category: "sanitation",
    summary: "Whitefield main road pe kachra pada tha",
    place: "Whitefield",
    duration: "1 day",
    urgency: 3,
    meToo: 5,
    status: "fixed",
    reports: [
      { h: 200, lang: "en", text: "Garbage dumped next to the Whitefield main road bus stop since yesterday.", photos: [img("garbage-2")], gps: true },
      { h: 196, lang: "kn", text: "ವೈಟ್‌ಫೀಲ್ಡ್ ಬಸ್ ಸ್ಟಾಪ್ ಹತ್ತಿರ ಕಸ ಹಾಕಿದ್ದಾರೆ" },
    ],
    events: [
      { h: 180, event: "Officer marked resolved. Awaaz is asking residents to confirm." },
      { h: 170, event: 'Resident confirmed: "Haan, kaam ho gaya." Verified fixed.' },
    ],
  },
  {
    category: "roads",
    summary: "80 Feet Road pe gaddhe, do baar complaint",
    place: "Koramangala 80 Feet Road",
    duration: "3 weeks",
    urgency: 3,
    meToo: 9,
    status: "fixed",
    reports: [
      { h: 600, lang: "hi", text: "Koramangala 80 feet road pe bade gaddhe hain, auto wale bhi mana kar rahe hain", photos: [img("pothole-1")], gps: true },
      { h: 372, lang: "en", text: "They only poured loose gravel. It washed away in one rain. Not fixed.", gps: true },
    ],
    events: [
      { h: 380, event: "Officer marked resolved. Awaaz is asking residents to confirm." },
      { h: 372, event: 'Resident said: "Kaam nahi hua." Reopened and escalated.' },
      { h: 300, event: "Officer marked resolved. Awaaz is asking residents to confirm." },
      { h: 290, event: 'Resident confirmed: "Haan, kaam ho gaya." Verified fixed.' },
    ],
  },
];

const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

function code(prefix: string, seed: string): string {
  let n = 0;
  for (const c of seed) n = (n * 31 + c.charCodeAt(0)) % 9000;
  return `${prefix}-${1000 + n}`;
}

export function demoIssues(): Issue[] {
  return DEMO.map((d) => {
    const place = placeToCoords(d.place);
    const info = CATEGORIES[d.category];
    const extracted: Extracted = {
      summary: d.summary,
      category: d.category,
      locationText: d.place,
      duration: d.duration,
      urgency: d.urgency,
      department: info.department,
      language: "hi",
      missing: [],
      offTopic: false,
    };

    const voice: Report[] = d.reports.map((r, i) => {
      const { score, breakdown } = reliabilityScore({
        extracted,
        transcript: r.text,
        hasGps: !!r.gps,
        gpsNearIssue: !!r.gps,
        corrections: 0,
        similarReports: i,
        photos: r.photos?.length ?? 0,
        photoFresh: !!r.photos?.length,
      });
      return {
        id: randomUUID(),
        code: code("AWZ", `${d.place}${i}`),
        kind: "voice",
        transcript: r.text,
        language: r.lang,
        hasGps: !!r.gps,
        corrections: 0,
        score,
        breakdown,
        createdAt: ago(r.h),
        ...(r.photos ? { photos: r.photos } : {}),
      };
    });

    // Spread the "Me too"s between the first and the latest voice report.
    const first = d.reports[0].h;
    const last = d.reports[d.reports.length - 1].h;
    const avg = voice.reduce((s, r) => s + r.score, 0) / voice.length;
    const meToo: Report[] = Array.from({ length: d.meToo }, (_, i) => ({
      id: randomUUID(),
      code: code("AWZ", `${d.place}m${i}`),
      kind: "metoo",
      transcript: "",
      language: "hi",
      hasGps: false,
      corrections: 0,
      score: Math.round(Math.max(40, avg - 10)),
      breakdown: [],
      createdAt: ago(first - ((first - last) * (i + 1)) / (d.meToo + 1)),
    }));

    const reports = [...voice, ...meToo].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const history: HistoryEvent[] = [
      { at: ago(first), event: "First voice report received" },
      ...(d.events ?? []).map((e) => ({ at: ago(e.h), event: e.event })),
    ].sort((a, b) => a.at.localeCompare(b.at));

    return {
      id: randomUUID(),
      code: code("ISS", d.place),
      category: d.category,
      summary: d.summary,
      locationText: d.place,
      duration: d.duration,
      department: info.department,
      urgency: d.urgency,
      lat: place.lat,
      lng: place.lng,
      status: d.status ?? "open",
      reports,
      history,
      createdAt: ago(first),
      updatedAt: ago(last),
    };
  });
}
