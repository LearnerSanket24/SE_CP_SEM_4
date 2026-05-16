import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { FileText, Cpu, GitBranch, FileBarChart, ShieldAlert, Calendar, ArrowRight, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

const features = [
  { icon: FileText, title: "Requirement Extraction", desc: "Auto-extract functional, non-functional, constraints and assumptions with unique IDs." },
  { icon: Cpu, title: "Actors & Entities", desc: "Identify domain objects, actors and their relationships from the SRS." },
  { icon: GitBranch, title: "UML & Code Skeleton", desc: "Generate class diagrams, ER diagrams, and a downloadable code structure." },
  { icon: FileBarChart, title: "Effort & Cost", desc: "Complexity-based estimation in person-months with confidence ranges." },
  { icon: ShieldAlert, title: "Risk Analysis", desc: "Identify scope, technical, resource and schedule risks with mitigations." },
  { icon: Calendar, title: "Sprint Planning", desc: "Module-wise sprint breakdown with timeline and team composition." },
];

function Landing() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="border-b border-border/50 backdrop-blur sticky top-0 z-40 bg-background/70">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg gradient-primary shadow-glow flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg">IntelliSRS</span>
          </Link>
          <div className="flex gap-3">
            {user ? (
              <Button asChild><Link to="/dashboard">Dashboard</Link></Button>
            ) : (
              <>
                <Button variant="ghost" asChild><Link to="/auth">Sign in</Link></Button>
                <Button asChild className="gradient-primary shadow-glow"><Link to="/auth">Get started</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative px-6 pt-24 pb-32">
        <div className="mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-4 py-1.5 text-xs text-muted-foreground mb-8">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> AI-powered SRS analysis
          </div>
          <h1 className="font-display text-5xl md:text-7xl font-bold leading-[1.05]">
            From <span className="text-gradient">SRS document</span><br />to project plan in minutes
          </h1>
          <p className="mt-8 text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload your Software Requirements Specification. IntelliSRS extracts requirements, generates UML diagrams, code skeletons, effort estimates, risks and sprint plans.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Button size="lg" className="gradient-primary shadow-glow text-base" asChild>
              <Link to={user ? "/dashboard" : "/auth"}>
                Start a project <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="px-6 pb-32">
        <div className="mx-auto max-w-7xl">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f) => (
              <div key={f.title} className="gradient-card border border-border/50 rounded-xl p-6 hover:border-primary/40 transition-colors">
                <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        IntelliSRS · Intelligent SRS Processing
      </footer>
    </div>
  );
}
