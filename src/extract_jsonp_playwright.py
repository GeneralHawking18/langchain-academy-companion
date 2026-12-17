#!/usr/bin/env python3
"""
Extract Wistia JSONP URLs from LangChain Academy course pages using Playwright.
Uses cookies exported from browser to authenticate.
"""

import json
import os
import re
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

# Paths
BASE_DIR = Path(__file__).parent.parent
# Browser-exported cookies (JSON array). Never commit this file: it holds your session.
# Override the location with the ACADEMY_COOKIES_FILE env var (see .env.example).
COOKIES_FILE = Path(os.environ.get("ACADEMY_COOKIES_FILE", BASE_DIR / "data" / "cookies.txt"))
COURSE_URLS_FILE = BASE_DIR / "langgraph-docs" / "course_data.json" 
OUTPUT_FILE = BASE_DIR / "langgraph-docs" / "transcript_url.json"


def load_cookies():
    """Load cookies from JSON file and convert to Playwright format."""
    if not COOKIES_FILE.exists():
        raise SystemExit(
            f"Cookies file not found: {COOKIES_FILE}\n"
            "Export your academy.langchain.com cookies as JSON to that path, "
            "or set ACADEMY_COOKIES_FILE."
        )
    with open(COOKIES_FILE) as f:
        content = f.read().strip()
        if content.endswith('.'):
            content = content[:-1]
        cookies_list = json.loads(content)
    
    playwright_cookies = []
    for cookie in cookies_list:
        # Convert to Playwright cookie format
        pc = {
            'name': cookie['name'],
            'value': cookie['value'],
            'domain': cookie.get('domain', 'academy.langchain.com'),
            'path': cookie.get('path', '/'),
        }
        # Handle expiration
        if 'expirationDate' in cookie:
            pc['expires'] = cookie['expirationDate']
        # Handle secure and httpOnly
        if cookie.get('secure'):
            pc['secure'] = True
            if isinstance(cookie['secure'], str):
                 pc['secure'] = (cookie['secure'].lower() == 'true')
        if cookie.get('httpOnly'):
            pc['httpOnly'] = True
            
        # Handle sameSite
        sameSite = cookie.get('sameSite')
        if sameSite:
            val = sameSite.lower()
            if val in ['no_restriction', 'unspecified']:
                pc['sameSite'] = 'None'
            elif val == 'strict':
                pc['sameSite'] = 'Strict'
            elif val == 'lax':
                pc['sameSite'] = 'Lax'
            elif val == 'none':
                pc['sameSite'] = 'None'
            else:
                pc['sameSite'] = 'None' # Fallback
        else:
            pc['sameSite'] = 'Lax' # Default
        
        playwright_cookies.append(pc)
    
    return playwright_cookies


def parse_course_urls():
    """Parse course URLs from JSON file."""
    lessons = []
    with open(COURSE_URLS_FILE) as f:
        data = json.load(f)
    
    for module in data:
        module_title = module.get('module', 'Unknown Module')
        for lesson in module.get('lessons', []):
            title = lesson.get('title')
            url = lesson.get('url')
            if title and url:
                lessons.append((module_title, title, url))
    
    return lessons


def extract_wistia_id(html):
    """Extract Wistia video ID from page HTML."""
    patterns = [
        r'fast\.wistia\.com/embed/medias/(\w+)\.jsonp',
        r'fast\.wistia\.net/embed/medias/(\w+)\.jsonp',
        r'wistia_async_(\w+)',
        r'"hashed_id"\s*:\s*"(\w+)"',
        r'data-video-hashed-id="(\w+)"',
        r'"mediaHashedId"\s*:\s*"(\w+)"',
        r'Wistia\.embed\(["\'](\w+)["\']',
    ]
    
    for pattern in patterns:
        match = re.search(pattern, html)
        if match:
            return match.group(1)
    return None


def get_wistia_urls(video_id):
    """Get media and captions URLs from Wistia video ID."""
    return {
        'media': f"https://fast.wistia.com/embed/medias/{video_id}",
        'captions': f"https://fast.wistia.com/embed/captions/{video_id}.json?language=eng",
    }


async def main():
    print("Loading cookies...")
    cookies = load_cookies()
    
    print("Parsing course URLs...")
    lessons = parse_course_urls()
    print(f"Found {len(lessons)} lesson URLs\n")
    
    results = []
    captured_wistia_urls = {}  # Store captured network requests
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        )
        
        # Add cookies
        await context.add_cookies(cookies)
        
        page = await context.new_page()
        
        # Capture network requests to find Wistia URLs
        async def handle_request(request):
            url = request.url
            if 'wistia.com/embed/medias/' in url and '.jsonp' in url:
                match = re.search(r'/medias/(\w+)\.jsonp', url)
                if match:
                    captured_wistia_urls[page.url] = match.group(1)
                    print(f"  → Captured: {match.group(1)}")
        
        page.on('request', handle_request)
        
        print(f"Processing {len(lessons)} lessons...\n")
        
        for i, (module, title, url) in enumerate(lessons, 1):
            print(f"[{i}/{len(lessons)}] {module} - {title}")
            
            try:
                # Navigate to the lesson page
                try:
                    await page.goto(url, wait_until='domcontentloaded', timeout=30000)
                except Exception as e:
                    print(f"  ~ Page load warning: {e}")

                # Check if we already captured the ID via network request
                # Wait up to 5 seconds for the request to happen if not yet captured
                for _ in range(10):
                    if page.url in captured_wistia_urls:
                        break
                    # Also check original url if redirected
                    if url in captured_wistia_urls:
                        break
                    await asyncio.sleep(0.5)
                
                # Check captured IDs
                if page.url in captured_wistia_urls:
                    video_id = captured_wistia_urls[page.url]
                elif url in captured_wistia_urls:
                    video_id = captured_wistia_urls[url]
                else:
                    video_id = None

                # If we captured it, we can skip mostly everything else
                if video_id:
                     pass # Fall through to save result
                else:
                    # Fallback to HTML extraction
                    await asyncio.sleep(2)
                    html = await page.content()
                    video_id = extract_wistia_id(html)
                    
                    if not video_id:
                        frames = page.frames
                        for frame in frames:
                            try:
                                frame_html = await frame.content()
                                video_id = extract_wistia_id(frame_html)
                                if video_id:
                                    break
                            except:
                                pass
                
                if video_id:
                    urls = get_wistia_urls(video_id)
                    results.append((module, title, url, video_id, urls))
                    print(f"  ✓ Video ID: {video_id}")
                else:
                    results.append((module, title, url, None, None))
                    print(f"  ✗ No video ID found")
                    
            except Exception as e:
                print(f"  ✗ Error: {e}")
                results.append((module, title, url, None, None))
        
        await browser.close()
    
    # Write results to JSON file
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    
    success = [r for r in results if r[3]]
    
    output_data = []
    for module, title, url, video_id, urls in results:
        item = {
            "module": module,
            "title": title,
            "url": url,
            "video_id": video_id,
        }
        if urls:
            item["jsonp_url"] = urls['media']
            item["captions_url"] = urls['captions']
        output_data.append(item)

    with open(OUTPUT_FILE, 'w') as f:
        json.dump(output_data, f, indent=2, ensure_ascii=False)
    
    print(f"\n{'='*60}")
    print(f"Results saved to: {OUTPUT_FILE}")
    print(f"Found {len(success)} out of {len(results)} JSONP URLs")


if __name__ == "__main__":
    asyncio.run(main())
