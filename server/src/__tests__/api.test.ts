import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { MongoMemoryServer } from "mongodb-memory-server";
import type { Db } from "mongodb";
import { createSeedState } from "../../../src/data/seed";
import { todayISO } from "../../../src/lib/format";
import { createApp } from "../app";
import { loadConfig, type AppConfig } from "../config";
import { connectDb, type DbHandle } from "../db";

let mongo: MongoMemoryServer;
let handle: DbHandle;
let db: Db;
let config: AppConfig;
let server: Server;
let baseUrl = "";

interface ApiResult {
  status: number;
  body: any;
}

async function api(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
): Promise<ApiResult> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const res = await fetch(baseUrl + path, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

const ownerEmail = "owner@example.com";
const ownerPassword = "password123";
const customerInput = {
  id: "c_test",
  firstName: "רונית",
  lastName: "בדיקה",
  phone: "050-1234567",
  email: "",
  city: "תל אביב",
  address: "רחוב הבדיקה 1",
  status: "חדשה",
  tags: ["לקוחה חדשה"],
  notes: "",
  preferences: { color: "חום", length: "בינוני", texture: "גלי", partSide: "מרכז", notes: "" },
  measurements: { circumference: "55", frontToNape: "34", earToEar: "36", nape: "12", size: "M" },
};

let ownerToken = "";
let ownerId = "";
let staffId = "";
let staffToken = "";
let customerToken = "";

before(async () => {
  mongo = await MongoMemoryServer.create();
  handle = await connectDb(mongo.getUri(), "sheitel-test");
  db = handle.db;
  config = loadConfig({
    MONGODB_URI: mongo.getUri(),
    JWT_SECRET: "test-secret-0123456789-abcdefghijklmnop",
    NODE_ENV: "test",
    JWT_EXPIRES_IN: "1h",
  });
  const app = createApp({ db, config });
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await handle.client.close();
  await mongo.stop();
});

test("health endpoint reports database connected", async () => {
  const res = await api("/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.db, "up");
});

test("register creates an owner, a salon and seeded demo data in MongoDB", async () => {
  const res = await api("/api/auth/register", {
    method: "POST",
    body: {
      name: "רותי לוי",
      salonName: "סלון שייטל",
      email: "Owner@Example.com",
      password: ownerPassword,
    },
  });
  assert.equal(res.status, 201);
  assert.equal(typeof res.body.token, "string");
  assert.equal(res.body.user.email, ownerEmail);
  assert.equal(res.body.user.role, "owner");
  assert.equal(res.body.salon.name, "סלון שייטל");
  ownerToken = res.body.token;
  ownerId = res.body.user.id;

  const stateRes = await api("/api/state", { token: ownerToken });
  assert.equal(stateRes.status, 200);
  assert.equal(stateRes.body.rev, 0);
  assert.deepEqual(stateRes.body.state, plain(createSeedState()));

  // Data really lives in per-entity Mongo collections.
  const counts = await Promise.all(
    ["customers", "wigs", "orders", "payments", "appointments", "giftCards", "savedCards", "activity"].map(
      async (name) => db.collection(name).countDocuments(),
    ),
  );
  assert.deepEqual(counts, [
    stateRes.body.state.customers.length,
    stateRes.body.state.wigs.length,
    stateRes.body.state.orders.length,
    stateRes.body.state.payments.length,
    stateRes.body.state.appointments.length,
    stateRes.body.state.giftCards.length,
    stateRes.body.state.savedCards.length,
    stateRes.body.state.activity.length,
  ]);

  // Password is stored hashed, never in plain text.
  const stored: any = await db.collection("users").findOne({ email: ownerEmail });
  assert.ok(stored.passwordHash.startsWith("$2"));
  assert.notEqual(stored.passwordHash, ownerPassword);

  const me = await api("/api/auth/me", { token: ownerToken });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.id, ownerId);
  assert.equal(me.body.salon.name, "סלון שייטל");
});

test("auth guards: invalid credentials, duplicate email and missing tokens", async () => {
  assert.equal((await api("/api/state")).status, 401);
  assert.equal((await api("/api/state", { token: "not-a-real-token" })).status, 401);
  assert.equal((await api("/api/state", { token: ownerToken + "x" })).status, 401);
  assert.equal(
    (await api("/api/auth/login", { method: "POST", body: { email: ownerEmail, password: "wrong-password" } })).status,
    401,
  );
  assert.equal(
    (await api("/api/auth/register", {
      method: "POST",
      body: { name: "אחרת", salonName: "סלון", email: "OWNER@example.com", password: "password123" },
    })).status,
    409,
  );
  // Weak/short passwords and bad payloads are rejected.
  assert.equal(
    (await api("/api/auth/register", {
      method: "POST",
      body: { name: "אחרת", salonName: "סלון", email: "new@example.com", password: "123" },
    })).status,
    400,
  );

  const login = await api("/api/auth/login", {
    method: "POST",
    body: { email: "OWNER@example.com", password: ownerPassword },
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.id, ownerId);
});

test("customers, wigs, orders, payments and appointments flow", async () => {
  const created = await api("/api/customers", { method: "POST", token: ownerToken, body: customerInput });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.id, "c_test");
  assert.equal(created.body.state.customers[0].id, "c_test");
  assert.equal(created.body.state.customers[0].joinedAt, todayISO());
  assert.equal(created.body.state.activity[0].type, "customer");
  const revAfterCustomer = created.body.rev;
  assert.ok(revAfterCustomer > 0);

  const patched = await api("/api/customers/c_test", {
    method: "PATCH",
    token: ownerToken,
    body: { status: "VIP", notes: "הערה חדשה" },
  });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.data.status, "VIP");
  assert.equal(patched.body.state.customers.find((c: any) => c.id === "c_test").notes, "הערה חדשה");

  // Duplicate client id is rejected, unknown id returns 404.
  assert.equal(
    (await api("/api/customers", { method: "POST", token: ownerToken, body: customerInput })).status,
    400,
  );
  assert.equal(
    (await api("/api/customers/does-not-exist", { method: "PATCH", token: ownerToken, body: { notes: "x" } })).status,
    404,
  );

  const wigRes = await api("/api/wigs", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "w_test",
      model: "דגם בדיקה",
      vendor: "ספק",
      customerId: "c_test",
      type: "פאה מלאה",
      hairType: "שיער טבעי",
      colorName: "חום",
      colorHex: "#553322",
      length: 50,
      capSize: "M",
      texture: "גלי",
      construction: "סקין טופ",
      status: "במלאי",
      price: 5000,
      cost: 2500,
      artVariant: "long-wavy",
      code: "",
    },
  });
  assert.equal(wigRes.status, 201);
  assert.equal(wigRes.body.data.id, "w_test");
  assert.match(wigRes.body.data.code, /^SH-\d+$/);

  const orderRes = await api("/api/orders", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "o_test",
      customerId: "c_test",
      wigId: "w_test",
      service: "wash",
      title: "חפיפה וסירוק",
      description: "",
      price: 400,
      status: "התקבלה",
      dueDate: "2027-01-05",
      assignedTo: "רותי לוי",
      rush: false,
      notes: "",
    },
  });
  assert.equal(orderRes.status, 201);
  assert.equal(orderRes.body.data.number, "1074");
  assert.equal(orderRes.body.data.id, "o_test");
  const wigAfterOrder = orderRes.body.state.wigs.find((w: any) => w.id === "w_test");
  assert.equal(wigAfterOrder.status, "בטיפול");
  assert.equal(wigAfterOrder.customerId, "c_test");

  const paymentRes = await api("/api/payments", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "p_test",
      customerId: "c_test",
      orderId: "o_test",
      date: todayISO(),
      amount: 150,
      method: "מזומן",
      status: "שולם",
    },
  });
  assert.equal(paymentRes.status, 201);
  assert.equal(paymentRes.body.state.payments[0].id, "p_test");
  assert.equal(paymentRes.body.state.activity[0].type, "payment");

  const delivered = await api("/api/orders/o_test", {
    method: "PATCH",
    token: ownerToken,
    body: { status: "נמסרה" },
  });
  assert.equal(delivered.status, 200);
  assert.equal(delivered.body.data.order.deliveredAt, todayISO());
  assert.equal(delivered.body.state.wigs.find((w: any) => w.id === "w_test").status, "אצל הלקוחה");

  const appointment = await api("/api/appointments", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "a_test",
      customerId: "c_test",
      service: "wash",
      date: "2027-01-06",
      time: "10:00",
      duration: 45,
      stylist: "רותי לוי",
      status: "מאושר",
    },
  });
  assert.equal(appointment.status, 201);
  const arrived = await api("/api/appointments/a_test", {
    method: "PATCH",
    token: ownerToken,
    body: { status: "הגיעה" },
  });
  assert.equal(arrived.status, 200);
  assert.equal(arrived.body.data.appointment.status, "הגיעה");
});

