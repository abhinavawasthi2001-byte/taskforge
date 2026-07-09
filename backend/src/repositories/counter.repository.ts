import { CounterModel } from '@/models/counter.model';

export const counterRepository = {
  /** Atomically increments and returns the new value — `upsert` seeds the row at 0 on first use, so callers never need a separate "create the counter" step. */
  async next(key: string): Promise<number> {
    const counter = await CounterModel.findOneAndUpdate(
      { key },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    ).exec();
    return counter.seq;
  },
};
