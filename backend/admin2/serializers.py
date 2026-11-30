from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from students.models import Student
from teachers.models import Teacher

from .models import (
    AssignmentModule,
    DailySchoolStatus,
    VolunteerAccountStatus,
    VolunteerAccessRequest,
    VolunteerAssignment,
    VolunteerCaution,
    VolunteerXPTransaction,
)
from .services import get_volunteer_xp


class DailySchoolStatusSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:
        model = DailySchoolStatus
        fields = [
            "id",
            "date",
            "status",
            "status_display",
            "playing_day_email_status",
            "playing_day_email_sent_at",
            "playing_day_email_error",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "date",
            "playing_day_email_status",
            "playing_day_email_sent_at",
            "playing_day_email_error",
            "created_by",
            "created_at",
            "updated_at",
        ]


class StudentSummarySerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = [
            "id",
            "roll_no",
            "name",
            "student_class",
            "school_name",
            "created_at",
            "status",
        ]

    def get_status(self, obj):
        acc = getattr(obj, "account_status", None)
        return acc.status if acc else "ACTIVE"


class VolunteerListSerializer(serializers.ModelSerializer):
    xp = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    # Human-readable subject name
    subject_name = serializers.CharField(
        source="subject.name",
        read_only=True,
    )

    class Meta:
        model = Teacher
        fields = [
            "id",
            "user_id",
            "name",
            "course",
            "joining_year",
            "subject",
            "subject_name",
            "email",
            "whatsapp_number",
            "free_days",
            "xp",
            "status",
            "created_at",
        ]

    def get_xp(self, obj):
        return get_volunteer_xp(obj)

    def get_status(self, obj):
        status = VolunteerAccountStatus.objects.filter(
            volunteer=obj
        ).first()

        if not status:
            return "ACTIVE"

        return status.status


ALLOWED_MODULE_EXTENSIONS = {
    ".pdf",
    ".png",
    ".jpg",
    ".jpeg",
    ".doc",
    ".docx",
    ".txt",
    ".xls",
    ".xlsx",
    ".ppt",
    ".pptx",
}
MAX_MODULE_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_TOTAL_ATTACHMENT_SIZE = 25 * 1024 * 1024  # 25 MB