test("gift cards: issue, redeem (with order payment), top-up, edit and cancel", async () => {
  const issued = await api("/api/gift-cards", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "g_test",
      type: "gift",
      design: "gold",
      recipientName: "מיכל מקבלת",
      customerId: "c_test",
      initialValue: 300,
      message: "מזל טוב!",
    },
  });
  assert.equal(issued.status, 201);
  assert.equal(issued.body.data.balance, 300);
  assert.equal(issued.body.data.transactions.length, 1);
  assert.equal(issued.body.data.transactions[0].kind, "issue");
  assert.match(issued.body.data.code, /^SH-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  const redeemed = await api("/api/gift-cards/g_test/redeem", {
    method: "POST",
    token: ownerToken,
    body: { amount: 100, description: "מימוש לבדיקה", orderId: "o_test" },
  });
  assert.equal(redeemed.status, 200);
  assert.equal(redeemed.body.data.card.balance, 200);
  assert.equal(redeemed.body.data.payment.method, "שובר מתנה");
  assert.equal(redeemed.body.data.payment.amount, 100);
  assert.equal(redeemed.body.data.payment.orderId, "o_test");
  assert.equal(redeemed.body.state.payments[0].method, "שובר מתנה");

  const tooMuch = await api("/api/gift-cards/g_test/redeem", {
    method: "POST",
    token: ownerToken,
    body: { amount: 500, description: "יותר מדי" },
  });
  assert.equal(tooMuch.status, 400);
  assert.match(tooMuch.body.error, /היתרה בכרטיס/);

  const topped = await api("/api/gift-cards/g_test/topup", {
    method: "POST",
    token: ownerToken,
    body: { amount: 50 },
  });
  assert.equal(topped.status, 200);
  assert.equal(topped.body.data.card.balance, 250);
  assert.equal(topped.body.data.card.transactions.length, 3);

  const edited = await api("/api/gift-cards/g_test", {
    method: "PATCH",
    token: ownerToken,
    body: { title: "שובר מתנה מיוחד", message: "הודעה חדשה" },
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.data.title, "שובר מתנה מיוחד");
  assert.equal(edited.body.data.message, "הודעה חדשה");

  const cancelled = await api("/api/gift-cards/g_test/cancel", { method: "POST", token: ownerToken });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.data.cancelled, true);
  assert.equal(cancelled.body.data.balance, 0);

  const cancelledRedeem = await api("/api/gift-cards/g_test/redeem", {
    method: "POST",
    token: ownerToken,
    body: { amount: 10, description: "אחרי ביטול" },
  });
  assert.equal(cancelledRedeem.status, 400);
  assert.match(cancelledRedeem.body.error, /מבוטל/);

  const serviceCard = await api("/api/gift-cards", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "g_service",
      type: "service",
      design: "blush",
      recipientName: "לקוחה",
      treatmentsTotal: 5,
      unitPrice: 100,
      serviceName: "חפיפה וסירוק",
    },
  });
  assert.equal(serviceCard.status, 201);
  assert.equal(serviceCard.body.data.treatmentsLeft, 5);
  const used = await api("/api/gift-cards/g_service/redeem", {
    method: "POST",
    token: ownerToken,
    body: { units: 2, description: "שני טיפולים" },
  });
  assert.equal(used.status, 200);
  assert.equal(used.body.data.card.treatmentsLeft, 3);
  assert.equal(used.body.data.card.balance, 0);
});

