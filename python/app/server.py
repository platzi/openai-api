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
    return """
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

        <h2>Transcribir nota de voz</h2>
        <form method="post" action="/transcribe-audio" enctype="multipart/form-data">
          <input type="file" name="file" accept="audio/*" />
          <br />
          <button type="submit">Transcribir audio</button>
        </form>

        <h2>Escuchar un guion (texto a voz)</h2>
        <form method="post" action="/text-to-speech">
          <textarea name="text" rows="6" cols="60"></textarea>
          <br />
          <button type="submit">Generar audio</button>
        </form>

        <h2>Buscar en la web (tool nativa de OpenAI)</h2>
        <form method="post" action="/web-search">
          <textarea name="prompt" rows="6" cols="60"></textarea>
          <br />
          <button type="submit">Buscar en la web</button>
        </form>
      </body>
    </html>
    """


@app.post("/generate", response_class=HTMLResponse)
def generate(idea: str = Form(...)):
    # El backend llama a OpenAI: la API key sigue protegida del lado del servidor.
    result = generate_text(idea)

    return f"""
    <html>
      <body>
        <h1>Resultado</h1>
        <p>{result["text"]}</p>
        <a href="/">Volver</a>
      </body>
    </html>
    """


@app.post("/brief", response_class=HTMLResponse)
def brief(idea: str = Form(...)):
    result = generate_brief(idea)

    return f"""
    <html>
      <body>
        <h1>Brief generado</h1>
        <pre>{result}</pre>
        <a href="/">Volver</a>
      </body>
    </html>
    """


@app.post("/content", response_class=HTMLResponse)
def content(idea: str = Form(...), channel: str = Form(...)):
    # Idea -> brief estructurado -> pieza para el canal.
    brief = generate_structured_brief(idea)
    piece = generate_content_piece(brief, channel)

    return f"""
    <html>
      <body>
        <h1>{piece.title}</h1>
        <p><strong>Canal:</strong> {piece.channel}</p>
        <p>{piece.body}</p>
        <p><strong>CTA:</strong> {piece.call_to_action}</p>
        <a href="/">Volver</a>
      </body>
    </html>
    """


@app.post("/analyze-image")
async def analyze_image(file: UploadFile = File(...)):
    # Leemos el archivo y lo convertimos a base64.
    image_bytes = await file.read()
    image_base64 = base64.b64encode(image_bytes).decode("utf-8")

    # Lo enviamos como input multimodal y devolvemos el analisis en texto.
    analysis = analyze_reference_image(image_base64, file.content_type)

    return {"analysis": analysis}


@app.post("/generate-image")
def generate_image(idea: str = Form(...)):
    # Usamos el brief como fuente del prompt visual.
    brief = generate_structured_brief(idea)
    image_url = generate_campaign_image(brief)

    return {"image_url": image_url}


@app.post("/stream-content")
def stream_content(idea: str = Form(...)):
    # El backend reenvia los fragmentos al cliente a medida que llegan.
    return StreamingResponse(
        stream_long_content(idea),
        media_type="text/plain",
    )


@app.post("/transcribe-audio")
async def transcribe_audio(file: UploadFile = File(...)):
    audio_bytes = await file.read()

    # Guardamos el audio en un archivo temporal para enviarlo al modelo.
    temp_path = os.path.join(tempfile.gettempdir(), file.filename)
    with open(temp_path, "wb") as audio_file:
        audio_file.write(audio_bytes)

    # La transcripcion puede usarse luego como input de generate_structured_brief.
    text = transcribe_audio_file(temp_path)

    return {"text": text}


@app.post("/text-to-speech")
def create_audio(text: str = Form(...)):
    output_path = text_to_speech(text)
    return {"audio_file": output_path}


@app.post("/web-search", response_class=HTMLResponse)
def web_search(prompt: str = Form(...)):
    # Tool hospedada: OpenAI ejecuta la busqueda, sin loop manual en el backend.
    result = generate_with_web_search(prompt)

    return f"""
    <html>
      <body>
        <h1>Resultado con web search</h1>
        <pre>{result}</pre>
        <a href="/">Volver</a>
      </body>
    </html>
    """
