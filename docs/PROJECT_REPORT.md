# Báo Cáo Dự Án: LangChain Academy Video Transcript Viewer

> **Ngày tạo**: 2026-01-11  
> **Trạng thái**: Hoàn thành

---

## 1. Tổng Quan Dự Án

Dự án này xây dựng một ứng dụng web **song ngữ** (Anh-Việt) để xem video bài giảng từ LangChain Academy kèm theo transcript đồng bộ. Ứng dụng bao gồm 2 phần chính:

1. **Backend Scripts (Python)**: Trích xuất dữ liệu video và transcript từ LangChain Academy
2. **Frontend (React + Vite)**: Giao diện xem video với transcript song ngữ

---

## 2. Backend Scripts

### 2.1. Trích Xuất URL Video

**File**: `src/extract_video_urls.py`

**Mục đích**: Parse DOM HTML từ trang khóa học để lấy danh sách bài học video.

**Cách hoạt động**:
- Đọc file DOM đã export từ browser (`langgraph-docs/dom.xml`)
- Parse bằng regex để tìm:
  - Module title từ `<h2 class="chapter-item__title">`
  - Lesson URLs từ `<a href="...">`  
  - Lọc chỉ lấy video (có class `toga-icon-content-video`)

**Output**: JSON file với cấu trúc:
```json
[
    {
        "module": "Module 1: Introduction",
        "lessons": [
            {"title": "Lesson 1: Motivation", "url": "https://..."}
        ]
    }
]
```

**Chạy script**:
```bash
cd /home/chung/workspaces/study/langchain-academy
uv run python src/extract_video_urls.py
```

---

### 2.2. Trích Xuất Wistia JSONP URLs

**File**: `src/extract_jsonp_playwright.py`

**Mục đích**: Sử dụng Playwright để lấy Wistia video ID từ các trang bài học (cần authentication).

**Cách hoạt động**:

1. **Load cookies** từ file `data/cookies.txt` (export từ browser)
2. **Playwright headless browser** với cookies đã load
3. **Intercept network requests** để bắt Wistia JSONP URL pattern:
   ```
   fast.wistia.com/embed/medias/{VIDEO_ID}.jsonp
   ```
4. **Navigate** đến từng lesson URL và capture video ID

**Output**: `langgraph-docs/transcript_url.json`
```json
[
    {
        "module": "Module 1: Introduction",
        "title": "Lesson 1: Motivation",
        "url": "https://academy.langchain.com/...",
        "video_id": "obekyxzr86",
        "jsonp_url": "https://fast.wistia.com/embed/medias/obekyxzr86.jsonp",
        "captions_url": "https://fast.wistia.com/embed/captions/obekyxzr86.jsonp"
    }
]
```

**Kết quả**: Đã trích xuất thành công **39/39 video URLs**.

**Chạy script**:
```bash
cd /home/chung/workspaces/study/langchain-academy
uv run python src/extract_jsonp_playwright.py
```

---

### 2.3. Download Transcripts

**File**: `src/download_transcripts.py`

**Mục đích**: Tải transcript từ Wistia captions API.

**Cách hoạt động**:
- Với mỗi video_id, gọi Wistia captions URL
- Parse JSONP response để lấy transcript với timestamps

**Output structure**:
```
docs/transcripts/
├── data/           # English transcripts
│   ├── module-1/
│   │   ├── lesson_1_motivation.json
│   │   └── ...
│   └── index.json
└── data_vi/        # Vietnamese translations
    ├── module-1/
    │   ├── lesson_1_motivation.json
    │   └── ...
    └── index.json
```

**Transcript format**:
```json
[
    {
        "start": 0.0,
        "end": 2.5,
        "text": "Hello everyone...",
        "text_vi": "Xin chào mọi người..."
    }
]
```

**Chạy script**:
```bash
cd /home/chung/workspaces/study/langchain-academy
uv run python src/download_transcripts.py
```

---

## 3. Frontend Application

### 3.1. Công Nghệ Sử Dụng

| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| React | 18.2 | UI Framework |
| Vite | 5.2 | Build tool & Dev server |
| Tailwind CSS | 3.4 | Styling |
| Lucide React | 0.363 | Icons |
| clsx | 2.1 | Conditional CSS classes |

### 3.2. Cấu Trúc Thư Mục

```
frontend/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── public/
│   └── course_data.json      # Dữ liệu khóa học
└── src/
    ├── main.jsx              # Entry point
    ├── index.css             # Tailwind imports
    ├── App.jsx               # Main component
    └── components/
        ├── VideoPlayer.jsx    # Wistia embed
        ├── Sidebar.jsx        # Module/lesson navigation
        └── TranscriptViewer.jsx # Transcript display
```

