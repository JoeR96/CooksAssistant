import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@clerk/nextjs/server";
import { ConnectClaude } from "@/components/connect-claude";
import { Header } from "@/components/header";
import { siteAddress } from "@/lib/connector/site";
import { connectorKeyQueries } from "@/lib/db/queries";

export default async function ConnectPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const hasKey = (await connectorKeyQueries.createdAt(userId)) !== null;
  return (
    <>
      <Header title="Connect Claude" subtitle="Send Claude a YouTube link and get the recipe here" />
      <ConnectClaude address={`${siteAddress(await headers())}/mcp`} hasKey={hasKey} />
    </>
  );
}