def validate_file_content_signature(file_obj, extension):
    """
    Validate that the file header matches its extension signature.
    Reject executable, script, or mismatched content disguised with an allowed extension.
    """
    pos = file_obj.tell()
    header = file_obj.read(512)
    file_obj.seek(pos)

    if not header:
        raise serializers.ValidationError("The uploaded file is empty.")

    # 1. Reject dangerous executable / script signatures
    if header.startswith(b"MZ"):
        raise serializers.ValidationError("Executable files (PE/MZ) are not permitted.")
    if header.startswith(b"\x7fELF"):
        raise serializers.ValidationError("Binary executable files (ELF) are not permitted.")
    if header.startswith(b"\xca\xfe\xba\xbe"):
        raise serializers.ValidationError("Compiled Java class bytecode is not permitted.")
    if header.startswith(b"#!"):
        raise serializers.ValidationError("Executable script files are not permitted.")

    # 2. Verify signature for specific file format
    ext = extension.lower()
    if ext == ".pdf":
        if not header.startswith(b"%PDF-"):
            raise serializers.ValidationError("File content does not match a valid PDF document.")
    elif ext == ".png":
        if not header.startswith(b"\x89PNG\r\n\x1a\n"):
            raise serializers.ValidationError("File content does not match a valid PNG image.")
    elif ext in {".jpg", ".jpeg"}:
        if not header.startswith(b"\xff\xd8\xff"):
            raise serializers.ValidationError("File content does not match a valid JPEG image.")
    elif ext in {".docx", ".xlsx", ".pptx"}:
        if not (
            header.startswith(b"PK\x03\x04")
            or header.startswith(b"PK\x05\x06")
            or header.startswith(b"PK\x07\x08")
        ):
            raise serializers.ValidationError(
                f"File content does not match a valid modern Office document ({ext})."
            )
    elif ext in {".doc", ".xls", ".ppt"}:
        is_ole = header.startswith(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1")
        is_zip = header.startswith(b"PK\x03\x04")
        if not (is_ole or is_zip):
            raise serializers.ValidationError(
                f"File content does not match a valid Office document ({ext})."
            )
    elif ext == ".txt":
        if b"\x00" in header:
            raise serializers.ValidationError("Text file contains binary or invalid characters.")
        try:
            header.decode("utf-8")
        except UnicodeDecodeError:
            try:
                header.decode("latin-1")
            except Exception:
                raise serializers.ValidationError("Text file content could not be decoded as text.")


class AssignmentModuleSummarySerializer(serializers.ModelSerializer):
    target_class_display = serializers.CharField(
        source="get_target_class_display",
        read_only=True,
    )
    subject_name = serializers.CharField(
        source="subject.name",
        read_only=True,
    )

    class Meta:
        model = AssignmentModule
        fields = [
            "id",
            "title",
            "target_class",
            "target_class_display",
            "subject",
            "subject_name",
            "filename",
            "file_size",
            "created_at",
        ]


class AssignmentModuleSerializer(serializers.ModelSerializer):
    target_class_display = serializers.CharField(
        source="get_target_class_display",
        read_only=True,
    )
    subject_name = serializers.CharField(
        source="subject.name",
        read_only=True,
    )
    created_by_username = serializers.CharField(
        source="created_by.username",
        read_only=True,
    )
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = AssignmentModule
        fields = [
            "id",
            "title",
            "description",
            "target_class",
            "target_class_display",
            "subject",
            "subject_name",
            "file",
            "filename",
            "file_size",
            "file_type",
            "is_active",
            "created_by",
            "created_by_username",
            "created_at",
            "updated_at",
            "download_url",
        ]
        read_only_fields = [
            "id",
            "filename",
            "file_size",
            "file_type",
            "is_active",
            "created_by",
            "created_at",
            "updated_at",
            "download_url",
        ]
        extra_kwargs = {
            "file": {"write_only": True},
        }

    def get_download_url(self, obj):
        request = self.context.get("request")
        path = f"/api/admin2/modules/{obj.id}/download/"
        if request:
            return request.build_absolute_uri(path)
        return path

    def validate_file(self, file_obj):
        import os
        filename = (file_obj.name or "").lower()
        if "." not in filename:
            raise serializers.ValidationError("File must have a valid extension.")
        ext = "." + filename.rsplit(".", 1)[1]
        if ext not in ALLOWED_MODULE_EXTENSIONS:
            raise serializers.ValidationError(
                f"Unsupported file format '{ext}'. Allowed types: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, PNG, JPG, JPEG."
            )
        if file_obj.size > MAX_MODULE_FILE_SIZE:
            raise serializers.ValidationError(
                f"File size ({file_obj.size / (1024 * 1024):.1f} MB) exceeds maximum allowed size of 10 MB."
            )
        validate_file_content_signature(file_obj, ext)
        return file_obj

    def create(self, validated_data):
        file_obj = validated_data.get("file")
        if file_obj:
            import os
            validated_data["filename"] = file_obj.name
            validated_data["file_size"] = file_obj.size
            validated_data["file_type"] = (
                getattr(file_obj, "content_type", "")
                or os.path.splitext(file_obj.name)[1].lower()
            )
        return super().create(validated_data)


class VolunteerAssignmentSerializer(serializers.ModelSerializer):
    volunteer_name = serializers.CharField(
        source="volunteer.name",
        read_only=True,
    )

    volunteer_user_id = serializers.CharField(
        source="volunteer.user_id",
        read_only=True,
    )

    # Human-readable volunteer subject
    volunteer_subject = serializers.CharField(
        source="volunteer.subject.name",
        read_only=True,
    )

    volunteer_email = serializers.EmailField(
        source="volunteer.email",
        read_only=True,
    )

    task_display = serializers.CharField(
        source="get_task_display",
        read_only=True,
    )

    assigned_class_display = serializers.CharField(
        source="get_assigned_class_display",
        read_only=True,
    )

    modules = AssignmentModuleSummarySerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = VolunteerAssignment

        fields = [
            "id",
            "volunteer",
            "volunteer_name",
            "volunteer_user_id",
            "volunteer_subject",
            "volunteer_email",
            "assignment_date",
            "assigned_class",
            "assigned_class_display",
            "task",
            "task_display",
            "instruction",
            "attachment",
            "homework_attachment",
            "modules",
            "sender_email",
            "email_status",
            "email_sent_at",
            "email_error",
            "created_by",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "assignment_date",
            "sender_email",
            "email_status",
            "email_sent_at",
            "email_error",
            "created_by",
            "created_at",
            "updated_at",
        ]


class ModuleIdsField(serializers.Field):
    def to_internal_value(self, data):
        if not data:
            return []
        import json
        if isinstance(data, list):
            raw_list = data
        elif isinstance(data, str):
            data = data.strip()
            if not data:
                return []
            if data.startswith("[") and data.endswith("]"):
                try:
                    raw_list = json.loads(data)
                except Exception:
                    raise serializers.ValidationError("Invalid JSON list for module_ids.")
            else:
                raw_list = [x.strip() for x in data.split(",") if x.strip()]
        else:
            raw_list = [data]

        clean_ids = []
        for item in raw_list:
            try:
                clean_ids.append(int(item))
            except (ValueError, TypeError):
                raise serializers.ValidationError(f"Invalid module ID: {item}")
        return clean_ids

    def to_representation(self, value):
        return value


class SendAssignmentSerializer(serializers.Serializer):
    volunteer = serializers.PrimaryKeyRelatedField(
        queryset=Teacher.objects.all()
    )

    assigned_class = serializers.ChoiceField(
        choices=VolunteerAssignment.CLASS_CHOICES
    )

    task = serializers.ChoiceField(
        choices=VolunteerAssignment.TASK_CHOICES
    )

    instruction = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
    )

    attachment = serializers.FileField(
        required=False,
        allow_null=True,
    )

    homework_attachment = serializers.FileField(
        required=False,
        allow_null=True,
    )

    module_ids = ModuleIdsField(
        required=False,
        default=list,
    )

    def validate_volunteer(self, volunteer):
        """
        Validate that the volunteer:
        1. Is not removed.
        2. Has a registered email.
        3. Is available on tomorrow's weekday.
        4. Does not already have an assignment tomorrow.

        Admin 2 assigns volunteers a day ahead of time, so every check
        here targets tomorrow's date, matching SendAssignmentView.
        """

        # -----------------------------------------
        # 1. Check volunteer account status
        # -----------------------------------------
        account_status = VolunteerAccountStatus.objects.filter(
            volunteer=volunteer
        ).first()

        if (
            account_status
            and account_status.status == "REMOVED"
        ):
            raise serializers.ValidationError(
                "This volunteer has been removed and cannot be assigned."
            )

        # -----------------------------------------
        # 2. Volunteer must have an email
        # -----------------------------------------
        if not volunteer.email:
            raise serializers.ValidationError(
                "This volunteer does not have a registered email address."
            )

        # -----------------------------------------
        # 3. Get tomorrow's date from backend
        # -----------------------------------------
        target_date = timezone.localdate() + timedelta(days=1)

        weekday = target_date.strftime("%A")

        # -----------------------------------------
        # 4. Read volunteer free days safely
        # -----------------------------------------
        free_days = volunteer.free_days or []

        if isinstance(free_days, str):
            try:
                import json

                free_days = json.loads(free_days)
            except (TypeError, ValueError):
                free_days = []

        if not isinstance(free_days, list):
            free_days = []

        # -----------------------------------------
        # 5. Sunday is not allowed
        # -----------------------------------------
        if weekday == "Sunday":
            raise serializers.ValidationError(
                "Volunteer assignments are not allowed on Sunday."
            )

        # -----------------------------------------
        # 6. Check volunteer availability
        # -----------------------------------------
        if weekday not in free_days:
            raise serializers.ValidationError(
                f"This volunteer is not available on {weekday}."
            )

        # -----------------------------------------
        # 7. Prevent duplicate daily assignment
        # -----------------------------------------
        daily_status = DailySchoolStatus.objects.filter(
            date=target_date
        ).first()

        if not daily_status:
            raise serializers.ValidationError(
                "Please select Regular Class in tomorrow's school status before assigning a volunteer."
            )

        if daily_status.status != "REGULAR_CLASS":
            raise serializers.ValidationError(
                "Volunteer assignments are allowed only when tomorrow's status is Regular Class."
            )

        if VolunteerAssignment.objects.filter(
            volunteer=volunteer,
            assignment_date=target_date,
        ).exists():
            raise serializers.ValidationError(
                "This volunteer already has an assignment for tomorrow."
            )

        return volunteer

    def validate_attachment(self, file):
        if not file:
            return file

        # -----------------------------------------
        # Maximum file size: 10 MB
        # -----------------------------------------
        if file.size > 10 * 1024 * 1024:
            raise serializers.ValidationError(
                "Attachment must be 10 MB or smaller."
            )

        # -----------------------------------------
        # Allowed file extensions
        # -----------------------------------------
        allowed = {
            ".pdf",
            ".png",
            ".jpg",
            ".jpeg",
            ".doc",
            ".docx",
            ".txt",
            ".xls",
            ".xlsx",
        }

        filename = file.name.lower()

        if "." not in filename:
            raise serializers.ValidationError(
                "Invalid file extension."
            )

        extension = "." + filename.rsplit(
            ".",
            1
        )[1]

        if extension not in allowed:
            raise serializers.ValidationError(
                "Unsupported attachment type."
            )

        validate_file_content_signature(file, extension)

        return file

    def validate_homework_attachment(self, file):
        if not file:
            return file

        if file.size > 10 * 1024 * 1024:
            raise serializers.ValidationError(
                "Homework attachment must be 10 MB or smaller."
            )

        allowed = {
            ".pdf",
            ".png",
            ".jpg",
            ".jpeg",
            ".doc",
            ".docx",
            ".txt",
            ".xls",
            ".xlsx",
        }

        filename = file.name.lower()
        if "." not in filename:
            raise serializers.ValidationError(
                "Invalid homework file extension."
            )

        extension = "." + filename.rsplit(".", 1)[1]
        if extension not in allowed:
            raise serializers.ValidationError(
                "Unsupported homework attachment type."
            )

        validate_file_content_signature(file, extension)

        return file

    def validate_module_ids(self, module_ids):
        if not module_ids:
            return []
        found_modules = list(
            AssignmentModule.objects.filter(id__in=module_ids, is_active=True)
        )
        found_ids = {m.id for m in found_modules}
        missing_ids = set(module_ids) - found_ids
        if missing_ids:
            raise serializers.ValidationError(
                f"The following modules were not found or are inactive: {sorted(list(missing_ids))}"
            )
        return found_modules

    def validate(self, attrs):
        task = attrs.get("task")
        module_ids = attrs.get("module_ids", [])

        # If task is CHECKING and module_ids was explicitly selected, they are attached.
        # But checking volunteers must not receive teaching modules unless explicitly selected.

        total_size = 0
        attachment = attrs.get("attachment")
        if attachment:
            total_size += getattr(attachment, "size", 0)

        homework = attrs.get("homework_attachment")
        if homework:
            total_size += getattr(homework, "size", 0)

        for mod in module_ids:
            total_size += mod.file_size

        if total_size > MAX_TOTAL_ATTACHMENT_SIZE:
            raise serializers.ValidationError(
                f"Total attachments size ({total_size / (1024 * 1024):.1f} MB) exceeds maximum allowed limit of 25 MB."
            )

        return attrs


