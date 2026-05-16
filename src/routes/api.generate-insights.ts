import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireUserFromRequest, jsonError, jsonResponse } from "@/lib/server/auth";
import { generateProjectInsights } from "@/lib/server/insights";

const generateInsightsSchema = z.object({
  projectId: z.string().uuid(),
});

export const Route = createFileRoute("/api/generate-insights")({
  component: () => null,
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const payload = generateInsightsSchema.parse(await request.json());
          const { user, supabase } = await requireUserFromRequest(request);
          const result = await generateProjectInsights({
            projectId: payload.projectId,
            userId: user.id,
            supabase,
          });

          return jsonResponse(result);
        } catch (error) {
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
