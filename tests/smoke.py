"""Exercise the standalone app in an isolated, offline Chromium profile."""
import json
import os
from pathlib import Path
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright, expect

APP = Path(__file__).resolve().parents[1] / "index.html"


def download(page, selector):
    with page.expect_download() as event:
        page.locator(selector).click()
    return event.value.path()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(offline=True)
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept() if dialog.type == "confirm" else dialog.dismiss())
    page.goto(APP.as_uri())
    field = page.locator("#inputTitle")
    label = "/sɛnfd̥/"
    field.fill(label)
    field.press("Tab")
    saved = download(page, "#exportButton")
    original = json.loads(saved.read_bytes())
    assert any(i["label"] == label for i in original["inputs"])
    field.fill("/test/")
    field.press("Tab")
    expect(field).to_have_value("/test/")
    page.locator("#fileInput").set_input_files({
        "name": "sample.json", "mimeType": "application/json", "buffer": saved.read_bytes()
    })
    expect(field).to_have_value(label)
    restored = json.loads(download(page, "#exportButton").read_bytes())
    assert restored["inputs"] == original["inputs"]
    assert restored["constraints"] == original["constraints"]
    svg = ElementTree.parse(download(page, '[data-export-image="svg"]')).getroot()
    assert svg.tag.endswith("}svg") and label in "".join(svg.itertext())
    png = download(page, '[data-export-image="png"]').read_bytes()
    assert png.startswith(b"\x89PNG\r\n\x1a\n") and b"IEND" in png
    assert not errors, errors
    browser.close()
    print("PASS: offline startup, IPA edit, JSON round-trip, SVG and PNG")
