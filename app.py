# app.py
from fastapi import FastAPI, File, UploadFile, HTTPException, Form # Добавляем Form
from fastapi.responses import JSONResponse, HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
from dotenv import load_dotenv
from PIL import Image
import io
import requests
import json
import torch
from ultralytics import YOLO

load_dotenv()
LLM_API_KEY = os.getenv("LLM_API_KEY")
OYLAN_BASE_URL = "https://oylan.nu.edu.kz/api/v1"

if not LLM_API_KEY:
    raise ValueError("LLM_API_KEY environment variable is not set. Please create a .env file.")

MODEL_PATH = os.getenv("./best.pt", "best.pt")

class OylanClient:
    def __init__(self, api_key):
        self.api_key = api_key
        self.base_url = OYLAN_BASE_URL
        self.headers = {
            "accept": "application/json",
            "Authorization": f"Api-Key {api_key}",
        }
        self.assistant_id = None

    def get_or_create_assistant(self):
        """Get existing assistant or create a new one"""
        # First, try to get existing assistants
        response = requests.get(f"{self.base_url}/assistant/", headers=self.headers)

        if response.status_code == 200:
            assistants = response.json()
            # Check if we have a suitable assistant based on description
            for assistant in assistants:
                description = assistant.get("description") or ""
                if "multilingual food descriptions" in description.lower():
                    self.assistant_id = assistant["id"]
                    print(f"Using existing assistant with ID: {self.assistant_id}")
                    return self.assistant_id
                
        assistant_data = {
            "name": "Food Description Assistant",
            "description": "AI assistant for multilingual food descriptions and ingredient lists, suitable for dietary recommendation systems.", # Уточненное описание
            "temperature": 0.6,
            "max_tokens": 512,
            "model": "Oylan",
            "system_instructions": (
                "You are a helpful assistant whose sole job is to provide for a given food item:\n"
                "1) A brief description in English, Russian, and Kazakh.\n"
                "2) A JSON array of its main ingredients.\n"
                "Respond strictly in JSON format like:\n"
                "{\n"
                '  "English": "...",\n'
                '  "Русский": "...",\n'
                '  "Қазақша": "...",\n'
                '  "ingredients": ["item1", "item2", ...]\n'
                "}"
            ),
        }
        create_headers = {
            "accept": "application/json",
            "Content-Type": "application/json",
            "Authorization": f"Api-Key {self.api_key}",
        }

        response = requests.post(
            f"{self.base_url}/assistant/", headers=create_headers, json=assistant_data
        )

        if response.status_code == 201:
            assistant = response.json()
            self.assistant_id = assistant["id"]
            print(f"Created new assistant with ID: {self.assistant_id}")
            return self.assistant_id
        else:
            print(f"Failed to create assistant: {response.status_code} - {response.text}")
            raise Exception(
                f"Failed to create assistant: {response.status_code} - {response.text}"
            )

    def create_interaction(self, content):
        """Create an interaction with the assistant"""
        if not self.assistant_id:
            try:
                self.get_or_create_assistant()
            except Exception as e:
                raise Exception(f"Assistant not initialized: {e}")

        interaction_data = {"content": content, "stream": False}
        headers_with_content_type = self.headers.copy()
        headers_with_content_type["Content-Type"] = "application/json" 

        response = requests.post(
            f"{self.base_url}/assistant/{self.assistant_id}/interactions/",
            headers=headers_with_content_type,
            json=interaction_data,
        )

        if response.status_code in [200, 201]:
            result = response.json()
            if "response" in result and "content" in result["response"]:
                return result["response"]["content"]
            else:
                raise Exception(f"Unexpected Oylan API response structure: {result}")
        else:
            print(f"Failed to create interaction: {response.status_code} - {response.text}")
            raise Exception(
                f"Failed to create interaction: {response.status_code} - {response.text}"
            )

