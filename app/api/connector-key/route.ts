import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/utils";
import { createConnectorKey } from "@/lib/connector/keys";
import { connectorKeyQueries } from "@/lib/db/queries";

export async function POST() {
  const userId = await requireAuth();
  try {
    return NextResponse.json({ key: await createConnectorKey(userId) }, { status: 201 });
  } catch (error) {
    console.error("Error creating connector key:", error);
    return NextResponse.json({ error: "Failed to create a key" }, { status: 500 });
  }
}

/** Disconnects Claude: its key stops working. */
export async function DELETE() {
  await connectorKeyQueries.delete(await requireAuth());
  return NextResponse.json({ ok: true });
}
