import os
import json
import re

def slugify(text):
    text = text.lower()
    text = re.sub(r'\[.*?\]', '', text) # Remove [Optional]
    text = re.sub(r'[^a-z0-9]+', '_', text)
    return text.strip('_')

import sys

# Single data source - transcripts_vi only
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_DIR = os.path.join(REPO_ROOT, "langgraph-docs")
DATA_DIR = os.path.join(BASE_DIR, "transcripts_vi")
# Default to frontend if not specified
OUTPUT_FILE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO_ROOT, "frontend", "public", "course_data.json")

def generate():
    if not os.path.exists(os.path.join(DATA_DIR, "index.json")):
        print("Error: langgraph-docs/transcripts_vi/index.json not found")
        return

    with open(os.path.join(DATA_DIR, "index.json"), "r") as f:
        course_index = json.load(f)

    output = {"modules": []}

    for mod in course_index["modules"]:
        module_id = mod["id"]
        module_name = mod["name"]
        
        module_output = {
            "id": module_id,
            "title": module_name,
            "lessons": []
        }
        
        mod_dir = os.path.join(DATA_DIR, module_id)
        
        if not os.path.exists(mod_dir):
            print(f"Warning: {mod_dir} not found")
            continue
        
        mod_index_path = os.path.join(mod_dir, "index.json")
        if not os.path.exists(mod_index_path):
            print(f"Warning: {mod_index_path} not found")
            continue
            
        with open(mod_index_path, "r") as f:
            mod_index = json.load(f)
            
        for lesson in mod_index["lessons"]:
            lesson_title = lesson["title"]
            lesson_id = lesson["id"]
            
            lesson_slug = slugify(lesson_title)
            
            found_file = None
            
            # 1. Match by exact title in JSON content
            for f_name in os.listdir(mod_dir):
                if f_name.endswith(".json") and f_name != "index.json":
                    try:
                        with open(os.path.join(mod_dir, f_name), "r") as lf:
                            l_data = json.load(lf)
                            if l_data.get("title") == lesson_title:
                                found_file = f_name
                                break
                    except:
                        continue
            
            # 2. Match by slugified filename
            if not found_file:
                for f_name in os.listdir(mod_dir):
                    if f_name.endswith(".json") and f_name != "index.json":
                        if slugify(f_name.replace(".json", "")) == lesson_slug:
                            found_file = f_name
                            break
            
            if found_file:
                with open(os.path.join(mod_dir, found_file), "r") as lf:
                    data = json.load(lf)
                
                module_output["lessons"].append({
                    "id": lesson_id,
                    "title": lesson_title,
                    "title_vi": data.get("title_vi"),
                    "video_url": data.get("video_url"),
                    "transcript": data.get("transcript", [])
                })
        
        if module_output["lessons"]:
            output["modules"].append(module_output)

    # Ensure output directory exists
    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    
    with open(OUTPUT_FILE, "w") as f:
        json.dump(output, f, indent=4, ensure_ascii=False)
    print(f"Generated {OUTPUT_FILE} with {len(output['modules'])} modules")

if __name__ == "__main__":
    generate()
