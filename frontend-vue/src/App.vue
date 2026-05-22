<script setup>
import { ref, computed, onMounted } from 'vue';
import { 
  Menu, PanelLeftClose, PanelLeftOpen, 
  RectangleVertical, RectangleHorizontal, MonitorPlay, 
  Minimize, Maximize 
} from 'lucide-vue-next';
import Sidebar from '@/components/Sidebar.vue';
import VideoPlayer from '@/components/VideoPlayer.vue';
import TranscriptViewer from '@/components/TranscriptViewer.vue';

// State
const modules = ref([]);
const currentLesson = ref(null);
const currentTime = ref(0);
const loading = ref(true);

// UI State
const mobileSidebarOpen = ref(false);
const desktopSidebarOpen = ref(true);
const layoutMode = ref('side'); // 'side', 'bottom', 'cinema'
const language = ref('both'); // 'en', 'vi', 'both'
const showSubtitles = ref(true);

// Computed
const isCinema = computed(() => layoutMode.value === 'cinema');

// Fetch Data
onMounted(async () => {
    try {
        const res = await fetch('/course_data.json');
        const data = await res.json();
        modules.value = data.modules;
        if (data.modules?.length > 0 && data.modules[0].lessons?.length > 0) {
            currentLesson.value = data.modules[0].lessons[0];
        }
    } catch (e) {
        console.error("Failed to load course data", e);
    } finally {
        loading.value = false;
    }
});

// Handlers
function onSelectLesson(lesson) {
    currentLesson.value = lesson;
    currentTime.value = 0;
    mobileSidebarOpen.value = false;
}

function onTimeUpdate(t) {
    currentTime.value = t;
}

function onSeek(t) {
    // Wistia API seek
    // We need to access global API or pass event to VideoPlayer
    // For simplicity, we can let VideoPlayer expose a method or 
    // access the Wistia API directly since it's global
    const videoId = currentLesson.value?.video_url?.match(/medias\/([a-zA-Z0-9]+)/)?.[1];
    if (videoId && window.Wistia) {
        const video = window.Wistia.api(videoId);
        if (video) {
            video.time(t);
            video.play();
        }
    }
}
</script>

