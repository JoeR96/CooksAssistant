import { z } from "zod";

export const MAX_SERVINGS = 50;

/** How many a Recipe serves. Null means unknown, and leaving it out changes nothing. Anything else is ignored. */
export const servingsSchema = z.int().min(1).max(MAX_SERVINGS).nullish().catch(undefined);