test("saved cards keep only brand + last 4 digits, default handling and card payments", async () => {
  const created = await api("/api/saved-cards", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "sc_test",
      customerId: "c_test",
      cardNumber: "4111111111114582",
      expiry: "09/28",
      holderName: "רונית בדיקה",
      isDefault: true,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.brand, "Visa");
  assert.equal(created.body.data.last4, "4582");
  assert.equal(created.body.data.isDefault, true);
  assert.equal(created.body.data.customerId, "c_test");

  // The full card number must never reach the database.
  const stored = await db.collection("savedCards").find({}).toArray();
  assert.ok(!JSON.stringify(stored).includes("4111111111114582"));
  assert.ok(JSON.stringify(stored).includes("4582"));

  const second = await api("/api/saved-cards", {
    method: "POST",
    token: ownerToken,
    body: {
      id: "sc_test2",
      customerId: "c_test",
      cardNumber: "5555555555551194",
      expiry: "04/27",
      holderName: "רונית בדיקה",
    },
  });
  assert.equal(second.status, 201);
  assert.equal(second.body.data.brand, "Mastercard");
  assert.equal(second.body.data.isDefault, false);

  const asDefault = await api("/api/saved-cards/sc_test2/default", { method: "POST", token: ownerToken });
  assert.equal(asDefault.status, 200);
  const cardsAfterDefault = asDefault.body.state.savedCards.filter((c: any) => c.customerId === "c_test");
  assert.equal(cardsAfterDefault.find((c: any) => c.id === "sc_test2").isDefault, true);
  assert.equal(cardsAfterDefault.find((c: any) => c.id === "sc_test").isDefault, false);

  const removed = await api("/api/saved-cards/sc_test2", { method: "DELETE", token: ownerToken });
  assert.equal(removed.status, 200);
  const remaining = removed.body.state.savedCards.find((c: any) => c.id === "sc_test");
  assert.equal(remaining.isDefault, true);

  // A payment referencing a saved card copies its last4 server-side.
  const payment = await api("/api/payments", {
    method: "POST",
    token: ownerToken,
    body: {
      customerId: "c_test",
      date: todayISO(),
      amount: 89,
      method: "כרטיס אשראי",
      cardId: "sc_test",
    },
  });
  assert.equal(payment.status, 201);
  assert.equal(payment.body.data.cardLast4, "4582");
});

