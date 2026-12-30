import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { userIdFromKey } from "@/lib/connector/keys";
import { siteAddress } from "@/lib/connector/site";
import { createConnector } from "@/lib/connector/tools";

// Claude's connector. It signs in with a key from /connect, so middleware.ts leaves this path alone.
export async function POST(request: Request) {
  const userId = await userIdFromKey(request);
  if (!userId) {
    return new Response("This address is for Claude's connector. Set it up at /connect.", {
      status: 401,
      headers: { "WWW-Authenticate": "Bearer" },
    });
  }

  // Each request stands alone: no sessions to keep, and nothing is lost when the app restarts.
  const server = createConnector(userId, siteAddress(request.headers));
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request);
}
