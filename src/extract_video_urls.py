import re
import os
import json

# Repo root (this file lives in src/)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def extract_urls_to_json():
    file_path = os.path.join(BASE_DIR, 'langgraph-docs', 'dom.xml')
    base_url = 'https://academy.langchain.com'
    output_path = os.path.join(BASE_DIR, 'langgraph-docs', 'course_data.json')
    
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        return

    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    chapters = content.split('course-player__chapters-item')
    
    modules_data = []

    for chapter in chapters:
        if 'chapter-item__title' not in chapter:
            continue

        # Extract Module Title
        title_match = re.search(r'<h2[^>]*class="[^"]*chapter-item__title[^"]*"[^>]*>\s*([^<]+)\s*</h2>', chapter)
        module_title = "Unknown Module"
        if title_match:
            module_title = title_match.group(1).strip()
        
        current_module = {
            "module": module_title,
            "lessons": []
        }
        
        items = chapter.split('<li data-qa="content-item"')
        for item_fragment in items[1:]:
            href_match = re.search(r'href="([^"]+)"', item_fragment)
            if not href_match:
                continue
            href = href_match.group(1)
            
            lesson_title = "Lesson"
            title_search = re.search(r'content-item__title[^"]*">\s*([^<]+)', item_fragment)
            if title_search:
                lesson_title = title_search.group(1).strip()
            
            is_video = False
            if 'toga-icon-content-video' in item_fragment:
                is_video = True
            
            if 'toga-icon-content-text' in item_fragment or 'toga-icon-content-survey' in item_fragment:
                is_video = False

            if is_video:
                full_url = base_url + href if not href.startswith('http') else href
                current_module["lessons"].append({
                    "title": lesson_title,
                    "url": full_url
                })
        
        if current_module["lessons"]:
            modules_data.append(current_module)

    # Write to JSON file
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(modules_data, f, indent=4, ensure_ascii=False)
        
    print(f"Extraction complete. Data saved to {output_path}")

if __name__ == "__main__":
    extract_urls_to_json()
