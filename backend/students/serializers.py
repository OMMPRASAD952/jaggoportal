from rest_framework import serializers

from .models import (
    Student,
    StudentHomework,
    StudentXPTransaction,
    StudentAccountStatus,
    StudentRegistrationReview,
)
from .utils import generate_student_roll_no


class StudentAccountStatusSerializer(serializers.ModelSerializer):
    removed_by_username = serializers.CharField(
        source="removed_by.username",
        read_only=True,
        default=None,
    )

    class Meta:
        model = StudentAccountStatus
        fields = [
            "status",
            "removed_at",
            "removed_by",
            "removed_by_username",
            "removal_reason",
            "updated_at",
        ]
        read_only_fields = fields


class StudentRegistrationReviewSerializer(serializers.ModelSerializer):
    matched_student_roll_no = serializers.CharField(
        source="matched_student.roll_no",
        read_only=True,
    )
    matched_student_name = serializers.CharField(
        source="matched_student.name",
        read_only=True,
    )
    matched_student_class = serializers.CharField(
        source="matched_student.student_class",
        read_only=True,
    )
    matched_student_school = serializers.CharField(
        source="matched_student.school_name",
        read_only=True,
    )
    decided_by_username = serializers.CharField(
        source="decided_by.username",
        read_only=True,
        default=None,
    )
    created_student_roll_no = serializers.CharField(
        source="created_student.roll_no",
        read_only=True,
        default=None,
    )

    class Meta:
        model = StudentRegistrationReview
        fields = [
            "id",
            "name",
            "student_class",
            "school_name",
            "matched_student",
            "matched_student_roll_no",
            "matched_student_name",
            "matched_student_class",
            "matched_student_school",
            "match_reasons",
            "status",
            "created_at",
            "decided_at",
            "decided_by",
            "decided_by_username",
            "decision_reason",
            "created_student",
            "created_student_roll_no",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "decided_at",
            "decided_by",
            "created_student",
        ]


class StudentRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student

        fields = [
            "roll_no",
            "name",
            "student_class",
            "group",
            "school_name",
            "created_at",
        ]

        read_only_fields = [
            "roll_no",
            "group",
            "created_at",
        ]

    def validate_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Student name is required."
            )

        return value

    def validate_school_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Student school name is required."
            )

        return value

    def create(self, validated_data):
        student_class = validated_data["student_class"]

        validated_data["roll_no"] = generate_student_roll_no(
            student_class
        )

        return Student.objects.create(
            **validated_data
        )
        
class StudentHomeworkCompletionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source="student.name",
        read_only=True,
    )
    roll_no = serializers.CharField(
        source="student.roll_no",
        read_only=True,
    )
    student_class = serializers.CharField(
        source="student.student_class",
        read_only=True,
    )
    group = serializers.CharField(
        source="student.group",
        read_only=True,
    )

    class Meta:
        model = StudentHomework
        fields = [
            "id",
            "student",
            "student_name",
            "roll_no",
            "student_class",
            "group",
            "assignment",
            "work_session",
            "status",
            "completed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "student",
            "student_name",
            "roll_no",
            "student_class",
            "group",
            "assignment",
            "work_session",
            "status",
            "completed_at",
            "created_at",
            "updated_at",
        ]
        
class StudentXPTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentXPTransaction
        fields = [
            "id",
            "points",
            "source",
            "reason",
            "homework",
            "created_by",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "points",
            "source",
            "reason",
            "homework",
            "created_by",
            "created_at",
        ]


class StudentXPSerializer(serializers.Serializer):
    student = serializers.SerializerMethodField()
    total_xp = serializers.IntegerField()
    transaction_count = serializers.IntegerField()
    transactions = StudentXPTransactionSerializer(many=True)

    def get_student(self, obj):
        student = obj["student"]

        return {
            "id": student.id,
            "roll_no": student.roll_no,
            "name": student.name,
            "student_class": student.student_class,
            "group": student.group,
            "school_name": student.school_name,
        }
        
class StudentLeaderboardSerializer(serializers.Serializer):
    rank = serializers.IntegerField()
    student_id = serializers.IntegerField()
    roll_no = serializers.CharField()
    name = serializers.CharField()
    student_class = serializers.CharField()
    group = serializers.CharField()
    school_name = serializers.CharField()
    total_xp = serializers.IntegerField()