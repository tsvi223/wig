import { Router, type RequestHandler, type Response } from "express";
import type { Db, ObjectId } from "mongodb";
import {
  cancelGiftCard,
  createAppointment,
  createCustomer,
  createGiftCard,
  createOrder,
  createPayment,
  createSavedCard,
  createWig,
  patchAppointment,
  patchCustomer,
  patchGiftCard,
  patchOrder,
  patchWig,
  redeemGiftCard,
  removeSavedCard,
  setDefaultSavedCard,
  topUpGiftCard,
} from "../../../src/domain";
import type {
  Appointment,
  Customer,
  GiftCard,
  Payment,
  SavedCard,
  Wig,
  WorkOrder,
} from "../../../src/types";
import { requireAuth as authContext, requireOwner } from "../auth";
import { HttpError, asyncHandler, parseBody } from "../http";
import {
  appointmentCreateSchema,
  appointmentPatchSchema,
  customerCreateSchema,
  customerPatchSchema,
  giftCardCreateSchema,
  giftCardPatchSchema,
  orderCreateSchema,
  orderPatchSchema,
  paymentCreateSchema,
  redeemSchema,
  savedCardCreateSchema,
  topUpSchema,
  wigCreateSchema,
  wigPatchSchema,
} from "../schemas";
import {
  getSalonState,
  resetSalonState,
  runMutation,
  type MutationReturn,
} from "../state-service";
import type { AppState } from "../../../src/types";

function cleanNulls<T extends Record<string, unknown>>(patch: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    out[key] = value === null ? undefined : value;
  }
  return out as Partial<T>;
}

function idTaken(items: Array<{ id: string }>, id?: string): boolean {
  return Boolean(id && items.some((item) => item.id === id));
}

function duplicateId(): MutationReturn<never> {
  return { ok: false, error: "מזהה כפול — נסי שוב" };
}

async function respondMutation<T>(
  res: Response,
  db: Db,
  salonId: ObjectId,
  fn: (state: AppState) => MutationReturn<T>,
  status = 200,
): Promise<void> {
  const result = await runMutation(db, salonId, fn);
  if (!result.ok) throw new HttpError(400, result.error);
  if (result.data === null || result.data === undefined) {
    throw new HttpError(404, "הפריט לא נמצא");
  }
  res.status(status).json({ data: result.data, state: result.state, rev: result.rev });
}

