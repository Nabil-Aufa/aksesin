FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/opt/huggingface

WORKDIR /app

COPY requirements.txt requirements-model.txt ./
RUN pip install --no-cache-dir torch==2.15.0 --index-url https://download.pytorch.org/whl/cpu \
    && pip install --no-cache-dir -r requirements.txt -r requirements-model.txt

COPY app/detektor/fitur.py ./unduh_model/fitur.py
RUN python -c "\
import ast; \
nilai = {n.targets[0].id: n.value.value for n in ast.parse(open('unduh_model/fitur.py').read()).body \
         if isinstance(n, ast.Assign) and isinstance(n.value, ast.Constant)}; \
from transformers import AutoModel, OwlViTForObjectDetection, OwlViTProcessor; \
AutoModel.from_pretrained(nilai['MODEL_GLOBAL'], revision=nilai['REVISI_GLOBAL']); \
OwlViTProcessor.from_pretrained(nilai['MODEL_REGIONAL'], revision=nilai['REVISI_REGIONAL']); \
OwlViTForObjectDetection.from_pretrained(nilai['MODEL_REGIONAL'], revision=nilai['REVISI_REGIONAL'])" \
    && rm -rf unduh_model

ENV HF_HUB_OFFLINE=1

COPY app ./app

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
