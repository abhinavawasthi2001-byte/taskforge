import { Schema, model, type Document, type Types } from 'mongoose';

export interface IApiToken extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  name: string;
  tokenHash: string; // SHA-256 hash of token
  scopes: ('read' | 'write' | 'admin')[];
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const apiTokenSchema = new Schema<IApiToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    tokenHash: { type: String, required: true, unique: true },
    scopes: [
      {
        type: String,
        enum: ['read', 'write', 'admin'],
        required: true,
      },
    ],
    expiresAt: { type: Date, default: null, index: true },
  },
  { timestamps: true },
);

export const ApiTokenModel = model<IApiToken>('ApiToken', apiTokenSchema);
