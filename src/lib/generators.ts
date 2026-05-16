import JSZip from "jszip";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type Entity = { name: string; description: string | null; attributes: any; methods: any };
type Requirement = { req_id: string; description: string; type: string; complexity: string; priority: string };

function safeName(n: string) {
  return n.replace(/[^a-zA-Z0-9_]/g, "_");
}

function tsClass(entity: Entity, reqs: Requirement[]) {
  const className = safeName(entity.name);
  const attrs = (entity.attributes as string[]) || [];
  const methods = (entity.methods as string[]) || [];
  const related = reqs
    .filter((r) => r.description.toLowerCase().includes(entity.name.toLowerCase()))
    .map((r) => r.req_id)
    .slice(0, 6);

  return `/**
 * ${className}
 * ${entity.description || "Domain entity"}
 ${related.length ? "* Related requirements: " + related.join(", ") : ""}
 */
export class ${className} {
${attrs.map((a) => `  ${safeName(a.split(":")[0]?.trim() || a)}: any;`).join("\n")}

  constructor(init?: Partial<${className}>) {
    Object.assign(this, init);
  }
${methods
  .map(
    (m) => `
  /** TODO: implement ${m} */
  ${safeName(m.replace(/\(.*\)/, ""))}(): void {
    throw new Error("Not implemented");
  }`
  )
  .join("\n")}
}
`;
}

export async function generateCodeSkeletonZip(
  projectName: string,
  entities: Entity[],
  reqs: Requirement[]
): Promise<Blob> {
  const zip = new JSZip();
  const root = zip.folder(safeName(projectName))!;
  const models = root.folder("src/models")!;
  for (const e of entities) {
    models.file(`${safeName(e.name)}.ts`, tsClass(e, reqs));
  }
  // Index file
  models.file(
    "index.ts",
    entities.map((e) => `export * from "./${safeName(e.name)}";`).join("\n") + "\n"
  );
  // README
  root.file(
    "README.md",
    `# ${projectName}

Auto-generated code skeleton from IntelliSRS.

## Structure

- \`src/models/\` — entity classes
- Each class includes attributes, method stubs, and references to requirement IDs

## Entities

${entities.map((e) => `- **${e.name}** — ${e.description || ""}`).join("\n")}

## Requirements (${reqs.length})

${reqs
  .slice(0, 50)
  .map((r) => `- \`${r.req_id}\` (${r.complexity}): ${r.description}`)
  .join("\n")}

## Next steps

1. Replace stub implementations
2. Add persistence layer
3. Wire up actors/use-cases
`
  );
  // package.json scaffold
  root.file(
    "package.json",
    JSON.stringify(
      {
        name: safeName(projectName).toLowerCase(),
        version: "0.1.0",
        description: `Generated skeleton for ${projectName}`,
        type: "module",
        scripts: { build: "tsc" },
        devDependencies: { typescript: "^5.0.0" },
      },
      null,
      2
    )
  );
  root.file(
    "tsconfig.json",
    JSON.stringify(
      { compilerOptions: { target: "ES2020", module: "ESNext", strict: true, outDir: "dist", moduleResolution: "node" }, include: ["src"] },
      null,
      2
    )
  );

  return zip.generateAsync({ type: "blob" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function generateReportPDF(args: {
  project: { name: string; description: string | null };
  estimate: any;
  requirements: Requirement[];
  actors: { name: string; description: string | null; type: string }[];
  entities: Entity[];
  risks: { category: string; title: string; severity: string; mitigation: string | null; description: string | null }[];
  sprints: { sprint_number: number; name: string; goals: string | null; modules: any; duration_weeks: number }[];
}): Blob {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();

  // Cover
  doc.setFillColor(20, 20, 50);
  doc.rect(0, 0, pageW, 60, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("IntelliSRS Report", 14, 25);
  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text(args.project.name, 14, 40);
  doc.setFontSize(10);
  doc.text(new Date().toLocaleDateString(), 14, 50);

  doc.setTextColor(20, 20, 20);
  let y = 75;

  if (args.project.description) {
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(args.project.description, pageW - 28), 14, y);
    y += 20;
  }

  // Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Executive Summary", 14, y);
  y += 6;
  const e = args.estimate || {};
  autoTable(doc, {
    startY: y,
    head: [["Metric", "Value"]],
    body: [
      ["Total requirements", String(e.total_requirements ?? args.requirements.length)],
      ["Total actors", String(e.total_actors ?? args.actors.length)],
      ["Total entities", String(e.total_entities ?? args.entities.length)],
      ["Complexity score", String(e.complexity_score ?? "—")],
      ["Effort (person-months)", String(e.effort_person_months ?? "—")],
      ["Cost range", e.cost_low ? `$${Number(e.cost_low).toLocaleString()} – $${Number(e.cost_high).toLocaleString()}` : "—"],
      ["Timeline", e.timeline_weeks ? `${e.timeline_weeks} weeks` : "—"],
    ],
    theme: "striped",
    headStyles: { fillColor: [79, 70, 229] },
  });
  y = (doc as any).lastAutoTable.finalY + 10;

  // Requirements
  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Requirements", 14, 20);
  autoTable(doc, {
    startY: 25,
    head: [["ID", "Type", "Complexity", "Description"]],
    body: args.requirements.map((r) => [r.req_id, r.type, r.complexity, r.description]),
    theme: "striped",
    headStyles: { fillColor: [79, 70, 229] },
    columnStyles: { 3: { cellWidth: 100 } },
    styles: { fontSize: 8 },
  });

  // Actors
  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Actors", 14, 20);
  autoTable(doc, {
    startY: 25,
    head: [["Name", "Type", "Description"]],
    body: args.actors.map((a) => [a.name, a.type, a.description || ""]),
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 9 },
  });

  // Entities
  y = (doc as any).lastAutoTable.finalY + 10;
  if (y > 250) { doc.addPage(); y = 20; }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Entities", 14, y);
  autoTable(doc, {
    startY: y + 5,
    head: [["Name", "Attributes", "Methods"]],
    body: args.entities.map((e) => [
      e.name,
      ((e.attributes as string[]) || []).join(", "),
      ((e.methods as string[]) || []).join(", "),
    ]),
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 8 },
  });

  // Team
  if (e.team_recommendation && Array.isArray(e.team_recommendation) && e.team_recommendation.length) {
    doc.addPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Recommended Team", 14, 20);
    autoTable(doc, {
      startY: 25,
      head: [["Role", "Headcount"]],
      body: e.team_recommendation.map((t: any) => [t.role, String(t.count)]),
      headStyles: { fillColor: [79, 70, 229] },
    });
  }

  // Risks
  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Risk Analysis", 14, 20);
  autoTable(doc, {
    startY: 25,
    head: [["Category", "Severity", "Title", "Mitigation"]],
    body: args.risks.map((r) => [r.category, r.severity, r.title, r.mitigation || ""]),
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 8 },
  });

  // Sprints
  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Sprint Plan", 14, 20);
  autoTable(doc, {
    startY: 25,
    head: [["#", "Name", "Weeks", "Goals", "Modules"]],
    body: args.sprints.map((s) => [
      String(s.sprint_number),
      s.name,
      String(s.duration_weeks),
      s.goals || "",
      Array.isArray(s.modules) ? s.modules.join(", ") : "",
    ]),
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 8 },
  });

  return doc.output("blob");
}
