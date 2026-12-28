import { z } from "zod";

/* ---------- shared primitives ---------- */

const id = z.string().trim().min(1).max(80);
const shortText = z.string().max(200);
const dateStr = z.string().trim().min(1).max(30);
const optionalDate = z.string().max(30).optional();

export const serviceKeySchema = z.enum([
  "newWig",
  "wash",
  "repair",
  "color",
  "consultation",
  "event",
]);

/* ---------- auth ---------- */

export const registerSchema = z.object({
  name: z.string().trim().min(1, "יש להזין שם").max(80),
  salonName: z.string().trim().min(1, "יש להזין שם סלון").max(80),
  email: z.string().trim().toLowerCase().email("כתובת האימייל אינה תקינה").max(160),
  password: z.string().min(8, "הסיסמה צריכה להכיל לפחות 8 תווים").max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("כתובת האימייל אינה תקינה").max(160),
  password: z.string().min(1, "יש להזין סיסמה").max(200),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "יש להזין שם").max(80),
  email: z.string().trim().toLowerCase().email("כתובת האימייל אינה תקינה").max(160),
  password: z.string().min(8, "הסיסמה צריכה להכיל לפחות 8 תווים").max(200),
  role: z.enum(["owner", "stylist", "cashier"]).default("stylist"),
});

/* ---------- customers ---------- */

const measurementsSchema = z.object({
  circumference: shortText,
  frontToNape: shortText,
  earToEar: shortText,
  nape: shortText,
  size: shortText,
});

const preferencesSchema = z.object({
  color: shortText,
  length: shortText,
  texture: shortText,
  partSide: shortText,
  notes: z.string().max(2000),
});

const customerBase = z.object({
  id: id.optional(),
  firstName: z.string().trim().min(1, "יש להזין שם פרטי").max(80),
  lastName: z.string().trim().min(1, "יש להזין שם משפחה").max(80),
  phone: z.string().trim().min(1).max(40),
  email: z.string().trim().max(160),
  city: shortText,
  address: shortText,
  joinedAt: dateStr.optional(),
  birthday: optionalDate,
  status: z.enum(["VIP", "פעילה", "חדשה", "לא פעילה"]),
  tags: z.array(z.string().max(60)).max(30),
  notes: z.string().max(5000),
  preferences: preferencesSchema,
  measurements: measurementsSchema,
  avatarTone: z.number().int().min(0).max(50).optional(),
});

export const customerCreateSchema = customerBase;
export const customerPatchSchema = customerBase
  .extend({ birthday: z.string().max(30).nullish() })
  .partial();

/* ---------- wigs ---------- */

const wigBase = z.object({
  id: id.optional(),
  code: z.string().max(40).optional(),
  model: z.string().trim().min(1, "יש להזין שם דגם").max(140),
  vendor: z.string().max(100),
  customerId: id.optional(),
  type: z.enum(["פאה מלאה", "טופרס", "פאת שיער", "כיסוי ראש"]),
  hairType: z.enum(["שיער טבעי", "שיער סינתטי", "תערובת"]),
  colorName: z.string().max(80),
  colorHex: z.string().max(20),
  length: z.number().min(0).max(300),
  capSize: z.enum(["XS", "S", "M", "L", "XL", "מידה אישית"]),
  texture: z.enum(["חלק", "גלי", "מתולתל", "פריז"]),
  construction: z.enum(["לייס פרונט", "טופ לייס", "סקין טופ", "בסיס תחרה"]),
  status: z.enum(["במלאי", "אצל הלקוחה", "בטיפול", "הוזמנה", "שמורה"]),
  price: z.number().min(0).max(10_000_000),
  cost: z.number().min(0).max(10_000_000),
  receivedAt: dateStr.optional(),
  notes: z.string().max(3000).optional(),
  artVariant: z.enum(["long-wavy", "long-straight", "curly", "bob", "updo", "topper"]),
});

export const wigCreateSchema = wigBase;
export const wigPatchSchema = wigBase
  .omit({ id: true })
  .partial()
  .extend({
    customerId: id.nullish(),
    code: z.string().max(40).nullish(),
    receivedAt: dateStr.nullish(),
    notes: z.string().max(3000).nullish(),
  });

/* ---------- orders ---------- */