export function createSalonRouter(db: Db, requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);

  /* ---------------- full state ---------------- */

  router.get(
    "/state",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      res.json(await getSalonState(db, auth.salonId));
    }),
  );

  router.post(
    "/state/reset",
    asyncHandler(async (req, res) => {
      const auth = requireOwner(req);
      res.json(await resetSalonState(db, auth.salonId));
    }),
  );

  /* ---------------- customers ---------------- */

  router.post(
    "/customers",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const input = parseBody(customerCreateSchema, req.body);
      await respondMutation(
        res,
        db,
        auth.salonId,
        (s) => (idTaken(s.customers, input.id) ? duplicateId() : createCustomer(s, input)),
        201,
      );
    }),
  );

  router.patch(
    "/customers/:id",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      const parsed = parseBody(customerPatchSchema, req.body);
      const patch = cleanNulls(parsed as Record<string, unknown>) as Partial<Customer>;
      await respondMutation(res, db, auth.salonId, (s) => patchCustomer(s, id, patch));
    }),
  );

  /* ---------------- wigs ---------------- */

  router.post(
    "/wigs",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const input = parseBody(wigCreateSchema, req.body);
      await respondMutation(
        res,
        db,
        auth.salonId,
        (s) => (idTaken(s.wigs, input.id) ? duplicateId() : createWig(s, input)),
        201,
      );
    }),
  );

  router.patch(
    "/wigs/:id",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      const parsed = parseBody(wigPatchSchema, req.body);
      const patch = cleanNulls(parsed as Record<string, unknown>) as Partial<Wig>;
      await respondMutation(res, db, auth.salonId, (s) => patchWig(s, id, patch));
    }),
  );

  /* ---------------- orders ---------------- */

  router.post(
    "/orders",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const input = parseBody(orderCreateSchema, req.body);
      await respondMutation(
        res,
        db,
        auth.salonId,
        (s) => (idTaken(s.orders, input.id) ? duplicateId() : createOrder(s, input)),
        201,
      );
    }),
  );

  router.patch(
    "/orders/:id",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      const parsed = parseBody(orderPatchSchema, req.body);
      const patch = cleanNulls(parsed as Record<string, unknown>) as Partial<WorkOrder>;
      await respondMutation(res, db, auth.salonId, (s) => patchOrder(s, id, patch));
    }),
  );

  /* ---------------- payments ---------------- */

  router.post(
    "/payments",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const input = parseBody(paymentCreateSchema, req.body);
      await respondMutation(
        res,
        db,
        auth.salonId,
        (s) => (idTaken(s.payments, input.id) ? duplicateId() : createPayment(s, input)),
        201,
      );
    }),
  );

  /* ---------------- appointments ---------------- */

  router.post(
    "/appointments",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const input = parseBody(appointmentCreateSchema, req.body);
      await respondMutation(
        res,
        db,
        auth.salonId,
        (s) => (idTaken(s.appointments, input.id) ? duplicateId() : createAppointment(s, input)),
        201,
      );
    }),
  );

  router.patch(
    "/appointments/:id",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      const parsed = parseBody(appointmentPatchSchema, req.body);
      const patch = cleanNulls(parsed as Record<string, unknown>) as Partial<Appointment>;
      await respondMutation(res, db, auth.salonId, (s) => patchAppointment(s, id, patch));
    }),
  );

  /* ---------------- gift cards ---------------- */

  router.post(
    "/gift-cards",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const input = parseBody(giftCardCreateSchema, req.body);
      await respondMutation(
        res,
        db,
        auth.salonId,
        (s) => (idTaken(s.giftCards, input.id) ? duplicateId() : createGiftCard(s, input)),
        201,
      );
    }),
  );

  router.patch(
    "/gift-cards/:id",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      const parsed = parseBody(giftCardPatchSchema, req.body);
      const patch = cleanNulls(parsed as Record<string, unknown>) as Partial<GiftCard>;
      await respondMutation(res, db, auth.salonId, (s) => patchGiftCard(s, id, patch));
    }),
  );

  router.post(
    "/gift-cards/:id/redeem",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      const input = parseBody(redeemSchema, req.body);
      await respondMutation(res, db, auth.salonId, (s) => redeemGiftCard(s, id, input));
    }),
  );

  router.post(
    "/gift-cards/:id/topup",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      const { amount } = parseBody(topUpSchema, req.body);
      await respondMutation(res, db, auth.salonId, (s) => topUpGiftCard(s, id, amount));
    }),
  );

  router.post(
    "/gift-cards/:id/cancel",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      await respondMutation(res, db, auth.salonId, (s) => cancelGiftCard(s, id));
    }),
  );

  /* ---------------- saved cards ---------------- */

  router.post(
    "/saved-cards",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const input = parseBody(savedCardCreateSchema, req.body);
      await respondMutation(
        res,
        db,
        auth.salonId,
        (s) =>
          idTaken(s.savedCards, input.id)
            ? duplicateId()
            : createSavedCard(s, input as Parameters<typeof createSavedCard>[1]),
        201,
      );
    }),
  );

  router.delete(
    "/saved-cards/:id",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      await respondMutation(res, db, auth.salonId, (s) => removeSavedCard(s, id));
    }),
  );

  router.post(
    "/saved-cards/:id/default",
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const id = String(req.params.id);
      await respondMutation(res, db, auth.salonId, (s) => setDefaultSavedCard(s, id));
    }),
  );

  return router;
}

// Keep the imported types referenced for documentation/typing clarity.
export type { Payment, SavedCard };
