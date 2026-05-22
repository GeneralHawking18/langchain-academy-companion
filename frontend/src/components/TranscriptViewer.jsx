import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Search } from 'lucide-react';

const TranscriptViewer = ({ transcript, currentTime, onSeek, mode = 'list', language = 'both' }) => {
    const listContainerRef = useRef(null);
    const [autoScroll, setAutoScroll] = useState(true);

    const isActive = (start, end) => currentTime >= start && currentTime <= end;

    // Auto-scroll logic for List mode
    useEffect(() => {
        if (mode === 'list' && autoScroll && transcript && listContainerRef.current) {
            const activeIndex = transcript.findIndex(l => isActive(l.start, l.end));
            if (activeIndex !== -1) {
                const element = listContainerRef.current.children[activeIndex];
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
        }
    }, [currentTime, transcript, mode, autoScroll]);

    if (!transcript || transcript.length === 0) {
        return <div className="p-8 text-center text-gray-500">No transcript available for this lesson.</div>;
    }

    // Helper to check if should show English/Vietnamese
    const showEn = language === 'en' || language === 'both';
    const showVi = language === 'vi' || language === 'both';

    if (mode === 'subtitle') {
        const activeLine = transcript.find(l => isActive(l.start, l.end));
        // When only Vietnamese, use primary style
        const viOnlyStyle = language === 'vi';
        return (
            <div className="flex flex-col items-center justify-center px-6 py-4 text-center space-y-1 animate-in fade-in duration-300 bg-black/60 backdrop-blur-sm rounded-xl mx-4 shadow-lg">
                {activeLine ? (
                    <>
                        {showEn && (
                            <p className="text-sm md:text-base lg:text-lg font-medium text-white leading-relaxed max-w-4xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] [text-shadow:_0_1px_2px_rgb(0_0_0_/_80%)]">
                                {activeLine.text}
                            </p>
                        )}
                        {showVi && activeLine.text_vi && (
                            <p className={clsx(
                                "font-medium leading-relaxed max-w-4xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] [text-shadow:_0_1px_2px_rgb(0_0_0_/_80%)]",
                                viOnlyStyle
                                    ? "text-sm md:text-base lg:text-lg text-white" // Primary style when VI only
                                    : "text-xs md:text-sm lg:text-base text-yellow-300" // Secondary style when both, brighter yellow
                            )}>
                                {activeLine.text_vi}
                            </p>
                        )}
                    </>
                ) : (
                    <div className="flex items-center space-x-2 text-gray-400 animate-pulse drop-shadow-md">
                        <span>Waiting for speech...</span>
                    </div>
                )}
            </div>
        );
    }

    // LIST MODE
    return (
        <div className="flex flex-col h-full bg-gray-900">
            {/* Header / Controls */}
            <div className="flex items-center justify-between p-3 border-b border-gray-800 bg-gray-900 z-10 shrink-0">
                <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Transcript</span>
                    <span className="text-xs text-gray-500 px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700">
                        {transcript.length} lines
                    </span>
                </div>
                <div className="flex items-center space-x-2">
                    {/* Toggle View Mode Options could go here */}
                    <button
                        onClick={() => setAutoScroll(!autoScroll)}
                        className={clsx("text-xs px-2 py-1 rounded border transition-colors", autoScroll ? "bg-indigo-900/40 text-indigo-300 border-indigo-700" : "text-gray-500 border-gray-700")}
                    >
                        {autoScroll ? "Auto-Scroll On" : "Auto-Scroll Off"}
                    </button>
                </div>
            </div>

            {/* Scrollable List */}
            <div
                ref={listContainerRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
                onScroll={() => {
                    // Primitive detection: if user scrolls, disable auto-scroll temporarily? 
                    // For simplicity, we just let them toggle it manually via button
                }}
            >
                {transcript.map((line, idx) => {
                    const active = isActive(line.start, line.end);
                    return (
                        <div
                            key={idx}
                            onClick={() => onSeek(line.start)}
                            className={clsx(
                                "p-3 rounded-lg cursor-pointer transition-all duration-200 group border text-sm md:text-base",
                                active
                                    ? "bg-indigo-950/40 border-indigo-500/50 shadow-lg scale-[1.01]"
                                    : "bg-transparent border-transparent hover:bg-gray-800/50 hover:border-gray-700"
                            )}
                        >
                            <div className="flex items-baseline space-x-3 mb-1">
                                <span className={clsx(
                                    "text-xs font-mono font-medium shrink-0 w-12",
                                    active ? "text-indigo-400" : "text-gray-600 group-hover:text-gray-500"
                                )}>
                                    {formatTime(line.start)}
                                </span>
                                {showEn && (
                                    <p className={clsx("text-gray-300 leading-relaxed", active && "text-white font-medium")}>
                                        {line.text}
                                    </p>
                                )}
                            </div>
                            {showVi && line.text_vi && (
                                <p className={clsx(
                                    language === 'vi'
                                        ? "text-gray-300 leading-relaxed" // Primary style when VI only
                                        : "ml-14 text-gray-500 italic", // Secondary style when both
                                    active && (language === 'vi' ? "text-white font-medium" : "text-yellow-100/80")
                                )}>
                                    {line.text_vi}
                                </p>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    );
};

// Helper for MM:SS
const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec.toString().padStart(2, '0')}`;
};

export default TranscriptViewer;
