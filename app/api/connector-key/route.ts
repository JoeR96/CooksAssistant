import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/utils";
import { createConnectorKey } from "@/lib/connector/keys";

export async function POST() {
  const userId = await requireAuth();
  try {
    return NextResponse.json({ key: await createConnectorKey(userId) }, { status: 201 });
  } catch (error) {
    console.error("Error creating connector key:", error);
    return NextResponse.json({ error: "Failed to create a key" }, { status: 500 });
  }
}