### 3.3. Các Component Chính

#### **App.jsx** - Layout Controller

3 chế độ layout:
- `'side'` - Transcript bên phải video
- `'bottom'` - Transcript bên dưới video  
- `'cinema'` - Fullscreen với subtitle overlay

Features:
- Responsive sidebar (mobile friendly)
- Toolbar với layout mode buttons
- Fetch course_data.json on mount

#### **VideoPlayer.jsx** - Wistia Embed

- Embed Wistia video với responsive wrapper (16:9 aspect ratio)
- Lắng nghe time updates để sync transcript
- Key-based remounting khi đổi video

#### **TranscriptViewer.jsx** - Bilingual Transcript

2 modes:
- `'list'` - Scrollable list với timestamps
- `'subtitle'` - Large centered text (cho cinema mode)

Features:
- Auto-scroll theo video time
- Click timestamp để seek video
- Highlight dòng đang phát
- Hiển thị song ngữ Anh + Việt

#### **Sidebar.jsx** - Navigation

- Hiển thị module/lesson hierarchy
- Expandable/collapsible modules
- Highlight current lesson
- Click để chuyển bài

---

## 4. Chạy Project

### 4.1. Cài đặt dependencies

```bash
cd /home/chung/workspaces/study/langchain-academy/frontend
npm install
```

### 4.2. Start dev server

```bash
npm run dev -- --port 5173 --host
```

### 4.3. Truy cập

Mở browser và truy cập: `http://localhost:5173`

---

## 5. Luồng Dữ Liệu

```
┌─────────────────────────────────────────────────────────────────┐
│                   LangChain Academy Website                      │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                    ┌───────────▼───────────┐
                    │ Export DOM + Cookies  │
                    └───────────┬───────────┘
                                │
        ┌───────────────────────┴───────────────────────┐
        │                                               │
        ▼                                               ▼
┌───────────────────┐                       ┌───────────────────┐
│ extract_video_    │                       │ extract_jsonp_    │
│ urls.py           │                       │ playwright.py     │
│ (parse DOM)       │                       │ (get video IDs)   │
└───────┬───────────┘                       └───────┬───────────┘
        │                                           │
        ▼                                           ▼
┌───────────────────┐                       ┌───────────────────┐
│ course_data.json  │                       │ transcript_url.   │
│                   │                       │ json              │
└───────────────────┘                       └───────┬───────────┘
                                                    │
                                                    ▼
                                        ┌───────────────────┐
                                        │ download_         │
                                        │ transcripts.py    │
                                        └───────┬───────────┘
                                                │
                                                ▼
                                    ┌───────────────────────┐
                                    │ docs/transcripts/     │
                                    │ ├── data/       (EN)  │
                                    │ └── data_vi/   (VI)   │
                                    └───────────────────────┘
                                                │
                                                ▼
                                    ┌───────────────────────┐
                                    │ Frontend App          │
                                    │ (React + Vite)        │
                                    └───────────────────────┘
```

---

## 6. Tính Năng Nổi Bật

| Tính năng | Mô tả |
|-----------|-------|
| 🎬 **Video Player** | Embed Wistia với responsive aspect ratio |
| 📝 **Sync Transcript** | Highlight dòng đang phát, auto-scroll |
| 🌍 **Song ngữ** | Hiển thị cả English và Vietnamese |
| 🖱️ **Click-to-seek** | Click timestamp để jump đến thời điểm |
| 🎞️ **Cinema Mode** | Fullscreen với subtitle overlay |
| 📱 **Responsive** | Mobile-friendly sidebar |
| 🎨 **Dark Theme** | Giao diện tối, dễ nhìn |

---

## 7. Kết Quả

| Metric | Giá trị |
|--------|---------|
| Tổng số video | 39 |
| Modules | 7 (Welcome + 6 modules) |
| Video URLs extracted | 39/39 (100%) |
| Transcripts downloaded | 39 files |
| Translations | Vietnamese (thủ công) |

---

## 8. Hướng Phát Triển

- [ ] Thêm tính năng search transcript
- [ ] Export transcript ra PDF/TXT
- [ ] Offline mode với cached videos
- [ ] Progress tracking per lesson
- [ ] Keyboard shortcuts cho video control

---

## 9. Kết Luận

Dự án đã hoàn thành việc:

1. ✅ Trích xuất 39 video URLs từ LangChain Academy
2. ✅ Download transcripts với timestamps
3. ✅ Xây dựng frontend viewer với 3 layout modes
4. ✅ Hỗ trợ hiển thị song ngữ Anh-Việt
5. ✅ Sync transcript với video playback
