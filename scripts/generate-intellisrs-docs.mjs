import { jsPDF } from "jspdf";
import fs from "node:fs";
import path from "node:path";

const outputDir = path.resolve(process.cwd(), "..", "SampleDocs");
fs.mkdirSync(outputDir, { recursive: true });

const page = { margin: 40, lineHeight: 14 };

function newDoc() {
  return new jsPDF({ unit: "pt", format: "a4" });
}

function addTitle(doc, title) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(title, page.margin, page.margin);
  return page.margin + 24;
}

function addSection(doc, y, title, bodyText) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const maxWidth = pageW - page.margin * 2;

  if (y + 30 > pageH - page.margin) {
    doc.addPage();
    y = page.margin;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(title, page.margin, y);
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  const paragraphs = bodyText.split("\n");
  for (const p of paragraphs) {
    const lines = doc.splitTextToSize(p, maxWidth);
    for (const line of lines) {
      if (y + page.lineHeight > pageH - page.margin) {
        doc.addPage();
        y = page.margin;
      }
      doc.text(line, page.margin, y);
      y += page.lineHeight;
    }
    y += 6;
  }

  return y;
}

function writeDoc(filename, title, sections) {
  const doc = newDoc();
  let y = addTitle(doc, title);
  for (const section of sections) {
    y = addSection(doc, y, section.title, section.body);
  }

  const buffer = Buffer.from(doc.output("arraybuffer"));
  fs.writeFileSync(path.join(outputDir, filename), buffer);
}

writeDoc("1_Project_Overview_and_Scope.pdf", "IntelliSRS Project Overview", [
  {
    title: "Purpose",
    body:
      "IntelliSRS is a web app that turns an SRS document into structured project assets. It extracts requirements, actors, and entities, generates diagrams, estimates effort and cost, and produces risks and a sprint plan.",
  },
  {
    title: "Core User Flow",
    body:
      "- Sign in and create a project\n- Upload an SRS file (PDF, DOCX, TXT, MD)\n- AI extracts requirements and domain models\n- Generate insights (estimates, risks, sprints)\n- Export report PDF and a code skeleton ZIP",
  },
  {
    title: "Key Features",
    body:
      "- Requirement extraction with unique IDs (FR/NFR/CON/ASM)\n- Actor and entity management with editable attributes\n- Mermaid class and ER diagrams\n- Effort, cost, and timeline estimates\n- Risk analysis and sprint planning\n- Exportable report and code scaffold",
  },
  {
    title: "Architecture Summary",
    body:
      "Frontend: React + TanStack Router + Tailwind UI.\nBackend: TanStack Start server routes with Supabase for auth, storage, and database.\nAI: xAI (Grok) tool-based extraction and planning.",
  },
  {
    title: "Constraints",
    body:
      "- Uploaded files are limited to 10MB\n- Processing time depends on AI response latency\n- Results are only as good as SRS quality",
  },
]);

writeDoc("2_Backend_API_and_Data_Model.pdf", "Backend API and Data Model", [
  {
    title: "Data Storage (Supabase)",
    body:
      "The app uses Supabase for authentication, database tables, and file storage (bucket: srs-uploads).",
  },
  {
    title: "Core Tables",
    body:
      "- projects: name, description, status, srs_filename, hourly_rate, team_size\n- requirements: req_id, type, description, complexity, priority\n- actors: name, type, description\n- entities: name, description, attributes, methods\n- relationships: from_entity, to_entity, type, label\n- estimates: complexity_score, effort_person_months, cost_low, cost_high, timeline_weeks, team_recommendation\n- risks: category, severity, title, description, mitigation\n- sprints: sprint_number, name, goals, modules, duration_weeks",
  },
  {
    title: "Server Routes",
    body:
      "- POST /api/process-srs: downloads the SRS file, extracts text, runs AI extraction, and stores requirements, actors, entities, and relationships.\n- POST /api/generate-insights: calculates complexity, estimates cost/timeline, recommends team, and generates risks and sprints.",
  },
  {
    title: "Authentication",
    body:
      "All API routes require an authenticated user. Requests are validated with Zod and tied to the owner project_id.",
  },
]);

