# AI Content Operations Studio (Python)

Aplicación construida con **Python, FastAPI y OpenAI API**. Es el stack principal del curso.

## Features

- Responses API (interfaz principal)
- Structured Outputs (Pydantic)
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
python/
├── app/
│   ├── openai_client.py   # cliente + funciones de generación
│   ├── models.py          # schemas Pydantic (Structured Outputs)
│   ├── costs.py           # estimación de costo por request
│   ├── optimization.py    # prompt caching + Batch API
│   ├── safe_client.py     # retries y rate limits
│   └── server.py          # app FastAPI (endpoints)
├── batch/
│   └── requests.example.jsonl
├── main.py                # demos rápidas en consola
├── Procfile               # comando de arranque para deploy
└── requirements.txt
```

## Setup local

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # y coloca tu OPENAI_API_KEY
```

## Ejecutar

App web (recomendado):

```bash
uvicorn app.server:app --reload
```

Demos en consola:

```bash
python -m main
```

## Deploy (Render, Railway o similar)

- Comando de arranque: `uvicorn app.server:app --host 0.0.0.0 --port $PORT`
  (ya definido en el `Procfile`).
- Variable de entorno requerida: `OPENAI_API_KEY`.
- `requirements.txt` lista las dependencias (puedes fijar versiones con
  `pip freeze > requirements.txt`).

## Guardrails de producción

- La API key vive solo en el servidor (variable de entorno), nunca en el repo ni en el navegador.
- Hay manejo básico de errores con reintentos (`app/safe_client.py`).
- Se registra `usage` y se estima el costo por request (`app/costs.py`).
- Conviene limitar el tamaño de texto, imagen y audio que aceptan los endpoints.

## Nota sobre modelos y precios

El curso usa nombres como `gpt-5.4`, `gpt-image-1`, `gpt-4o-transcribe`,
`gpt-4o-mini-tts`. Los nombres de modelo y los precios cambian: verifica la
documentación oficial de OpenAI y actualiza el modelo y los precios de
`app/costs.py` antes de pasar a producción.
