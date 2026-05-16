import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { UploadStep } from "@/components/project/UploadStep";
import { RequirementsTable, type Requirement } from "@/components/project/RequirementsTable";
import { ActorsList, EntitiesList, type Actor, type Entity } from "@/components/project/ActorsEntities";
import { MermaidDiagram } from "@/components/project/MermaidDiagram";
import { generateCodeSkeletonZip, downloadBlob, generateReportPDF } from "@/lib/generators";
import { invokeAuthenticatedApi } from "@/lib/authenticated-api";
import { ArrowLeft, Loader2, Download, RefreshCw, FileBarChart, ShieldAlert, Calendar, Code2, Trash2 } from "lucide-react";

export const Route = createFileRoute("/projects/$projectId")({
  component: () => (
    <AppShell>
      <ProjectPage />
    </AppShell>
  ),
});

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  srs_filename: string | null;
  hourly_rate: number;
  team_size: number;
};
type Relationship = { id: string; from_entity: string; to_entity: string; type: string; label: string | null };
type Risk = { id: string; category: string; title: string; description: string | null; severity: string; mitigation: string | null };
type Sprint = { id: string; sprint_number: number; name: string; goals: string | null; duration_weeks: number; modules: any };
type Estimate = any;

function ProjectPage() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [reqs, setReqs] = useState<Requirement[]>([]);
  const [actors, setActors] = useState<Actor[]>([]);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [rels, setRels] = useState<Relationship[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [estimate, setEstimate] = useState<Estimate>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = async () => {
    const [{ data: p }, { data: r }, { data: a }, { data: e }, { data: rl }, { data: rk }, { data: sp }, { data: es }] = await Promise.all([
      supabase.from("projects").select("*").eq("id", projectId).single(),
      supabase.from("requirements").select("*").eq("project_id", projectId).order("req_id"),
      supabase.from("actors").select("*").eq("project_id", projectId).order("name"),
      supabase.from("entities").select("*").eq("project_id", projectId).order("name"),
      supabase.from("relationships").select("*").eq("project_id", projectId),
      supabase.from("risks").select("*").eq("project_id", projectId).order("severity", { ascending: false }),
      supabase.from("sprints").select("*").eq("project_id", projectId).order("sprint_number"),
      supabase.from("estimates").select("*").eq("project_id", projectId).maybeSingle(),
    ]);
    setProject(p as any);
    setReqs((r as any) || []);
    setActors((a as any) || []);
    setEntities((e as any) || []);
    setRels((rl as any) || []);
    setRisks((rk as any) || []);
    setSprints((sp as any) || []);
    setEstimate(es);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [projectId]);

  const generateInsights = async () => {
    setGenerating(true);
    try {
      await invokeAuthenticatedApi<{ success: true }>("/api/generate-insights", { projectId });
      toast.success("Insights generated");
      await load();
    } catch (e: any) {
      toast.error(e.message || "Failed to generate insights");
    } finally {
      setGenerating(false);
    }
  };

  const downloadCode = async () => {
    if (!project) return;
    const blob = await generateCodeSkeletonZip(project.name, entities as any, reqs as any);
    downloadBlob(blob, `${project.name.replace(/\W+/g, "_")}_skeleton.zip`);
  };

  const downloadReport = () => {
    if (!project) return;
    const blob = generateReportPDF({
      project,
      estimate,
      requirements: reqs,
      actors,
      entities: entities as any,
      risks,
      sprints,
    });
    downloadBlob(blob, `${project.name.replace(/\W+/g, "_")}_report.pdf`);
  };

  const deleteProject = async () => {
    if (!confirm("Delete this project and all its data?")) return;
    await supabase.from("projects").delete().eq("id", projectId);
    navigate({ to: "/dashboard" });
  };

  const updateProject = async (patch: { hourly_rate?: number; team_size?: number; name?: string; description?: string | null }) => {
    await supabase.from("projects").update(patch).eq("id", projectId);
    load();
  };

  const classDiagram = useMemo(() => buildClassDiagram(entities, rels), [entities, rels]);
  const erDiagram = useMemo(() => buildERDiagram(entities, rels), [entities, rels]);

  if (loading) return <div className="px-6 py-10 text-muted-foreground">Loading...</div>;
  if (!project) return <div className="px-6 py-10">Not found.</div>;

  const hasData = reqs.length > 0 || entities.length > 0 || actors.length > 0;

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
            <Link to="/dashboard"><ArrowLeft className="h-4 w-4 mr-2" />All projects</Link>
          </Button>
          <h1 className="font-display text-3xl font-bold">{project.name}</h1>
          {project.description && <p className="text-muted-foreground mt-1">{project.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={deleteProject}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      </div>

      <UploadStep
        projectId={projectId}
        currentFilename={project.srs_filename}
        status={project.status}
        onProcessed={load}
      />

      {hasData && (
        <Tabs defaultValue="requirements" className="mt-8">
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6 h-auto">
            <TabsTrigger value="requirements">Requirements</TabsTrigger>
            <TabsTrigger value="actors">Actors & Entities</TabsTrigger>
            <TabsTrigger value="diagrams">Diagrams</TabsTrigger>
            <TabsTrigger value="estimate"><FileBarChart className="h-4 w-4 mr-1" />Estimate</TabsTrigger>
            <TabsTrigger value="risks"><ShieldAlert className="h-4 w-4 mr-1" />Risks & Sprints</TabsTrigger>
            <TabsTrigger value="export"><Download className="h-4 w-4 mr-1" />Export</TabsTrigger>
          </TabsList>

          <TabsContent value="requirements" className="mt-6">
            <RequirementsTable projectId={projectId} rows={reqs} onChange={load} />
          </TabsContent>

          <TabsContent value="actors" className="mt-6">
            <div className="grid lg:grid-cols-2 gap-8">
              <div>
                <h3 className="font-display font-semibold mb-3">Actors ({actors.length})</h3>
                <ActorsList projectId={projectId} rows={actors} onChange={load} />
              </div>
              <div>
                <h3 className="font-display font-semibold mb-3">Entities ({entities.length})</h3>
                <EntitiesList projectId={projectId} rows={entities} onChange={load} />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="diagrams" className="mt-6 space-y-6">
            <div>
              <h3 className="font-display font-semibold mb-3">Class Diagram</h3>
              {entities.length > 0 ? (
                <MermaidDiagram chart={classDiagram} id={`class-${projectId}`} />
              ) : (
                <p className="text-muted-foreground">Add entities to generate a class diagram.</p>
              )}
            </div>
            <div>
              <h3 className="font-display font-semibold mb-3">Entity Relationship Diagram</h3>
              {entities.length > 0 ? (
                <MermaidDiagram chart={erDiagram} id={`er-${projectId}`} />
              ) : (
                <p className="text-muted-foreground">Add entities to generate an ER diagram.</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="estimate" className="mt-6 space-y-6">
            <div className="flex justify-end gap-2">
              <Button onClick={generateInsights} disabled={generating} className="gradient-primary shadow-glow">
                {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</> : <><RefreshCw className="h-4 w-4 mr-2" />Generate / refresh insights</>}
              </Button>
            </div>

            <div className="gradient-card border border-border/50 rounded-xl p-6">
              <h3 className="font-display font-semibold mb-4">Project parameters</h3>
              <div className="grid sm:grid-cols-2 gap-4 max-w-md">
                <div className="space-y-2">
                  <Label>Hourly rate ($)</Label>
                  <Input
                    type="number"
                    defaultValue={project.hourly_rate}
                    onBlur={(e) => updateProject({ hourly_rate: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Target team size</Label>
                  <Input
                    type="number"
                    defaultValue={project.team_size}
                    onBlur={(e) => updateProject({ team_size: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            {estimate ? <EstimateView estimate={estimate} /> : (
              <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
                Click "Generate insights" to compute estimates and risks.
              </div>
            )}
          </TabsContent>

          <TabsContent value="risks" className="mt-6 space-y-6">
            <div>
              <h3 className="font-display font-semibold mb-3 flex items-center gap-2"><ShieldAlert className="h-4 w-4" />Risks ({risks.length})</h3>
              {risks.length === 0 ? (
                <p className="text-muted-foreground text-sm">Generate insights to see risks.</p>
              ) : (
                <div className="space-y-2">
                  {risks.map((r) => <RiskCard key={r.id} risk={r} />)}
                </div>
              )}
            </div>
            <div>
              <h3 className="font-display font-semibold mb-3 flex items-center gap-2"><Calendar className="h-4 w-4" />Sprint plan ({sprints.length})</h3>
              {sprints.length === 0 ? (
                <p className="text-muted-foreground text-sm">Generate insights to see sprint plan.</p>
              ) : (
                <div className="space-y-2">
                  {sprints.map((s) => <SprintCard key={s.id} sprint={s} totalSprints={sprints.length} />)}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="export" className="mt-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <ExportCard
                icon={Code2}
                title="Code skeleton"
                desc={`Download a TypeScript project structure with ${entities.length} entity classes including method stubs and requirement references.`}
                action={<Button onClick={downloadCode} className="gradient-primary shadow-glow"><Download className="h-4 w-4 mr-2" />Download .zip</Button>}
              />
              <ExportCard
                icon={FileBarChart}
                title="Comprehensive PDF report"
                desc="Requirements, actors, entities, estimation, risks and sprint plan — all in one document."
                action={<Button onClick={downloadReport} className="gradient-primary shadow-glow"><Download className="h-4 w-4 mr-2" />Download .pdf</Button>}
              />
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function ExportCard({ icon: Icon, title, desc, action }: any) {
  return (
    <div className="gradient-card border border-border/50 rounded-xl p-6">
      <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="font-display font-semibold text-lg mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-6">{desc}</p>
      {action}
    </div>
  );
}

function EstimateView({ estimate }: { estimate: Estimate }) {
  const team = (estimate.team_recommendation as any[]) || [];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Requirements" value={estimate.total_requirements} />
        <Stat label="Actors" value={estimate.total_actors} />
        <Stat label="Entities" value={estimate.total_entities} />
        <Stat label="Complexity" value={estimate.complexity_score} />
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Stat label="Effort" value={`${estimate.effort_person_months} pm`} highlight />
        <Stat label="Cost range" value={`$${Number(estimate.cost_low).toLocaleString()} – $${Number(estimate.cost_high).toLocaleString()}`} highlight />
        <Stat label="Timeline" value={`${estimate.timeline_weeks} weeks`} highlight />
      </div>

      {team.length > 0 && (
        <div className="gradient-card border border-border/50 rounded-xl p-6">
          <h3 className="font-display font-semibold mb-4">Recommended team</h3>
          <div className="grid sm:grid-cols-2 gap-2">
            {team.map((t: any, i: number) => (
              <div key={i} className="flex justify-between items-center px-3 py-2 rounded-md bg-muted/30 border border-border">
                <span className="text-sm">{t.role}</span>
                <span className="font-mono text-sm text-primary">×{t.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: any; highlight?: boolean }) {
  return (
    <div className={`gradient-card border rounded-xl p-4 ${highlight ? "border-primary/40" : "border-border/50"}`}>
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className={`mt-2 font-display text-xl font-bold ${highlight ? "text-gradient" : ""}`}>{value}</div>
    </div>
  );
}

function RiskCard({ risk }: { risk: Risk }) {
  const sev: Record<string, string> = {
    low: "bg-success/15 text-success border-success/30",
    medium: "bg-warning/15 text-warning border-warning/30",
    high: "bg-destructive/15 text-destructive border-destructive/30",
    critical: "bg-destructive/30 text-destructive border-destructive/50",
  };
  return (
    <div className="gradient-card border border-border/50 rounded-lg p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2 py-0.5 rounded-md border ${sev[risk.severity] || ""}`}>{risk.severity}</span>
            <span className="text-xs text-muted-foreground uppercase">{risk.category}</span>
          </div>
          <h4 className="font-medium mt-1">{risk.title}</h4>
        </div>
      </div>
      {risk.description && <p className="text-sm text-muted-foreground mb-2">{risk.description}</p>}
      {risk.mitigation && (
        <div className="text-sm bg-muted/30 rounded-md px-3 py-2 mt-2">
          <span className="text-xs uppercase text-muted-foreground">Mitigation: </span>
          {risk.mitigation}
        </div>
      )}
    </div>
  );
}

function SprintCard({ sprint, totalSprints }: { sprint: Sprint; totalSprints: number }) {
  const widthPct = (sprint.duration_weeks / (totalSprints * 2)) * 100;
  const offsetPct = ((sprint.sprint_number - 1) * 2 / (totalSprints * 2)) * 100;
  return (
    <div className="gradient-card border border-border/50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-primary/15 text-primary border border-primary/30">S{sprint.sprint_number}</span>
          <h4 className="font-medium">{sprint.name}</h4>
        </div>
        <span className="text-xs text-muted-foreground">{sprint.duration_weeks}w</span>
      </div>
      {sprint.goals && <p className="text-sm text-muted-foreground mb-3">{sprint.goals}</p>}
      <div className="relative h-2 bg-muted/30 rounded-full overflow-hidden mb-3">
        <div
          className="absolute h-full gradient-primary rounded-full"
          style={{ left: `${offsetPct}%`, width: `${widthPct}%` }}
        />
      </div>
      {Array.isArray(sprint.modules) && sprint.modules.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {sprint.modules.map((m: string, i: number) => (
            <span key={i} className="text-xs px-2 py-0.5 rounded-md bg-muted/40 border border-border">{m}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function safeId(name: string) {
  return name.replace(/[^a-zA-Z0-9_]/g, "_");
}

function buildClassDiagram(entities: Entity[], rels: Relationship[]) {
  if (entities.length === 0) return "classDiagram\n  class Empty";
  const lines = ["classDiagram"];
  for (const e of entities) {
    const id = safeId(e.name);
    lines.push(`  class ${id} {`);
    for (const a of (e.attributes as string[] || []).slice(0, 8)) {
      lines.push(`    +${a.replace(/[\n|]/g, " ")}`);
    }
    for (const m of (e.methods as string[] || []).slice(0, 8)) {
      lines.push(`    +${m.replace(/[\n|]/g, " ")}()`);
    }
    lines.push(`  }`);
  }
  for (const r of rels) {
    const from = safeId(r.from_entity);
    const to = safeId(r.to_entity);
    if (!entities.find((e) => safeId(e.name) === from) || !entities.find((e) => safeId(e.name) === to)) continue;
    const arrow =
      r.type === "inheritance" ? "<|--" :
      r.type === "composition" ? "*--" :
      r.type === "aggregation" ? "o--" :
      r.type === "dependency" ? "<.." : "-->";
    lines.push(`  ${from} ${arrow} ${to}${r.label ? ` : ${r.label.replace(/[\n|:]/g, " ")}` : ""}`);
  }
  return lines.join("\n");
}

function buildERDiagram(entities: Entity[], rels: Relationship[]) {
  if (entities.length === 0) return "erDiagram\n  EMPTY {\n    string nothing\n  }";
  const lines = ["erDiagram"];
  for (const e of entities) {
    const id = safeId(e.name).toUpperCase();
    lines.push(`  ${id} {`);
    for (const a of (e.attributes as string[] || []).slice(0, 6)) {
      const cleaned = a.replace(/[^a-zA-Z0-9_ ]/g, "").trim().split(" ").slice(0, 2).join("_") || "field";
      lines.push(`    string ${cleaned}`);
    }
    lines.push(`  }`);
  }
  for (const r of rels) {
    const from = safeId(r.from_entity).toUpperCase();
    const to = safeId(r.to_entity).toUpperCase();
    if (!entities.find((e) => safeId(e.name).toUpperCase() === from) || !entities.find((e) => safeId(e.name).toUpperCase() === to)) continue;
    const label = (r.label || r.type).replace(/["\n\r]/g, " ").replace(/[^a-zA-Z0-9_ ]/g, " ").trim().slice(0, 30) || "rel";
    lines.push(`  ${from} ||--o{ ${to} : "${label}"`);
  }
  return lines.join("\n");
}
