import type { AnyBulkWriteOperation, Db, ObjectId } from "mongodb";
import { EMPTY_STATE } from "../../src/domain";
import { createSeedState } from "../../src/data/seed";
import type { AppState } from "../../src/types";
import { STATE_COLLECTIONS, type SalonDoc, type StateCollection, type StoredDoc } from "./db";

export interface StateResponse {
  state: AppState;
  rev: number;
}

export type MutationReturn<T> = { state: AppState; data: T } | { ok: false; error: string };

export type MutationResponse<T> =
  | { ok: true; data: T; state: AppState; rev: number }
  | { ok: false; error: string };

/* Serialize all mutations for one salon (single server instance). */
const salonLocks = new Map<string, Promise<void>>();

async function withSalonLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = salonLocks.get(key) ?? Promise.resolve();
  const run = prev.then(fn, fn);
  salonLocks.set(
    key,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}

function emptyState(): AppState {
  return {
    customers: [],
    wigs: [],
    orders: [],
    payments: [],
    appointments: [],
    giftCards: [],
    savedCards: [],
    activity: [],
  };
}

/** Load the complete salon state from the per-entity collections. */
export async function getSalonState(db: Db, salonId: ObjectId): Promise<StateResponse> {
  const state = emptyState();
  await Promise.all(
    STATE_COLLECTIONS.map(async (key) => {
      const docs = await db
        .collection<StoredDoc>(key)
        .find({ salonId })
        .sort({ pos: 1 })
        .toArray();
      const entities = docs.map(({ _id: _ignoredId, salonId: _ignoredSalon, pos: _ignoredPos, ...entity }) => entity);
      (state[key] as unknown[]) = entities;
    }),
  );
  const salon = await db
    .collection<SalonDoc>("salons")
    .findOne({ _id: salonId }, { projection: { rev: 1 } });
  return { state, rev: salon?.rev ?? 0 };
}

async function replaceCollection(
  db: Db,
  salonId: ObjectId,
  key: StateCollection,
  items: Array<Record<string, unknown>>,
): Promise<void> {
  const coll = db.collection<StoredDoc>(key);
  await coll.deleteMany({ salonId });
  if (items.length === 0) return;
  const docs = items.map((entity, pos) => ({ ...entity, salonId, pos }) as StoredDoc);
  await coll.insertMany(docs);
}

/** Seed / reset a salon with a fresh state. */
export async function writeInitialState(
  db: Db,
  salonId: ObjectId,
  state: AppState,
): Promise<void> {
  for (const key of STATE_COLLECTIONS) {
    await replaceCollection(db, salonId, key, state[key] as unknown as Array<Record<string, unknown>>);
  }
}

/** Persist only added / changed / removed entities, keeping array order via `pos`. */
export async function persistStateDiff(
  db: Db,
  salonId: ObjectId,
  prev: AppState,
  next: AppState,
): Promise<void> {
  for (const key of STATE_COLLECTIONS) {
    const prevArr = prev[key] as unknown as Array<Record<string, unknown>>;
    const nextArr = next[key] as unknown as Array<Record<string, unknown>>;
    if (prevArr === nextArr) continue;

    const prevIndex = new Map<string, number>();
    prevArr.forEach((item, i) => prevIndex.set(String(item.id), i));
    const nextIds = new Set(nextArr.map((item) => String(item.id)));

    const ops: AnyBulkWriteOperation<StoredDoc>[] = [];
    for (let i = 0; i < nextArr.length; i++) {
      const entity = nextArr[i];
      const id = String(entity.id);
      const oldIndex = prevIndex.get(id);
      if (oldIndex === undefined || oldIndex !== i) {
        ops.push({
          replaceOne: {
            filter: { salonId, id },
            replacement: { ...entity, salonId, pos: i } as StoredDoc,
            upsert: true,
          },
        });
      } else if (JSON.stringify(entity) !== JSON.stringify(prevArr[oldIndex])) {
        ops.push({
          replaceOne: {
            filter: { salonId, id },
            replacement: { ...entity, salonId, pos: i } as StoredDoc,
            upsert: true,
          },
        });
      }
    }
    // Only remove docs that actually existed in the previous state.
    const removed = prevArr
      .filter((item) => !nextIds.has(String(item.id)))
      .map((item) => String(item.id));
    if (removed.length > 0) {
      ops.push({ deleteMany: { filter: { salonId, id: { $in: removed } } } });
    }
    if (ops.length > 0) {
      await db.collection<StoredDoc>(key).bulkWrite(ops, { ordered: true });
    }
  }
}

/**
 * Run a pure domain mutation against the persisted salon state.
 * Business failures (`{ ok: false, error }`) leave the database untouched.
 */
export async function runMutation<T>(
  db: Db,
  salonId: ObjectId,
  fn: (state: AppState) => MutationReturn<T>,
): Promise<MutationResponse<T>> {
  return withSalonLock(salonId.toHexString(), async () => {
    const { state: prev, rev } = await getSalonState(db, salonId);
    const result = fn(prev);
    if ("ok" in result && result.ok === false) {
      return { ok: false, error: result.error };
    }
    const { state: next, data } = result as { state: AppState; data: T };
    if (next === prev) {
      return { ok: true, data, state: prev, rev };
    }
    await persistStateDiff(db, salonId, prev, next);
    const updated = await db
      .collection<SalonDoc>("salons")
      .findOneAndUpdate(
        { _id: salonId },
        { $inc: { rev: 1 }, $set: { updatedAt: new Date() } },
        { returnDocument: "after", projection: { rev: 1 } },
      );
    return { ok: true, data, state: next, rev: updated?.rev ?? rev + 1 };
  });
}

/** Wipe the salon data and load fresh demo data relative to today. */
export async function resetSalonState(db: Db, salonId: ObjectId): Promise<StateResponse> {
  return withSalonLock(salonId.toHexString(), async () => {
    const state = createSeedState();
    await writeInitialState(db, salonId, state);
    const updated = await db
      .collection<SalonDoc>("salons")
      .findOneAndUpdate(
        { _id: salonId },
        { $inc: { rev: 1 }, $set: { updatedAt: new Date() } },
        { returnDocument: "after", projection: { rev: 1 } },
      );
    return { state, rev: updated?.rev ?? 1 };
  });
}

export { EMPTY_STATE };