class XPTransactionSerializer(serializers.ModelSerializer):
    volunteer_name = serializers.CharField(
        source="volunteer.name",
        read_only=True,
    )

    # Human-readable volunteer subject
    volunteer_subject = serializers.CharField(
        source="volunteer.subject.name",
        read_only=True,
    )

    class Meta:
        model = VolunteerXPTransaction

        fields = [
            "id",
            "volunteer",
            "volunteer_name",
            "volunteer_subject",
            "points",
            "source",
            "reason",
            "attendance",
            "created_by",
            "created_at",
        ]


class ManualXPSerializer(serializers.Serializer):
    volunteer = serializers.PrimaryKeyRelatedField(
        queryset=Teacher.objects.all()
    )

    points = serializers.IntegerField()

    reason = serializers.CharField(
        required=True,
        allow_blank=False,
    )

    def validate_points(self, value):
        if value == 0:
            raise serializers.ValidationError(
                "XP adjustment cannot be zero."
            )

        return value


class VolunteerCautionSerializer(serializers.ModelSerializer):
    volunteer_name = serializers.CharField(
        source="volunteer.name",
        read_only=True,
    )

    volunteer_user_id = serializers.CharField(
        source="volunteer.user_id",
        read_only=True,
    )

    # Human-readable volunteer subject
    volunteer_subject = serializers.CharField(
        source="volunteer.subject.name",
        read_only=True,
    )

    volunteer_email = serializers.EmailField(
        source="volunteer.email",
        read_only=True,
    )

    class Meta:
        model = VolunteerCaution

        fields = [
            "id",
            "volunteer",
            "volunteer_name",
            "volunteer_user_id",
            "volunteer_subject",
            "volunteer_email",
            "status",
            "absence_streak",
            "caution_date",
            "email_sent",
            "email_sent_at",
            "note",
            "resolved_at",
            "resolved_by",
            "created_at",
            "updated_at",
        ]


