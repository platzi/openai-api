import "dotenv/config";
import OpenAI from "openai";

// Un unico cliente reutilizable para todo el proyecto.
export const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Genera texto a partir de un prompt usando la Responses API.
export async function generateText(prompt: string) {
  const response = await client.responses.create({
    model: "gpt-5.4",
    // instructions define el comportamiento del modelo.
    instructions: "Eres un asistente experto en estrategia de contenido.",
    // input contiene la peticion del usuario.
    input: prompt,
  });

  return {
    text: response.output_text,
    usage: response.usage,
    responseId: response.id,
  };
}
