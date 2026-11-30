from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserProfile
from courses.models import Course, Subject
from admin2.models import VolunteerAssignment
from teachers.models import Teacher, VolunteerWorkSession

from .models import (
    Student,
    StudentAccountStatus,
    StudentRegistrationReview,
    StudentRegistrationSequence,
    StudentHomework,
    StudentXPTransaction,
)
from .utils import generate_student_roll_no


class CHG006StudentRemovalAndReviewTests(APITestCase):

    def setUp(self):
        # Create Admin 2 user
        self.admin2_user = User.objects.create_user(
            username="admin2_chg006",
            password="admin2password",
            email="admin2@jaago.org",
        )
        UserProfile.objects.create(
            user=self.admin2_user,
            role="ADMIN2",
            is_active=True,
        )

        # Create regular volunteer user
        self.volunteer_user = User.objects.create_user(
            username="volunteer_chg006",
            password="volunteerpassword",
            email="volunteer@jaago.org",
        )
        UserProfile.objects.create(
            user=self.volunteer_user,
            role="TEACHER_VOLUNTEER",
            is_active=True,
        )

    # -------------------------------------------------------------
    # 1. Normal Registration
    # -------------------------------------------------------------
    def test_normal_student_registration_unaffected(self):
        response = self.client.post(
            "/api/students/register/",
            {
                "name": "Priyanshu Mohanty",
                "student_class": "8",
                "school_name": "Saraswati Shishu Vidya Mandir",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["roll_no"].startswith("JAA08"))
        student = Student.objects.get(name="Priyanshu Mohanty")
        self.assertEqual(student.account_status.status, "ACTIVE")

    # -------------------------------------------------------------
    # 2. Student Removal by Admin 2
    # -------------------------------------------------------------
    def test_admin2_can_remove_student(self):
        student = Student.objects.create(
            name="Rakesh Jena",
            student_class="7",
            school_name="Jaago Community School",
            roll_no="JAA0701",
        )

        self.client.force_authenticate(user=self.admin2_user)
        response = self.client.post(
            f"/api/admin2/students/{student.id}/remove/",
            {"reason": "Persistent unexcused absence and violation of code of conduct."},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "REMOVED")

        student.refresh_from_db()
        self.assertEqual(student.account_status.status, "REMOVED")
        self.assertEqual(student.account_status.removed_by, self.admin2_user)
        self.assertIn("Persistent unexcused absence", student.account_status.removal_reason)

    def test_remove_student_requires_reason(self):
        student = Student.objects.create(
            name="Test Reason",
            student_class="6",
            school_name="Jaago School",
            roll_no="JAA0601",
        )
        self.client.force_authenticate(user=self.admin2_user)
        response = self.client.post(
            f"/api/admin2/students/{student.id}/remove/",
            {"reason": "   "},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("reason is required", response.data["detail"].lower())

    def test_unauthorized_user_cannot_remove_student(self):
        student = Student.objects.create(
            name="Rakesh Jena 2",
            student_class="7",
            school_name="Jaago Community School",
            roll_no="JAA0702",
        )
        # Anonymous
        res_anon = self.client.post(
            f"/api/admin2/students/{student.id}/remove/",
            {"reason": "Unauthorized attempt"},
            format="json",
        )
        self.assertIn(res_anon.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

        # Volunteer (non-Admin2)
        self.client.force_authenticate(user=self.volunteer_user)
        res_vol = self.client.post(
            f"/api/admin2/students/{student.id}/remove/",
            {"reason": "Volunteer unauthorized attempt"},
            format="json",
        )
        self.assertEqual(res_vol.status_code, status.HTTP_403_FORBIDDEN)

    # -------------------------------------------------------------
    # 3. Matching & Pending Review
    # -------------------------------------------------------------
    def test_removed_student_exact_match_triggers_pending_review(self):
        # Create and remove student
        removed_student = Student.objects.create(
            name="Alok Kumar Swain",
            student_class="9",
            school_name="Jaago High School",
            roll_no="JAA0901",
        )
        StudentAccountStatus.objects.create(
            student=removed_student,
            status="REMOVED",
            removed_at=timezone.now(),
            removed_by=self.admin2_user,
            removal_reason="Misconduct in school session",
        )

        initial_student_count = Student.objects.count()
        seq_before = StudentRegistrationSequence.objects.get_or_create(pk=1)[0].value

        # Attempt to register with exact name and school
        response = self.client.post(
            "/api/students/register/",
            {
                "name": "Alok Kumar Swain",
                "student_class": "10",
                "school_name": "Jaago High School",
            },
            format="json",
        )

        # Must return PENDING_REVIEW (202 Accepted)
        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertEqual(response.data["status"], "PENDING_REVIEW")
        self.assertEqual(
            response.data["message"],
            "Your registration has been received and is pending administrative verification.",
        )

        # Must NOT create a Student or increment sequence
        self.assertEqual(Student.objects.count(), initial_student_count)
        seq_after = StudentRegistrationSequence.objects.get(pk=1).value
        self.assertEqual(seq_before, seq_after)

        # Review record created
        review = StudentRegistrationReview.objects.get(id=response.data["review_id"])
        self.assertEqual(review.status, "PENDING")
        self.assertEqual(review.matched_student, removed_student)

    def test_removed_student_fuzzy_match_triggers_pending_review(self):
        # Create and remove student
        removed_student = Student.objects.create(
            name="Rahul Das",
            student_class="8",
            school_name="Jaago High School",
            roll_no="JAA0801",
        )
        StudentAccountStatus.objects.create(
            student=removed_student,
            status="REMOVED",
            removed_at=timezone.now(),
            removed_by=self.admin2_user,
            removal_reason="Removed for testing",
        )

        # Attempt with slight punctuation, extra spaces or minor spelling difference
        response = self.client.post(
            "/api/students/register/",
            {
                "name": "  Rahul   Das. ",
                "student_class": "8",
                "school_name": "Jaago High School.",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertEqual(response.data["status"], "PENDING_REVIEW")

    def test_false_positive_prevention_name_alone_never_blocks(self):
        # A removed student with a common name at Jaago School
        removed_student = Student.objects.create(
            name="Rahul Das",
            student_class="5",
            school_name="Jaago Model School",
            roll_no=generate_student_roll_no("5"),
        )
        StudentAccountStatus.objects.create(
            student=removed_student,
            status="REMOVED",
            removed_at=timezone.now(),
            removed_by=self.admin2_user,
            removal_reason="Removed",
        )

        # A DIFFERENT legitimate student with the same name at a completely different school
        response = self.client.post(
            "/api/students/register/",
            {
                "name": "Rahul Das",
                "student_class": "5",
                "school_name": "St. Xavier Public School",
            },
            format="json",
        )

        # Name alone must NEVER block! Must succeed immediately!
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("roll_no", response.data)
        new_student = Student.objects.get(roll_no=response.data["roll_no"])
        self.assertEqual(new_student.school_name, "St. Xavier Public School")
        self.assertEqual(new_student.account_status.status, "ACTIVE")

    def test_duplicate_submission_handling(self):
        removed_student = Student.objects.create(
            name="Subham Sahoo",
            student_class="6",
            school_name="Jaago School",
            roll_no="JAA0605",
        )
        StudentAccountStatus.objects.create(
            student=removed_student,
            status="REMOVED",
            removed_at=timezone.now(),
            removed_by=self.admin2_user,
            removal_reason="Removed",
        )

        # Submit first time
        res1 = self.client.post(
            "/api/students/register/",
            {
                "name": "Subham Sahoo",
                "student_class": "6",
                "school_name": "Jaago School",
            },
            format="json",
        )
        self.assertEqual(res1.status_code, status.HTTP_202_ACCEPTED)

        # Submit second time (duplicate attempt while pending)
        res2 = self.client.post(
            "/api/students/register/",
            {
                "name": "Subham Sahoo",
                "student_class": "6",
                "school_name": "Jaago School",
            },
            format="json",
        )
        self.assertEqual(res2.status_code, status.HTTP_202_ACCEPTED)
        self.assertEqual(res1.data["review_id"], res2.data["review_id"])

    # -------------------------------------------------------------
    # 4. Admin 2 Review List & Decision Actions
    # -------------------------------------------------------------
    def test_admin2_review_list_and_approval_workflow(self):
        removed_student = Student.objects.create(
            name="Bikash Barik",
            student_class="7",
            school_name="Jaago School",
            roll_no="JAA0709",
        )
        StudentAccountStatus.objects.create(
            student=removed_student,
            status="REMOVED",
            removed_at=timezone.now(),
            removed_by=self.admin2_user,
            removal_reason="Testing",
        )

        # Trigger pending review
        reg_res = self.client.post(
            "/api/students/register/",
            {
                "name": "Bikash Barik",
                "student_class": "7",
                "school_name": "Jaago School",
            },
            format="json",
        )
        review_id = reg_res.data["review_id"]

        # Admin 2 lists reviews
        self.client.force_authenticate(user=self.admin2_user)
        list_res = self.client.get("/api/admin2/student-reviews/?status=PENDING")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertTrue(any(r["id"] == review_id for r in list_res.data["reviews"]))

        # Admin 2 approves the review
        approve_res = self.client.post(
            f"/api/admin2/student-reviews/{review_id}/approve/",
            {"reason": "Verified legitimate student with identical name after interview."},
            format="json",
        )
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        self.assertIn("roll_no", approve_res.data["student"])

        # Check review state
        review = StudentRegistrationReview.objects.get(id=review_id)
        self.assertEqual(review.status, "APPROVED")
        self.assertEqual(review.decided_by, self.admin2_user)
        self.assertIn("Verified legitimate student", review.decision_reason)
        self.assertIsNotNone(review.created_student)
        self.assertEqual(review.created_student.account_status.status, "ACTIVE")

        # Second approval attempt should fail
        dup_approve = self.client.post(
            f"/api/admin2/student-reviews/{review_id}/approve/",
            {"reason": "Another approve"},
            format="json",
        )
        self.assertEqual(dup_approve.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin2_rejection_workflow(self):
        removed_student = Student.objects.create(
            name="Deepak Nayak",
            student_class="9",
            school_name="Jaago Academy",
            roll_no="JAA0999",
        )
        StudentAccountStatus.objects.create(
            student=removed_student,
            status="REMOVED",
            removed_at=timezone.now(),
            removed_by=self.admin2_user,
            removal_reason="Expelled for misconduct",
        )

        reg_res = self.client.post(
            "/api/students/register/",
            {
                "name": "Deepak Nayak",
                "student_class": "9",
                "school_name": "Jaago Academy",
            },
            format="json",
        )
        review_id = reg_res.data["review_id"]

        self.client.force_authenticate(user=self.admin2_user)
        reject_res = self.client.post(
            f"/api/admin2/student-reviews/{review_id}/reject/",
            {"reason": "Confirmed previously removed student attempting to re-register."},
            format="json",
        )
        self.assertEqual(reject_res.status_code, status.HTTP_200_OK)
        self.assertEqual(reject_res.data["status"], "REJECTED")

        review = StudentRegistrationReview.objects.get(id=review_id)
        self.assertEqual(review.status, "REJECTED")
        self.assertIsNone(review.created_student)
        self.assertEqual(review.decided_by, self.admin2_user)

    # -------------------------------------------------------------
    # 5. Historical Data Preservation
    # -------------------------------------------------------------
    def test_historical_data_preservation_on_removal(self):
        # Create student with historical attendance, homework, and XP
        student = Student.objects.create(
            name="Manoj Pradhan",
            student_class="9",
            school_name="Jaago High School",
            roll_no="JAA0955",
        )

        course, _ = Course.objects.get_or_create(
            name="B.Tech in Computer Science and Engineering",
        )
        subject, _ = Subject.objects.get_or_create(
            name="Mathematics",
        )
        teacher = Teacher.objects.create(
            user_id="TEA001",
            name="Mentor Teacher",
            course=course,
            joining_year=2024,
            subject=subject,
        )
        assignment = VolunteerAssignment.objects.create(
            volunteer=teacher,
            assigned_class="ClassD",
            assignment_date=timezone.localdate(),
            created_by=self.admin2_user,
        )
        work_session = VolunteerWorkSession.objects.create(
            assignment=assignment,
            volunteer=teacher,
            status="COMPLETED",
        )

        homework = StudentHomework.objects.create(
            student=student,
            assignment=assignment,
            work_session=work_session,
            status="COMPLETED",
        )

        xp_tx = StudentXPTransaction.objects.create(
            student=student,
            points=10,
            source="HOMEWORK_COMPLETED",
            homework=homework,
        )

        # Admin 2 removes student
        self.client.force_authenticate(user=self.admin2_user)
        response = self.client.post(
            f"/api/admin2/students/{student.id}/remove/",
            {"reason": "Left program but keeping records"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Check all historical records are preserved intact
        student.refresh_from_db()
        self.assertEqual(student.roll_no, "JAA0955")
        self.assertEqual(StudentHomework.objects.filter(student=student).count(), 1)
        self.assertEqual(StudentXPTransaction.objects.filter(student=student).count(), 1)
        self.assertEqual(student.account_status.status, "REMOVED")
