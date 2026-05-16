import JSZip from "jszip";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { callAiTool } from "@/lib/server/ai";

type ExtractionResult = {
  requirements: Array<{
    description: string;
    type: "functional" | "non_functional" | "constraint" | "assumption";
    complexity: "low" | "medium" | "high";
    priority: "low" | "medium" | "high";
  }>;
  actors: Array<{
    name: string;
    description: string;
    type: "user" | "system" | "external";
  }>;
  entities: Array<{
    name: string;
    description: string;
    attributes: string[];
    methods: string[];
  }>;
  relationships: Array<{
    from_entity: string;
    to_entity: string;
    type: "association" | "aggregation" | "composition" | "inheritance" | "dependency";
    label: string;
  }>;
};

const extractionTool = {
  name: "extract_srs",
  description: "Extract structured info from an SRS document",
  parameters: {
    type: "object",
    properties: {
      requirements: {
        type: "array",
        items: {
          type: "object",
          properties: {
            description: { type: "string" },
            type: { type: "string", enum: ["functional", "non_functional", "constraint", "assumption"] },
            complexity: { type: "string", enum: ["low", "medium", "high"] },
            priority: { type: "string", enum: ["low", "medium", "high"] },
          },
          required: ["description", "type", "complexity", "priority"],
        },
      },
      actors: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            type: { type: "string", enum: ["user", "system", "external"] },
          },
          required: ["name", "description", "type"],
        },
      },
      entities: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            attributes: { type: "array", items: { type: "string" } },
            methods: { type: "array", items: { type: "string" } },
          },
          required: ["name", "description", "attributes", "methods"],
        },
      },
      relationships: {
        type: "array",
        items: {
          type: "object",
          properties: {
            from_entity: { type: "string" },
            to_entity: { type: "string" },
            type: { type: "string", enum: ["association", "aggregation", "composition", "inheritance", "dependency"] },
            label: { type: "string" },
          },
          required: ["from_entity", "to_entity", "type", "label"],
        },
      },
    },
    required: ["requirements", "actors", "entities", "relationships"],
  },
} as const;

export async function processSrsProject({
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

  if (!project.srs_filename) {
    throw new Error("No uploaded SRS file found for this project");
  }

  await supabase.from("projects").update({ status: "processing" }).eq("id", projectId);

  const uploadPath = `${userId}/${projectId}/${project.srs_filename}`;
  const { data: file, error: downloadError } = await supabase.storage
    .from("srs-uploads")
    .download(uploadPath);

  if (downloadError || !file) {
    throw new Error("File not found");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const rawText = await extractText(bytes, project.srs_filename);
  const text = cleanText(rawText);

  if (text.length < 50) {
    throw new Error("Could not extract text from file");
  }

  const docForAi = text.slice(0, 30000);
  const result = await callAiTool<ExtractionResult>({
    systemPrompt: "You are an expert software analyst. Extract structured information from SRS documents. Be thorough and precise.",
    userPrompt: `Analyze this SRS document and extract:\n1. ALL functional requirements (sentences using \"shall\", \"must\", \"will\", \"should\")\n2. Non-functional requirements (performance, security, usability, etc.)\n3. Constraints and assumptions\n4. Actors (users, roles, external systems)\n5. Domain entities (data objects/classes) with attributes and methods\n6. Relationships between entities\n\nDOCUMENT:\n\"\"\"\n${docForAi}\n\"\"\"\n\nReturn high-quality, deduplicated, normalized data.`,
    tool: extractionTool,
  });

  await Promise.all([
    supabase.from("requirements").delete().eq("project_id", projectId),
    supabase.from("actors").delete().eq("project_id", projectId),
    supabase.from("entities").delete().eq("project_id", projectId),
    supabase.from("relationships").delete().eq("project_id", projectId),
  ]);

  const requirementRows = (result.requirements || []).map((requirement, index) => ({
    project_id: projectId,
    req_id: getRequirementPrefix(requirement.type) + "-" + String(index + 1).padStart(3, "0"),
    type: requirement.type,
    description: requirement.description,
    complexity: requirement.complexity,
    priority: requirement.priority,
  }));

  const actorRows = (result.actors || []).map((actor) => ({
    project_id: projectId,
    name: actor.name,
    description: actor.description,
    type: actor.type,
  }));

  const entityRows = (result.entities || []).map((entity) => ({
    project_id: projectId,
    name: entity.name,
    description: entity.description,
    attributes: entity.attributes || [],
    methods: entity.methods || [],
  }));

  const relationshipRows = (result.relationships || []).map((relationship) => ({
    project_id: projectId,
    from_entity: relationship.from_entity,
    to_entity: relationship.to_entity,
    type: relationship.type,
    label: relationship.label,
  }));

  if (requirementRows.length) {
    await supabase.from("requirements").insert(requirementRows);
  }

  if (actorRows.length) {
    await supabase.from("actors").insert(actorRows);
  }

  if (entityRows.length) {
    await supabase.from("entities").insert(entityRows);
  }

  if (relationshipRows.length) {
    await supabase.from("relationships").insert(relationshipRows);
  }

  await supabase
    .from("projects")
    .update({ status: "ready", srs_text: text.slice(0, 100000) })
    .eq("id", projectId);

  return {
    success: true,
    counts: {
      requirements: requirementRows.length,
      actors: actorRows.length,
      entities: entityRows.length,
      relationships: relationshipRows.length,
    },
  };
}

function getRequirementPrefix(type: ExtractionResult["requirements"][number]["type"]) {
  switch (type) {
    case "functional":
      return "FR";
    case "non_functional":
      return "NFR";
    case "constraint":
      return "CON";
    default:
      return "ASM";
  }
}

async function extractText(bytes: Uint8Array, filename: string): Promise<string> {
  const lower = filename.toLowerCase();

  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    return new TextDecoder().decode(bytes);
  }

  if (lower.endsWith(".pdf")) {
    const text = new TextDecoder("latin1").decode(bytes);
    const matches = [...text.matchAll(/\(([^()\\]{2,})\)\s*Tj/g)].map((match) => match[1]);

    if (matches.length > 30) {
      return matches.join(" ").replace(/\s+/g, " ");
    }

    return text.replace(/[^\x20-\x7E\n]+/g, " ").replace(/\s+/g, " ").slice(0, 200000);
  }

  if (lower.endsWith(".docx")) {
    const zip = await JSZip.loadAsync(bytes);
    const documentXml = await zip.file("word/document.xml")?.async("string");
    if (!documentXml) {
      return "";
    }

    const textRuns = [...documentXml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((match) => match[1]);
    return textRuns.join(" ").replace(/\s+/g, " ");
  }

  return new TextDecoder().decode(bytes);
}

function cleanText(text: string) {
  return text
    .replace(/Page \d+ of \d+/gi, "")
    .replace(/\f/g, "\n")
    .replace(/^\s*\d+\s*$/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}