writeDoc("3_AI_Extraction_and_Insights_Pipeline.pdf", "AI Extraction and Insights Pipeline", [
  {
    title: "SRS Processing",
    body:
      "1) Upload document to Supabase Storage\n2) Download and extract text (PDF/DOCX/TXT/MD)\n3) Clean text and send to the AI tool\n4) Insert structured results into database tables",
  },
  {
    title: "Extraction Tool",
    body:
      "The AI tool returns structured JSON: requirements, actors, entities, and relationships. Requirement IDs are normalized to FR/NFR/CON/ASM prefixes based on type.",
  },
  {
    title: "Insights Generation",
    body:
      "Complexity score is computed from requirement complexity, number of entities, and actors. The estimate converts score to person-months, cost range, and timeline weeks. A planner tool returns risks and a sprint plan.",
  },
  {
    title: "Quality Considerations",
    body:
      "- Extracted data is de-duplicated and normalized\n- AI accuracy depends on the clarity of the SRS\n- Very long documents are truncated for analysis",
  },
]);

writeDoc("4_Risk_Analysis_and_Mitigation.pdf", "Risk Analysis and Mitigation", [
  {
    title: "Scope Risks",
    body:
      "- Ambiguous requirements lead to noisy extraction\n- Large SRS files may be incomplete after truncation\nMitigation: add manual review and edit flows in the UI.",
  },
  {
    title: "Technical Risks",
    body:
      "- AI API latency or outages\n- PDF text extraction quality varies by format\nMitigation: retries, fallbacks, and clearer upload guidance.",
  },
  {
    title: "Data and Security Risks",
    body:
      "- Sensitive content in SRS files\n- Storage access control and retention\nMitigation: strict RLS, encrypted storage, and configurable retention.",
  },
  {
    title: "Schedule and Resource Risks",
    body:
      "- Large projects produce long reports and slow rendering\n- Underestimated effort due to input quality\nMitigation: highlight confidence ranges and allow parameter tuning.",
  },
]);

writeDoc("5_Team_and_Sprint_Plan_Guide.pdf", "Team and Sprint Plan Guide", [
  {
    title: "Team Recommendation Logic",
    body:
      "The recommendation scales with effort person-months. Base roles include PM, Tech Lead, Backend, Frontend, QA. Larger estimates add DevOps and UX roles.",
  },
  {
    title: "Typical Team Layout",
    body:
      "- Project Manager: 1\n- Tech Lead: 1\n- Backend Developer: 1-2\n- Frontend Developer: 1-2\n- QA Engineer: 1\n- DevOps Engineer: optional for larger scope\n- UX Designer: optional for long timelines",
  },
  {
    title: "Sample Sprint Plan (2-week sprints)",
    body:
      "Sprint 1: Auth, project setup, dashboard, upload flow\nSprint 2: SRS processing, extraction pipeline, data model\nSprint 3: Insights generation, risks, sprint planning\nSprint 4: Diagrams, report export, code skeleton export",
  },
]);

writeDoc("6_Report_and_Export_Capabilities.pdf", "Report and Export Capabilities", [
  {
    title: "Generated Report PDF",
    body:
      "The report includes an executive summary, requirements table, actors, entities, team recommendation, risks, and sprint plan. It is generated with jsPDF and autoTable.",
  },
  {
    title: "Code Skeleton ZIP",
    body:
      "Exports a TypeScript project scaffold with entity classes, stub methods, and a README that links requirements to entities. This helps teams jump-start implementation.",
  },
  {
    title: "Suggested Enhancements",
    body:
      "- Add UML diagram images to the report\n- Include traceability matrix for requirements\n- Export JSON for integration with PM tools",
  },
]);

console.log("Docs generated in:", outputDir);
