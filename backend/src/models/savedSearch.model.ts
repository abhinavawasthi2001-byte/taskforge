import { Schema, model, type Document, type Types } from 'mongoose';

import {
  SAVED_SEARCH_ENTITY_TYPES,
  SAVED_SEARCH_VISIBILITIES,
  type SavedSearchEntityType,
  type SavedSearchVisibility,
} from '@/constants/search.constants';

/**
 * A named, reusable query — backs BOTH the spec's "Saved Views" (Create/
 * Rename/Duplicate/Delete/Share) and "Saved Searches" from the search bar;
 * they're the same underlying object; a "View" is just a Saved Search with
 * a name. `queryString` is the query-LANGUAGE text (`utils/queryLanguage/`)
 * rather than a structured filter object — storing the source text means
 * the visual Query Builder and the raw query-language input both produce
 * (and can both re-parse) the exact same thing, with nothing to keep in
 * sync between a "builder shape" and a "text shape."
 * `projectId: null` means workspace-wide (spans every project the viewer
 * can see); set, it narrows to one project — same optionality
 * `BoardFilterCriteria` doesn't have (that model is hard-scoped to one
 * board and was deliberately NOT reused here, see docs/phase-8-search.md).
 */
export interface ISavedSearch extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  userId: Types.ObjectId;
  name: string;
  entityType: SavedSearchEntityType;
  queryString: string;
  visibility: SavedSearchVisibility;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const savedSearchSchema = new Schema<ISavedSearch>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    entityType: { type: String, enum: SAVED_SEARCH_ENTITY_TYPES, required: true },
    queryString: { type: String, required: true, trim: true, maxlength: 2000 },
    visibility: { type: String, enum: SAVED_SEARCH_VISIBILITIES, default: 'private' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// Powers "my saved searches" (mine, regardless of visibility).
savedSearchSchema.index({ workspaceId: 1, userId: 1 });
// Powers "shared with my workspace" (everyone else's `workspace`-visibility searches).
savedSearchSchema.index({ workspaceId: 1, visibility: 1 });

export const SavedSearchModel = model<ISavedSearch>('SavedSearch', savedSearchSchema);
