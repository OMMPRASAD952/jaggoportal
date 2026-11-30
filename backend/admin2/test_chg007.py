import base64
import os
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import UserProfile
from courses.models import Course, Subject
from teachers.models import Teacher

from .models import (
    AssignmentModule,
    DailySchoolStatus,
    VolunteerAssignment,
)


class CHG007AssignmentModuleLibraryTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Course & Subject
        self.course, _ = Course.objects.get_or_create(name="Science & Technology")
        self.subject, _ = Subject.objects.get_or_create(name="Mathematics")

        # Admin 2 user
        self.admin2_user = User.objects.create_user(
            username="admin2_chg007",
            email="admin2_chg007@example.com",
            password="AdminPassword123!",
        )
        UserProfile.objects.create(
            user=self.admin2_user,
            role="ADMIN2",
            is_active=True,
        )

        # Admin 1 user
        self.admin1_user = User.objects.create_user(
            username="admin1_chg007",
            email="admin1_chg007@example.com",
            password="AdminPassword123!",
        )
        UserProfile.objects.create(
            user=self.admin1_user,
            role="ADMIN1",
            is_active=True,
        )

        # Volunteer user & record
        self.volunteer_user = User.objects.create_user(
            username="vol_chg007@example.com",
            email="vol_chg007@example.com",
            password="VolunteerPassword123!",
        )
        UserProfile.objects.create(
            user=self.volunteer_user,
            role="TEACHER_VOLUNTEER",
            is_active=True,
        )
        self.volunteer = Teacher.objects.create(
            auth_user=self.volunteer_user,
            user_id="VOL007",
            name="CHG007 Volunteer",
            course=self.course,
            subject=self.subject,
            joining_year=2026,
            email="vol_chg007@example.com",
            whatsapp_number="9123456789",
            free_days=[
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
            ],
            password="",
        )

        # Ensure tomorrow is marked as REGULAR_CLASS for assignment sending
        self.target_date = timezone.localdate() + timedelta(days=1)
        DailySchoolStatus.objects.update_or_create(
            date=self.target_date,
            defaults={
                "status": "REGULAR_CLASS",
                "created_by": self.admin2_user,
            },
        )

    def test_admin2_can_upload_valid_module(self):
        self.client.force_authenticate(user=self.admin2_user)

        pdf_content = b"%PDF-1.4 test document content for teaching"
        uploaded_file = SimpleUploadedFile(
            "fractions_worksheet.pdf",
            pdf_content,
            content_type="application/pdf",
        )

        response = self.client.post(
            "/api/admin2/modules/",
            {
                "title": "Grade 5 Fractions & Decimals",
                "description": "Comprehensive exercises and solutions.",
                "target_class": "ClassA",
                "file": uploaded_file,
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.data["module"]
        self.assertEqual(data["title"], "Grade 5 Fractions & Decimals")
        self.assertEqual(data["target_class"], "ClassA")
        self.assertEqual(data["filename"], "fractions_worksheet.pdf")
        self.assertEqual(data["file_size"], len(pdf_content))
        self.assertTrue(data["download_url"].endswith(f"/api/admin2/modules/{data['id']}/download/"))

        # Verify DB record
        module = AssignmentModule.objects.get(id=data["id"])
        self.assertEqual(module.created_by, self.admin2_user)
        self.assertTrue(module.is_active)

    def test_module_upload_rejects_unsupported_file_extension(self):
        self.client.force_authenticate(user=self.admin2_user)

        bad_file = SimpleUploadedFile(
            "malicious_script.exe",
            b"MZ dummy executable",
            content_type="application/x-msdownload",
        )

        response = self.client.post(
            "/api/admin2/modules/",
            {
                "title": "Dangerous Executable",
                "file": bad_file,
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", response.data)
        self.assertIn("Unsupported file format", str(response.data["file"]))

    def test_invalid_file_content_with_allowed_extension_rejected(self):
        self.client.force_authenticate(user=self.admin2_user)

        # 1. Executable disguised as PDF
        disguised_exe = SimpleUploadedFile(
            "disguised.pdf",
            b"MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00fake pe header",
            content_type="application/pdf",
        )
        resp1 = self.client.post(
            "/api/admin2/modules/",
            {
                "title": "Disguised Executable",
                "file": disguised_exe,
            },
            format="multipart",
        )
        self.assertEqual(resp1.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", resp1.data)
        self.assertIn("Executable files", str(resp1.data["file"]))

        # 2. Corrupted / random binary data disguised as PDF
        corrupt_pdf = SimpleUploadedFile(
            "not_really_a_doc.pdf",
            b"Hello world this is not a pdf file at all",
            content_type="application/pdf",
        )
        resp2 = self.client.post(
            "/api/admin2/modules/",
            {
                "title": "Corrupt Document",
                "file": corrupt_pdf,
            },
            format="multipart",
        )
        self.assertEqual(resp2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", resp2.data)
        self.assertIn("valid PDF document", str(resp2.data["file"]))

        # 3. Disguised shell script as TXT
        sh_script = SimpleUploadedFile(
            "script.txt",
            b"#!/bin/bash\nrm -rf /",
            content_type="text/plain",
        )
        resp3 = self.client.post(
            "/api/admin2/modules/",
            {
                "title": "Shell Script Text",
                "file": sh_script,
            },
            format="multipart",
        )
        self.assertEqual(resp3.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", resp3.data)
        self.assertIn("Executable script files", str(resp3.data["file"]))

    def test_module_upload_rejects_file_exceeding_10mb(self):
        self.client.force_authenticate(user=self.admin2_user)

        # Create virtual file larger than 10MB
        large_content = b"0" * (10 * 1024 * 1024 + 1024)  # 10MB + 1KB
        large_file = SimpleUploadedFile(
            "oversized_presentation.pdf",
            large_content,
            content_type="application/pdf",
        )

        response = self.client.post(
            "/api/admin2/modules/",
            {
                "title": "Oversized Document",
                "file": large_file,
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", response.data)
        self.assertIn("exceeds maximum allowed size", str(response.data["file"]))

    def test_unauthorized_users_cannot_access_module_library(self):
        # 1. Anonymous user
        self.client.force_authenticate(user=None)
        resp = self.client.get("/api/admin2/modules/")
        self.assertIn(resp.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

        # 2. Volunteer user
        self.client.force_authenticate(user=self.volunteer_user)
        resp_vol = self.client.get("/api/admin2/modules/")
        self.assertEqual(resp_vol.status_code, status.HTTP_403_FORBIDDEN)

        # 3. Admin 1 user
        self.client.force_authenticate(user=self.admin1_user)
        resp_a1 = self.client.get("/api/admin2/modules/")
        self.assertEqual(resp_a1.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthorized_users_cannot_retry_or_download(self):
        pdf_file = SimpleUploadedFile("guide.pdf", b"%PDF-1.4 test", content_type="application/pdf")
        mod = AssignmentModule.objects.create(
            title="Guide",
            file=pdf_file,
            filename="guide.pdf",
            file_size=13,
            created_by=self.admin2_user,
        )
        assignment = VolunteerAssignment.objects.create(
            volunteer=self.volunteer,
            assignment_date=self.target_date,
            assigned_class="ClassA",
            task="TEACHING",
            email_status="FAILED",
            created_by=self.admin2_user,
        )

        retry_url = f"/api/admin2/assignments/{assignment.id}/retry-email/"
        download_url = f"/api/admin2/modules/{mod.id}/download/"

        # 1. Anonymous user
        self.client.force_authenticate(user=None)
        self.assertIn(self.client.post(retry_url).status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])
        self.assertIn(self.client.get(download_url).status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

        # 2. Volunteer user
        self.client.force_authenticate(user=self.volunteer_user)
        self.assertEqual(self.client.post(retry_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(download_url).status_code, status.HTTP_403_FORBIDDEN)

        # 3. Admin 1 user
        self.client.force_authenticate(user=self.admin1_user)
        self.assertEqual(self.client.post(retry_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(download_url).status_code, status.HTTP_403_FORBIDDEN)

    def test_admin2_can_list_filter_and_search_modules(self):
        self.client.force_authenticate(user=self.admin2_user)

        f1 = SimpleUploadedFile("math_a.pdf", b"pdf1", content_type="application/pdf")
        f2 = SimpleUploadedFile("science_b.pdf", b"pdf2", content_type="application/pdf")

        m1 = AssignmentModule.objects.create(
            title="Algebra Basics",
            target_class="ClassA",
            file=f1,
            filename="math_a.pdf",
            file_size=4,
            created_by=self.admin2_user,
        )
        m2 = AssignmentModule.objects.create(
            title="Solar System Notes",
            target_class="ClassB",
            file=f2,
            filename="science_b.pdf",
            file_size=4,
            created_by=self.admin2_user,
        )

        # Filter by target_class
        resp_class_a = self.client.get("/api/admin2/modules/?target_class=ClassA")
        self.assertEqual(resp_class_a.status_code, status.HTTP_200_OK)
        ids_a = [item["id"] for item in resp_class_a.data["modules"]]
        self.assertIn(m1.id, ids_a)
        self.assertNotIn(m2.id, ids_a)

        # Search by title keyword
        resp_search = self.client.get("/api/admin2/modules/?search=algebra")
        self.assertEqual(resp_search.status_code, status.HTTP_200_OK)
        ids_search = [item["id"] for item in resp_search.data["modules"]]
        self.assertIn(m1.id, ids_search)
        self.assertNotIn(m2.id, ids_search)

    def test_admin2_can_download_module_securely(self):
        self.client.force_authenticate(user=self.admin2_user)

        sample_content = b"%PDF-1.4 sample secure content"
        test_file = SimpleUploadedFile("lesson_plan.pdf", sample_content, content_type="application/pdf")
        module = AssignmentModule.objects.create(
            title="Lesson Plan PDF",
            file=test_file,
            filename="lesson_plan.pdf",
            file_size=len(sample_content),
            created_by=self.admin2_user,
        )

        response = self.client.get(f"/api/admin2/modules/{module.id}/download/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("attachment", response.headers.get("Content-Disposition", ""))
        self.assertIn("lesson_plan.pdf", response.headers.get("Content-Disposition", ""))

    def test_admin2_can_soft_delete_module(self):
        self.client.force_authenticate(user=self.admin2_user)

        f = SimpleUploadedFile("old_guide.pdf", b"content", content_type="application/pdf")
        module = AssignmentModule.objects.create(
            title="Old Syllabus",
            file=f,
            filename="old_guide.pdf",
            file_size=7,
            created_by=self.admin2_user,
        )

        response = self.client.delete(f"/api/admin2/modules/{module.id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        module.refresh_from_db()
        self.assertFalse(module.is_active)

        # Deleted module is excluded from active list
        list_resp = self.client.get("/api/admin2/modules/")
        active_ids = [item["id"] for item in list_resp.data["modules"]]
        self.assertNotIn(module.id, active_ids)

    @patch.dict(os.environ, {"RESEND_API_KEY": "re_test_chg007_api_key"})
    @patch("resend.Emails.send")
    def test_send_assignment_with_modules_attaches_to_resend_email(self, mock_resend_send):
        mock_resend_send.return_value = {"id": "msg_resend_007"}
        self.client.force_authenticate(user=self.admin2_user)

        mod_content = b"%PDF-1.4 teaching module contents"
        f = SimpleUploadedFile("english_grammar.pdf", mod_content, content_type="application/pdf")
        module = AssignmentModule.objects.create(
            title="English Grammar Rules",
            target_class="ClassA",
            file=f,
            filename="english_grammar.pdf",
            file_size=len(mod_content),
            created_by=self.admin2_user,
        )

        response = self.client.post(
            "/api/admin2/assignments/send/",
            {
                "volunteer": self.volunteer.id,
                "assigned_class": "ClassA",
                "task": "TEACHING",
                "instruction": "Teach chapter 3 and review grammar rules.",
                "module_ids": [module.id],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["email_status"], "SENT")
        self.assertEqual(response.data["resend_id"], "msg_resend_007")

        # Verify Resend API call
        self.assertTrue(mock_resend_send.called)
        call_payload = mock_resend_send.call_args[0][0]
        self.assertEqual(call_payload["to"], [self.volunteer.email])
        self.assertIn("English Grammar Rules", call_payload["text"])

        # Verify attached file in payload
        attachments = call_payload["attachments"]
        self.assertEqual(len(attachments), 1)
        self.assertEqual(attachments[0]["filename"], "english_grammar.pdf")
        decoded_content = base64.b64decode(attachments[0]["content"])
        self.assertEqual(decoded_content, mod_content)

        # Verify assignment record in database
        assignment = VolunteerAssignment.objects.get(id=response.data["assignment"]["id"])
        self.assertEqual(assignment.email_status, "SENT")
        self.assertIn(module, assignment.modules.all())

    @patch.dict(os.environ, {"RESEND_API_KEY": "re_test_chg007_api_key"})
    @patch("resend.Emails.send")
    def test_checking_task_excludes_teaching_modules_unless_explicitly_selected(self, mock_resend_send):
        mock_resend_send.return_value = {"id": "msg_resend_check"}
        self.client.force_authenticate(user=self.admin2_user)

        mod_content = b"%PDF-1.4 teaching module contents"
        f = SimpleUploadedFile("math_sheet.pdf", mod_content, content_type="application/pdf")
        module = AssignmentModule.objects.create(
            title="Math Worksheet",
            target_class="ClassB",
            file=f,
            filename="math_sheet.pdf",
            file_size=len(mod_content),
            created_by=self.admin2_user,
        )

        # 1. Checking task without explicit module_ids -> 0 modules attached
        response = self.client.post(
            "/api/admin2/assignments/send/",
            {
                "volunteer": self.volunteer.id,
                "assigned_class": "ClassB",
                "task": "CHECKING",
                "instruction": "Check student notebooks.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        call_payload = mock_resend_send.call_args[0][0]
        self.assertEqual(len(call_payload["attachments"]), 0)
        self.assertIn("Teaching / Checking Module: Not provided", call_payload["text"])

        assignment = VolunteerAssignment.objects.get(id=response.data["assignment"]["id"])
        self.assertEqual(assignment.modules.count(), 0)

    @patch.dict(os.environ, {"RESEND_API_KEY": "re_test_chg007_api_key"})
    @patch("resend.Emails.send")
    def test_retry_failed_assignment_re_attaches_modules(self, mock_resend_send):
        mock_resend_send.return_value = {"id": "msg_resend_retry"}
        self.client.force_authenticate(user=self.admin2_user)

        mod_content = b"%PDF-1.4 retry test module"
        f = SimpleUploadedFile("science_notes.pdf", mod_content, content_type="application/pdf")
        module = AssignmentModule.objects.create(
            title="Science Notes",
            target_class="ClassC",
            file=f,
            filename="science_notes.pdf",
            file_size=len(mod_content),
            created_by=self.admin2_user,
        )

        assignment = VolunteerAssignment.objects.create(
            volunteer=self.volunteer,
            assignment_date=self.target_date,
            assigned_class="ClassC",
            task="TEACHING",
            instruction="Review electricity experiments.",
            email_status="FAILED",
            email_error="Simulated network failure on previous attempt",
            created_by=self.admin2_user,
        )
        assignment.modules.add(module)

        # Retry sending email
        retry_response = self.client.post(
            f"/api/admin2/assignments/{assignment.id}/retry-email/"
        )

        self.assertEqual(retry_response.status_code, status.HTTP_200_OK)
        self.assertEqual(retry_response.data["email_status"], "SENT")

        # Verify Resend payload on retry
        call_payload = mock_resend_send.call_args[0][0]
        self.assertIn("Science Notes", call_payload["text"])
        self.assertEqual(len(call_payload["attachments"]), 1)
        self.assertEqual(call_payload["attachments"][0]["filename"], "science_notes.pdf")

        # Verify DB status updated
        assignment.refresh_from_db()
        self.assertEqual(assignment.email_status, "SENT")
        self.assertEqual(assignment.email_error, "")

    @patch.dict(os.environ, {"RESEND_API_KEY": "re_test_chg007_api_key"})
    @patch("resend.Emails.send")
    def test_explicitly_selected_modules_attached_to_checking_assignments(self, mock_resend_send):
        mock_resend_send.return_value = {"id": "msg_resend_check_explicit"}
        self.client.force_authenticate(user=self.admin2_user)

        mod_content = b"%PDF-1.4 answer key for checking"
        f = SimpleUploadedFile("answer_key.pdf", mod_content, content_type="application/pdf")
        module = AssignmentModule.objects.create(
            title="Answer Key",
            target_class="ClassB",
            file=f,
            filename="answer_key.pdf",
            file_size=len(mod_content),
            created_by=self.admin2_user,
        )

        response = self.client.post(
            "/api/admin2/assignments/send/",
            {
                "volunteer": self.volunteer.id,
                "assigned_class": "ClassB",
                "task": "CHECKING",
                "instruction": "Check tests using answer key.",
                "module_ids": [module.id],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        call_payload = mock_resend_send.call_args[0][0]
        self.assertEqual(len(call_payload["attachments"]), 1)
        self.assertEqual(call_payload["attachments"][0]["filename"], "answer_key.pdf")
        self.assertIn("Answer Key", call_payload["text"])

        assignment = VolunteerAssignment.objects.get(id=response.data["assignment"]["id"])
        self.assertEqual(assignment.modules.count(), 1)
        self.assertIn(module, assignment.modules.all())

    def test_inactive_modules_cannot_be_newly_assigned(self):
        self.client.force_authenticate(user=self.admin2_user)

        f = SimpleUploadedFile("archived_guide.pdf", b"%PDF-1.4 archived", content_type="application/pdf")
        archived_module = AssignmentModule.objects.create(
            title="Archived Guide",
            file=f,
            filename="archived_guide.pdf",
            file_size=17,
            is_active=False,
            created_by=self.admin2_user,
        )

        response = self.client.post(
            "/api/admin2/assignments/send/",
            {
                "volunteer": self.volunteer.id,
                "assigned_class": "ClassA",
                "task": "TEACHING",
                "instruction": "Try assigning inactive module.",
                "module_ids": [archived_module.id],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("module_ids", response.data)
        self.assertIn("inactive", str(response.data["module_ids"]))

    @patch.dict(os.environ, {"RESEND_API_KEY": "re_test_chg007_api_key"})
    @patch("resend.Emails.send")
    def test_failed_assignment_retry_preserves_original_selected_modules(self, mock_resend_send):
        mock_resend_send.return_value = {"id": "msg_resend_retry_preserved"}
        self.client.force_authenticate(user=self.admin2_user)

        f1 = SimpleUploadedFile("m1.pdf", b"%PDF-1.4 mod 1", content_type="application/pdf")
        f2 = SimpleUploadedFile("m2.pdf", b"%PDF-1.4 mod 2", content_type="application/pdf")
        mod1 = AssignmentModule.objects.create(title="M1", file=f1, filename="m1.pdf", file_size=14, created_by=self.admin2_user)
        mod2 = AssignmentModule.objects.create(title="M2", file=f2, filename="m2.pdf", file_size=14, created_by=self.admin2_user)

        initial_count = VolunteerAssignment.objects.count()

        assignment = VolunteerAssignment.objects.create(
            volunteer=self.volunteer,
            assignment_date=self.target_date,
            assigned_class="ClassA",
            task="TEACHING",
            instruction="Preserve modules test",
            email_status="FAILED",
            email_error="Initial failure",
            created_by=self.admin2_user,
        )
        assignment.modules.set([mod1, mod2])

        # Soft-delete one module to verify retry preserves historical association even if module is later inactive
        mod2.is_active = False
        mod2.save(update_fields=["is_active"])

        retry_response = self.client.post(f"/api/admin2/assignments/{assignment.id}/retry-email/")
        self.assertEqual(retry_response.status_code, status.HTTP_200_OK)
        self.assertEqual(retry_response.data["email_status"], "SENT")

        # Confirm no duplicate assignment was created
        self.assertEqual(VolunteerAssignment.objects.count(), initial_count + 1)

        # Confirm modules on assignment are exactly mod1 and mod2 preserved
        assignment.refresh_from_db()
        self.assertEqual(assignment.email_status, "SENT")
        self.assertEqual(set(assignment.modules.values_list("id", flat=True)), {mod1.id, mod2.id})

        # Verify Resend payload sent both attachments
        call_payload = mock_resend_send.call_args[0][0]
        filenames = [att["filename"] for att in call_payload["attachments"]]
        self.assertIn("m1.pdf", filenames)
        self.assertIn("m2.pdf", filenames)

        # Confirm non-FAILED assignment cannot be retried
        non_failed_resp = self.client.post(f"/api/admin2/assignments/{assignment.id}/retry-email/")
        self.assertEqual(non_failed_resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("failed", str(non_failed_resp.data.get("error", non_failed_resp.data.get("detail", ""))).lower())

