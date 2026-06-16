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

// Forma heredada con Chat Completions.
// Aparece en muchos proyectos reales. El curso seguira usando Responses API,
// pero conviene reconocer este estilo:
// - usa mensajes con roles (system / user) en lugar de instructions + input.
// - la respuesta se lee desde choices[0].message.content.
export async function generateTextWithChatCompletions(prompt: string) {
  const completion = await client.chat.completions.create({
    model: "gpt-5.4",
    messages: [
      {
        role: "system",
        content: "Eres un asistente experto en estrategia de contenido.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  return completion.choices[0].message.content;
}

// Convierte una idea desordenada en un brief de campana (texto libre).
export async function generateBrief(idea: string) {
  const response = await client.responses.create({
    model: "gpt-5.4",
    instructions: `
      Convierte ideas desordenadas en briefs claros de contenido.
      Incluye objetivo, audiencia, tono, canales recomendados y proximos pasos.
      Responde en espanol.
    `,
    input: idea,
  });

  return response.output_text;
}
