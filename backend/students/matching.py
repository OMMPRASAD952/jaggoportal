"""
CHG-006: Student Identity Matching & Review Queue Helper.

Identity-Matching Limitation:
Existing historical student records lack personal or contact identifiers (such as
email, phone, date of birth, or national ID). Consequently, identity matching relies
on normalized student name and normalized school name. If a previously removed student
registers using a completely altered name or an entirely different school name, the
system cannot guarantee algorithmic detection without additional verifiable contact
or identity credentials. Name alone is intentionally never used to block or hold
registrations to prevent false positives for common names.
"""

import difflib
import re
from typing import Optional, Tuple, Dict, Any

from .models import Student, StudentAccountStatus


def normalize_text(text: Optional[str]) -> str:
    """
    Normalize text by trimming, lowercasing, stripping punctuation,
    and collapsing multiple spaces into a single space.
    """
    if not text:
        return ""
    # Remove punctuation characters
    clean = re.sub(r"[^\w\s]", "", str(text).strip().lower())
    # Collapse multiple whitespaces
    return re.sub(r"\s+", " ", clean).strip()


def similarity_ratio(a: str, b: str) -> float:
    """Return SequenceMatcher ratio between two normalized strings."""
    if not a or not b:
        return 0.0
    return difflib.SequenceMatcher(None, a, b).ratio()


def is_name_match(norm_candidate: str, norm_removed: str) -> Tuple[bool, float]:
    """
    Determine if candidate name matches removed student name.
    Requires exact normalized match or high fuzzy similarity (>= 0.88).
    """
    if not norm_candidate or not norm_removed:
        return False, 0.0

    if norm_candidate == norm_removed:
        return True, 1.0

    ratio = similarity_ratio(norm_candidate, norm_removed)
    if ratio >= 0.88:
        return True, ratio

    # Check for token permutations (e.g. "Das Rahul" vs "Rahul Das")
    tokens_cand = sorted(norm_candidate.split())
    tokens_rem = sorted(norm_removed.split())
    if tokens_cand and tokens_cand == tokens_rem:
        return True, 0.95

    return False, ratio


def is_school_match(norm_candidate: str, norm_removed: str) -> Tuple[bool, float]:
    """
    Determine if candidate school matches removed student school.
    Accepts exact normalized match, substring containment, or fuzzy similarity (>= 0.82).
    """
    if not norm_candidate or not norm_removed:
        return False, 0.0

    if norm_candidate == norm_removed:
        return True, 1.0

    ratio = similarity_ratio(norm_candidate, norm_removed)
    if ratio >= 0.82:
        return True, ratio

    # Substring containment for common prefixes/suffixes (e.g. "Jaago High School" vs "Jaago School")
    if len(norm_candidate) >= 5 and len(norm_removed) >= 5:
        if norm_candidate in norm_removed or norm_removed in norm_candidate:
            return True, max(ratio, 0.85)

    return False, ratio


def find_suspected_removed_student_match(
    name: str,
    school_name: str,
    student_class: str,
) -> Optional[Tuple[Student, Dict[str, Any]]]:
    """
    Search all REMOVED students to detect a suspected re-registration match.

    Rules:
    - Name alone MUST NEVER trigger a hold or block.
    - Match requires BOTH normalized name match AND normalized school match.
    - Class / cohort differences are documented as supporting evidence.
    - Returns None if no removed student matches both signals.
    """
    norm_name = normalize_text(name)
    norm_school = normalize_text(school_name)

    if not norm_name or not norm_school:
        return None

    # Find all removed students
    removed_statuses = (
        StudentAccountStatus.objects
        .filter(status="REMOVED")
        .select_related("student")
    )

    best_match = None
    highest_score = 0.0
    match_details: Dict[str, Any] = {}

    for status_obj in removed_statuses:
        student = status_obj.student
        rem_norm_name = normalize_text(student.name)
        rem_norm_school = normalize_text(student.school_name)

        name_matched, name_score = is_name_match(norm_name, rem_norm_name)
        if not name_matched:
            # Rule: Name must match; if name does not match, ignore.
            continue

        school_matched, school_score = is_school_match(norm_school, rem_norm_school)
        if not school_matched:
            # Rule: Name alone must never trigger blocking. If school doesn't match, ignore!
            continue

        combined_score = (name_score + school_score) / 2.0
        if combined_score > highest_score:
            highest_score = combined_score
            best_match = student
            match_details = {
                "name_score": round(name_score, 3),
                "school_score": round(school_score, 3),
                "combined_score": round(combined_score, 3),
                "matched_roll_no": student.roll_no,
                "matched_name": student.name,
                "matched_school": student.school_name,
                "matched_class": student.student_class,
                "submitted_class": student_class,
                "removal_date": status_obj.removed_at.isoformat() if status_obj.removed_at else None,
                "removal_reason": status_obj.removal_reason,
            }

    if best_match:
        return best_match, match_details

    return None