def generate_multilingual_description(client: OylanClient, food_name: str, lang: str) -> dict:
    """
    Запрашивает у Oylan описание блюда на трёх языках и возвращает dict:
    {
      "English": "...",
      "Русский": "...",
      "Қазақша": "...",
      "ingredients": [ ... ]
    }
    """
    prompt = (
        f"For the food item “{food_name}”, please provide:\n"
        f"1) A brief description in English, Russian, and Kazakh.\n"
        f"2) A JSON array of its main ingredients.\n"
        f"Respond strictly in JSON format like:\n"
        "{\n"
        '  "English": "...",\n'
        '  "Русский": "...",\n'
        '  "Қазақша": "...",\n'
        '  "ingredients": ["item1", "item2", ...]\n'
        "}"
    )
    raw_llm_response = client.create_interaction(prompt)
    
    try:
        return json.loads(raw_llm_response)
    except json.JSONDecodeError:
        print(f"LLM response not pure JSON. Attempting to extract JSON from: {raw_llm_response}")
        start_brace = raw_llm_response.find("{")
        end_brace = raw_llm_response.rfind("}")

        if start_brace != -1 and end_brace != -1 and start_brace < end_brace:
            json_str = raw_llm_response[start_brace : end_brace + 1]
            try:
                return json.loads(json_str)
            except json.JSONDecodeError as e:
                print(f"Failed to parse extracted JSON: {json_str} Error: {e}")
                # Fallback to default structure if parsing fails
                return {
                    "English": "Description not available.",
                    "Русский": "Описание недоступно.",
                    "Қазақша": "Сипаттама жоқ.",
                    "ingredients": ["No ingredients provided."]
                }
        else:
            return {
                "English": "Description not available.",
                "Русский": "Описание недоступно.",
                "Қазақша": "Сипаттама жоқ.",
                "ingredients": ["No ingredients provided."]
            }

app = FastAPI(
    title="Food Recognition App",
    description="Unified backend, ML service, and frontend for food image recognition.",
    version="1.0.0",
)

ml_model = None
try:
    ml_model = YOLO(MODEL_PATH)
    print(f"ML Model '{MODEL_PATH}' loaded successfully.")
except Exception as e:
    print(f"Error loading ML model from '{MODEL_PATH}': {e}. ML predictions will not work.")

oylan_client = OylanClient(LLM_API_KEY)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api")
async def read_root():
    """Простой тестовый маршрут для проверки работы API."""
    return {"message": "Welcome to the Food Recognition App API!"}

@app.post("/api/upload-image/")
async def upload_image(file: UploadFile = File(...), lang: str = Form("en")):
    """
    Принимает изображение, распознает его с помощью ML-модели,
    затем запрашивает у LLM описание блюда на заданном языке и возвращает результат.
    """
    print(f"Received file: {file.filename}, content type: {file.content_type}, requested lang: {lang}")

    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400, detail="Invalid file type. Only image files are allowed."
        )

    if ml_model is None:
        raise HTTPException(status_code=500, detail="ML model not loaded. Cannot process image.")

    try:
        contents = await file.read()
        img = Image.open(io.BytesIO(contents))
        results = ml_model(img, iou=0.5, conf=0.25)

        predictions_list = []
        food_name = "Unknown Dish"
        max_confidence = 0.0

        for r in results:
            if hasattr(r, 'boxes') and r.boxes:
                names = r.names
                for box in r.boxes:
                    class_id = int(box.cls[0])
                    current_class_name = names[class_id]
                    confidence = float(box.conf[0])
                    bbox = box.xyxy[0].tolist()

                    predictions_list.append({
                        "name": current_class_name,
                        "confidence": confidence,
                        "box": [round(b) for b in bbox]
                    })
                    if confidence > max_confidence:
                        max_confidence = confidence
                        food_name = current_class_name
            elif hasattr(r, 'probs') and r.probs:
                top_prob_idx = r.probs.top1
                top_prob_score = r.probs.top1conf.item()
                names = r.names
                if top_prob_score > max_confidence:
                    max_confidence = top_prob_score
                    food_name = names[top_prob_idx]

                predictions_list.append({
                    "name": names[top_prob_idx],
                    "confidence": top_prob_score
                })

        if food_name == "Unknown Dish" and not predictions_list:
            raise HTTPException(status_code=404, detail="No food detected or classified with sufficient confidence.")

        print(f"ML identified: {food_name} with confidence {max_confidence:.2f}")

        try:
            description_data = generate_multilingual_description(
                oylan_client, food_name, lang
            )
        except Exception as e:
            print(f"LLM error: {e}")
            raise HTTPException(status_code=500, detail=f"LLM service error: {e}")

        return JSONResponse(
            status_code=200,
            content={
                "message": f"File '{file.filename}' processed.",
                "food_name": food_name,
                "description": {
                    "en": description_data.get("English", ""),
                    "ru": description_data.get("Русский", ""),
                    "kk": description_data.get("Қазақша", ""),
                },
                "ingredients": description_data.get("ingredients", []),
                "ml_predictions": {"food_items": predictions_list, "image_dimensions": {"width": img.width, "height": img.height}},
                "original_filename": file.filename,
            },
        )

    except HTTPException as he:
        raise he
    except Exception as e:
        print(f"Error processing file: {e}")
        raise HTTPException(status_code=500, detail="An internal server error occurred during image processing.")

app.mount("/", StaticFiles(directory="static", html=True), name="static")
