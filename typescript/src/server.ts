import fs from "fs";
import os from "os";
import path from "path";

import express from "express";
import multer from "multer";

import {
  generateText,
  generateBrief,
  generateStructuredBrief,
  generateContentPiece,
  analyzeReferenceImage,
  generateCampaignImage,
  streamLongContent,
  transcribeAudioFile,
  textToSpeech,
  generateWithWebSearch,
} from "./openaiClient";

const app = express();
// Permite leer datos de formularios (application/x-www-form-urlencoded).
app.use(express.urlencoded({ extended: true }));
// Guarda los archivos subidos en memoria para leerlos como buffer.
// Guardrail: limitamos el tamano de archivo aceptado (25 MB).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

app.get("/", (_req, res) => {
  // UI con tabs (colores de Platzi) para no tener que hacer scroll:
  // cada seccion es un tab y solo se muestra el panel activo.
  res.send(`
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>AI Content Operations Studio</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #0c1521;
            color: #ffffff;
            height: 100vh;
            display: flex;
            flex-direction: column;
            overflow: hidden;
          }
          header {
            padding: 16px 28px;
            background: #121f3d;
            border-bottom: 3px solid #98ca3f;
          }
          header h1 { font-size: 20px; color: #98ca3f; }
          header p { font-size: 13px; color: #9aa7c7; margin-top: 4px; }
          .tabs {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            padding: 16px 28px;
          }
          .tab {
            background: #121f3d;
            color: #c7d0e8;
            border: 1px solid #2b3a5c;
            border-radius: 999px;
            padding: 8px 16px;
            font-size: 13px;
            cursor: pointer;
            transition: all .15s ease;
          }
          .tab:hover { border-color: #98ca3f; color: #ffffff; }
          .tab.active {
            background: #98ca3f;
            color: #0c1521;
            border-color: #98ca3f;
            font-weight: 600;
          }
          main { flex: 1; padding: 8px 28px 28px; overflow: auto; }
          .panel { display: none; max-width: 560px; }
          .panel.active { display: block; }
          .panel h2 { font-size: 18px; margin-bottom: 14px; }
          form {
            background: #121f3d;
            border: 1px solid #2b3a5c;
            border-radius: 14px;
            padding: 22px;
          }
          label { display: block; font-size: 12px; color: #9aa7c7; margin: 0 0 6px; }
          textarea, input[type="text"] {
            width: 100%;
            background: #0c1521;
            color: #ffffff;
            border: 1px solid #2b3a5c;
            border-radius: 10px;
            padding: 12px;
            font-size: 14px;
            font-family: inherit;
            resize: vertical;
          }
          textarea { min-height: 130px; }
          input[type="file"] { color: #c7d0e8; font-size: 14px; }
          textarea:focus, input[type="text"]:focus { outline: none; border-color: #98ca3f; }
          button[type="submit"] {
            margin-top: 14px;
            background: #98ca3f;
            color: #0c1521;
            border: none;
            border-radius: 10px;
            padding: 11px 20px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: background .15s ease;
          }
          button[type="submit"]:hover { background: #aedd5d; }
        </style>
      </head>
      <body>
        <header>
          <h1>AI Content Operations Studio</h1>
          <p>Elige una herramienta. Cada seccion usa la OpenAI API.</p>
        </header>

        <nav class="tabs">
          <button class="tab active" data-target="tab-generate">Idea</button>
          <button class="tab" data-target="tab-brief">Brief</button>
          <button class="tab" data-target="tab-content">Contenido</button>
          <button class="tab" data-target="tab-analyze">Analizar imagen</button>
          <button class="tab" data-target="tab-image">Generar imagen</button>
          <button class="tab" data-target="tab-stream">Streaming</button>
          <button class="tab" data-target="tab-transcribe">Transcribir</button>
          <button class="tab" data-target="tab-tts">Texto a voz</button>
          <button class="tab" data-target="tab-websearch">Web search</button>
        </nav>

        <main>
          <section class="panel active" id="tab-generate">
            <h2>Generar idea</h2>
            <form method="post" action="/generate">
              <label>Tu idea</label>
              <textarea name="idea"></textarea>
              <button type="submit">Generar idea</button>
            </form>
          </section>

          <section class="panel" id="tab-brief">
            <h2>Convertir idea en brief</h2>
            <form method="post" action="/brief">
              <label>Tu idea</label>
              <textarea name="idea"></textarea>
              <button type="submit">Generar brief</button>
            </form>
          </section>

          <section class="panel" id="tab-content">
            <h2>Generar contenido por canal</h2>
            <form method="post" action="/content">
              <label>Tu idea</label>
              <textarea name="idea"></textarea>
              <label>Canal</label>
              <input type="text" name="channel" value="LinkedIn" />
              <button type="submit">Generar contenido</button>
            </form>
          </section>

          <section class="panel" id="tab-analyze">
            <h2>Analizar imagen de referencia</h2>
            <form method="post" action="/analyze-image" enctype="multipart/form-data">
              <label>Imagen de referencia</label>
              <input type="file" name="file" />
              <button type="submit">Analizar imagen</button>
            </form>
          </section>

          <section class="panel" id="tab-image">
            <h2>Generar imagen para campana</h2>
            <form method="post" action="/generate-image">
              <label>Tu idea</label>
              <textarea name="idea"></textarea>
              <button type="submit">Generar imagen</button>
            </form>
          </section>

          <section class="panel" id="tab-stream">
            <h2>Contenido largo en streaming</h2>
            <form method="post" action="/stream-content">
              <label>Tu idea</label>
              <textarea name="idea"></textarea>
              <button type="submit">Generar en streaming</button>
            </form>
          </section>

          <section class="panel" id="tab-transcribe">
            <h2>Transcribir nota de voz</h2>
            <form method="post" action="/transcribe-audio" enctype="multipart/form-data">
              <label>Archivo de audio</label>
              <input type="file" name="file" accept="audio/*" />
              <button type="submit">Transcribir audio</button>
            </form>
          </section>

          <section class="panel" id="tab-tts">
            <h2>Escuchar un guion (texto a voz)</h2>
            <form method="post" action="/text-to-speech">
              <label>Texto</label>
              <textarea name="text"></textarea>
              <button type="submit">Generar audio</button>
            </form>
          </section>

          <section class="panel" id="tab-websearch">
            <h2>Buscar en la web (tool nativa de OpenAI)</h2>
            <form method="post" action="/web-search">
              <label>Tu pregunta</label>
              <textarea name="prompt"></textarea>
              <button type="submit">Buscar en la web</button>
            </form>
          </section>
        </main>

        <script>
          const tabs = document.querySelectorAll(".tab");
          const panels = document.querySelectorAll(".panel");
          tabs.forEach(function (tab) {
            tab.addEventListener("click", function () {
              tabs.forEach(function (t) { t.classList.remove("active"); });
              panels.forEach(function (p) { p.classList.remove("active"); });
              tab.classList.add("active");
              document.getElementById(tab.dataset.target).classList.add("active");
            });
          });
        </script>
      </body>
    </html>
  `);
});