const orderBase = z.object({
  id: id.optional(),
  customerId: id,
  wigId: id.optional(),
  service: serviceKeySchema,
  title: z.string().trim().min(1, "יש להזין כותרת להזמנה").max(160),
  description: z.string().max(3000),
  price: z.number().min(0).max(10_000_000),
  status: z.enum(["התקבלה", "בטיפול", "ממתינה לחלקים", "מוכנה לאיסוף", "נמסרה", "בוטלה"]),
  createdAt: dateStr.optional(),
  dueDate: dateStr,
  assignedTo: z.string().max(80),
  rush: z.boolean(),
  notes: z.string().max(3000),
});

export const orderCreateSchema = orderBase;
export const orderPatchSchema = orderBase
  .omit({ id: true })
  .partial()
  .extend({ wigId: id.nullish(), createdAt: dateStr.nullish() });

/* ---------- payments ---------- */

const paymentBase = z.object({
  id: id.optional(),
  customerId: id,
  orderId: id.optional(),
  date: dateStr,
  amount: z.number().positive("יש להזין סכום גדול מאפס").max(10_000_000),
  method: z.enum(["מזומן", "כרטיס אשראי", "צ׳ק", "העברה בנקאית", "ביט", "שובר מתנה"]),
  installments: z.number().int().min(1).max(60).optional(),
  cardId: id.optional(),
  cardLast4: z.string().max(4).optional(),
  reference: z.string().max(120).optional(),
  note: z.string().max(1000).optional(),
  status: z.enum(["שולם", "ממתין", "בוטל"]).optional(),
});

export const paymentCreateSchema = paymentBase;

/* ---------- appointments ---------- */

const appointmentBase = z.object({
  id: id.optional(),
  customerId: id,
  service: serviceKeySchema,
  date: dateStr,
  time: z.string().trim().regex(/^\d{1,2}:\d{2}$/),
  duration: z.number().int().min(5).max(600),
  stylist: z.string().max(80),
  notes: z.string().max(2000).optional(),
  status: z.enum(["מאושר", "ממתין לאישור", "הגיעה", "בוטל"]),
});

export const appointmentCreateSchema = appointmentBase;
export const appointmentPatchSchema = appointmentBase
  .omit({ id: true })
  .partial()
  .extend({ notes: z.string().max(2000).nullish() });

/* ---------- gift cards ---------- */

export const giftCardCreateSchema = z.object({
  id: id.optional(),
  type: z.enum(["gift", "service"]),
  design: z.enum(["blush", "noir", "gold", "sage"]),
  recipientName: z.string().trim().min(1, "יש להזין שם מקבלת").max(120),
  customerId: id.optional(),
  title: z.string().max(160).optional(),
  initialValue: z.number().min(0).max(10_000_000).optional(),
  unitPrice: z.number().min(0).max(10_000_000).optional(),
  treatmentsTotal: z.number().int().min(1).max(500).optional(),
  serviceName: z.string().max(160).optional(),
  message: z.string().max(1000).optional(),
  expiresAt: dateStr.optional(),
  code: z.string().max(40).optional(),
});

export const giftCardPatchSchema = z.object({
  design: z.enum(["blush", "noir", "gold", "sage"]).optional(),
  recipientName: z.string().trim().min(1).max(120).optional(),
  customerId: id.nullish(),
  title: z.string().max(160).optional(),
  expiresAt: dateStr.optional(),
  message: z.string().max(1000).nullish(),
});

export const redeemSchema = z.object({
  amount: z.number().positive().max(10_000_000).optional(),
  units: z.number().int().positive().max(500).optional(),
  description: z.string().max(1000),
  orderId: id.optional(),
});

export const topUpSchema = z.object({
  amount: z.number().positive("יש להזין סכום טעינה גדול מאפס").max(10_000_000),
});

/* ---------- saved cards ---------- */

export const savedCardCreateSchema = z.object({
  id: id.optional(),
  customerId: id,
  cardNumber: z.string().trim().regex(/^\d{12,19}$/, "מספר הכרטיס אינו תקין"),
  expiry: z.string().trim().regex(/^\d{2}\/\d{2}$/, "תוקף הכרטיס אינו תקין"),
  holderName: z.string().trim().min(1, "יש להזין שם בעל/ת הכרטיס").max(120),
  isDefault: z.boolean().optional(),
});
