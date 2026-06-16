from fastapi import FastAPI, Form
from fastapi.responses import HTMLResponse

from app.openai_client import generate_text, generate_brief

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