test("shared salon staff accounts: same data, owner-only management, revocation", async () => {
  const created = await api("/api/users", {
    method: "POST",
    token: ownerToken,
    body: { name: "מיכל אזולאי", email: "michal@example.com", password: "staffpass123", role: "stylist" },
  });
  assert.equal(created.status, 201);
  staffId = created.body.user.id;
  assert.equal(created.body.user.role, "stylist");
  assert.equal(created.body.user.passwordHash, undefined);

  const staffLogin = await api("/api/auth/login", {
    method: "POST",
    body: { email: "michal@example.com", password: "staffpass123" },
  });
  assert.equal(staffLogin.status, 200);
  staffToken = staffLogin.body.token;
  assert.equal(staffLogin.body.salon.name, "סלון שייטל");

  // Staff sees the same salon data.
  const staffState = await api("/api/state", { token: staffToken });
  assert.equal(staffState.status, 200);
  assert.ok(staffState.body.state.customers.some((c: any) => c.id === "c_test"));

  // Staff can do day-to-day work.
  const staffCustomer = await api("/api/customers", {
    method: "POST",
    token: staffToken,
    body: { ...customerInput, id: "c_staff", firstName: "דנה", phone: "052-9999999" },
  });
  assert.equal(staffCustomer.status, 201);

  // ...but cannot manage users, reset data or create/delete staff.
  assert.equal(
    (await api("/api/users", {
      method: "POST",
      token: staffToken,
      body: { name: "x", email: "x@example.com", password: "password123", role: "cashier" },
    })).status,
    403,
  );
  assert.equal((await api("/api/state/reset", { method: "POST", token: staffToken })).status, 403);
  assert.equal((await api(`/api/users/${ownerId}`, { method: "DELETE", token: staffToken })).status, 403);
  assert.equal((await api("/api/users", { token: staffToken })).status, 403);

  // Owner sees the team without password hashes and can't delete themselves.
  const team = await api("/api/users", { token: ownerToken });
  assert.equal(team.status, 200);
  assert.equal(team.body.users.length, 2);
  assert.ok(team.body.users.every((u: any) => u.passwordHash === undefined));
  assert.equal((await api(`/api/users/${ownerId}`, { method: "DELETE", token: ownerToken })).status, 400);

  // Removing a staff member revokes their token immediately.
  assert.equal((await api(`/api/users/${staffId}`, { method: "DELETE", token: ownerToken })).status, 200);
  assert.equal((await api("/api/state", { token: staffToken })).status, 401);
});

