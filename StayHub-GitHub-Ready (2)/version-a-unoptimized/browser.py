"""Repeatable home-page and search measurements.

Usage:
  python browser.py <label> [fast|slow|latency] [cold|warm] [runs]

Install:
  python -m pip install playwright
  python -m playwright install chromium

URL may be overridden with the URL environment variable.
Each run uses a fresh browser context. Warm mode primes the same context once
before the measured reload. Network profiles are applied before priming.
"""
import csv
import os
import statistics
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

NET = {
    "fast": None,
    "slow": (100, 1.5e6),       # added latency ms, download/upload bits per second
    "latency": (400, 10e6),
}
args = sys.argv[1:]
if not args:
    raise SystemExit("Usage: python browser.py <label> [fast|slow|latency] [cold|warm] [runs]")
label = args[0]
network = args[1] if len(args) > 1 else "fast"
cache_mode = args[2] if len(args) > 2 else "cold"
runs = int(args[3]) if len(args) > 3 else 30
if network not in NET:
    raise SystemExit(f"Unknown network profile: {network}")
if cache_mode not in ("cold", "warm") or runs < 1:
    raise SystemExit("Cache must be cold or warm and runs must be positive")

URL = os.environ.get("URL", "http://localhost:3003")
OUT = Path(os.environ.get("RESULTS_CSV", "results.csv"))
FIELDS = [
    "label", "network", "cache", "run", "navigation_load_ms",
    "api_data_received_ms", "cards_rendered_ms", "requests",
    "api_requests", "search_api_requests", "api_response_median_ms",
    "api_response_p95_ms", "total_encoded_bytes", "api_encoded_bytes",
    "images_before_scroll", "image_bytes_before_scroll",
    "images_after_scroll", "image_bytes_after_scroll", "not_modified",
    "console_errors",
]

with sync_playwright() as p:
    browser = p.chromium.launch()
    for run in range(1, runs + 1):
        context = browser.new_context(viewport={"width": 1366, "height": 768})
        page = context.new_page()
        cdp = context.new_cdp_session(page)
        cdp.send("Network.enable")

        if NET[network]:
            latency_ms, bits_per_second = NET[network]
            cdp.send("Network.emulateNetworkConditions", {
                "offline": False,
                "latency": latency_ms,
                "downloadThroughput": bits_per_second / 8,
                "uploadThroughput": bits_per_second / 8,
                "connectionType": "cellular3g" if network == "slow" else "cellular4g",
            })

        # Prime the same context for warm-cache runs, before attaching counters.
        if cache_mode == "warm":
            page.goto(URL, wait_until="networkidle")
            page.wait_for_timeout(300)

        request_urls = {}
        request_types = {}
        request_started = {}
        response_sizes = {}
        api_durations = []
        not_modified = []
        console_errors = []

        def on_request(event):
            rid = event["requestId"]
            url = event["request"]["url"]
            request_urls[rid] = url
            request_started[rid] = event.get("timestamp")

        def on_response(event):
            rid = event["requestId"]
            request_types[rid] = event.get("type", "")
            url = request_urls.get(rid, "")
            if "/api/" in url:
                started = request_started.get(rid)
                if started is not None:
                    api_durations.append(max(0, (event["timestamp"] - started) * 1000))

        def on_extra_info(event):
            if event.get("statusCode") == 304:
                not_modified.append(1)

        def on_finished(event):
            response_sizes[event["requestId"]] = event.get("encodedDataLength", 0)

        cdp.on("Network.requestWillBeSent", on_request)
        cdp.on("Network.responseReceived", on_response)
        cdp.on("Network.responseReceivedExtraInfo", on_extra_info)
        cdp.on("Network.loadingFinished", on_finished)
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        if cache_mode == "warm":
            page.reload(wait_until="load")
        else:
            page.goto(URL, wait_until="load")
        page.wait_for_load_state("networkidle")

        navigation_load = page.evaluate(
            "() => performance.getEntriesByType('navigation')[0]?.loadEventEnd || 0"
        )
        data_received = page.evaluate(
            "() => performance.getEntriesByName('api-data-received')[0]?.startTime || 0"
        )
        cards_rendered = page.evaluate(
            "() => performance.getEntriesByName('cards-rendered')[0]?.startTime || 0"
        )

        def completed_image_sizes():
            return [
                response_sizes[rid]
                for rid, kind in request_types.items()
                if kind == "Image" and rid in response_sizes
            ]

        images_before = completed_image_sizes()

        # Measure search requests separately from the initial page request.
        api_before_search = sum("/api/listings" in url for url in request_urls.values())
        search = page.locator('input[aria-label="Location"]')
        search.fill("")
        search.press_sequentially("malibu", delay=120)
        page.wait_for_timeout(900)  # longer than the configured 400 ms debounce
        page.wait_for_load_state("networkidle")
        api_after_search = sum("/api/listings" in url for url in request_urls.values())
        search_api_requests = api_after_search - api_before_search

        # Scroll progressively to trigger any images still deferred by the browser.
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(150)
        height = page.evaluate("document.documentElement.scrollHeight")
        viewport_height = page.evaluate("window.innerHeight")
        position = 0
        while position < height:
            position += max(400, int(viewport_height * 0.8))
            page.evaluate("(y) => window.scrollTo(0, y)", position)
            page.wait_for_timeout(150)
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(300)
        images_after = completed_image_sizes()

        api_values = sorted(api_durations)
        def percentile95(values):
            if not values:
                return 0
            return values[max(0, int((0.95 * len(values) + 0.999999)) - 1)]

        row = {
            "label": label,
            "network": network,
            "cache": cache_mode,
            "run": run,
            "navigation_load_ms": round(navigation_load, 2),
            "api_data_received_ms": round(data_received, 2),
            "cards_rendered_ms": round(cards_rendered, 2),
            "requests": len(request_urls),
            "api_requests": sum("/api/" in url for url in request_urls.values()),
            "search_api_requests": search_api_requests,
            "api_response_median_ms": round(statistics.median(api_values), 2) if api_values else 0,
            "api_response_p95_ms": round(percentile95(api_values), 2),
            "total_encoded_bytes": sum(response_sizes.values()),
            "api_encoded_bytes": sum(
                response_sizes.get(rid, 0)
                for rid, url in request_urls.items()
                if "/api/" in url
            ),
            "images_before_scroll": len(images_before),
            "image_bytes_before_scroll": sum(images_before),
            "images_after_scroll": len(images_after),
            "image_bytes_after_scroll": sum(images_after),
            "not_modified": len(not_modified),
            "console_errors": len(console_errors),
        }

        write_header = not OUT.exists() or OUT.stat().st_size == 0
        with OUT.open("a", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=FIELDS)
            if write_header:
                writer.writeheader()
            writer.writerow(row)
        print(row)
        context.close()

    browser.close()
