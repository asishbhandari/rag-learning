export class LlmHttpError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
    this.retryable = status === 429 || status >= 500; // rate-limited or provider down
  }
}

export function createOpenAICompatibleLlm({ baseUrl, apiKey, model, temperature = 0.1, timeoutMs = 60_000, name = "llm" }) {
  if (!baseUrl || !model) throw new Error(`${name}: baseUrl and model are required`);

  return async function generateText({ systemPrompt, userPrompt }) {
    if (!systemPrompt || typeof systemPrompt !== "string") throw new Error("System prompt is required");
    if (!userPrompt || typeof userPrompt !== "string") throw new Error("User prompt is required");

    let response;
    try {
      response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({
          model,
          temperature,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw new LlmHttpError(`${name} request failed: ${error.message}`, 503);
    }

    if (!response.ok) {
      const body = await response.text();
      throw new LlmHttpError(`${name} API error (${response.status}): ${body.slice(0, 500)}`, response.status);
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content;
    if (!answer) throw new LlmHttpError(`${name} returned an empty response`, 502);
    return answer;
  };
}