import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireUserFromRequest, jsonError, jsonResponse } from "@/lib/server/auth";
import { processSrsProject } from "@/lib/server/srs-processing";

const processSrsSchema = z.object({
  projectId: z.string().uuid(),
});

export const Route = createFileRoute("/api/process-srs")({
  component: () => null,
  server: {
    handlers: {
      POST: async ({ request }) => {
        let projectId: string | null = null;
        let authContext: Awaited<ReturnType<typeof requireUserFromRequest>> | null = null;

        try {
          const payload = processSrsSchema.parse(await request.json());
          projectId = payload.projectId;

          authContext = await requireUserFromRequest(request);
          const result = await processSrsProject({
            projectId,
            userId: authContext.user.id,
            supabase: authContext.supabase,
          });
          return jsonResponse(result);
        } catch (error) {
          if (projectId && authContext?.supabase && !(error instanceof Response && error.status === 401)) {
            await authContext.supabase.from("projects").update({ status: "error" }).eq("id", projectId);
          }

          if (error instanceof Response) {
            return error;
          }

          if (error instanceof z.ZodError) {
            return jsonError(400, "Invalid request payload");
          }

          return jsonError(500, error instanceof Error ? error.message : "Unknown error");
        }
      },
    },
  },
});
