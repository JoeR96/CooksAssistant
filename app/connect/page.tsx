import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@clerk/nextjs/server";
import { ConnectClaude } from "@/components/connect-claude";
import { Header } from "@/components/header";
import { siteAddress } from "@/lib/connector/site";
import { whenLabel } from "@/lib/dates";
import { connectorKeyQueries } from "@/lib/db/queries";

export default async function ConnectPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const key = await connectorKeyQueries.get(userId);
  return (
    <>
      <Header title="Connect BigClaude" subtitle="Send BigClaude a YouTube link and get the recipe here" />
      <ConnectClaude address={`${siteAddress(await headers())}/mcp`} hasKey={key !== null} lastUsed={key?.lastUsedAt ? whenLabel(key.lastUsedAt) : null} />
    </>
  );
}
