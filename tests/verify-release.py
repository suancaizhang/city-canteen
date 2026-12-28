from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from tempfile import NamedTemporaryFile
import sys
import hashlib, json

root = Path(__file__).resolve().parent.parent
artifact = root / 'artifacts' / '城市小食堂-十八城烟火-中英双语-小红书小工具.zip'
build = root / 'minitool-dist'
def verify(candidate):
    with ZipFile(candidate) as archive:
        allowed = {'.jpg', '.css', '.gif', '.svg', '.png', '.js', '.jpeg', '.json', '.html', '.woff2', '.webp', '.woff'}
        for name in archive.namelist():
            assert Path(name).suffix in allowed, 'Unsupported upload file: ' + name
        assert archive.testzip() is None
        names = archive.namelist()
        assert sorted(names) == sorted(p.relative_to(build).as_posix() for p in build.rglob('*') if p.is_file())
        for name in names:
            assert archive.read(name) == (build / name).read_bytes(), name
        assert names.count('index.html') == 1
        assert len([n for n in names if n.endswith('.html')]) == 1
    assert candidate.stat().st_size <= 10 * 1024 * 1024
    return names

if '--pack' in sys.argv:
    with NamedTemporaryFile(dir=artifact.parent, delete=False, suffix='.zip') as staging:
        candidate = Path(staging.name)
    try:
        with ZipFile(candidate, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
            for file in sorted(build.rglob('*')):
                if file.is_file():
                    archive.write(file, file.relative_to(build).as_posix())
        names = verify(candidate)
        candidate.replace(artifact)
    finally:
        if candidate.exists():
            candidate.unlink()
else:
    names = verify(artifact)
report = {'artifact': str(artifact), 'bytes': artifact.stat().st_size,
          'MiB': round(artifact.stat().st_size / 1048576, 4),
          'sha256': hashlib.sha256(artifact.read_bytes()).hexdigest(),
          'entries': names, 'crcPassed': True, 'exactMatchToAuditedBuild': True}
(root / 'artifacts' / 'eighteen-city-package-qa.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({k: v for k, v in report.items() if k != 'entries'}, ensure_ascii=True))
