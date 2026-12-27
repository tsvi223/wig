import type {
  AppointmentStatus,
  CardBrand,
  CustomerStatus,
  GiftCardDesign,
  OrderStatus,
  PaymentMethod,
  ServiceKey,
  Wig,
} from "../types";

export const BRAND = {
  name: "שייטל",
  latin: "SHEITEL",
  tagline: "ניהול סלון פאות",
  owner: "רותי לוי",
  salon: "סלון שייטל · תל אביב",
};

export const STYLISTS = ["רותי לוי", "מיכל אזולאי", "נועה שרעבי"];
export const VENDORS = ["שיער אירופה", "בראשית וויגס", "סטודיו לייס", "טופ היירס", "קו הזהב"];
export const PAYMENT_METHODS: PaymentMethod[] = [
  "כרטיס אשראי",
  "מזומן",
  "צ׳ק",
  "העברה בנקאית",
  "ביט",
  "שובר מתנה",
];

export const SERVICE_META: Record<
  ServiceKey,
  { label: string; short: string; color: string; soft: string; minutes: number; defaultPrice: number; art: Wig["artVariant"] }
> = {
  newWig: {
    label: "פאה חדשה",
    short: "פאה חדשה",
    color: "#7B4B60",
    soft: "#F3E7EB",
    minutes: 90,
    defaultPrice: 0,
    art: "long-wavy",
  },
  wash: {
    label: "חפיפה וסירוק",
    short: "חפיפה וסירוק",
    color: "#B4863F",
    soft: "#F7EFE0",
    minutes: 45,
    defaultPrice: 380,
    art: "bob",
  },
  repair: {
    label: "תיקון",
    short: "תיקון",
    color: "#5E7F6B",
    soft: "#E8F0EA",
    minutes: 30,
    defaultPrice: 450,
    art: "curly",
  },
  color: {
    label: "צביעה ועידון גוון",
    short: "צביעה",
    color: "#5C7B98",
    soft: "#E8F0F6",
    minutes: 90,
    defaultPrice: 1100,
    art: "long-straight",
  },
  consultation: {
    label: "ייעוץ ומדידה",
    short: "ייעוץ ומדידה",
    color: "#A85F72",
    soft: "#F8E8ED",
    minutes: 45,
    defaultPrice: 250,
    art: "updo",
  },
  event: {
    label: "תסרוקת לאירוע",
    short: "תסרוקת לאירוע",
    color: "#9B5B6B",
    soft: "#F4E5EA",
    minutes: 60,
    defaultPrice: 650,
    art: "updo",
  },
};

export const SERVICE_KEYS = Object.keys(SERVICE_META) as ServiceKey[];

export const ORDER_STATUS_META: Record<OrderStatus, { color: string; soft: string }> = {
  "התקבלה": { color: "#5C7B98", soft: "#E8F0F6" },
  "בטיפול": { color: "#B4863F", soft: "#F7EFE0" },
  "ממתינה לחלקים": { color: "#B7654B", soft: "#F9E9E2" },
  "מוכנה לאיסוף": { color: "#5E7F6B", soft: "#E8F0EA" },
  "נמסרה": { color: "#7D7276", soft: "#F0ECEA" },
  "בוטלה": { color: "#A84E4E", soft: "#F8E5E5" },
};

export const KANBAN_COLUMNS: OrderStatus[] = [
  "התקבלה",
  "בטיפול",
  "ממתינה לחלקים",
  "מוכנה לאיסוף",
  "נמסרה",
];

export const APPOINTMENT_STATUS_META: Record<AppointmentStatus, { color: string; soft: string }> = {
  "מאושר": { color: "#5E7F6B", soft: "#E8F0EA" },
  "ממתין לאישור": { color: "#B4863F", soft: "#F7EFE0" },
  "הגיעה": { color: "#7B4B60", soft: "#F3E7EB" },
  "בוטל": { color: "#A84E4E", soft: "#F8E5E5" },
};

export const CUSTOMER_STATUS_META: Record<CustomerStatus, { color: string; soft: string }> = {
  VIP: { color: "#9A7434", soft: "#F5ECDC" },
  "פעילה": { color: "#5E7F6B", soft: "#E8F0EA" },
  "חדשה": { color: "#A85F72", soft: "#F8E8ED" },
  "לא פעילה": { color: "#7D7276", soft: "#F0ECEA" },
};

export const CUSTOMER_STATUSES: CustomerStatus[] = ["VIP", "פעילה", "חדשה", "לא פעילה"];
export const TAG_OPTIONS = ["כלה", "אמא טרייה", "רגישה למגע", "מעדיפה פן", "לקוחה קבועה", "מתנה", "הזמנה אישית", "שבתות וחגים"];

export const WIG_COLORS: { name: string; hex: string }[] = [
  { name: "שחור קורבי", hex: "#211D1E" },
  { name: "ערמון כהה", hex: "#4E3127" },
  { name: "חום מוקה", hex: "#7A5747" },
  { name: "דבש טבעי", hex: "#B77A4B" },
  { name: "קaramel", hex: "#C68B55" },
  { name: "בלונד אפר", hex: "#C9A77A" },
  { name: "שנהב חם", hex: "#DCC4A2" },
  { name: "אפרפר קר", hex: "#A89A8D" },
];
WIG_COLORS[4] = { name: "קרמל", hex: "#C68B55" };

