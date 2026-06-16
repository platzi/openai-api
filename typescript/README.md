# AI Content Operations Studio (TypeScript)

Versión en **TypeScript, Express y OpenAI API** del proyecto del curso.

> En las clases solo se muestra Python. Esta carpeta replica el mismo ejemplo
> en TypeScript como referencia para quienes prefieren ese lenguaje.

## Features

- Responses API (interfaz principal)
- Structured Outputs (Zod)
- Imagen como input (análisis de referencia)
- Generación de imagen
- Audio transcription (voz a texto)
- Text-to-speech (texto a voz)
- Streaming
- Function calling (definición de tools)
- Web search (tool nativa/hospedada)
- Prompt caching
- Batch API
- Manejo básico de errores, retries y rate limits

## Estructura

```
typescript/
├── src/
│   ├── openaiClient.ts   # cliente + funciones de generación
│   ├── models.ts         # schemas Zod (Structured Outputs)
│   ├── costs.ts          # estimación de costo por request
│   ├── optimization.ts   # prompt caching + Batch API
│   ├── safeClient.ts     # retries y rate limits
│   ├── server.ts         # app Express (endpoints)
│   └── main.ts           # demos rápidas en consola
├── batch/
│   └── requests.example.jsonl
├── package.json
└── tsconfig.json
```

## Setup local

```bash
npm install
cp .env.example .env      # y coloca tu OPENAI_API_KEY
```

## Ejecutar

App web (recomendado):

```bash
npm run dev
```

Demos en consola:

```bash
npm run cli
```

## Build y deploy (Render, Railway o similar)

```bash
npm install
npm run build     # compila TypeScript a dist/
npm run start     # node dist/server.js
```

- El servidor escucha en `process.env.PORT` (con fallback a 8000).
- Variable de entorno requerida: `OPENAI_API_KEY`.

## Guardrails de producción

- La API key vive solo en el servidor (variable de entorno), nunca en el repo ni en el navegador.
- Hay manejo básico de errores con reintentos (`src/safeClient.ts`).
- Hay un límite de tamaño para archivos subidos (25 MB en `multer`).
- Se registra `usage` y se estima el costo por request (`src/costs.ts`).

## Nota sobre modelos y precios

El curso usa nombres como `gpt-5.4`, `gpt-image-1`, `gpt-4o-transcribe`,
`gpt-4o-mini-tts`. Los nombres de modelo y los precios cambian: verifica la
documentación oficial de OpenAI y actualiza el modelo y los precios de
`src/costs.ts` antes de pasar a producción.
