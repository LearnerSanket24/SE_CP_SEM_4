import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Search } from "lucide-react";

export type Requirement = {
  id: string;
  req_id: string;
  type: "functional" | "non_functional" | "constraint" | "assumption";
  description: string;
  complexity: "low" | "medium" | "high";
  priority: string;
};

export function RequirementsTable({
  projectId,
  rows,
  onChange,
}: {
  projectId: string;
  rows: Requirement[];
  onChange: () => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");

  const filtered = rows.filter((r) => {
    if (filter !== "all" && r.type !== filter) return false;
    if (q && !r.description.toLowerCase().includes(q.toLowerCase()) && !r.req_id.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const update = async (id: string, patch: Partial<Requirement>) => {
    const { error } = await supabase.from("requirements").update(patch).eq("id", id);
    if (error) toast.error(error.message);
    else onChange();
  };
  const remove = async (id: string) => {
    await supabase.from("requirements").delete().eq("id", id);
    onChange();
  };
  const add = async () => {
    const nextNum = rows.length + 1;
    const { error } = await supabase.from("requirements").insert({
      project_id: projectId,
      req_id: `FR-${String(nextNum).padStart(3, "0")}`,
      type: "functional",
      description: "New requirement",
      complexity: "medium",
      priority: "medium",
    });
    if (error) toast.error(error.message);
    else onChange();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search requirements..." className="pl-9" />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="functional">Functional</SelectItem>
            <SelectItem value="non_functional">Non-functional</SelectItem>
            <SelectItem value="constraint">Constraint</SelectItem>
            <SelectItem value="assumption">Assumption</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={add} variant="outline"><Plus className="h-4 w-4 mr-2" />Add</Button>
      </div>

      <div className="border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className="px-3 py-2 font-medium w-24">ID</th>
                <th className="px-3 py-2 font-medium w-36">Type</th>
                <th className="px-3 py-2 font-medium">Description</th>
                <th className="px-3 py-2 font-medium w-32">Complexity</th>
                <th className="px-3 py-2 font-medium w-32">Priority</th>
                <th className="px-3 py-2 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-t border-border hover:bg-muted/20">
                  <td className="px-3 py-2 font-mono text-xs">{r.req_id}</td>
                  <td className="px-3 py-2">
                    <Select value={r.type} onValueChange={(v) => update(r.id, { type: v as any })}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="functional">Functional</SelectItem>
                        <SelectItem value="non_functional">Non-functional</SelectItem>
                        <SelectItem value="constraint">Constraint</SelectItem>
                        <SelectItem value="assumption">Assumption</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      defaultValue={r.description}
                      onBlur={(e) => e.target.value !== r.description && update(r.id, { description: e.target.value })}
                      className="h-8"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Select value={r.complexity} onValueChange={(v) => update(r.id, { complexity: v as any })}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-3 py-2">
                    <Select value={r.priority} onValueChange={(v) => update(r.id, { priority: v })}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-3 py-2">
                    <Button variant="ghost" size="icon" onClick={() => remove(r.id)} className="h-8 w-8">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">No requirements</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
