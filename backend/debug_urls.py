import os
import django
from django.urls import get_resolver

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

def show_urls(url_patterns, depth=0):
    for pattern in url_patterns:
        if hasattr(pattern, 'url_patterns'):
            print('  ' * depth + f"Prefix: {pattern.pattern}")
            show_urls(pattern.url_patterns, depth + 1)
        else:
            print('  ' * depth + f"Pattern: {pattern.pattern} -> {pattern.callback.__name__}")

resolver = get_resolver()
print("Registered URL Patterns:")
show_urls(resolver.url_patterns)
