import os
import re
import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from teachers.models import Teacher


class DailySchoolStatus(models.Model):
    STATUS_CHOICES = [
        ("HOLIDAY", "No Class / Holiday"),
        ("PLAYING_DAY", "Playing Day"),
        ("REGULAR_CLASS", "Regular Class"),
    ]

    EMAIL_STATUS_CHOICES = [
        ("NOT_SENT", "Not Sent"),
        ("SENT", "Sent"),
        ("FAILED", "Failed"),
    ]

    date = models.DateField(
        unique=True,
        default=timezone.localdate,
        db_index=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="REGULAR_CLASS",
    )

    playing_day_email_status = models.CharField(
        max_length=20,
        choices=EMAIL_STATUS_CHOICES,
        default="NOT_SENT",
    )

    playing_day_email_sent_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    playing_day_email_error = models.TextField(
        blank=True,
        default="",
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_daily_school_statuses",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date"]

    def __str__(self):
        return f"{self.date} - {self.get_status_display()}"


class VolunteerAssignment(models.Model):
    CLASS_CHOICES = [
        ("ClassA", "Class A"),
        ("ClassB", "Class B"),
        ("ClassC", "Class C"),
        ("ClassD", "Class D"),
        ("ClassE", "Class E"),
    ]

    TASK_CHOICES = [
        ("TEACHING", "Teaching"),
        ("CHECKING", "Checking"),
        ("INVIGILATOR", "Invigilator"),
    ]

    EMAIL_STATUS_CHOICES = [
        ("NOT_SENT", "Not Sent"),
        ("SENT", "Sent"),
        ("FAILED", "Failed"),
    ]

    volunteer = models.ForeignKey(
        Teacher,
        on_delete=models.PROTECT,
        related_name="admin2_assignments",
    )

    assignment_date = models.DateField(
        default=timezone.localdate,
        db_index=True,
    )

    assigned_class = models.CharField(
        max_length=20,
        choices=CLASS_CHOICES,
    )

    task = models.CharField(
        max_length=20,
        choices=TASK_CHOICES,
    )

    instruction = models.TextField(
        blank=True,
        default="",
    )

    attachment = models.FileField(
        upload_to="admin2/assignments/%Y/%m/%d/",
        blank=True,
        null=True,
    )

    homework_attachment = models.FileField(
        upload_to="admin2/homework/%Y/%m/%d/",
        blank=True,
        null=True,
    )

    modules = models.ManyToManyField(
        "admin2.AssignmentModule",
        blank=True,
        related_name="assignments",
        help_text="Selected reusable modules from the Assignment Module Library",
    )

    sender_email = models.EmailField(
        blank=True,
        default="",
    )

    email_status = models.CharField(
        max_length=20,
        choices=EMAIL_STATUS_CHOICES,
        default="NOT_SENT",
    )

    email_sent_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    email_error = models.TextField(
        blank=True,
        default="",
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_admin2_assignments",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = [
            "-assignment_date",
            "-created_at",
        ]

        indexes = [
            models.Index(
                fields=["assignment_date"]
            ),
            models.Index(
                fields=[
                    "volunteer",
                    "assignment_date",
                ]
            ),
        ]

        constraints = [
            models.UniqueConstraint(
                fields=["volunteer", "assignment_date"],
                name="unique_volunteer_assignment_per_day",
            ),
        ]

    def clean(self):
        if not self.volunteer_id:
            raise ValidationError(
                {
                    "volunteer":
                        "Registered volunteer is required."
                }
            )

        if not self.volunteer.email:
            raise ValidationError(
                {
                    "volunteer":
                        "Volunteer has no registered email."
                }
            )

    def __str__(self):
        return (
            f"{self.volunteer.user_id} - "
            f"{self.assignment_date} - "
            f"{self.assigned_class} - "
            f"{self.task}"
        )


def module_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    clean_name = re.sub(r"[^a-zA-Z0-9_\-\.]", "_", os.path.splitext(filename)[0])[:50]
    unique_id = uuid.uuid4().hex[:8]
    date_path = timezone.now().strftime("%Y/%m")
    return f"admin2/modules/{date_path}/{unique_id}_{clean_name}{ext}"


