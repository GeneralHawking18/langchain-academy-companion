import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import VideoPlayer from './components/VideoPlayer';
import TranscriptViewer from './components/TranscriptViewer';
import { Menu, PanelLeftClose, PanelLeftOpen, RectangleVertical, RectangleHorizontal, MonitorPlay, Minimize } from 'lucide-react';
import clsx from 'clsx';

function App() {
    const [modules, setModules] = useState([]);
    const [currentLesson, setCurrentLesson] = useState(null);
    const [currentTime, setCurrentTime] = useState(0);

    // UI States
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
    const [layoutMode, setLayoutMode] = useState('side'); // 'side', 'bottom', 'cinema'
    const [language, setLanguage] = useState('both'); // 'en', 'vi', 'both'
    const [showSubtitles, setShowSubtitles] = useState(true);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/course_data.json')
            .then(res => res.json())
            .then(data => {
                setModules(data.modules);
                if (data.modules && data.modules.length > 0 && data.modules[0].lessons.length > 0) {
                    const firstMod = data.modules[0];
                    setCurrentLesson(firstMod.lessons[0]);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to load course data:", err);
                setLoading(false);
            });
    }, []);

    const handleLessonSelect = (lesson) => {
        setCurrentLesson(lesson);
        setCurrentTime(0);
        setMobileSidebarOpen(false);
    };

    const handleTimeUpdate = (time) => {
        setCurrentTime(time);
    };

    const handleSeek = (time) => {
        const videoId = currentLesson?.video_url?.match(/medias\/([a-zA-Z0-9]+)/)?.[1];
        if (videoId && window.Wistia) {
            const video = window.Wistia.api(videoId);
            if (video) {
                video.time(time);
                video.play();
            }
        }
    };

    if (loading) {
        return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Loading...</div>;
    }

    const isCinema = layoutMode === 'cinema';
    const isRow = layoutMode === 'side';

    return (
        <div className="flex h-screen bg-black text-gray-100 font-sans overflow-hidden">
            {/* Mobile Header (Hidden in Cinema) */}
            {!isCinema && (
                <div className="lg:hidden fixed top-0 left-0 right-0 z-30 p-4 bg-gray-900/90 backdrop-blur border-b border-gray-800 flex items-center justify-between h-14 shrink-0">
                    <button onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)} className="p-2 -ml-2 text-white">
                        <Menu size={24} />
                    </button>
                    <span className="font-bold truncate ml-2 flex-1">{currentLesson?.title}</span>
                </div>
            )}

            {/* Sidebar Container (Hidden in Cinema) */}
            {!isCinema && (
                <div className={clsx(
                    "fixed inset-y-0 left-0 z-40 lg:static transition-all duration-300 ease-in-out bg-gray-900 border-r border-gray-800 flex flex-col",
                    mobileSidebarOpen ? "translate-x-0 w-80 shadow-2xl" : "-translate-x-full lg:translate-x-0",
                    desktopSidebarOpen ? "lg:w-80" : "lg:w-0 lg:border-r-0 lg:overflow-hidden"
                )}>
                    <div className="flex-1 overflow-hidden flex flex-col min-w-[20rem]">
                        <Sidebar
                            modules={modules}
                            currentLessonId={currentLesson?.id}
                            onSelectLesson={handleLessonSelect}
                            isOpen={true}
                        />
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className={clsx(
                "flex-1 flex flex-col h-full relative min-w-0 bg-black transition-all",
                !isCinema && "pt-14 lg:pt-0" // Paddin top for mobile header
            )}>
                {/* Toolbar (Hidden in Cinema) */}
                {!isCinema && (
                    <header className="hidden lg:flex items-center justify-between px-6 py-3 border-b border-gray-800 bg-gray-900/50 backdrop-blur shrink-0 z-20 h-14">
                        <div className="flex items-center space-x-4">
                            <button
                                onClick={() => setDesktopSidebarOpen(!desktopSidebarOpen)}
                                className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
                                title={desktopSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
                            >
                                {desktopSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                            </button>
                            <div>
                                <h2 className="text-lg font-bold text-white tracking-tight leading-none text-ellipsis overflow-hidden whitespace-nowrap max-w-[400px]">
                                    {currentLesson?.title}
                                </h2>
                            </div>
                        </div>

                        <div className="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700/50">
                            <button
                                onClick={() => setLayoutMode('side')}
                                className={clsx(
                                    "flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                                    layoutMode === 'side' ? "bg-gray-700 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
                                )}
                            >
                                <RectangleVertical size={16} />
                                <span>Side</span>
                            </button>
                            <button
                                onClick={() => setLayoutMode('cinema')}
                                className={clsx(
                                    "flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                                    layoutMode === 'cinema' ? "bg-indigo-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
                                )}
                            >
                                <MonitorPlay size={16} />
                                <span>Cinema</span>
                            </button>
                        </div>

                        {/* Language Toggle */}
                        <div className="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700/50 ml-2">
                            <button
                                onClick={() => setLanguage('en')}
                                className={clsx(
                                    "px-2 py-1 rounded-md text-xs font-medium transition-all",
                                    language === 'en' ? "bg-blue-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
                                )}
                            >
                                EN
                            </button>
                            <button
                                onClick={() => setLanguage('vi')}
                                className={clsx(
                                    "px-2 py-1 rounded-md text-xs font-medium transition-all",
                                    language === 'vi' ? "bg-yellow-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
                                )}
                            >
                                VI
                            </button>
                            <button
                                onClick={() => setLanguage('both')}
                                className={clsx(
                                    "px-2 py-1 rounded-md text-xs font-medium transition-all",
                                    language === 'both' ? "bg-green-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
                                )}
                            >
                                Both
                            </button>
                        </div>

                        {/* Subtitles Toggle */}
                        <div className="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700/50 ml-2">
                            <button
                                onClick={() => setShowSubtitles(!showSubtitles)}
                                className={clsx(
                                    "px-2 py-1 rounded-md text-xs font-medium transition-all",
                                    showSubtitles ? "bg-indigo-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
                                )}
                            >
                                CC
                            </button>
                        </div>
                    </header>
                )}

                {/* CINEMA EXIT BUTTON (Only in Cinema) */}
                {isCinema && (
                    <button
                        onClick={() => setLayoutMode('side')}
                        className="absolute top-4 right-4 z-50 bg-gray-900/50 hover:bg-gray-900 backdrop-blur text-white p-2 rounded-lg border border-gray-700 transition-all shadow-lg group"
                        title="Exit Cinema Mode"
                    >
                        <Minimize size={24} className="group-hover:scale-110 transition-transform" />
                    </button>
                )}

                {/* ===================== LAYOUT CONTAINER ===================== */}
                {/* SIDE MODE: Horizontal flex layout */}
                {layoutMode === 'side' && (
                    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
                        {/* Video - Flex grow to fill space, but bounded */}
                        <div className="flex-1 lg:flex-[3] bg-black relative flex flex-col min-h-0">
                            <div className="flex-1 relative min-h-0 group">
                                <VideoPlayer
                                    key={currentLesson?.id}
                                    videoUrl={currentLesson?.video_url}
                                    onTimeUpdate={handleTimeUpdate}
                                />
                                {showSubtitles && (
                                    <div className="absolute inset-0 pointer-events-none flex flex-col justify-end pb-8 z-10 transition-all duration-300">
                                        <div className="p-4 w-full flex justify-center">
                                            <TranscriptViewer
                                                transcript={currentLesson?.transcript}
                                                currentTime={currentTime}
                                                onSeek={handleSeek}
                                                mode="subtitle"
                                                language={language}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        {/* Transcript - Fixed width on desktop, or flex on mobile */}
                        <div className="h-1/3 lg:h-full lg:flex-1 bg-gray-900 border-l border-gray-800 overflow-hidden flex flex-col">
                            <TranscriptViewer
                                transcript={currentLesson?.transcript}
                                currentTime={currentTime}
                                onSeek={handleSeek}
                                mode="list"
                                language={language}
                            />
                        </div>
                    </div>
                )}

                {/* BOTTOM MODE REMOVED */}

                {/* CINEMA MODE: Distraction free vertical layout */}
                {layoutMode === 'cinema' && (
                    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                        {/* Video Area */}
                        <div className="flex-1 bg-black relative min-h-0 w-full flex flex-col p-4 md:p-8 overflow-hidden">
                            <div className="flex-1 relative w-full min-h-0">
                                <VideoPlayer
                                    key={currentLesson?.id}
                                    videoUrl={currentLesson?.video_url}
                                    onTimeUpdate={handleTimeUpdate}
                                />
                                {showSubtitles && (
                                    <div className="absolute inset-0 pointer-events-none flex flex-col justify-end pb-8 z-10 transition-all duration-300">
                                        <div className="p-4 w-full flex justify-center">
                                            <TranscriptViewer
                                                transcript={currentLesson?.transcript}
                                                currentTime={currentTime}
                                                onSeek={handleSeek}
                                                mode="subtitle"
                                                language={language}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Transcript Area - Bottom */}
                        <div className="h-[15vh] min-h-[100px] bg-gray-900 border-t border-gray-800 overflow-hidden shrink-0">
                            <TranscriptViewer
                                transcript={currentLesson?.transcript}
                                currentTime={currentTime}
                                onSeek={handleSeek}
                                mode="list"
                                language={language}
                            />
                        </div>
                    </div>
                )}
            </main>

            {/* Mobile Backdrop */}
            {mobileSidebarOpen && !isCinema && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
                    onClick={() => setMobileSidebarOpen(false)}
                />
            )}
        </div>
    );
}

export default App;
