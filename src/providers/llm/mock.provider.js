export async function generateText({ systemPrompt, userPrompt }) {
  if (!systemPrompt || !userPrompt) throw new Error("Prompts are required");
  return "Mock answer based on the provided context [Source 1].";
}