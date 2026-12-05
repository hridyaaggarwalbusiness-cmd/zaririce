"""Check the live six-stage storefront without writing business data."""
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in (390, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900}, ignore_https_errors=True)
        page.goto("https://zari-rice.web.app/", wait_until="domcontentloaded")
        expect(page.locator("#image-loader")).to_be_hidden(timeout=60000)
        steps = page.locator(".cx-step button")
        expect(steps).to_have_count(6)
        for index in range(6):
            steps.nth(index).evaluate("button => button.click()")
            expect(page.locator("#cxCount")).to_have_text(f"0{index + 1} / 06")
            expect(steps.nth(index)).to_have_attribute("aria-pressed", "true")
            expect(page.locator(".cx-shot.active")).to_have_count(1)
            assert page.locator(".cx-shot").nth(index).evaluate("shot => shot.matches('.active')")
        page.locator("#collection").evaluate("section => section.scrollIntoView({behavior:'instant'})")
        expect(page.locator("#collection")).to_be_in_viewport()
        print(f"Passed six stages and collection navigation at {width}px")
        page.close()
    browser.close()
