"""Package verified Task Packing builds with only the Python standard library."""
import base64
import gzip
import hashlib
import json
import os
import re
from datetime import datetime
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
REPO = "ttomohisa/htmlapps-task-packing"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def package():
    config = json.loads((ROOT / "app.config.json").read_bytes())
    version = config["version"]
    check(re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}", version), "Invalid version")
    tag = "v" + version
    prefix = "htmlapps-task-packing-" + tag
    notes = "docs/releases/" + tag + ".md"
    html = (DIST / "index.html").read_bytes()
    wrapper = (DIST / "index.self-extract.html").read_bytes()
    manifest = json.loads((DIST / "dependency-manifest.json").read_bytes())
    hashes = json.loads((DIST / "self-extract-manifest.json").read_bytes())
    check(manifest["app"] == {"slug": "task-packing", "name": "Task Packing", "version": version},
          "Wrong Task Packing build")
    check(manifest["licenseText"] == (ROOT / "LICENSE").read_text(encoding="utf-8").strip(),
          "License differs from build")
    for key, expected in [(b"APP_CONFIG", config), (b"BUILD_MANIFEST", manifest)]:
        match = re.search(rb"const " + key + rb" = (.+);", html)
        check(match and json.loads(match[1]) == expected, "Embedded metadata mismatch: " + key.decode())
    # The committed download cannot embed its own SHA. Check each About
    # value against the corresponding build, then compare every other byte.
    def normalized(data, revision):
        data = data.replace(b"\r\n", b"\n")
        stamp = re.findall(rb'"generatedAtUtc":"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d+Z)"', data)
        check(len(stamp) == 1, "Expected a single UTC build timestamp")
        built = b'data-built="' + stamp[0][:16].replace(b"T", b" ") + b' UTC"'
        project = ("https://github.com/" + REPO).encode()
        source = project + (b"/tree/" + revision.encode() if revision else b"")
        attr = b'data-revision="' + revision.encode() + b'"'
        def link(url):
            return b'<a data-bk-source href="' + url + b'" rel="noopener noreferrer" target="_blank">' + url + b'</a>'
        check(data.count(built) == data.count(attr) == data.count(link(source)) == 1,
              "Invalid build identity in application information")
        return (data.replace(built, b'data-built=""').replace(attr, b'data-revision=""')
                .replace(link(source), link(project)).replace(stamp[0], b"__BUILD_UTC__", 1))

    revision = os.getenv("GITHUB_SHA") if os.getenv("GITHUB_ACTIONS") == "true" else ""
    if not revision and b'data-revision=""' not in html:
        from subprocess import check_output
        revision = check_output(["git", "rev-parse", "HEAD"], cwd=ROOT).decode().strip()
    check(normalized(html, revision) == normalized((ROOT / "task-packing.html").read_bytes(), ""),
          "Rebuild the checked-in task-packing.html from dist/index.html")
    payload = re.search(rb'id="self-extract-payload"[^>]*>([^<]+)</script>', wrapper)
    compressed = base64.b64decode(payload[1], validate=True)
    check(gzip.decompress(compressed) == html, "Self-extract payload differs from readable HTML")
    for key, data in [("source", html), ("compressedPayload", compressed), ("output", wrapper)]:
        check(hashes[key]["sha256"] == sha(data) and hashes[key]["bytes"] == len(data),
              "Self-extract manifest mismatch: " + key)

    commit, run = os.getenv("GITHUB_SHA"), os.getenv("GITHUB_RUN_ID")
    if os.getenv("GITHUB_ACTIONS") == "true":
        check(re.fullmatch("[0-9a-f]{40}", commit or "") and (run or "").isdigit(), "Missing CI identity")
    release = {"repository": REPO, "tag": tag, "version": version, "commit": commit,
               "ci": f"https://github.com/{REPO}/actions/runs/{run}" if run else None,
               "htmlSha256": sha(html)}
    # Keep the existing ZIP layout and include the filename used in README-FIRST.
    entries = {name: (ROOT / name).read_bytes() for name in [
        "README-FIRST.txt", "README.md", "README.ja.md", "CHANGELOG.md", "LICENSE",
        "THIRD_PARTY_NOTICES.md", "APP_SPEC.md", "CONTRIBUTING.md", "VERIFY_OFFLINE.md",
        "assets/screenshot.png", "assets/screenshot-en.png", "app.config.json", "dependencies.json",
        "schemas/app-config.schema.json", "schemas/dependencies.schema.json", notes]}
    entries.update({name: (DIST / name).read_bytes() for name in [
        "dependency-manifest.json", "self-extract-manifest.json", "build-size-report.json"]})
    entries.update({"index.html": html, "task-packing.html": html, "index.self-extract.html": wrapper,
                    "RELEASE.json": (json.dumps(release, indent=2) + "\n").encode()})
    check(entries[notes].startswith(f"# Task Packing {tag}\n".encode()), "Wrong release notes")
    check(all(entries.values()), "Empty ZIP entry")
    for doc in ["README.md", "README.ja.md"]:
        for target in re.findall(r"\]\(([^)]+)\)", entries[doc].decode()):
            if not target.startswith(("https:", "http:", "#")):
                check(target.partition("#")[0] in entries, f"Missing {doc} link: {target}")

    output = DIST / "release"
    output.mkdir(exist_ok=True)
    downloads = [output / (prefix + suffix) for suffix in (".html", ".self-extract.html", ".zip")]
    downloads[0].write_bytes(html)
    downloads[1].write_bytes(wrapper)
    # No filesystem mtimes or absolute paths: rerunning the same push reproduces the ZIP.
    date = datetime.fromisoformat(manifest["generatedAtUtc"][:19]).timetuple()[:6]
    with ZipFile(downloads[2], "w") as archive:
        for name, content in entries.items():
            archive.writestr(ZipInfo(name, date), content, compress_type=ZIP_DEFLATED)
    with ZipFile(downloads[2]) as archive:
        check(archive.namelist() == list(entries) and all(archive.read(k) == v for k, v in entries.items()),
              "ZIP verification failed")
    sums = "".join(f"{sha(path.read_bytes())}  {path.name}\n" for path in downloads).encode()
    checksum = output / "SHA256SUMS.txt"
    checksum.write_bytes(sums)
    check(set(output.iterdir()) == set(downloads + [checksum]), "Unexpected files in dist/release")
    if os.getenv("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as handle:
            print("digest=" + sha(sums), file=handle)
    print(f"Verified {tag}: {len(entries)} ZIP entries; SHA256SUMS.txt: {sha(sums)}")


if __name__ == "__main__":
    package()