test("salons are isolated: a second registered salon cannot see the first salon's data", async () => {
  const second = await api("/api/auth/register", {
    method: "POST",
    body: { name: "בעלים שני", salonName: "סלון אחר", email: "second@example.com", password: "password123" },
  });
  assert.equal(second.status, 201);
  customerToken = second.body.token;

  const secondState = await api("/api/state", { token: customerToken });
  assert.equal(secondState.status, 200);
  assert.equal(secondState.body.rev, 0);
  assert.ok(!secondState.body.state.customers.some((c: any) => c.id === "c_test"));
  assert.equal(secondState.body.state.customers.length, 10);

  // Cross-tenant mutation returns 404, not someone else's record.
  const crossPatch = await api("/api/customers/c_test", {
    method: "PATCH",
    token: customerToken,
    body: { notes: "ניסיון זדוני" },
  });
  assert.equal(crossPatch.status, 404);

  const ownerCheck = await api("/api/state", { token: ownerToken });
  assert.equal(ownerCheck.body.state.customers.find((c: any) => c.id === "c_test").notes, "הערה חדשה");
});

test("validation errors, malformed JSON and unknown routes return JSON errors", async () => {
  const invalidCustomer = await api("/api/customers", { method: "POST", token: ownerToken, body: {} });
  assert.equal(invalidCustomer.status, 400);
  assert.equal(typeof invalidCustomer.body.error, "string");

  const invalidPayment = await api("/api/payments", {
    method: "POST",
    token: ownerToken,
    body: { customerId: "c_test", date: todayISO(), amount: 0, method: "מזומן" },
  });
  assert.equal(invalidPayment.status, 400);

  const badJson = await fetch(baseUrl + "/api/customers", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${ownerToken}` },
    body: "{not json",
  });
  assert.equal(badJson.status, 400);
  assert.equal(typeof ((await badJson.json()) as { error?: unknown }).error, "string");

  const notFound = await api("/api/nope", { token: ownerToken });
  assert.equal(notFound.status, 404);
  assert.equal(typeof notFound.body.error, "string");
});

test("reset restores fresh demo data in MongoDB", async () => {
  const before = await api("/api/state", { token: ownerToken });
  const reset = await api("/api/state/reset", { method: "POST", token: ownerToken });
  assert.equal(reset.status, 200);
  assert.ok(reset.body.rev > before.body.rev);
  assert.deepEqual(reset.body.state, plain(createSeedState()));
  assert.ok(!reset.body.state.customers.some((c: any) => c.id === "c_test"));
  assert.ok(!reset.body.state.customers.some((c: any) => c.id === "c_staff"));

  // Demo edits are really gone from the database as well.
  const after = await api("/api/state", { token: ownerToken });
  assert.equal(after.body.state.customers.length, 10);
  assert.equal(await db.collection("customers").countDocuments({ id: "c_test" }), 0);
});

test("data persists across API server restarts", async () => {
  const created = await api("/api/customers", {
    method: "POST",
    token: ownerToken,
    body: { ...customerInput, id: "c_persist", firstName: "נשמרת" },
  });
  assert.equal(created.status, 201);

  const app2 = createApp({ db, config });
  const server2: Server = await new Promise((resolve) => {
    const s = app2.listen(0, "127.0.0.1", () => resolve(s));
  });
  try {
    const { port } = server2.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}/api/state`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(res.status, 200);
    const body: any = await res.json();
    assert.ok(body.state.customers.some((c: any) => c.id === "c_persist" && c.firstName === "נשמרת"));
  } finally {
    await new Promise<void>((resolve) => server2.close(() => resolve()));
  }
});
