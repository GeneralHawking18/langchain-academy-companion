import json
import os

def check_translations(base_dir):
    missing_fields = []
    for root, dirs, files in os.walk(base_dir):
        for file in files:
            if file.endswith('.json'):
                file_path = os.path.join(root, file)
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        data = json.load(f)
                    
                    if file == 'index.json':
                        if 'name_vi' not in data:
                            missing_fields.append(f"{file_path}: missing name_vi")
                        if 'lessons' in data:
                            for i, lesson in enumerate(data['lessons']):
                                if 'title_vi' not in lesson:
                                    missing_fields.append(f"{file_path}: lesson {i} missing title_vi")
                    else:
                        if 'title_vi' not in data:
                            missing_fields.append(f"{file_path}: missing title_vi")
                        if 'module_name_vi' not in data:
                            missing_fields.append(f"{file_path}: missing module_name_vi")
                        if 'transcript' in data:
                            for i, segment in enumerate(data['transcript']):
                                if 'text_vi' not in segment:
                                    missing_fields.append(f"{file_path}: segment {i} missing text_vi")
                                elif not segment['text_vi'] and segment['text']:
                                    # For some files we might have blank translations if they were processed incorrectly or skipped
                                    # But we expect at least the field to exist.
                                    pass
                except Exception as e:
                    missing_fields.append(f"{file_path}: error reading - {str(e)}")
    
    return missing_fields

base_path = "langgraph-docs/transcripts_vi"
missing = check_translations(base_path)
if missing:
    print("Missing translations found:")
    for m in missing:
        print(m)
else:
    print("All files have the required Vietnamese fields.")
