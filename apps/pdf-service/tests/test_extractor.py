from pathlib import Path
from fastapi.testclient import TestClient
from app.main import app
from app.extractor import extract_ugc_handbook


def test_health_endpoint():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_extract_2024_2025_handbook_if_present():
    pdf_path = Path(__file__).resolve().parents[3] / "doc" / "student_handbook_english (1).pdf"
    if not pdf_path.exists():
        return
    res = extract_ugc_handbook(pdf_path)
    assert res.handbook_academic_year == "2024/2025"
    assert res.cutoff_academic_year == "2023/2024"
    assert len(res.uni_codes_discovered) >= 250
    assert len(res.cutoff_records) > 5000
