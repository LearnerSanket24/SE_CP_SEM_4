type AiToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

type CallAiToolArgs = {
  systemPrompt: string;
  userPrompt: string;
  tool: AiToolDefinition;
  model?: string;
};

export async function callAiTool<T>({
  systemPrompt,
  userPrompt,
  tool,
  model,
}: CallAiToolArgs): Promise<T> {
  const xaiApiKey = process.env.XAI_API_KEY ?? process.env.GROK_API_KEY;

  if (!xaiApiKey) {
    throw new Error("Missing xAI API key. Set XAI_API_KEY (or GROK_API_KEY) in your .env.local file.");
  }

  const resolvedModel = model ?? process.env.XAI_MODEL ?? "grok-2-latest";
  const response = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${xaiApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: resolvedModel,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      tools: [
        {
          type: "function",
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
          },
        },
      ],
      tool_choice: { type: "function", function: { name: tool.name } },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`xAI API ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const toolCall = data?.choices?.[0]?.message?.tool_calls?.[0];

  if (!toolCall?.function?.arguments) {
    throw new Error("xAI response did not include structured arguments.");
  }

  return JSON.parse(toolCall.function.arguments) as T;
}
