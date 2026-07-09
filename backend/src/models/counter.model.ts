import { Schema, model, type Document } from 'mongoose';

/**
 * Generic atomic sequence generator — NOT in the Phase 5 spec's DB-model
 * list, but needed to produce human-readable issue keys ("WEB-125")
 * without a race condition between two concurrent `POST /api/issues`
 * calls. Deliberately its own collection scoped by an arbitrary `key`
 * string (`issue:<projectId>`) rather than a counter field bolted onto
 * `Project` — that would mean modifying a Phase 4 model/migration for a
 * Phase 5 concern. `$inc` via `findOneAndUpdate` is atomic at the MongoDB
 * level, so no transaction is needed for uniqueness.
 */
export interface ICounter extends Document {
  key: string;
  seq: number;
}

const counterSchema = new Schema<ICounter>({
  key: { type: String, required: true, unique: true },
  seq: { type: Number, required: true, default: 0 },
});

export const CounterModel = model<ICounter>('Counter', counterSchema);
