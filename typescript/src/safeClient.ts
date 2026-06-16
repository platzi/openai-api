import OpenAI from "openai";

// Ejecuta una llamada a OpenAI con reintentos y backoff exponencial.
// - 429 (rate limit) y timeouts conviene reintentarlos.
// - 400 / 401 normalmente NO se arreglan reintentando (revisar request o key).
export async function safeOpenAICall<T>(
  callback: () => Promise<T>,
  retries = 3
): Promise<T> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await callback();
    } catch (error) {
      const waitTime = 2 ** attempt;

      if (error instanceof OpenAI.RateLimitError) {
        console.log(`Rate limit. Reintentando en ${waitTime}s...`);
      } else if (error instanceof OpenAI.APIConnectionTimeoutError) {
        console.log(`Timeout. Reintentando en ${waitTime}s...`);
      } else if (error instanceof OpenAI.APIError) {
        console.log(`Error de API: ${error}. Reintentando en ${waitTime}s...`);
      } else {
        // Errores no relacionados con la API no se reintentan.
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, waitTime * 1000));
    }
  }

  throw new Error("No se pudo completar la llamada a OpenAI.");
}