class VolunteerAccountStatusSerializer(
    serializers.ModelSerializer
):
    volunteer_name = serializers.CharField(
        source="volunteer.name",
        read_only=True,
    )

    volunteer_user_id = serializers.CharField(
        source="volunteer.user_id",
        read_only=True,
    )

    # Human-readable volunteer subject
    volunteer_subject = serializers.CharField(
        source="volunteer.subject.name",
        read_only=True,
    )

    class Meta:
        model = VolunteerAccountStatus

        fields = [
            "id",
            "volunteer",
            "volunteer_name",
            "volunteer_user_id",
            "volunteer_subject",
            "status",
            "removed_at",
            "removed_by",
            "removal_reason",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "removed_at",
            "removed_by",
            "updated_at",
        ]


class AccessRequestSerializer(
    serializers.ModelSerializer
):
    volunteer_name = serializers.CharField(
        source="volunteer.name",
        read_only=True,
    )

    volunteer_user_id = serializers.CharField(
        source="volunteer.user_id",
        read_only=True,
    )

    # Human-readable volunteer subject
    volunteer_subject = serializers.CharField(
        source="volunteer.subject.name",
        read_only=True,
    )

    volunteer_email = serializers.EmailField(
        source="volunteer.email",
        read_only=True,
    )

    class Meta:
        model = VolunteerAccessRequest

        fields = [
            "id",
            "volunteer",
            "volunteer_name",
            "volunteer_user_id",
            "volunteer_subject",
            "volunteer_email",
            "status",
            "message",
            "requested_at",
            "decided_at",
            "decided_by",
            "decision_note",
        ]

        read_only_fields = [
            "id",
            "status",
            "requested_at",
            "decided_at",
            "decided_by",
        ]