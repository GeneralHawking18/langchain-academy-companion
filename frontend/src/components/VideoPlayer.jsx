import React, { useRef, useEffect } from 'react';
import ReactPlayer from 'react-player';

const VideoPlayer = ({ videoUrl, onTimeUpdate }) => {
    const playerRef = useRef(null);

    // Filter out invalid URLs to prevent ReactPlayer errors
    if (!videoUrl) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-black">
                <div className="text-gray-500">Select a lesson to play video</div>
            </div>
        );
    }

    const handleProgress = (state) => {
        // state.playedSeconds is the current time in seconds
        if (onTimeUpdate) {
            onTimeUpdate(state.playedSeconds);
        }
    };

    const getVideoId = (url) => {
        if (!url) return null;
        const match = url.match(/medias\/([a-zA-Z0-9]+)/);
        return match ? match[1] : null;
    };

    const videoId = getVideoId(videoUrl);
    // ReactPlayer works best with the standard media URL
    const playableUrl = videoId ? `https://home.wistia.com/medias/${videoId}` : videoUrl;

    return (
        <div className="w-full h-full bg-black relative">
            <ReactPlayer
                key={playableUrl} // Force remount when URL changes
                ref={playerRef}
                url={playableUrl}
                width="100%"
                height="100%"
                controls={true}
                onProgress={handleProgress}
                onError={(e) => console.error('ReactPlayer Error:', e)}
                playing={true} // Auto play when URL changes (matches previous behavior)
                config={{
                    wistia: {
                        options: {
                            videoFoam: true,
                            playerColor: "54bbff"
                        }
                    }
                }}
            />
        </div>
    );
};

export default VideoPlayer;