class AssignmentModule(models.Model):
    title = models.CharField(
        max_length=200,
        help_text="Module title / name",
    )
    description = models.TextField(
        blank=True,
        default="",
        help_text="Optional description of the module contents",
    )
    target_class = models.CharField(
        max_length=20,
        choices=VolunteerAssignment.CLASS_CHOICES,
        blank=True,
        default="",
        help_text="Optional target student group/class for this module",
    )
    subject = models.ForeignKey(
        "courses.Subject",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assignment_modules",
        help_text="Optional subject for this module",
    )
    file = models.FileField(
        upload_to=module_upload_path,
        help_text="Module file (PDF, docx, etc., max 10MB)",
    )
    filename = models.CharField(
        max_length=255,
        blank=True,
        default="",
        help_text="Original uploaded filename",
    )
    file_size = models.PositiveIntegerField(
        default=0,
        help_text="File size in bytes",
    )
    file_type = models.CharField(
        max_length=100,
        blank=True,
        default="",
        help_text="MIME type or file extension",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_assignment_modules",
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Active status in library (soft delete if False)",
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
    )
    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["is_active", "-created_at"]),
            models.Index(fields=["target_class"]),
        ]

    def __str__(self):
        return f"{self.title} ({self.filename or 'file'})"


class VolunteerXPTransaction(models.Model):
    SOURCE_CHOICES = [
        ("ATTENDANCE_PRESENT", "Attendance Present"),
        ("ATTENDANCE_ABSENT", "Attendance Absent"),
        ("SPECIAL_PRESENT", "Special Added Present"),
        ("ADMIN_INCREASE", "Admin Increase"),
        ("ADMIN_DECREASE", "Admin Decrease"),
    ]

    volunteer = models.ForeignKey(
        Teacher,
        on_delete=models.PROTECT,
        related_name="xp_transactions",
    )

    points = models.IntegerField()

    source = models.CharField(
        max_length=30,
        choices=SOURCE_CHOICES,
    )

    reason = models.TextField(
        blank=True,
        default="",
    )

    attendance = models.OneToOneField(
        "attendance.VolunteerAttendance",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="xp_transaction",
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="admin2_xp_changes",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"{self.volunteer.user_id} - "
            f"{self.points} XP - "
            f"{self.source}"
        )


class VolunteerCaution(models.Model):
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("RESOLVED", "Resolved"),
    ]

    volunteer = models.ForeignKey(
        Teacher,
        on_delete=models.PROTECT,
        related_name="cautions",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ACTIVE",
    )

    absence_streak = models.PositiveIntegerField(
        default=3,
    )

    caution_date = models.DateField(
        default=timezone.localdate,
    )

    email_sent = models.BooleanField(
        default=False,
    )

    email_sent_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    note = models.TextField(
        blank=True,
        default="",
    )

    resolved_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="resolved_volunteer_cautions",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["volunteer", "status"]
            ),
            models.Index(
                fields=["status"]
            ),
        ]

    def __str__(self):
        return (
            f"{self.volunteer.user_id} - "
            f"{self.status}"
        )


class VolunteerAccountStatus(models.Model):
    STATUS_CHOICES = [
        ("ACTIVE", "Active"),
        ("CAUTION", "Caution"),
        ("REMOVED", "Removed"),
    ]

    volunteer = models.OneToOneField(
        Teacher,
        on_delete=models.PROTECT,
        related_name="admin2_status",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ACTIVE",
    )

    removed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    removed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="removed_volunteers",
    )

    removal_reason = models.TextField(
        blank=True,
        default="",
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return (
            f"{self.volunteer.user_id} - "
            f"{self.status}"
        )


class VolunteerAccessRequest(models.Model):
    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("APPROVED", "Approved"),
        ("DENIED", "Denied"),
    ]

    volunteer = models.ForeignKey(
        Teacher,
        on_delete=models.PROTECT,
        related_name="access_requests",
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="PENDING",
    )

    message = models.TextField(
        blank=True,
        default="",
    )

    requested_at = models.DateTimeField(
        auto_now_add=True,
    )

    decided_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    decided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="decided_volunteer_access_requests",
    )

    decision_note = models.TextField(
        blank=True,
        default="",
    )

    class Meta:
        ordering = ["-requested_at"]

        indexes = [
            models.Index(
                fields=["status"]
            ),
            models.Index(
                fields=["volunteer", "status"]
            ),
        ]

    def __str__(self):
        return (
            f"{self.volunteer.user_id} - "
            f"{self.status}"
        )