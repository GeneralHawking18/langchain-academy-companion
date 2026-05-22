<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  videoUrl: String,
});

const emit = defineEmits(['timeUpdate']);

const wrapperRef = ref(null);
const videoId = ref(null);
const isFullscreen = ref(false);
let wistiaVideo = null;

// Extract Video ID
function extractVideoId(url) {
  if (!url) return null;
  const match = url.match(/medias\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

watch(() => props.videoUrl, (newUrl) => {
  videoId.value = extractVideoId(newUrl);
  wistiaVideo = null;
}, { immediate: true });

// ----- Our own fullscreen -----
async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    // Fullscreen our wrapper — transcript overlay is inside, so it shows too
    await wrapperRef.value?.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
}

function onFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement;
  
  if (!document.fullscreenElement && wistiaVideo) {
    // When returning from fullscreen, Wistia foam can get stuck.
    // Instead of forcing DOM widths, tell Wistia API to recalculate
    if (wrapperRef.value) {
       // Briefly hide the iframe, trigger resize, then show
       const wistiaFrame = wrapperRef.value.querySelector('.wistia_embed');
       if (wistiaFrame) {
          wistiaFrame.style.width = '100%';
          wistiaFrame.style.height = '100%';
          // Important: Wistia listens for window resize to reflow
          setTimeout(() => {
              window.dispatchEvent(new Event('resize'));
          }, 100);
          setTimeout(() => {
              window.dispatchEvent(new Event('resize'));
          }, 300);
       }
    }
  }
}

onMounted(() => {
  // Load Wistia Script if not present
  if (!document.getElementById('wistia_script')) {
    const script = document.createElement('script');
    script.id = 'wistia_script';
    script.src = 'https://fast.wistia.com/assets/external/E-v1.js';
    script.async = true;
    document.head.appendChild(script);
  }

  // Bind Wistia time updates
  window._wq = window._wq || [];
  window._wq.push({
    id: '_all',
    onReady: function(video) {
        wistiaVideo = video;
        video.bind('timechange', (t) => {
            emit('timeUpdate', t);
        });
    }
  });

  // Track our own fullscreen state
  document.addEventListener('fullscreenchange', onFullscreenChange);
});

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange);
});
</script>

<template>
  <!--
    wrapperRef is what we requestFullscreen() on.
    Because both the Wistia embed AND the transcript overlay (#overlay slot)
    are children of this wrapper, BOTH are visible during native browser fullscreen.
    We hide Wistia's own fullscreen button (fullscreenButton=false) to avoid confusion.
  -->
  <div
    ref="wrapperRef"
    class="w-full h-full bg-black relative flex items-center justify-center overflow-hidden"
  >
    <!-- Wistia Embed — fullscreenButton=false removes Wistia's own button -->
    <div v-if="videoId" class="w-full h-full relative">
       <div :key="videoId" class="w-full h-full">
         <div
           :class="`wistia_embed wistia_async_${videoId} videoFoam=true fullscreenButton=false`"
           style="width:100%;height:100%"
         >&nbsp;</div>
       </div>
    </div>
    <div v-else class="text-gray-500">
      Select a lesson to play video
    </div>

    <!-- Transcript overlay: always inside wrapperRef, so visible in fullscreen -->
    <div
      style="position:absolute; bottom:0; left:0; right:0; padding-bottom:3.5rem; pointer-events:none; z-index:100; display:flex; justify-content:center;"
    >
      <slot name="overlay"></slot>
    </div>

    <!-- Our custom fullscreen button (moved up to avoid Wistia controls) -->
    <button
      @click="toggleFullscreen"
      style="position:absolute; bottom:3rem; right:1.5rem; z-index:9999; background:rgba(0,0,0,0.6); border:none; border-radius:6px; padding:6px 8px; cursor:pointer; color:white; display:flex; align-items:center; transition: background 0.2s;"
      onmouseover="this.style.background='rgba(0,0,0,0.8)'"
      onmouseout="this.style.background='rgba(0,0,0,0.6)'"
      :title="isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'"
    >
      <!-- Enter fullscreen icon -->
      <svg v-if="!isFullscreen" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="15 3 21 3 21 9"></polyline>
        <polyline points="9 21 3 21 3 15"></polyline>
        <line x1="21" y1="3" x2="14" y2="10"></line>
        <line x1="3" y1="21" x2="10" y2="14"></line>
      </svg>
      <!-- Exit fullscreen icon -->
      <svg v-else xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="4 14 10 14 10 20"></polyline>
        <polyline points="20 10 14 10 14 4"></polyline>
        <line x1="10" y1="14" x2="3" y2="21"></line>
        <line x1="21" y1="3" x2="14" y2="10"></line>
      </svg>
    </button>
  </div>
</template>
