from __future__ import annotations

import hashlib
import re
import shutil
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

import pymupdf

DISTRICTS = [
    "COLOMBO",
    "GAMPAHA",
    "KALUTARA",
    "MATALE",
    "KANDY",
    "NUWARA ELIYA",
    "GALLE",
    "MATARA",
    "HAMBANTOTA",
    "JAFFNA",
    "KILINOCHCHI",
    "MANNAR",
    "MULLAITIVU",
    "VAVUNIYA",
    "TRINCOMALEE",
    "BATTICALOA",
    "AMPARA",
    "PUTTALAM",
    "KURUNEGALA",
    "ANURADHAPURA",
    "POLONNARUWA",
    "BADULLA",
    "MONARAGALA",
    "KEGALLE",
    "RATNAPURA",
]

UNI_CODE_RE = re.compile(r"\b(\d{3}[A-Z])\b")
Z_SCORE_OR_NQC_RE = re.compile(r"(NQC|-?\d+\.\d{4})")
ACADEMIC_YEAR_RE = re.compile(r"ACADEMIC YEAR\s+(\d{4}/\d{4})", re.IGNORECASE)
CUTOFF_YEAR_RE = re.compile(r"UNIVERSITY ADMISSION\s*-\s*ACADEMIC YEAR\s+(\d{4}/\d{4})", re.IGNORECASE)
EXAM_YEAR_RE = re.compile(
    r"G\.C\.E\.\s*\(A(?:dvanced)?/?L(?:evel)?\)\s*(?:Examination)?\s*(\d{4})",
    re.IGNORECASE,
)


@dataclass
class ExtractionLogEntry:
    stage: str
    status: Literal["INFO", "SUCCESS", "WARNING", "ERROR"]
    message: str
    page_number: int | None = None
    details: dict[str, Any] | None = None


@dataclass
class ExtractedCutoffRecord:
    admission_year: str
    examination_year: int | None
    uni_code: str
    programme_name: str
    university_name: str
    district: str
    value_type: Literal["NUMERIC", "NQC"]
    cutoff_z_score: float | None
    raw_value: str
    is_all_island_merit: bool
    has_aptitude_test: bool
    source_page_number: int
    extraction_method: str
    confidence: float


@dataclass
class HandbookExtractionResult:
    file_name: str
    sha256_hash: str
    page_count: int
    handbook_academic_year: str | None
    cutoff_academic_year: str | None
    cutoff_examination_year: int | None
    image_only_pages: list[int] = field(default_factory=list)
    uni_codes_discovered: dict[str, dict[str, Any]] = field(default_factory=dict)
    cutoff_records: list[ExtractedCutoffRecord] = field(default_factory=list)
    logs: list[ExtractionLogEntry] = field(default_factory=list)


def compute_sha256(file_path: Path) -> str:
    h = hashlib.sha256()
    with file_path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def tesseract_available() -> bool:
    return shutil.which("tesseract") is not None


def _try_ocr_page(page: pymupdf.Page) -> str:
    if not tesseract_available():
        return ""
    try:
        import io
        import pytesseract
        from PIL import Image

        pix = page.get_pixmap(dpi=220)
        img = Image.open(io.BytesIO(pix.tobytes("png")))
        return pytesseract.image_to_string(img)
    except Exception:
        return ""


