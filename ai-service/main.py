"""
SafeYatra AI service: counts people in a video with YOLO and OpenCV.

The Node backend sends a video to POST /analyze and gets back the people count
over time, the peak count and an annotated picture of the busiest moment.
"""
import base64
import os
import tempfile

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

app = FastAPI(title="SafeYatra AI Service")

MODEL_NAME = os.getenv("YOLO_MODEL", "yolov8n.pt")  # downloaded automatically on first run
IMAGE_SIZE = int(os.getenv("YOLO_IMGSZ", "960"))    # larger sees smaller people but is slower
CONFIDENCE = float(os.getenv("YOLO_CONF", "0.35"))
MAX_SAMPLES = 300                                    # keeps long videos from taking forever
MAX_UPLOAD_MB = 300

_detector = None


class YoloDetector:
    name = "YOLOv8 + OpenCV"

    def __init__(self):
        from ultralytics import YOLO
        self.model = YOLO(MODEL_NAME)

    def detect(self, frame):
        result = self.model.predict(frame, classes=[0], conf=CONFIDENCE, imgsz=IMAGE_SIZE, verbose=False)[0]
        boxes = []
        for x1, y1, x2, y2 in result.boxes.xyxy.cpu().numpy():
            boxes.append((int(x1), int(y1), int(x2), int(y2)))
        return boxes


class HogDetector:
    """Fallback that only needs OpenCV. Less accurate, but works with no model download."""
    name = "OpenCV HOG (fallback, less accurate)"

    def __init__(self):
        self.hog = cv2.HOGDescriptor()
        self.hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())

    def detect(self, frame):
        scale = 640 / frame.shape[1] if frame.shape[1] > 640 else 1.0
        small = cv2.resize(frame, None, fx=scale, fy=scale) if scale != 1.0 else frame
        rects, _ = self.hog.detectMultiScale(small, winStride=(8, 8), padding=(8, 8), scale=1.05)
        return [(int(x / scale), int(y / scale), int((x + w) / scale), int((y + h) / scale)) for x, y, w, h in rects]


def get_detector():
    global _detector
    if _detector is None:
        try:
            _detector = YoloDetector()
        except Exception as error:  # ultralytics missing, or the model could not be downloaded
            print(f"[ai-service] YOLO unavailable ({error}). Using the OpenCV HOG fallback.")
            _detector = HogDetector()
    return _detector


def draw_boxes(frame, boxes, count):
    shown = frame.copy()
    for x1, y1, x2, y2 in boxes:
        cv2.rectangle(shown, (x1, y1), (x2, y2), (80, 170, 60), 2)
    label = f"People: {count}"
    cv2.rectangle(shown, (0, 0), (190, 38), (56, 36, 20), -1)
    cv2.putText(shown, label, (10, 27), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
    if shown.shape[1] > 960:
        shown = cv2.resize(shown, None, fx=960 / shown.shape[1], fy=960 / shown.shape[1])
    return shown


@app.get("/health")
def health():
    return {"status": "ok", "engine": get_detector().name}


@app.post("/analyze")
def analyze(file: UploadFile = File(...), threshold: int = Form(20)):
    suffix = os.path.splitext(file.filename or "")[1] or ".mp4"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        size = 0
        while chunk := file.file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_UPLOAD_MB * 1024 * 1024:
                os.unlink(tmp.name)
                raise HTTPException(status_code=413, detail="Video is too large.")
            tmp.write(chunk)
        path = tmp.name

    cap = cv2.VideoCapture(path)
    try:
        if not cap.isOpened():
            raise HTTPException(status_code=400, detail="Could not read this video. Try an MP4 file.")

        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        duration = total_frames / fps if total_frames > 0 else 0
        interval = max(1.0, duration / MAX_SAMPLES) if duration else 1.0  # seconds between analysed frames
        step = max(1, int(round(fps * interval)))

        detector = get_detector()
        timeline, peak, peak_at, peak_image = [], -1, 0.0, None
        index = 0
        while cap.grab():
            if index % step == 0:
                ok, frame = cap.retrieve()
                if ok:
                    boxes = detector.detect(frame)
                    count = len(boxes)
                    at = round(index / fps, 2)
                    timeline.append({"t": at, "count": count})
                    if count > peak:
                        peak, peak_at = count, at
                        peak_image = draw_boxes(frame, boxes, count)
            index += 1

        if not timeline:
            raise HTTPException(status_code=400, detail="No frames could be read from this video.")

        snapshot = None
        if peak_image is not None:
            ok, buffer = cv2.imencode(".jpg", peak_image, [cv2.IMWRITE_JPEG_QUALITY, 85])
            if ok:
                snapshot = base64.b64encode(buffer.tobytes()).decode("ascii")

        counts = [p["count"] for p in timeline]
        return {
            "engine": detector.name,
            "fps": round(fps, 2),
            "durationSec": round(duration or index / fps, 2),
            "framesAnalyzed": len(timeline),
            "sampleIntervalSec": round(step / fps, 2),
            "peakCount": int(peak),
            "peakAtSec": peak_at,
            "averageCount": round(float(np.mean(counts)), 1),
            "currentCount": counts[-1],
            "threshold": threshold,
            "framesOverThreshold": int(sum(c > threshold for c in counts)),
            "timeline": timeline,
            "snapshot": snapshot,
        }
    finally:
        cap.release()
        os.unlink(path)
