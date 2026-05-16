import { createAuthenticatedServerClient } from "@/lib/server/supabase-auth";

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function jsonError(status: number, message: string) {
  return jsonResponse({ error: message }, status);
}

export async function requireUserFromRequest(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw jsonError(401, "Unauthorized");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw jsonError(401, "Unauthorized");
  }

  const supabase = createAuthenticatedServerClient(token);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    throw jsonError(401, "Unauthorized");
  }

  return { user: data.user, supabase };
}
