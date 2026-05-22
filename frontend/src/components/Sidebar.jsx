import React, { useState } from 'react';
import { ChevronDown, ChevronRight, PlayCircle, CheckCircle } from 'lucide-react';
import clsx from 'clsx';

const Sidebar = ({ modules, currentLessonId, onSelectLesson, isOpen }) => {
    const [expandedModules, setExpandedModules] = useState({});

    const toggleModule = (moduleId) => {
        setExpandedModules(prev => ({
            ...prev,
            [moduleId]: !prev[moduleId]
        }));
    };

    if (!modules) return <div className="p-4 text-gray-500">No modules loaded</div>;

    return (
        <div className="h-full overflow-y-auto bg-gray-900 text-gray-300">
            <div className="p-4 border-b border-gray-800">
                <h1 className="text-xl font-bold text-white tracking-tight">LangChain Academy</h1>
                <p className="text-xs text-gray-500 mt-1">Course Content</p>
            </div>
            <div className="p-2 space-y-2">
                {modules.map((module, idx) => {
                    const isExpanded = expandedModules[module.id] ?? (idx === 0); // Default expand first module
                    const hasActiveLesson = module.lessons.some(l => l.id === currentLessonId);

                    return (
                        <div key={module.id} className="rounded-lg overflow-hidden border border-gray-800 bg-gray-950/50">
                            <button
                                onClick={() => toggleModule(module.id)}
                                className={clsx(
                                    "w-full flex items-center justify-between p-3 text-left hover:bg-gray-800 transition-colors",
                                    hasActiveLesson && "bg-gray-800/50"
                                )}
                            >
                                <span className="font-semibold text-sm text-gray-200">{module.title}</span>
                                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>

                            {isExpanded && (
                                <div className="bg-gray-950 divide-y divide-gray-800/50">
                                    {module.lessons.map(lesson => {
                                        const isActive = lesson.id === currentLessonId;
                                        return (
                                            <button
                                                key={lesson.id}
                                                onClick={() => onSelectLesson(lesson)}
                                                className={clsx(
                                                    "w-full flex items-center space-x-3 p-3 text-left text-sm transition-all hover:bg-gray-900",
                                                    isActive ? "bg-indigo-900/20 text-indigo-300 border-l-2 border-indigo-500" : "text-gray-400 border-l-2 border-transparent"
                                                )}
                                            >
                                                <div className="shrink-0">
                                                    {isActive ? <PlayCircle size={16} className="text-indigo-400" /> : <div className="w-4 h-4 rounded-full border border-gray-700" />}
                                                </div>
                                                <span className="truncate">{lesson.title}</span>
                                            </button>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    );
};

export default Sidebar;