<template>
  <div class="flex h-screen bg-black text-gray-100 font-sans overflow-hidden">
    
    <!-- Mobile Header -->
    <div v-if="!isCinema" class="lg:hidden fixed top-0 left-0 right-0 z-30 p-4 bg-gray-900/90 backdrop-blur border-b border-gray-800 flex items-center justify-between h-14 shrink-0">
        <button @click="mobileSidebarOpen = !mobileSidebarOpen" class="p-2 -ml-2 text-white">
            <Menu :size="24" />
        </button>
        <span class="font-bold truncate ml-2 flex-1">{{ currentLesson?.title }}</span>
    </div>

    <!-- Sidebar -->
    <div 
        v-if="!isCinema"
        class="fixed inset-y-0 left-0 z-40 lg:static transition-all duration-300 ease-in-out bg-gray-900 border-r border-gray-800 flex flex-col"
        :class="[
            mobileSidebarOpen ? 'translate-x-0 w-80 shadow-2xl' : '-translate-x-full lg:translate-x-0',
            desktopSidebarOpen ? 'lg:w-80' : 'lg:w-0 lg:border-r-0 lg:overflow-hidden'
        ]"
    >
        <Sidebar 
            :modules="modules" 
            :currentLessonId="currentLesson?.id" 
            @selectLesson="onSelectLesson" 
            :isOpen="true"
        />
    </div>

    <!-- Main Content -->
    <main 
        class="flex-1 flex flex-col h-full relative min-w-0 bg-black transition-all"
        :class="{ 'pt-14 lg:pt-0': !isCinema }"
    >
        <!-- Toolbar -->
        <header v-if="!isCinema" class="hidden lg:flex items-center justify-between px-6 py-3 border-b border-gray-800 bg-gray-900/50 backdrop-blur shrink-0 z-20 h-14">
             <div class="flex items-center space-x-4">
                 <button 
                    @click="desktopSidebarOpen = !desktopSidebarOpen"
                    class="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
                 >
                    <PanelLeftClose v-if="desktopSidebarOpen" :size="20" />
                    <PanelLeftOpen v-else :size="20" />
                 </button>
                 <h2 class="text-lg font-bold text-white max-w-[400px] truncate">
                    {{ currentLesson?.title }}
                 </h2>
             </div>

             <div class="flex items-center space-x-2">
                 <!-- Layout Toggles -->
                 <div class="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700/50">
                    <button @click="layoutMode = 'side'" :class="['flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all', layoutMode === 'side' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200']">
                        <RectangleVertical :size="16" /> <span>Side</span>
                    </button>
                    <button @click="layoutMode = 'cinema'" :class="['flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all', layoutMode === 'cinema' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200']">
                        <MonitorPlay :size="16" /> <span>Cinema</span>
                    </button>
                 </div>

                 <!-- Language -->
                 <div class="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700/50">
                    <button @click="language = 'en'" :class="['px-2 py-1 rounded-md text-xs font-medium', language === 'en' ? 'bg-blue-600 text-white' : 'text-gray-400']">EN</button>
                    <button @click="language = 'vi'" :class="['px-2 py-1 rounded-md text-xs font-medium', language === 'vi' ? 'bg-yellow-600 text-white' : 'text-gray-400']">VI</button>
                    <button @click="language = 'both'" :class="['px-2 py-1 rounded-md text-xs font-medium', language === 'both' ? 'bg-green-600 text-white' : 'text-gray-400']">Both</button>

                 </div>

                 <!-- Subtitles Toggle -->
                 <div class="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700/50 ml-2">
                    <button 
                        @click="showSubtitles = !showSubtitles" 
                        :class="['px-2 py-1 rounded-md text-xs font-medium transition-all', showSubtitles ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200']"
                    >
                        CC
                    </button>
                 </div>
             </div>
        </header>

        <!-- Cinema Exit -->
        <button 
            v-if="isCinema" 
            @click="layoutMode = 'side'"
            class="absolute top-4 right-4 z-50 bg-gray-900/50 hover:bg-gray-900 text-white p-2 rounded-lg border border-gray-700 backdrop-blur"
        >
            <Minimize :size="24" />
        </button>

        <!-- LAYOUTS -->
        
        <!-- SIDE MODE -->
        <div v-if="layoutMode === 'side'" class="flex-1 flex flex-col lg:flex-row min-h-0 min-w-0 overflow-hidden">
            <div class="h-1/2 lg:h-full lg:flex-[3] bg-black flex flex-col relative min-h-0 min-w-0 order-1 group">
                 <VideoPlayer 
                    :videoUrl="currentLesson?.video_url" 
                    @timeUpdate="onTimeUpdate"
                 >
                    <template #overlay>
                        <div v-if="showSubtitles" class="p-4 w-full flex justify-center">
                            <TranscriptViewer 
                                :transcript="currentLesson?.transcript" 
                                :currentTime="currentTime"
                                :language="language"
                                mode="subtitle"
                                @seek="onSeek"
                            />
                        </div>
                    </template>
                 </VideoPlayer>
            </div>
            <div class="h-1/2 lg:h-full lg:flex-1 bg-gray-900 border-l border-gray-800 overflow-hidden min-h-0 min-w-0 flex flex-col order-2">
                <TranscriptViewer 
                    :transcript="currentLesson?.transcript" 
                    :currentTime="currentTime"
                    :language="language"
                    mode="list"
                    @seek="onSeek"
                />
            </div>
        </div>

        <!-- BOTTOM MODE REMOVED -->

        <!-- CINEMA MODE -->
        <div v-if="layoutMode === 'cinema'" class="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
             <div class="flex-1 bg-black relative min-h-0 min-w-0 w-full flex flex-col p-4 md:p-8 overflow-hidden">
                 <div class="flex-1 relative w-full min-h-0 min-w-0">
                     <VideoPlayer 
                        :videoUrl="currentLesson?.video_url" 
                        @timeUpdate="onTimeUpdate"
                     >
                        <template #overlay>
                            <div v-if="showSubtitles" class="p-4 w-full flex justify-center">
                                <TranscriptViewer 
                                   :transcript="currentLesson?.transcript" 
                                   :currentTime="currentTime"
                                   :language="language"
                                   mode="subtitle"
                                   @seek="onSeek"
                                />
                            </div>
                        </template>
                     </VideoPlayer>
                 </div>
             </div>
             <!-- Transcript Bottom -->
             <div class="h-[15vh] min-h-[100px] bg-gray-900 border-t border-gray-800 overflow-hidden shrink-0">
                 <TranscriptViewer 
                    :transcript="currentLesson?.transcript" 
                    :currentTime="currentTime"
                    :language="language"
                    mode="list"
                    @seek="onSeek"
                 />
             </div>
        </div>

    </main>

    <!-- Mobile Backdrop -->
    <div v-if="mobileSidebarOpen && !isCinema" @click="mobileSidebarOpen = false" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"></div>
  </div>
</template>
