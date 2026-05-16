import { supabase } from "@/integrations/supabase/client";

export async function invokeAuthenticatedApi<T>(path: string, body: unknown): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const accessToken = session?.access_token;
  if (!accessToken) {
    throw new Error("Please sign in again and retry.");
  }

  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  const raw = await response.text();
  const parsed = raw ? safeJsonParse(raw) : {};

  if (!response.ok) {
    const message = getErrorMessage(parsed, raw, response.status);
    throw new Error(message);
  }

  return parsed as T;
}

function safeJsonParse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function getErrorMessage(parsed: unknown, raw: string, status: number): string {
  if (parsed && typeof parsed === "object" && "error" in parsed && typeof parsed.error === "string") {
    return parsed.error;
  }

  return raw || `Request failed (${status})`;
}
