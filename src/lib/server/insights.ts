import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { callAiTool } from "@/lib/server/ai";

type RequirementSummary = {
  req_id: string;
  type: string;
  complexity: string;
  description: string;
};

type ActorSummary = {
  name: string;
};

type EntitySummary = {
  name: string;
};

type PlanResult = {
  risks: Array<{
    category: "scope" | "technical" | "resource" | "schedule";
    title: string;
    description: string;
    severity: "low" | "medium" | "high" | "critical";
    mitigation: string;
  }>;
  sprints: Array<{
    name: string;
    goals: string;
    modules: string[];
  }>;
};

const planningTool = {
  name: "generate_plan",
  description: "Generate risks and sprint plan",
  parameters: {
    type: "object",
    properties: {
      risks: {
        type: "array",
        items: {
          type: "object",
          properties: {
            category: { type: "string", enum: ["scope", "technical", "resource", "schedule"] },
            title: { type: "string" },
            description: { type: "string" },
            severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
            mitigation: { type: "string" },
          },
          required: ["category", "title", "description", "severity", "mitigation"],
        },
      },
      sprints: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            goals: { type: "string" },
            modules: { type: "array", items: { type: "string" } },
          },
          required: ["name", "goals", "modules"],
        },
      },
    },
    required: ["risks", "sprints"],
  },
} as const;

export async function generateProjectInsights({
  projectId,
  userId,
  supabase,
}: {
  projectId: string;
  userId: string;
  supabase: SupabaseClient<Database>;
}) {
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", userId)
    .single();

  if (projectError || !project) {
    throw new Error("Project not found");
  }

  const [{ data: requirements }, { data: actors }, { data: entities }] = await Promise.all([
    supabase.from("requirements").select("*").eq("project_id", projectId),
    supabase.from("actors").select("*").eq("project_id", projectId),
    supabase.from("entities").select("*").eq("project_id", projectId),
  ]);

  const score = calculateComplexityScore(requirements || [], entities || [], actors || []);
  const estimate = estimateProject(score, Number(project.hourly_rate || 75));
  const team = recommendTeam(estimate.effort_person_months);

  await supabase.from("estimates").upsert({
    project_id: projectId,
    total_requirements: (requirements || []).length,
    total_actors: (actors || []).length,
    total_entities: (entities || []).length,
    complexity_score: Math.round(score * 10) / 10,
    effort_person_months: estimate.effort_person_months,
    cost_low: estimate.cost_low,
    cost_high: estimate.cost_high,
    team_recommendation: team,
    timeline_weeks: estimate.timeline_weeks,
  });

  const summary = {
    requirements: (requirements || []).map((requirement: RequirementSummary) => ({
      id: requirement.req_id,
      type: requirement.type,
      complexity: requirement.complexity,
      description: requirement.description,
    })),
    actors: (actors || []).map((actor: ActorSummary) => actor.name),
    entities: (entities || []).map((entity: EntitySummary) => entity.name),
  };

  const plan = await callAiTool<PlanResult>({
    systemPrompt: "You are a senior project planner. Identify risks and propose sprint plans.",
    userPrompt: `Project: ${project.name}\nTimeline: ${estimate.timeline_weeks} weeks\nEffort: ${estimate.effort_person_months} person-months\n\nData: ${JSON.stringify(summary).slice(0, 15000)}\n\nGenerate:\n- 5-8 project risks across categories: scope, technical, resource, schedule\n- A sprint plan that fits the timeline (2-week sprints), each sprint covering coherent modules`,
    tool: planningTool,
  });

  await Promise.all([
    supabase.from("risks").delete().eq("project_id", projectId),
    supabase.from("sprints").delete().eq("project_id", projectId),
  ]);

  if (plan.risks?.length) {
    await supabase
      .from("risks")
      .insert(plan.risks.map((risk) => ({ ...risk, project_id: projectId })));
  }

  if (plan.sprints?.length) {
    await supabase.from("sprints").insert(
      plan.sprints.map((sprint, index) => ({
        project_id: projectId,
        sprint_number: index + 1,
        name: sprint.name,
        goals: sprint.goals,
        modules: sprint.modules || [],
        duration_weeks: 2,
      }))
    );
  }

  return { success: true };
}

function calculateComplexityScore(
  requirements: Array<{ complexity: string }>,
  entities: unknown[],
  actors: unknown[]
) {
  const weights: Record<string, number> = { low: 1, medium: 2.5, high: 5 };
  const requirementScore = requirements.reduce(
    (sum, requirement) => sum + (weights[requirement.complexity] ?? 2.5),
    0
  );

  return requirementScore + entities.length * 2 + actors.length * 1.5;
}

function estimateProject(score: number, hourlyRate: number) {
  const months = Math.max(1, Math.round((score / 8) * 10) / 10);
  const hours = months * 160;
  const midpointCost = hours * hourlyRate;

  return {
    effort_person_months: months,
    cost_low: Math.round(midpointCost * 0.8),
    cost_high: Math.round(midpointCost * 1.3),
    timeline_weeks: Math.max(2, Math.ceil(months * 4)),
  };
}

function recommendTeam(months: number) {
  const team = [
    { role: "Project Manager", count: 1 },
    { role: "Tech Lead", count: 1 },
    { role: "Backend Developer", count: months > 4 ? 2 : 1 },
    { role: "Frontend Developer", count: months > 4 ? 2 : 1 },
    { role: "QA Engineer", count: 1 },
  ];

  if (months > 8) {
    team.push({ role: "DevOps Engineer", count: 1 });
  }

  if (months > 12) {
    team.push({ role: "UX Designer", count: 1 });
  }

  return team;
}
