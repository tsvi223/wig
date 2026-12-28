export type CustomerStatus = "VIP" | "פעילה" | "חדשה" | "לא פעילה";

export interface Measurements {
  circumference: string;
  frontToNape: string;
  earToEar: string;
  nape: string;
  size: string;
}

export interface CustomerPreferences {
  color: string;
  length: string;
  texture: string;
  partSide: string;
  notes: string;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  joinedAt: string;
  birthday?: string;
  status: CustomerStatus;
  tags: string[];
  notes: string;
  preferences: CustomerPreferences;
  measurements: Measurements;
  avatarTone: number;
}

export interface Wig {
  id: string;
  code: string;
  model: string;
  vendor: string;
  customerId?: string;
  type: "פאה מלאה" | "טופרס" | "פאת שיער" | "כיסוי ראש";
  hairType: "שיער טבעי" | "שיער סינתטי" | "תערובת";
  colorName: string;
  colorHex: string;
  length: number;
  capSize: "XS" | "S" | "M" | "L" | "XL" | "מידה אישית";
  texture: "חלק" | "גלי" | "מתולתל" | "פריז";
  construction: "לייס פרונט" | "טופ לייס" | "סקין טופ" | "בסיס תחרה";
  status: "במלאי" | "אצל הלקוחה" | "בטיפול" | "הוזמנה" | "שמורה";
  price: number;
  cost: number;
  receivedAt: string;
  notes?: string;
  artVariant: "long-wavy" | "long-straight" | "curly" | "bob" | "updo" | "topper";
}

export type ServiceKey =
  | "newWig"
  | "wash"
  | "repair"
  | "color"
  | "consultation"
  | "event";

export type OrderStatus =
  | "התקבלה"
  | "בטיפול"
  | "ממתינה לחלקים"
  | "מוכנה לאיסוף"
  | "נמסרה"
  | "בוטלה";

export interface WorkOrder {
  id: string;
  number: string;
  customerId: string;
  wigId?: string;
  service: ServiceKey;
  title: string;
  description: string;
  price: number;
  status: OrderStatus;
  createdAt: string;
  dueDate: string;
  deliveredAt?: string;
  assignedTo: string;
  rush: boolean;
  notes: string;
}

export type PaymentMethod =
  | "מזומן"
  | "כרטיס אשראי"
  | "צ׳ק"
  | "העברה בנקאית"
  | "ביט"
  | "שובר מתנה";

export interface Payment {
  id: string;
  customerId: string;
  orderId?: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  installments?: number;
  cardId?: string;
  cardLast4?: string;
  reference?: string;
  note?: string;
  status: "שולם" | "ממתין" | "בוטל";
}

export type AppointmentStatus = "מאושר" | "ממתין לאישור" | "הגיעה" | "בוטל";

export interface Appointment {
  id: string;
  customerId: string;
  service: ServiceKey;
  date: string;
  time: string;
  duration: number;
  stylist: string;
  notes?: string;
  status: AppointmentStatus;
}

export type GiftCardType = "gift" | "service";
export type GiftCardDesign = "blush" | "noir" | "gold" | "sage";

export interface CardTransaction {
  id: string;
  date: string;
  kind: "issue" | "redeem" | "topup" | "cancel";
  amount?: number;
  units?: number;
  description: string;
}

export interface GiftCard {
  id: string;
  code: string;
  type: GiftCardType;
  title: string;
  design: GiftCardDesign;
  recipientName: string;
  customerId?: string;
  issuedAt: string;
  expiresAt: string;
  initialValue: number;
  balance: number;
  unitPrice?: number;
  treatmentsTotal?: number;
  treatmentsLeft?: number;
  serviceName?: string;
  message?: string;
  cancelled?: boolean;
  transactions: CardTransaction[];
}

export type CardBrand = "Visa" | "Mastercard" | "Amex" | "ישראכרט" | "Diners";

export interface SavedCard {
  id: string;
  customerId: string;
  brand: CardBrand;
  last4: string;
  expiry: string;
  holderName: string;
  isDefault: boolean;
  addedAt: string;
}

export interface Activity {
  id: string;
  customerId?: string;
  type: "payment" | "order" | "appointment" | "customer" | "card" | "note" | "wig";
  title: string;
  description: string;
  date: string;
}

export interface AppState {
  customers: Customer[];
  wigs: Wig[];
  orders: WorkOrder[];
  payments: Payment[];
  appointments: Appointment[];
  giftCards: GiftCard[];
  savedCards: SavedCard[];
  activity: Activity[];
}

export type ModalState =
  | { type: "customer-form"; customerId?: string }
  | { type: "payment"; customerId?: string; orderId?: string; cardId?: string }
  | { type: "order"; orderId?: string; customerId?: string; wigId?: string }
  | { type: "appointment"; appointmentId?: string; customerId?: string; date?: string; time?: string }
  | { type: "wig"; wigId?: string; customerId?: string }
  | { type: "gift-card"; cardId?: string }
  | { type: "redeem-card"; cardId: string }
  | { type: "topup-card"; cardId: string }
  | { type: "saved-card"; customerId?: string }
  | { type: "charge-card"; cardId: string }
  | { type: "team" }
  | null;
