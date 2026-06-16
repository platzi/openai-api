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
} from "./openaiClient";

const app = express();
// Permite leer datos de formularios (application/x-www-form-urlencoded).
app.use(express.urlencoded({ extended: true }));
// Guarda los archivos subidos en memoria para leerlos como buffer.
const upload = multer({ storage: multer.memoryStorage() });

app.get("/", (_req, res) => {
  res.send(`
    <html>
      <body>
        <h1>AI Content Operations Studio</h1>
        <form method="post" action="/generate">
          <textarea name="idea" rows="6" cols="60"></textarea>
          <br />
          <button type="submit">Generar idea</button>
        </form>

        <h2>Convertir idea en brief</h2>
        <form method="post" action="/brief">
          <textarea name="idea" rows="6" cols="60"></textarea>
          <br />
          <button type="submit">Generar brief</button>
        </form>

        <h2>Generar contenido por canal</h2>
        <form method="post" action="/content">
          <textarea name="idea" rows="6" cols="60"></textarea>
          <br />
          <input name="channel" value="LinkedIn" />
          <br />
          <button type="submit">Generar contenido</button>
        </form>

        <h2>Analizar imagen de referencia</h2>
        <form method="post" action="/analyze-image" enctype="multipart/form-data">
          <input type="file" name="file" />
          <br />
          <button type="submit">Analizar imagen</button>
        </form>

        <h2>Generar imagen para campana</h2>
        <form method="post" action="/generate-image">
          <textarea name="idea" rows="6" cols="60"></textarea>
          <br />
          <button type="submit">Generar imagen</button>
        </form>

        <h2>Contenido largo en streaming</h2>
        <form method="post" action="/stream-content">
          <textarea name="idea" rows="6" cols="60"></textarea>
          <br />
          <button type="submit">Generar en streaming</button>
        </form>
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

const port = Number(process.env.PORT ?? 8000);
app.listen(port, () => {
  console.log(`Servidor en http://localhost:${port}`);
});
