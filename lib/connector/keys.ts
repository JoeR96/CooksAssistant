import { createHash, randomBytes } from "crypto";
import { connectorKeyQueries } from "@/lib/db/queries";

// Keys are long and random, so a plain hash is enough: there is nothing to guess.
const hash = (key: string) => createHash("sha256").update(key).digest("hex");

/** Makes a key and stops the user's old one from working. It can't be shown again. */
export async function createConnectorKey(userId: string): Promise<string> {
  const key = `cooks_${randomBytes(24).toString("base64url")}`;
  await connectorKeyQueries.set(userId, hash(key));
  return key;
}

/** The user a request's `Authorization: Bearer` key belongs to. */
export async function userIdFromKey(request: Request): Promise<string | null> {
  const key = /^Bearer\s+(cooks_[\w-]+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  return key ? connectorKeyQueries.findUserId(hash(key)) : null;
}
