import os
import django
from django.urls import get_resolver

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

def show_urls(url_patterns, prefix=''):
    for pattern in url_patterns:
        if hasattr(pattern, 'url_patterns'):
            new_prefix = prefix + str(pattern.pattern)
            show_urls(pattern.url_patterns, new_prefix)
        else:
            full_path = prefix + str(pattern.pattern)
            if 'patients' in full_path:
                print(f"URL: {full_path} -> {pattern.callback.__name__}")

resolver = get_resolver()
print("Patients App URLs:")
show_urls(resolver.url_patterns)