export const WIG_TYPES: Wig["type"][] = ["פאה מלאה", "טופרס", "פאת שיער", "כיסוי ראש"];
export const HAIR_TYPES: Wig["hairType"][] = ["שיער טבעי", "שיער סינתטי", "תערובת"];
export const CAP_SIZES: Wig["capSize"][] = ["XS", "S", "M", "L", "XL", "מידה אישית"];
export const TEXTURES: Wig["texture"][] = ["חלק", "גלי", "מתולתל", "פריז"];
export const CONSTRUCTIONS: Wig["construction"][] = ["לייס פרונט", "טופ לייס", "סקין טופ", "בסיס תחרה"];
export const WIG_STATUSES: Wig["status"][] = ["במלאי", "אצל הלקוחה", "בטיפול", "הוזמנה", "שמורה"];

export const WIG_STATUS_META: Record<Wig["status"], { color: string; soft: string }> = {
  "במלאי": { color: "#5E7F6B", soft: "#E8F0EA" },
  "אצל הלקוחה": { color: "#7B4B60", soft: "#F3E7EB" },
  "בטיפול": { color: "#B4863F", soft: "#F7EFE0" },
  "הוזמנה": { color: "#5C7B98", soft: "#E8F0F6" },
  "שמורה": { color: "#B7654B", soft: "#F9E9E2" },
};

export const PART_SIDES = ["ימין", "שמאל", "מרכז", "לא משנה"];
export const PREF_COLORS = ["שחור", "ערמון", "חום", "דבש", "בלונד", "אפרפר", "גוון חם"];
export const PREF_LENGTHS = ["קצר", "עד הכתפיים", "בינוני", "ארוך", "ארוך מאוד"];
export const PREF_TEXTURES = ["חלק", "גלי", "מתולתל", "פריז"];

export const GIFT_CARD_DESIGNS: Record<
  GiftCardDesign,
  {
    label: string;
    bg: string;
    ink: string;
    muted: string;
    accent: string;
    pattern: string;
    chip: string;
  }
> = {
  blush: {
    label: "רוזבד",
    bg: "linear-gradient(135deg, #F9E7E8 0%, #EBC6CC 52%, #DCA3AE 100%)",
    ink: "#43232D",
    muted: "rgba(67, 35, 45, 0.66)",
    accent: "#A24E62",
    pattern: "rgba(255,255,255,0.34)",
    chip: "#FFF7F5",
  },
  noir: {
    label: "ניואר",
    bg: "linear-gradient(135deg, #2B1E24 0%, #4A2E3A 55%, #6B3E4F 100%)",
    ink: "#FBF2E9",
    muted: "rgba(251, 242, 233, 0.68)",
    accent: "#E7BE8C",
    pattern: "rgba(255,255,255,0.12)",
    chip: "#3A252F",
  },
  gold: {
    label: "שמפניה",
    bg: "linear-gradient(135deg, #FBF3E3 0%, #F0DAB8 48%, #D9B684 100%)",
    ink: "#40301D",
    muted: "rgba(64, 48, 29, 0.66)",
    accent: "#9B723A",
    pattern: "rgba(255,255,255,0.42)",
    chip: "#FFF9EF",
  },
  sage: {
    label: "מרווה",
    bg: "linear-gradient(135deg, #E9F0E8 0%, #C9DAC8 50%, #A4BDA5 100%)",
    ink: "#22382A",
    muted: "rgba(34, 56, 42, 0.66)",
    accent: "#4F7359",
    pattern: "rgba(255,255,255,0.36)",
    chip: "#F6FAF4",
  },
};

export const CARD_BRAND_META: Record<CardBrand, { color: string; soft: string; mark: string }> = {
  Visa: { color: "#1A4C9C", soft: "#E8EFFA", mark: "VISA" },
  Mastercard: { color: "#B4472B", soft: "#FBEDE9", mark: "MC" },
  Amex: { color: "#2B7A72", soft: "#E6F3F1", mark: "AMEX" },
  "ישראכרט": { color: "#6C5B8E", soft: "#EFECF6", mark: "ישראכרט" },
  Diners: { color: "#5A6B7A", soft: "#ECF0F3", mark: "DINERS" },
};

export const AVATAR_TONES = [
  { bg: "linear-gradient(135deg, #F6E3E5, #E7B8C2)", ink: "#6E3545" },
  { bg: "linear-gradient(135deg, #F3EADB, #DCC39C)", ink: "#5B4321" },
  { bg: "linear-gradient(135deg, #E6EEE6, #B9CDBD)", ink: "#2F4B3A" },
  { bg: "linear-gradient(135deg, #E7EDF5, #BCCDE1)", ink: "#324763" },
  { bg: "linear-gradient(135deg, #EFE8F3, #CDBEDB)", ink: "#4C3760" },
  { bg: "linear-gradient(135deg, #F8E8DD, #E5BFA4)", ink: "#623D25" },
];

export const ACTIVITY_ICON_COLOR: Record<string, string> = {
  payment: "#5E7F6B",
  order: "#B4863F",
  appointment: "#5C7B98",
  customer: "#A85F72",
  card: "#9A7434",
  note: "#7D7276",
  wig: "#7B4B60",
};

export const HE_DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"];