def _norm_key(text: str) -> str:
    t = text.upper()
    t = t.replace("*", "").replace("#", "").replace("&", "AND")
    t = re.sub(r"[^A-Z0-9]+", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def _parse_unicode_directory_page(text: str) -> dict[tuple[str, str], dict[str, str]]:
    """
    Parse pages titled 'Uni-Codes Assigned for each Course of Study of University'.
    Returns mapping of (norm_programme, norm_university) -> {uni_code, programme_name, university_name}.
    """
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    mapping: dict[tuple[str, str], dict[str, str]] = {}

    # Pattern in text:
    # \uf0b5 (or bullet)
    # COURSE NAME (1+ lines)
    # UNIVERSITY NAME (usually contains UNIVERSITY or CAMPUS or INSTITUTE or SCHOOL)
    # 001A
    idx = 0
    while idx < len(lines):
        m = UNI_CODE_RE.fullmatch(lines[idx])
        if m and idx >= 2:
            code = m.group(1)
            univ = lines[idx - 1]
            # Collect programme lines backwards until bullet or previous code or header
            prog_parts: list[str] = []
            j = idx - 2
            while j >= 0:
                ln = lines[j]
                if (
                    ln == "\uf0b5"
                    or ln.startswith("UNI - CODE")
                    or ln.startswith("COURSE OF STUDY")
                    or UNI_CODE_RE.fullmatch(ln)
                ):
                    break
                prog_parts.insert(0, ln)
                j -= 1
            prog = re.sub(r"\s+", " ", " ".join(prog_parts)).strip()
            if prog and univ:
                mapping[(_norm_key(prog), _norm_key(univ))] = {
                    "uni_code": code,
                    "programme_name": prog,
                    "university_name": univ,
                }
        idx += 1
    return mapping


def _parse_course_blocks_on_cutoff_page(text: str) -> list[tuple[str, str, bool, bool]]:
    """
    Extract ordered list of (programme_name, university_name, is_all_island, has_aptitude)
    from a Section 9 cut-off page.
    """
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    entries: list[tuple[str, str, bool, bool]] = []
    buf: list[str] = []

    for ln in lines:
        if ln == "COLOMBO" or ln.startswith("COLOMBO "):
            # Stop once district rows begin if they appear after headers
            if entries:
                break
        if any(
            skip in ln
            for skip in [
                "ACADEMIC YEAR",
                "UNIVERSITY GRANTS COMMISSION",
                "UNIVERSITY ADMISSION",
                'Minimum "Z" Scores',
                "Minimum “Z” Scores",
                "COURSE",
                "OF",
                "STUDY",
                "DISTRICT",
                "Based on the results",
                "NQC - No Qualified",
                "Note :",
            ]
        ) and not ln.startswith("("):
            continue
        if UNI_CODE_RE.fullmatch(ln) or len(UNI_CODE_RE.findall(ln)) > 3:
            continue
        if re.fullmatch(r"(NQC|-?\d+\.\d{4})(\s+(NQC|-?\d+\.\d{4}))*", ln):
            continue
        if ln in DISTRICTS:
            continue

        if ln.startswith("(") and ln.endswith(")"):
            univ = ln[1:-1].strip()
            prog_raw = " ".join(buf).strip()
            buf = []
            if prog_raw:
                is_all_island = "*" in prog_raw
                has_aptitude = "#" in prog_raw
                prog_clean = prog_raw.replace("*", "").replace("#", "").strip()
                prog_clean = re.sub(r"\s+", " ", prog_clean)
                entries.append((prog_clean, univ, is_all_island, has_aptitude))
        else:
            if not ln.isdigit() and not ln.startswith("- "):
                buf.append(ln)

    return entries


def _extract_district_rows(text: str, expected_cols: int) -> dict[str, list[str]]:
    """
    Extract all 25 district rows of length `expected_cols` from Section 9 page text.
    """
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    district_rows: dict[str, list[str]] = {}

    # Strategy 1: Inline district + values on the same line
    for ln in lines:
        for dist in DISTRICTS:
            if ln.startswith(dist + " "):
                vals = Z_SCORE_OR_NQC_RE.findall(ln[len(dist) :])
                if len(vals) == expected_cols:
                    district_rows[dist] = vals
                break

    if len(district_rows) == len(DISTRICTS):
        return district_rows

    # Strategy 2: Value rows appear as contiguous blocks of `expected_cols` tokens
    # (either 1 line per row or wrapped across lines)
    # Find where the numeric/NQC matrix starts (after headers or after district list)
    tokens: list[str] = []
    for ln in lines:
        if (
            "ACADEMIC YEAR" in ln
            or "UNIVERSITY ADMISSION" in ln
            or "Minimum" in ln
            or "NQC - No Qualified" in ln
            or ln.startswith("1. ")
            or ln.startswith("2. ")
            or ln.startswith("3. ")
            or ln.startswith("- ")
        ):
            continue
        # Only collect lines that are purely Z-score/NQC tokens
        found = Z_SCORE_OR_NQC_RE.findall(ln)
        if found and len(" ".join(found)) >= len(ln) * 0.6:
            tokens.extend(found)

    needed = len(DISTRICTS) * expected_cols
    if len(tokens) >= needed:
        # Take the first `needed` tokens (or exact match)
        for idx, dist in enumerate(DISTRICTS):
            start = idx * expected_cols
            district_rows[dist] = tokens[start : start + expected_cols]

    return district_rows


def _resolve_uni_code(
    prog: str,
    univ: str,
    idx: int,
    page_codes: list[str],
    directory: dict[tuple[str, str], dict[str, str]],
) -> str | None:
    if idx < len(page_codes) and len(page_codes) > 0:
        return page_codes[idx]

    np = _norm_key(prog)
    nu = _norm_key(univ)
    if (np, nu) in directory:
        return directory[(np, nu)]["uni_code"]

    # Fuzzy fallback: match exact programme and partial university
    for (dp, du), info in directory.items():
        if dp == np and (nu in du or du in nu):
            return info["uni_code"]
    # Partial programme match + university match
    for (dp, du), info in directory.items():
        if (np in dp or dp in np) and (nu in du or du in nu):
            return info["uni_code"]
    return None


def extract_ugc_handbook(file_path: Path, admission_year_hint: str | None = None) -> HandbookExtractionResult:
    if not file_path.exists():
        raise FileNotFoundError(f"PDF not found: {file_path}")

    sha = compute_sha256(file_path)
    doc = pymupdf.open(str(file_path))
    page_count = len(doc)

    result = HandbookExtractionResult(
        file_name=file_path.name,
        sha256_hash=sha,
        page_count=page_count,
        handbook_academic_year=admission_year_hint,
        cutoff_academic_year=None,
        cutoff_examination_year=None,
    )
    result.logs.append(
        ExtractionLogEntry(
            stage="METADATA",
            status="INFO",
            message=f"Opened {file_path.name} ({page_count} pages, sha256={sha[:12]}...)",
        )
    )

    has_ocr = tesseract_available()
    unicode_directory: dict[tuple[str, str], dict[str, str]] = {}
    pages_text: list[tuple[int, str, str]] = []

    # Pass 1: Extract text & build Uni-Code directory
    for page_idx in range(page_count):
        page_num = page_idx + 1
        page = doc[page_idx]
        text = page.get_text("text") or ""
        extraction_method = "PYMUPDF_TEXT"

        if len(text.strip()) < 30:
            result.image_only_pages.append(page_num)
            if has_ocr:
                ocr_text = _try_ocr_page(page)
                if ocr_text.strip():
                    text = ocr_text
                    extraction_method = "OCR_TESSERACT"

        pages_text.append((page_num, text, extraction_method))

        if not result.handbook_academic_year and page_num <= 15:
            m = ACADEMIC_YEAR_RE.search(text)
            if m:
                result.handbook_academic_year = m.group(1)
                result.logs.append(
                    ExtractionLogEntry(
                        stage="METADATA",
                        status="SUCCESS",
                        page_number=page_num,
                        message=f"Identified handbook Academic Year: {result.handbook_academic_year}",
                    )
                )

        if "Assigned for each Course of Study" in text or "UNI - CODE" in text:
            dir_entries = _parse_unicode_directory_page(text)
            unicode_directory.update(dir_entries)
            for info in dir_entries.values():
                result.uni_codes_discovered[info["uni_code"]] = {
                    "uni_code": info["uni_code"],
                    "programme_name": info["programme_name"],
                    "university_name": info["university_name"],
                    "is_all_island_merit": False,
                    "has_aptitude_test": False,
                }

    if unicode_directory:
        result.logs.append(
            ExtractionLogEntry(
                stage="UNICODE_DIRECTORY",
                status="SUCCESS",
                message=f"Parsed {len(unicode_directory)} official Uni-Codes from handbook directory.",
            )
        )

    # Pass 2: Extract Section 9 cut-off tables
    for page_num, text, extraction_method in pages_text:
        if "NQC - No Qualified Candidates" not in text and "Minimum" not in text:
            continue
        if "COLOMBO" not in text or "RATNAPURA" not in text:
            continue

        cm = CUTOFF_YEAR_RE.search(text)
        if cm and not result.cutoff_academic_year:
            result.cutoff_academic_year = cm.group(1)
        em = EXAM_YEAR_RE.search(text)
        if em and not result.cutoff_examination_year:
            result.cutoff_examination_year = int(em.group(1))

        course_blocks = _parse_course_blocks_on_cutoff_page(text)
        if not course_blocks:
            continue

        # Check if Uni-Codes appear directly on the page
        seen: set[str] = set()
        page_codes: list[str] = []
        for c in UNI_CODE_RE.findall(text):
            if c not in seen:
                seen.add(c)
                page_codes.append(c)

        district_rows = _extract_district_rows(text, len(course_blocks))
        if len(district_rows) != len(DISTRICTS):
            result.logs.append(
                ExtractionLogEntry(
                    stage="TABLE_EXTRACT",
                    status="WARNING",
                    page_number=page_num,
                    message=f"Page {page_num}: found {len(course_blocks)} courses but only {len(district_rows)} district rows.",
                )
            )
            continue

        cutoff_year = result.cutoff_academic_year or result.handbook_academic_year or "UNKNOWN"
        resolved_codes: list[tuple[str, str, str, bool, bool]] = []
        for idx, (prog, univ, all_isl, apt) in enumerate(course_blocks):
            code = _resolve_uni_code(
                prog,
                univ,
                idx,
                page_codes if len(page_codes) == len(course_blocks) else [],
                unicode_directory,
            )
            if not code:
                code = f"UNK_{page_num}_{idx+1}"
            resolved_codes.append((code, prog, univ, all_isl, apt))
            result.uni_codes_discovered[code] = {
                "uni_code": code,
                "programme_name": prog,
                "university_name": univ,
                "is_all_island_merit": all_isl,
                "has_aptitude_test": apt,
            }

        for dist, values in district_rows.items():
            for col_idx, raw_val in enumerate(values):
                code, prog, univ, all_isl, apt = resolved_codes[col_idx]
                is_nqc = raw_val.upper() == "NQC"
                z_val = None if is_nqc else float(raw_val)
                result.cutoff_records.append(
                    ExtractedCutoffRecord(
                        admission_year=cutoff_year,
                        examination_year=result.cutoff_examination_year,
                        uni_code=code,
                        programme_name=prog,
                        university_name=univ,
                        district=dist,
                        value_type="NQC" if is_nqc else "NUMERIC",
                        cutoff_z_score=z_val,
                        raw_value=raw_val,
                        is_all_island_merit=all_isl,
                        has_aptitude_test=apt,
                        source_page_number=page_num,
                        extraction_method=extraction_method,
                        confidence=0.98 if not code.startswith("UNK_") else 0.70,
                    )
                )

        result.logs.append(
            ExtractionLogEntry(
                stage="TABLE_EXTRACT",
                status="SUCCESS",
                page_number=page_num,
                message=f"Extracted {len(district_rows) * len(course_blocks)} cut-off cells across {len(course_blocks)} courses on page {page_num}.",
            )
        )

    doc.close()
    result.logs.append(
        ExtractionLogEntry(
            stage="VALIDATE",
            status="SUCCESS" if result.cutoff_records else "WARNING",
            message=(
                f"Completed extraction: {len(result.uni_codes_discovered)} Uni-Codes, "
                f"{len(result.cutoff_records)} cut-off records, "
                f"{len(result.image_only_pages)} image-only pages."
            ),
        )
    )
    return result
