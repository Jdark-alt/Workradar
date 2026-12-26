# Prints the PRD and AI workflow pages to PDF.
import pathlib
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).parent
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page()
    for src, out in (('prd', 'WorkRadar PRD'), ('ai', 'WorkRadar AI Workflow')):
        g.goto((here / f'{src}.html').as_uri()); g.evaluate('document.fonts.ready')
        g.pdf(path=str(here.parent / f'{out}.pdf'), prefer_css_page_size=True, print_background=True)