app.post("/generate", async (req, res) => {
  const idea = String(req.body.idea ?? "");

  // El backend llama a OpenAI: la API key sigue protegida del lado del servidor.
  const result = await generateText(idea);

  res.send(`
    <html>
      <body>
        <h1>Resultado</h1>
        <p>${result.text}</p>
        <a href="/">Volver</a>
      </body>
    </html>
  `);
});

app.post("/brief", async (req, res) => {
  const idea = String(req.body.idea ?? "");
  const result = await generateBrief(idea);

  res.send(`
    <html>
      <body>
        <h1>Brief generado</h1>
        <pre>${result}</pre>
        <a href="/">Volver</a>
      </body>
    </html>
  `);
});

app.post("/content", async (req, res) => {
  const idea = String(req.body.idea ?? "");
  const channel = String(req.body.channel ?? "LinkedIn");

  // Idea -> brief estructurado -> pieza para el canal.
  const brief = await generateStructuredBrief(idea);
  const piece = brief ? await generateContentPiece(brief, channel) : null;

  res.send(`
    <html>
      <body>
        <h1>${piece?.title ?? "Sin contenido"}</h1>
        <p><strong>Canal:</strong> ${piece?.channel ?? channel}</p>
        <p>${piece?.body ?? ""}</p>
        <p><strong>CTA:</strong> ${piece?.call_to_action ?? ""}</p>
        <a href="/">Volver</a>
      </body>
    </html>
  `);
});

app.post("/analyze-image", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "No se recibio ninguna imagen." });
    return;
  }

  // Leemos el archivo (buffer en memoria) y lo convertimos a base64.
  const imageBase64 = file.buffer.toString("base64");

  // Lo enviamos como input multimodal y devolvemos el analisis en texto.
  const analysis = await analyzeReferenceImage(imageBase64, file.mimetype);

  res.json({ analysis });
});

app.post("/generate-image", async (req, res) => {
  const idea = String(req.body.idea ?? "");

  // Usamos el brief como fuente del prompt visual.
  const brief = await generateStructuredBrief(idea);
  const imageUrl = brief ? await generateCampaignImage(brief) : null;

  res.json({ image_url: imageUrl });
});

app.post("/stream-content", async (req, res) => {
  const idea = String(req.body.idea ?? "");

  res.setHeader("Content-Type", "text/plain; charset=utf-8");

  // El backend reenvia los fragmentos al cliente a medida que llegan.
  for await (const delta of streamLongContent(idea)) {
    res.write(delta);
  }

  res.end();
});

app.post("/transcribe-audio", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "No se recibio ningun audio." });
    return;
  }

  // Guardamos el audio en un archivo temporal para enviarlo al modelo.
  const tempPath = path.join(os.tmpdir(), file.originalname);
  fs.writeFileSync(tempPath, file.buffer);

  // La transcripcion puede usarse luego como input de generateStructuredBrief.
  const text = await transcribeAudioFile(tempPath);

  res.json({ text });
});

app.post("/text-to-speech", async (req, res) => {
  const text = String(req.body.text ?? "");
  const outputPath = await textToSpeech(text);
  res.json({ audio_file: outputPath });
});

app.post("/web-search", async (req, res) => {
  const prompt = String(req.body.prompt ?? "");

  // Tool hospedada: OpenAI ejecuta la busqueda, sin loop manual en el backend.
  const result = await generateWithWebSearch(prompt);

  res.send(`
    <html>
      <body>
        <h1>Resultado con web search</h1>
        <pre>${result}</pre>
        <a href="/">Volver</a>
      </body>
    </html>
  `);
});

const port = Number(process.env.PORT ?? 8000);
app.listen(port, () => {
  console.log(`Servidor en http://localhost:${port}`);
});
