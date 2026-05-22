#!/usr/bin/env python3
"""
Download transcriptions from Wistia captions API and save as JSON files organized by module.
Output format suitable for frontend consumption.
"""

import json
import re
import time
import requests
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).parent.parent
TRANSCRIPT_URLS_FILE = BASE_DIR / "langgraph-docs" / "transcript_url.json"
OUTPUT_DIR = BASE_DIR / "langgraph-docs" / "transcripts"


def get_module_info(module_name):
    """Extract module ID from module name."""
    lower_name = module_name.lower()
    if "welcome" in lower_name:
        return "module-0"
    
    match = re.search(r'module\s+(\d+)', lower_name)
    if match:
        return f"module-{match.group(1)}"
    
    return "module-other"


def load_transcript_data():
    """Load transcript data from JSON file."""
    with open(TRANSCRIPT_URLS_FILE) as f:
        return json.load(f)


def sanitize_filename(title):
    """Convert title to a safe filename."""
    filename = re.sub(r'[^\w\s-]', '', title)
    filename = re.sub(r'\s+', '_', filename)
    return filename.lower()


def parse_transcript(captions_data):
    """Parse Wistia API response into transcript lines."""
    lines = []
    
    try:
        if isinstance(captions_data, dict) and 'captions' in captions_data:
            caption_list = captions_data['captions']
            if caption_list and len(caption_list) > 0:
                caption_obj = caption_list[0]
                if 'hash' in caption_obj and 'lines' in caption_obj['hash']:
                    transcript_lines = caption_obj['hash']['lines']
                    
                    for line in transcript_lines:
                        start_time = line.get('start', 0)
                        end_time = line.get('end', start_time)
                        text_parts = line.get('text', [])
                        
                        if isinstance(text_parts, list):
                            text = ' '.join(text_parts)
                        else:
                            text = str(text_parts)
                        
                        lines.append({
                            'start': round(start_time, 2),
                            'end': round(end_time, 2),
                            'text': text
                        })
    except Exception as e:
        print(f"  Error parsing: {e}")
    
    return lines


def main():
    print("Loading transcript data...")
    lessons = load_transcript_data()
    print(f"Found {len(lessons)} lessons\n")
    
    # Create output directory
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    
    session = requests.Session()
    session.headers.update({
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
    })
    
    # Organize by module
    modules_data = {}
    
    for i, lesson in enumerate(lessons, 1):
        title = lesson['title']
        video_id = lesson['video_id']
        caption_url = lesson.get('captions_url')
        course_url = lesson['url']
        module_name = lesson['module']
        
        # Skip if no video/captions
        if not video_id or not caption_url:
            print(f"Skipping {title} - No video ID")
            continue

        print(f"[{i}/{len(lessons)}] {module_name} - {title}")
        
        # Get module info
        module_id = get_module_info(module_name)
        
        try:
            response = session.get(caption_url, timeout=30)
            
            if response.status_code == 200:
                captions_data = response.json()
                transcript_lines = parse_transcript(captions_data)
                
                # Create lesson data structure
                lesson_data = {
                    'id': video_id,
                    'title': title,
                    'module_name': module_name,
                    'order': i, # Use index as order for now, or could rely on source order
                    'course_url': course_url,
                    'video_url': lesson['jsonp_url'],
                    'transcript': transcript_lines
                }
                
                # Add to module
                if module_id not in modules_data:
                    modules_data[module_id] = {
                        'id': module_id,
                        'name': module_name,
                        'lessons': []
                    }
                
                modules_data[module_id]['lessons'].append(lesson_data)
                
                # Save individual lesson JSON
                module_dir = OUTPUT_DIR / module_id
                module_dir.mkdir(parents=True, exist_ok=True)
                
                filename = sanitize_filename(title)
                lesson_file = module_dir / f"{filename}.json"
                
                with open(lesson_file, 'w', encoding='utf-8') as f:
                    json.dump(lesson_data, f, ensure_ascii=False, indent=2)
                
                print(f"  ✓ {module_id}/{filename}.json")
            else:
                print(f"  ✗ HTTP {response.status_code}")
                
            time.sleep(0.3)
            
        except Exception as e:
            print(f"  ✗ Error: {e}")
    
    # Sort lessons within each module
    for module_id in modules_data:
        modules_data[module_id]['lessons'].sort(key=lambda x: x['order'])
    
    # Save module index files
    for module_id, module_data in modules_data.items():
        module_dir = OUTPUT_DIR / module_id
        index_file = module_dir / "index.json"
        
        # Create module index (without full transcripts, just metadata)
        module_index = {
            'id': module_data['id'],
            'name': module_data['name'],
            'lessons': [
                {
                    'id': l['id'],
                    'title': l['title'],
                    'order': l['order'],
                    'course_url': l['course_url']
                }
                for l in module_data['lessons']
            ]
        }
        
        with open(index_file, 'w', encoding='utf-8') as f:
            json.dump(module_index, f, ensure_ascii=False, indent=2)
    
    # Save master index
    master_index = {
        'course': 'Introduction to LangChain with Python',
        'modules': [
            {
                'id': m['id'],
                'name': m['name'],
                'lesson_count': len(m['lessons'])
            }
            for m in sorted(modules_data.values(), key=lambda x: x['id'])
        ]
    }
    
    master_file = OUTPUT_DIR / "index.json"
    with open(master_file, 'w', encoding='utf-8') as f:
        json.dump(master_index, f, ensure_ascii=False, indent=2)
    
    print(f"\n{'='*60}")
    print(f"Transcripts saved to: {OUTPUT_DIR}")
    print(f"Modules created: {len(modules_data)}")
    print(f"Master index: {master_file}")


if __name__ == "__main__":
    main()
