import base64
import os
import tempfile

from fastapi import FastAPI, Form, UploadFile, File
from fastapi.responses import HTMLResponse, StreamingResponse

from app.openai_client import (
    generate_text,
    generate_brief,
    generate_structured_brief,
    generate_content_piece,
    analyze_reference_image,
    generate_campaign_image,
    stream_long_content,
    transcribe_audio_file,
    text_to_speech,
    generate_with_web_search,
)

app = FastAPI()


@app.get("/", response_class=HTMLResponse)
def home():
    # UI con tabs (colores de Platzi) para no tener que hacer scroll:
    # cada seccion es un tab y solo se muestra el panel activo.
    return """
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
          footer.site-footer {
            padding: 12px 28px;
            background: #121f3d;
            border-top: 1px solid #2b3a5c;
            text-align: center;
            color: #9aa7c7;
            font-size: 12px;
          }
          footer.site-footer span { color: #98ca3f; }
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

        <footer class="site-footer">Hecho por <span>@ErasmoHernandez</span> para el curso de OpenAI API de Platzi</footer>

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
    """


# Estilos compartidos (colores de Platzi) para las paginas de resultado.
RESULT_STYLES = """
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #0c1521;
    color: #ffffff;
    min-height: 100vh;
    padding: 32px;
  }
  .result {
    max-width: 720px;
    margin: 0 auto;
    background: #121f3d;
    border: 1px solid #2b3a5c;
    border-top: 3px solid #98ca3f;
    border-radius: 14px;
    padding: 28px;
  }
  .result h1 { font-size: 22px; color: #98ca3f; margin-bottom: 16px; }
  .result p { margin-bottom: 10px; line-height: 1.5; }
  .result strong { color: #c7d0e8; }
  .result pre {
    white-space: pre-wrap;
    word-wrap: break-word;
    background: #0c1521;
    border: 1px solid #2b3a5c;
    border-radius: 10px;
    padding: 16px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px;
    line-height: 1.5;
  }
  .result img { max-width: 100%; border-radius: 10px; margin: 8px 0; }
  .result a.back {
    display: inline-block;
    margin-top: 20px;
    color: #98ca3f;
    text-decoration: none;
    font-weight: 600;
  }
  .result a.back:hover { text-decoration: underline; }
  .site-footer {
    max-width: 720px;
    margin: 24px auto 0;
    text-align: center;
    color: #9aa7c7;
    font-size: 12px;
  }
  .site-footer span { color: #98ca3f; }
"""


def _result_head(title: str) -> str:
    return f"""<!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <style>{RESULT_STYLES}</style>
      </head>
      <body>
        <main class="result">
          <h1>{title}</h1>
    """


def _result_foot() -> str:
    return """
          <a class="back" href="/">Volver</a>
        </main>
        <footer class="site-footer">hecho por <span>@ErasmoHernandez</span> para el curso de OpenAI API de Platzi</footer>
      </body>
    </html>
    """


def render_page(title: str, body: str) -> str:
    """Envuelve el contenido en una pagina con el tema (colores de Platzi)."""
    return _result_head(title) + body + _result_foot()


@app.post("/generate", response_class=HTMLResponse)
def generate(idea: str = Form(...)):
    # El backend llama a OpenAI: la API key sigue protegida del lado del servidor.
    result = generate_text(idea)

    return render_page("Resultado", f'<p>{result["text"]}</p>')


@app.post("/brief", response_class=HTMLResponse)
def brief(idea: str = Form(...)):
    result = generate_brief(idea)

    return render_page("Brief generado", f"<pre>{result}</pre>")


@app.post("/content", response_class=HTMLResponse)
def content(idea: str = Form(...), channel: str = Form(...)):
    # Idea -> brief estructurado -> pieza para el canal.
    brief = generate_structured_brief(idea)
    piece = generate_content_piece(brief, channel)

    return render_page(
        piece.title,
        f'<p><strong>Canal:</strong> {piece.channel}</p>'
        f"<p>{piece.body}</p>"
        f'<p><strong>CTA:</strong> {piece.call_to_action}</p>',
    )


@app.post("/analyze-image", response_class=HTMLResponse)
async def analyze_image(file: UploadFile = File(...)):
    # Leemos el archivo y lo convertimos a base64.
    image_bytes = await file.read()
    image_base64 = base64.b64encode(image_bytes).decode("utf-8")

    # Lo enviamos como input multimodal y devolvemos el analisis en texto.
    analysis = analyze_reference_image(image_base64, file.content_type)

    return render_page("Analisis de la imagen", f"<pre>{analysis}</pre>")


@app.post("/generate-image", response_class=HTMLResponse)
def generate_image(idea: str = Form(...)):
    # Usamos el brief como fuente del prompt visual.
    brief = generate_structured_brief(idea)
    image_url = generate_campaign_image(brief)

    return render_page(
        "Imagen generada",
        f'<img src="{image_url}" alt="Imagen de campana" />'
        f'<p><a class="back" href="{image_url}" target="_blank">Abrir imagen</a></p>',
    )


@app.post("/stream-content")
def stream_content(idea: str = Form(...)):
    # El backend reenvia los fragmentos al cliente a medida que llegan,
    # dentro de una pagina con el tema (colores de Platzi).
    def themed_stream():
        yield _result_head("Contenido en streaming")
        yield "<pre>"
        for delta in stream_long_content(idea):
            yield delta
        yield "</pre>"
        yield _result_foot()

    return StreamingResponse(themed_stream(), media_type="text/html")


@app.post("/transcribe-audio", response_class=HTMLResponse)
async def transcribe_audio(file: UploadFile = File(...)):
    audio_bytes = await file.read()

    # Guardamos el audio en un archivo temporal para enviarlo al modelo.
    temp_path = os.path.join(tempfile.gettempdir(), file.filename)
    with open(temp_path, "wb") as audio_file:
        audio_file.write(audio_bytes)

    # La transcripcion puede usarse luego como input de generate_structured_brief.
    text = transcribe_audio_file(temp_path)

    return render_page("Transcripcion", f"<pre>{text}</pre>")


@app.post("/text-to-speech", response_class=HTMLResponse)
def create_audio(text: str = Form(...)):
    output_path = text_to_speech(text)
    return render_page(
        "Audio generado",
        f"<p>Audio generado en: <strong>{output_path}</strong></p>",
    )


@app.post("/web-search", response_class=HTMLResponse)
def web_search(prompt: str = Form(...)):
    # Tool hospedada: OpenAI ejecuta la busqueda, sin loop manual en el backend.
    result = generate_with_web_search(prompt)

    return render_page("Resultado con web search", f"<pre>{result}</pre>")
