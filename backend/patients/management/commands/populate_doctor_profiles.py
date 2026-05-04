from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from patients.models import PatientProfile
from doctors.models import DoctorProfile

User = get_user_model()

class Command(BaseCommand):
    help = 'Populate supervising_doctor_profile for existing patients by matching doctor names'

    def handle(self, *args, **options):
        patients = PatientProfile.objects.filter(supervising_doctor__isnull=False, supervising_doctor_profile__isnull=True)
        updated_count = 0
        failed_count = 0

        for patient in patients:
            doctor_name = patient.supervising_doctor.strip()
            if not doctor_name:
                continue

            try:
                # Try to find the doctor by full_name, preferring approved doctors
                doctor_users = User.objects.filter(full_name=doctor_name, is_doctor=True)
                
                if not doctor_users.exists():
                    raise User.DoesNotExist()
                
                # Prefer approved doctor profiles
                doctor_profile = None
                for doctor_user in doctor_users:
                    try:
                        profile = DoctorProfile.objects.get(user=doctor_user, is_approved=True)
                        doctor_profile = profile
                        break
                    except DoctorProfile.DoesNotExist:
                        continue
                
                # If no approved doctor found, take any doctor profile
                if not doctor_profile:
                    doctor_profile = DoctorProfile.objects.get(user__in=doctor_users)
                
                patient.supervising_doctor_profile = doctor_profile
                patient.save()
                updated_count += 1
                self.stdout.write(self.style.SUCCESS(f'Updated patient {patient.user.username} with doctor {doctor_name}'))
            except (User.DoesNotExist, DoctorProfile.DoesNotExist):
                failed_count += 1
                self.stdout.write(self.style.WARNING(f'Could not find doctor {doctor_name} for patient {patient.user.username}'))

        self.stdout.write(self.style.SUCCESS(f'Successfully updated {updated_count} patients. Failed to update {failed_count} patients.'))

