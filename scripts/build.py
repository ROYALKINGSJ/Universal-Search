#!/usr/bin/env python3
"""Discover links/**/resource.json and build a portable static homepage. No dependencies."""
import html
import json
import math
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
COLORS = {'orange', 'green', 'blue', 'purple'}
ICONS = {'papers', 'calendar', 'book', 'link', 'code', 'globe'}


def load_resources(folder):
    resources = []
    errors = []
    for path in sorted(folder.rglob('resource.json')):
        try:
            if path.is_symlink() or any(p.is_symlink() for p in path.parents if p != folder.parent):
                raise ValueError('symlinks are not supported')
            data = json.loads(path.read_text(encoding='utf-8-sig'))
            if not isinstance(data, dict):
                raise ValueError('must be a JSON object')
            for key in ('enabled', 'featured'):
                if key in data and not isinstance(data[key], bool):
                    raise ValueError(f'{key} must be true or false')
            if data.get('enabled') is False:
                continue
            for key in ('name', 'url', 'description'):
                if not isinstance(data.get(key), str) or not data[key].strip():
                    raise ValueError(f'{key} must be a non-empty string')
            url = data['url'].strip()
            parts = urlsplit(url)
            if parts.scheme not in ('http', 'https') or not parts.hostname or parts.username or parts.password or any(c.isspace() for c in url) or '\\' in url:
                raise ValueError('url must be an absolute http(s) URL without credentials, spaces, or backslashes')
            parts.port  # Validate any explicit port.
            for key in ('category', 'credit', 'action'):
                if key in data and (not isinstance(data[key], str) or not data[key].strip()):
                    raise ValueError(f'{key} must be a non-empty string when provided')
            tags = data.get('tags', [])
            if not isinstance(tags, list) or any(not isinstance(t, str) or not t.strip() for t in tags):
                raise ValueError('tags must be an array of non-empty strings')
            order = data.get('order', 100)
            if isinstance(order, bool) or not isinstance(order, (float, int)) or not math.isfinite(order):
                raise ValueError('order must be a finite number')
            color = data.get('color', 'orange')
            icon = data.get('icon', 'link')
            if color not in COLORS:
                raise ValueError(f'color must be one of: {", ".join(sorted(COLORS))}')
            if icon not in ICONS:
                raise ValueError(f'icon must be one of: {", ".join(sorted(ICONS))}')
            resources.append({
                'id': path.parent.relative_to(folder).as_posix(),
                'name': data['name'].strip(), 'url': url, 'description': data['description'].strip(),
                'category': data.get('category', 'General').strip(), 'tags': [t.strip() for t in tags],
                'icon': icon, 'color': color, 'credit': data.get('credit', '').strip(),
                'action': data.get('action', 'Open resource').strip(),
                'order': order, 'featured': data.get('featured', False)
            })
        except (ValueError, TypeError, OSError) as exc:
            errors.append(f'{path.relative_to(folder)}: {exc}')
    if errors:
        raise ValueError('Resource validation failed:\n' + '\n'.join(errors))
    return sorted(resources, key=lambda r: (r['order'], r['name'].casefold(), r['id']))


def safe_json(data):
    # Prevent metadata from breaking out of the inert JSON script element.
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('&', '\\u0026').replace('<', '\\u003c').replace('>', '\\u003e').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def build(root=ROOT):
    resources = load_resources(root / 'links')
    page = (root / 'src/index.html').read_text(encoding='utf-8')
    substitutions = {
        '/*__STYLES__*/': (root / 'src/styles.css').read_text(encoding='utf-8'),
        '/*__APP__*/': (root / 'src/app.js').read_text(encoding='utf-8'),
        '/*__DATA__*/': safe_json(resources),
        '<!--__NOSCRIPT__-->': ''.join(f'<li><a href="{html.escape(r["url"], quote=True)}">{html.escape(r["name"])}</a></li>' for r in resources),
    }
    for marker, content in substitutions.items():
        if page.count(marker) != 1:
            raise ValueError(f'Expected exactly one template marker: {marker}')
        page = page.replace(marker, content)
    target = root / '_site'
    if target.exists():
        shutil.rmtree(target)
    target.mkdir()
    (target / 'index.html').write_text(page, encoding='utf-8')
    (target / '.nojekyll').write_text('', encoding='utf-8')
    (target / 'resources.json').write_text(json.dumps(resources, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    # This copy is convenient for a double-click preview; deployed output always comes from _site.
    (root / 'index.html').write_text(page, encoding='utf-8')
    print(f'Built {len(resources)} resources into index.html and _site/')


if __name__ == '__main__':
    try:
        build()
    except (ValueError, OSError) as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
