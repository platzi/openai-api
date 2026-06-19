import os

from dotenv import load_dotenv
from openai import OpenAI

from app.models import CampaignBrief, ContentPiece

load_dotenv()

# Un unico cliente reutilizable para todo el proyecto.
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def generate_text(prompt: str) -> dict:
    """Genera texto a partir de un prompt usando la Responses API."""
    response = client.responses.create(
        model="gpt-5.4",
        # instructions define el comportamiento del modelo.
        instructions="Eres un asistente experto en estrategia de contenido.",
        # input contiene la peticion del usuario.
        input=prompt,
    )

    return {
        "text": response.output_text,
        "usage": response.usage,
        "response_id": response.id,
    }


def generate_text_with_chat_completions(prompt: str) -> str:
    """Forma heredada con Chat Completions.

    Aparece en muchos proyectos reales. El curso seguira usando Responses API,
    pero conviene reconocer este estilo:
    - usa mensajes con roles (system / user) en lugar de instructions + input.
    - la respuesta se lee desde choices[0].message.content.
    """
    completion = client.chat.completions.create(
        model="gpt-5.4",
        messages=[
            {
                "role": "system",
                "content": "Eres un asistente experto en estrategia de contenido.",
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
    )

    return completion.choices[0].message.content


def generate_brief(idea: str) -> str:
    """Convierte una idea desordenada en un brief de campana (texto libre)."""
    response = client.responses.create(
        model="gpt-5.4",
        instructions="""
        Convierte ideas desordenadas en briefs claros de contenido.
        Incluye objetivo, audiencia, tono, canales recomendados y proximos pasos.
        Responde en espanol.
        """,
        input=idea,
    )

    return response.output_text


def generate_structured_brief(idea: str) -> CampaignBrief:
    """Convierte la idea en un brief estructurado y validado con Pydantic."""
    response = client.responses.parse(
        model="gpt-5.4",
        instructions="""
        Convierte la idea del usuario en un brief de campana.
        Responde siempre en espanol.
        """,
        input=idea,
        # text_format define el schema esperado (Structured Outputs).
        text_format=CampaignBrief,
    )

    # output_parsed entrega un objeto CampaignBrief listo para usar.
    return response.output_parsed


def generate_content_piece(brief: CampaignBrief, channel: str) -> ContentPiece:
    """Genera una pieza de contenido adaptada a un canal, a partir del brief."""
    response = client.responses.parse(
        model="gpt-5.4",
        instructions="""
        Genera una pieza de contenido lista para publicar.
        Respeta el brief, el canal, el tono y la audiencia.
        Responde en espanol.
        """,
        input=f"""
        Brief:
        {brief.model_dump()}

        Canal:
        {channel}
        """,
        text_format=ContentPiece,
    )

    return response.output_parsed


def analyze_reference_image(image_base64: str, content_type: str) -> str:
    """Analiza una imagen de referencia (input multimodal: texto + imagen)."""
    response = client.responses.create(
        model="gpt-5.4",
        instructions="""
        Analiza esta imagen como referencia visual para una campana.
        Describe estilo, elementos importantes, colores, tono visual y posibles usos.
        Responde en espanol.
        """,
        input=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "input_text",
                        "text": "Analiza esta imagen para una campana de contenido.",
                    },
                    {
                        "type": "input_image",
                        "image_url": f"data:{content_type};base64,{image_base64}",
                    },
                ],
            }
        ],
    )

    return response.output_text


def generate_campaign_image(brief: CampaignBrief) -> str:
    """Genera un asset visual nuevo usando el brief como fuente del prompt."""
    prompt = f"""
    Crea una imagen promocional para esta campana.

    Titulo: {brief.title}
    Objetivo: {brief.objective}
    Audiencia: {", ".join(brief.audience)}
    Tono: {brief.tone}

    Estilo: moderno, claro, profesional y usable en redes sociales.
    """

    result = client.images.generate(
        model="gpt-image-1",
        prompt=prompt,
        size="1024x1024",
    )

    return result.data[0].url


def stream_long_content(prompt: str):
    """Genera contenido largo en streaming: va entregando fragmentos (deltas)."""
    with client.responses.stream(
        model="gpt-5.4",
        instructions="Genera contenido largo y claro para una campana.",
        input=prompt,
    ) as stream:
        for event in stream:
            if event.type == "response.output_text.delta":
                yield event.delta


def transcribe_audio_file(file_path: str) -> str:
    """Convierte una nota de voz en texto (speech-to-text)."""
    with open(file_path, "rb") as audio_file:
        transcription = client.audio.transcriptions.create(
            model="gpt-4o-transcribe",
            file=audio_file,
        )

    return transcription.text


def text_to_speech(text: str, output_path: str = "output.mp3") -> str:
    """Convierte un texto (por ejemplo, un guion) en audio (text-to-speech)."""
    speech = client.audio.speech.create(
        model="gpt-4o-mini-tts",
        voice="alloy",
        input=text,
    )

    speech.stream_to_file(output_path)

    return output_path


def get_brand_voice() -> dict:
    """Datos internos de la marca. Esta funcion se ejecuta en nuestro backend."""
    return {
        "tone": "cercano, claro y educativo",
        "avoid": ["hype exagerado", "promesas irreales"],
        "preferred_channels": ["LinkedIn", "Newsletter", "Reel"],
    }


# Definicion de la tool que el modelo puede pedir usar.
brand_voice_tool = {
    "type": "function",
    "name": "get_brand_voice",
    "description": "Obtiene las reglas de voz y tono de la marca.",
    "parameters": {
        "type": "object",
        "properties": {},
        "additionalProperties": False,
    },
}


def generate_with_web_search(prompt: str) -> str:
    """Responde usando una tool nativa (hospedada) de OpenAI: web_search.

    Contraste con la function tool de la clase 14 (brand_voice_tool):
    - Alla definimos una *function tool* propia: el modelo la pide y seriamos
      nosotros quienes la ejecutariamos en el backend (un loop manual).
    - Aqui web_search es una tool *hospedada*: la ejecuta OpenAI. No hay loop;
      solo la declaramos y el modelo decide cuando buscar en la web.
    """
    response = client.responses.create(
        model="gpt-5.4",
        instructions="Responde en espanol y cita las fuentes que utilices.",
        input=prompt,
        # web_search es una tool hospedada: no la ejecutamos nosotros.
        tools=[{"type": "web_search"}],
    )

    # La respuesta final (con citas) llega directo en output_text.
    return response.output_text
