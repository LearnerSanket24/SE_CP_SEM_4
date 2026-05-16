import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export type Actor = { id: string; name: string; description: string | null; type: string };
export type Entity = { id: string; name: string; description: string | null; attributes: any; methods: any };

export function ActorsList({ projectId, rows, onChange }: { projectId: string; rows: Actor[]; onChange: () => void }) {
  const update = async (id: string, patch: Partial<Actor>) => {
    await supabase.from("actors").update(patch).eq("id", id);
    onChange();
  };
  const remove = async (id: string) => {
    await supabase.from("actors").delete().eq("id", id);
    onChange();
  };
  const add = async () => {
    await supabase.from("actors").insert({ project_id: projectId, name: "New actor", type: "user" });
    onChange();
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={add} variant="outline"><Plus className="h-4 w-4 mr-2" />Add actor</Button>
      </div>
      {rows.length === 0 && <div className="text-muted-foreground text-sm py-8 text-center border border-border rounded-lg">No actors</div>}
      {rows.map((a) => (
        <div key={a.id} className="gradient-card border border-border/50 rounded-lg p-4">
          <div className="flex gap-3 items-start">
            <div className="flex-1 space-y-2">
              <div className="flex gap-2">
                <Input
                  defaultValue={a.name}
                  onBlur={(e) => e.target.value !== a.name && update(a.id, { name: e.target.value })}
                  className="font-medium"
                />
                <Input
                  defaultValue={a.type}
                  onBlur={(e) => update(a.id, { type: e.target.value })}
                  className="w-32"
                  placeholder="type"
                />
              </div>
              <Textarea
                defaultValue={a.description || ""}
                onBlur={(e) => update(a.id, { description: e.target.value })}
                rows={2}
                placeholder="Description"
              />
            </div>
            <Button variant="ghost" size="icon" onClick={() => remove(a.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EntitiesList({ projectId, rows, onChange }: { projectId: string; rows: Entity[]; onChange: () => void }) {
  const update = async (id: string, patch: any) => {
    await supabase.from("entities").update(patch).eq("id", id);
    onChange();
  };
  const remove = async (id: string) => {
    await supabase.from("entities").delete().eq("id", id);
    onChange();
  };
  const add = async () => {
    await supabase.from("entities").insert({ project_id: projectId, name: "NewEntity", attributes: [], methods: [] });
    onChange();
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={add} variant="outline"><Plus className="h-4 w-4 mr-2" />Add entity</Button>
      </div>
      {rows.length === 0 && <div className="text-muted-foreground text-sm py-8 text-center border border-border rounded-lg">No entities</div>}
      {rows.map((e) => (
        <EntityCard key={e.id} entity={e} onUpdate={(p) => update(e.id, p)} onRemove={() => remove(e.id)} />
      ))}
    </div>
  );
}

function EntityCard({ entity, onUpdate, onRemove }: { entity: Entity; onUpdate: (p: any) => void; onRemove: () => void }) {
  const [attrText, setAttrText] = useState((entity.attributes as string[] || []).join(", "));
  const [methText, setMethText] = useState((entity.methods as string[] || []).join(", "));
  return (
    <div className="gradient-card border border-border/50 rounded-lg p-4">
      <div className="flex gap-3 items-start">
        <div className="flex-1 space-y-2">
          <Input
            defaultValue={entity.name}
            onBlur={(e) => e.target.value !== entity.name && onUpdate({ name: e.target.value })}
            className="font-display font-semibold"
          />
          <Textarea
            defaultValue={entity.description || ""}
            onBlur={(e) => onUpdate({ description: e.target.value })}
            rows={2}
            placeholder="Description"
          />
          <div className="grid sm:grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground">Attributes (comma-separated)</label>
              <Input
                value={attrText}
                onChange={(e) => setAttrText(e.target.value)}
                onBlur={() => onUpdate({ attributes: attrText.split(",").map((s) => s.trim()).filter(Boolean) })}
                className="font-mono text-xs"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Methods (comma-separated)</label>
              <Input
                value={methText}
                onChange={(e) => setMethText(e.target.value)}
                onBlur={() => onUpdate({ methods: methText.split(",").map((s) => s.trim()).filter(Boolean) })}
                className="font-mono text-xs"
              />
            </div>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onRemove}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  );
}
