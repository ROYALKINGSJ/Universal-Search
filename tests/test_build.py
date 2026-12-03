import importlib.util
import json
import tempfile
import shutil
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('build', Path(__file__).resolve().parents[1] / 'scripts/build.py')
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)

class ResourceBuildTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.addCleanup(self.temp.cleanup)

    def add(self, folder, **changes):
        data = dict(name='Example', url='https://example.com/', description='A useful tool')
        data.update(changes)
        path = self.root / folder / 'resource.json'
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data), encoding='utf-8')
        return path

    def test_recursive_discovery_sorting_and_disabled_resources(self):
        self.add('nested/second', name='Later', order=2)
        self.add('first', name='First', order=1, category='New category')
        self.add('hidden', enabled=False)
        resources = build.load_resources(self.root)
        self.assertEqual([r['id'] for r in resources], ['first', 'nested/second'])
        self.assertEqual(resources[0]['category'], 'New category')

    def test_unsafe_urls_and_bad_metadata_fail_with_filename(self):
        for changes in [dict(url='javascript:alert(1)'), dict(url='https://user:secret@example.com'), dict(tags='notes'), dict(enabled='false'), dict(order=float('nan')), dict(url='https://example.com:bad')]:
            with self.subTest(changes=changes):
                self.add('bad', **changes)
                with self.assertRaisesRegex(ValueError, 'bad/resource.json'):
                    build.load_resources(self.root)

    def test_json_cannot_close_script_element(self):
        name = '</script><script>alert(1)</script>&'
        serialized = build.safe_json([dict(name=name)])
        self.assertNotIn('<', serialized)
        self.assertEqual(json.loads(serialized)[0]['name'], name)

    def test_removed_folder_disappears(self):
        path = self.add('temporary')
        self.assertEqual(len(build.load_resources(self.root)), 1)
        path.unlink()
        self.assertEqual(build.load_resources(self.root), [])

    def test_complete_build_addition_and_removal(self):
        shutil.copytree(build.ROOT / 'src', self.root / 'src')
        self.add('links/new-tool', name='New searchable tool', category='New category')
        build.build(self.root)
        output = (self.root / '_site/index.html').read_text(encoding='utf-8')
        self.assertIn('New searchable tool', output)
        self.assertNotIn('/*__DATA__*/', output)
        self.assertNotIn('/*__APP__*/', output)
        self.assertEqual((self.root / 'index.html').read_bytes(), (self.root / '_site/index.html').read_bytes())
        (self.root / 'links/new-tool/resource.json').unlink()
        build.build(self.root)
        self.assertEqual(json.loads((self.root / '_site/resources.json').read_text()), [])
        self.assertNotIn('New searchable tool', (self.root / '_site/index.html').read_text())

    def test_invalid_json_stops_build(self):
        path = self.add('broken')
        path.write_text('{"name":', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'broken/resource.json'):
            build.load_resources(self.root)

if __name__ == '__main__':
    unittest.main()
