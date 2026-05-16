import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { invokeAuthenticatedApi } from "@/lib/authenticated-api";
import { toast } from "sonner";
import { Upload, Loader2, FileCheck2 } from "lucide-react";

type Props = {
  projectId: string;
  currentFilename: string | null;
  status: string;
  onProcessed: () => void;
};

export function UploadStep({ projectId, currentFilename, status, onProcessed }: Props) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handle = async (file: File) => {
    if (!user) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large (max 10MB)");
      return;
    }
    setBusy(true);
    try {
      setPhase("Uploading...");
      const path = `${user.id}/${projectId}/${file.name}`;
      const { error: upErr } = await supabase.storage.from("srs-uploads").upload(path, file, { upsert: true });
      if (upErr) throw upErr;

      await supabase.from("projects").update({ srs_filename: file.name, status: "processing" }).eq("id", projectId);

      setPhase("Extracting requirements with AI (this may take 30-60s)...");
      const data = await invokeAuthenticatedApi<{ counts: { requirements: number; actors: number; entities: number } }>(
        "/api/process-srs",
        { projectId }
      );

      toast.success(`Extracted ${data.counts.requirements} requirements, ${data.counts.actors} actors, ${data.counts.entities} entities`);
      onProcessed();
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Failed to process SRS");
      await supabase.from("projects").update({ status: "error" }).eq("id", projectId);
      onProcessed();
    } finally {
      setBusy(false);
      setPhase("");
    }
  };

  return (
    <div className="gradient-card border border-border/50 rounded-xl p-8">
      <h2 className="font-display text-xl font-semibold mb-2">1 · Upload SRS document</h2>
      <p className="text-sm text-muted-foreground mb-6">Supported: PDF, DOCX, TXT. Max 10MB.</p>

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.docx,.txt,.md"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handle(f);
          e.target.value = "";
        }}
      />

      {currentFilename && !busy && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border border-border mb-4">
          <FileCheck2 className="h-5 w-5 text-success" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{currentFilename}</div>
            <div className="text-xs text-muted-foreground">Status: {status}</div>
          </div>
        </div>
      )}

      <Button
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="gradient-primary shadow-glow"
      >
        {busy ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{phase || "Working..."}</> : <><Upload className="h-4 w-4 mr-2" />{currentFilename ? "Replace & re-process" : "Upload SRS"}</>}
      </Button>
    </div>
  );
}
