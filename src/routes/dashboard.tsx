import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Plus, FileText, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  component: () => (
    <AppShell>
      <Dashboard />
    </AppShell>
  ),
});

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  created_at: string;
  srs_filename: string | null;
};

function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    setProjects(data || []);
    setLoading(false);
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("projects")
      .insert({ name, description, user_id: user.id })
      .select()
      .single();
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setOpen(false);
    setName("");
    setDescription("");
    if (data) navigate({ to: "/projects/$projectId", params: { projectId: data.id } });
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Your projects</h1>
          <p className="text-muted-foreground mt-1">Create a project to upload an SRS and generate insights.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary shadow-glow">
              <Plus className="h-4 w-4 mr-2" /> New project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create project</DialogTitle></DialogHeader>
            <form onSubmit={create} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pname">Name</Label>
                <Input id="pname" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Hospital Management System" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pdesc">Description (optional)</Label>
                <Textarea id="pdesc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
              </div>
              <Button type="submit" disabled={busy} className="gradient-primary shadow-glow w-full">
                {busy ? "Creating..." : "Create project"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="text-muted-foreground text-sm">Loading...</div>
      ) : projects.length === 0 ? (
        <div className="gradient-card border border-border/50 rounded-xl p-16 text-center">
          <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 mx-auto flex items-center justify-center mb-4">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-display font-semibold text-lg">No projects yet</h3>
          <p className="text-muted-foreground text-sm mt-1 mb-6">Create your first project to get started.</p>
          <Button onClick={() => setOpen(true)} className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" /> New project
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <Link key={p.id} to="/projects/$projectId" params={{ projectId: p.id }}>
              <div className="gradient-card border border-border/50 rounded-xl p-6 hover:border-primary/40 transition-all group h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <h3 className="font-display font-semibold text-lg mb-1 line-clamp-1">{p.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4 min-h-[40px]">
                  {p.description || "No description"}
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{new Date(p.created_at).toLocaleDateString()}</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    processing: "bg-warning/20 text-warning border-warning/30",
    ready: "bg-success/20 text-success border-success/30",
    error: "bg-destructive/20 text-destructive border-destructive/30",
  };
  return (
    <span className={`text-xs px-2 py-1 rounded-md border border-border ${map[status] || ""}`}>
      {status}
    </span>
  );
}
