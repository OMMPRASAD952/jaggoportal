from django.core.management.base import BaseCommand
from courses.models import Course, Subject


COURSES = [
    # B.Tech
    "B.Tech in Civil Engineering",
    "B.Tech in Mechanical Engineering",
    "B.Tech in Electrical Engineering",
    "B.Tech in Electrical and Electronics Engineering",
    "B.Tech in Electronics and Communication Engineering",
    "B.Tech in Computer Science and Engineering",
    "B.Tech in Computer Science and Information Technology",
    "B.Tech in CSE (Artificial Intelligence and Machine Learning)",
    "B.Tech in CSE (Data Science)",
    "B.Tech in CSE (Internet of Things)",
    "B.Tech in CSE (Cyber Security)",
    # Other Undergraduate
    "Bachelor of Computer Applications (BCA)",
    # Postgraduate
    "M.Tech in Structural Engineering",
    "M.Tech in Computer Science and Engineering",
    "M.Tech in Embedded System and VLSI Design",
    "M.Tech in Electric Vehicle Technology",
    "M.Tech in Machine Design and Robotics",
    "Master of Computer Applications (MCA)",
    "M.Sc. in Physics",
    "M.Sc. in Chemistry",
    "M.Sc. in Mathematics",
    # Research
    "PhD in General Sciences",
    "PhD in Engineering and Technology",
    "PhD in Humanities and Social Sciences",
]

SUBJECTS = [
    "Odia",
    "English",
    "Hindi",
    "Mathematics",
    "Science",
    "Social Science",
    "Sanskrit",
    "Computer Studies",
    "Environmental Studies (EVS)",
    "General Knowledge (GK)",
]


class Command(BaseCommand):
    help = "Populate official ITER courses/programs and school teaching subjects safely and repeatably."

    def handle(self, *args, **options):
        courses_created = 0
        courses_existing = 0

        self.stdout.write("Populating ITER Courses / Programs...")
        for name in COURSES:
            course, created = Course.objects.get_or_create(name=name)
            if created:
                courses_created += 1
                self.stdout.write(self.style.SUCCESS(f"  + Created course: {name} (ID: {course.id})"))
            else:
                courses_existing += 1
                self.stdout.write(f"  = Existing course skipped: {name} (ID: {course.id})")

        subjects_created = 0
        subjects_existing = 0

        self.stdout.write("\nPopulating Teaching Subjects...")
        for name in SUBJECTS:
            subject, created = Subject.objects.get_or_create(name=name)
            if created:
                subjects_created += 1
                self.stdout.write(self.style.SUCCESS(f"  + Created subject: {name} (ID: {subject.id})"))
            else:
                subjects_existing += 1
                self.stdout.write(f"  = Existing subject skipped: {name} (ID: {subject.id})")

        total_courses = Course.objects.count()
        total_subjects = Subject.objects.count()

        self.stdout.write(
            self.style.SUCCESS(
                f"\nSummary:\n"
                f"  Courses: {courses_created} created, {courses_existing} skipped as duplicate (Total in DB: {total_courses})\n"
                f"  Subjects: {subjects_created} created, {subjects_existing} skipped as duplicate (Total in DB: {total_subjects})\n"
            )
        )
