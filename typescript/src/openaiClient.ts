import "dotenv/config";
import fs from "fs";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import { CampaignBrief, ContentPiece } from "./models";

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

// Convierte la idea en un brief estructurado y validado con Zod.
export async function generateStructuredBrief(idea: string) {
  const response = await client.responses.parse({
    model: "gpt-5.4",
    instructions: `
      Convierte la idea del usuario en un brief de campana.
      Responde siempre en espanol.
    `,
    input: idea,
    // text.format define el schema esperado (Structured Outputs).
    text: { format: zodTextFormat(CampaignBrief, "campaign_brief") },
  });

  // output_parsed entrega un objeto tipado listo para usar.
  return response.output_parsed;
}

// Genera una pieza de contenido adaptada a un canal, a partir del brief.
export async function generateContentPiece(
  brief: CampaignBrief,
  channel: string
) {
  const response = await client.responses.parse({
    model: "gpt-5.4",
    instructions: `
      Genera una pieza de contenido lista para publicar.
      Respeta el brief, el canal, el tono y la audiencia.
      Responde en espanol.
    `,
    input: `
      Brief:
      ${JSON.stringify(brief)}

      Canal:
      ${channel}
    `,
    text: { format: zodTextFormat(ContentPiece, "content_piece") },
  });

  return response.output_parsed;
}

// Analiza una imagen de referencia (input multimodal: texto + imagen).
export async function analyzeReferenceImage(
  imageBase64: string,
  contentType: string
) {
  const response = await client.responses.create({
    model: "gpt-5.4",
    instructions: `
      Analiza esta imagen como referencia visual para una campana.
      Describe estilo, elementos importantes, colores, tono visual y posibles usos.
      Responde en espanol.
    `,
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: "Analiza esta imagen para una campana de contenido.",
          },
          {
            type: "input_image",
            image_url: `data:${contentType};base64,${imageBase64}`,
            detail: "auto",
          },
        ],
      },
    ],
  });

  return response.output_text;
}

// Genera un asset visual nuevo usando el brief como fuente del prompt.
export async function generateCampaignImage(brief: CampaignBrief) {
  const prompt = `
    Crea una imagen promocional para esta campana.

    Titulo: ${brief.title}
    Objetivo: ${brief.objective}
    Audiencia: ${brief.audience.join(", ")}
    Tono: ${brief.tone}

    Estilo: moderno, claro, profesional y usable en redes sociales.
  `;

  const result = await client.images.generate({
    model: "gpt-image-1",
    prompt,
    size: "1024x1024",
  });

  return result.data?.[0]?.url;
}

// Genera contenido largo en streaming: va entregando fragmentos (deltas).
export async function* streamLongContent(prompt: string) {
  const stream = await client.responses.stream({
    model: "gpt-5.4",
    instructions: "Genera contenido largo y claro para una campana.",
    input: prompt,
  });

  for await (const event of stream) {
    if (event.type === "response.output_text.delta") {
      yield event.delta;
    }
  }
}

// Convierte una nota de voz en texto (speech-to-text).
export async function transcribeAudioFile(filePath: string) {
  const transcription = await client.audio.transcriptions.create({
    model: "gpt-4o-transcribe",
    file: fs.createReadStream(filePath),
  });

  return transcription.text;
}

// Convierte un texto (por ejemplo, un guion) en audio (text-to-speech).
export async function textToSpeech(text: string, outputPath = "output.mp3") {
  const speech = await client.audio.speech.create({
    model: "gpt-4o-mini-tts",
    voice: "alloy",
    input: text,
  });

  const buffer = Buffer.from(await speech.arrayBuffer());
  fs.writeFileSync(outputPath, buffer);

  return outputPath;
}

// Datos internos de la marca. Esta funcion se ejecuta en nuestro backend.
export function getBrandVoice() {
  return {
    tone: "cercano, claro y educativo",
    avoid: ["hype exagerado", "promesas irreales"],
    preferred_channels: ["LinkedIn", "Newsletter", "Reel"],
  };
}

// Definicion de la tool que el modelo puede pedir usar.
export const brandVoiceTool: OpenAI.Responses.Tool = {
  type: "function",
  name: "get_brand_voice",
  description: "Obtiene las reglas de voz y tono de la marca.",
  parameters: {
    type: "object",
    properties: {},
    additionalProperties: false,
  },
  strict: true,
};

// Responde usando una tool nativa (hospedada) de OpenAI: web search.
// Contraste con la function tool de la clase 14 (brandVoiceTool):
// - Alla definimos una *function tool* propia: el modelo la pide y seriamos
//   nosotros quienes la ejecutariamos en el backend (un loop manual).
// - Aqui la web search es una tool *hospedada*: la ejecuta OpenAI. No hay loop;
//   solo la declaramos y el modelo decide cuando buscar en la web.
export async function generateWithWebSearch(prompt: string) {
  const response = await client.responses.create({
    model: "gpt-5.4",
    instructions: "Responde en espanol y cita las fuentes que utilices.",
    input: prompt,
    // Esta version del SDK tipa la tool como "web_search_preview".
    // En SDKs recientes el nombre estable es "web_search" (como en Python).
    tools: [{ type: "web_search_preview" }],
  });

  // La respuesta final (con citas) llega directo en output_text.
  return response.output_text;
}
