<div align="center">

# 🍽️ FoodAI

### Discover Central Asian cuisine, one image at a time.

An AI-powered food recognition prototype that combines computer vision with multilingual descriptions of dishes and ingredients.

**English · Русский · Қазақша**

</div>

---

## ✨ What it does

Upload a food image and FoodAI uses a YOLO model to identify the most confident prediction. It then asks the Oylan service for a description in English, Russian and Kazakh, along with a list of ingredients. The interface also displays the underlying model predictions.

| | |
|:--|:--|
| 📸 **Image input** | Choose an image or drag it into the upload area |
| 🔍 **Food recognition** | Run inference with the supplied YOLO model |
| 🌍 **Three languages** | Explore descriptions in English, Russian and Kazakh |
| 🧾 **Ingredients** | View a generated ingredient list |
| 🧠 **Built for exploration** | Inspect the model's raw predictions |

> This is a research prototype. Predictions and generated descriptions can be inaccurate; ingredient lists should not be relied on for allergy or dietary decisions.

## ⚙️ How it works

```text
Food image → FastAPI → YOLO model → Oylan service → Multilingual result
```

The frontend is served by FastAPI, which also provides the image-upload API. Model inference runs on the server; the Oylan API supplies the descriptions and ingredients.

## 🚀 Run locally

You will need Python, an Oylan API key, and the `best.pt` model file from the original project archive. The model file is not currently in this repository; copy it into the project directory before starting the app. The project does not include a locked dependency environment, so compatible package versions may depend on your platform.

```bash
# Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install the application dependencies
pip install fastapi uvicorn python-multipart python-dotenv pillow requests torch ultralytics

# Configure your key in a local .env file
printf 'LLM_API_KEY=your_api_key_here\n' > .env

# Start the application from the project directory
uvicorn app:app --reload
```

Open **http://127.0.0.1:8000** in your browser. The API documentation is available at **http://127.0.0.1:8000/docs**.

The app loads `best.pt` from the current working directory. The Oylan service must be reachable and the API key valid for generated descriptions to work. Keep `.env` private and never commit your key.

## 🗂️ Project structure

```text
├── app.py                 # FastAPI app, inference and Oylan integration
├── best.pt                # Model weights (supply separately)
└── static/
    ├── index.html         # Application interface
    ├── style.css          # Styling
    ├── script.js          # Upload, results and language controls
    └── ...                # Logo and visual assets
```

## 🔌 API

`POST /api/upload-image/` accepts multipart form data with an image in `file` and an optional `lang` field (`en`, `ru`, or `kk`). It returns the recognized food name, multilingual descriptions, ingredients, and model predictions.

## 🙏 Acknowledgements

FoodAI is a Central Asian cuisine recognition project shared by the user as originating from ISSAI. It uses the [Ultralytics](https://github.com/ultralytics/ultralytics) ecosystem and the Oylan service. Please verify ownership, attribution, model licensing, and permission to redistribute project assets before reuse.
