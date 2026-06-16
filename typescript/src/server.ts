import express from "express";

import {
  generateText,
  generateBrief,
  generateStructuredBrief,
  generateContentPiece,
} from "./openaiClient";

const app = express();
// Permite leer datos de formularios (application/x-www-form-urlencoded).
app.use(express.urlencoded({ extended: true }));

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

const port = Number(process.env.PORT ?? 8000);
app.listen(port, () => {
  console.log(`Servidor en http://localhost:${port}`);
});
