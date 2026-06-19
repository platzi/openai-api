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

### Deploy en Railway (paso a paso)

1. **Crear el proyecto:** en el dashboard de Railway, `New Project` →
   `Deploy from GitHub repo` y selecciona este repositorio.
2. **Root Directory:** en `Settings` del servicio, define el Root Directory en
   `python`. El código vive en esa subcarpeta, así que sin esto Railway no
   encontrará el `Procfile` ni `requirements.txt`.
3. **Start Command:** en `Settings → Deploy → Custom Start Command`, usa:

   ```bash
   uvicorn app.server:app --host 0.0.0.0 --port $PORT
   ```

   (Railway suele tomarlo del `Procfile`, pero definirlo a mano evita que
   autodetecte `main.py`, que no levanta un servidor web.)
4. **Variables:** en la pestaña `Variables`, agrega `OPENAI_API_KEY` con tu
   clave. **No** definas `PORT`: Railway la inyecta automáticamente vía `$PORT`.
5. **Dominio público:** en `Settings → Networking → Generate Domain` para
   obtener una URL `*.up.railway.app`.
6. **Verificar:** en los Deploy Logs deberías ver
   `Uvicorn running on http://0.0.0.0:XXXX`.

> Nota: el filesystem de Railway es efímero. Endpoints que escriben archivos
> (`output.mp3`, `output.png`) funcionan para el request inmediato, pero no se
> persisten entre reinicios. Para producción real súbelos a un storage externo
> (S3, R2, etc.).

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
