<script setup>
import { ref, computed, watch, nextTick } from 'vue';

const props = defineProps({
  transcript: { type: Array, default: () => [] },
  currentTime: { type: Number, default: 0 },
  mode: { type: String, default: 'list' }, // 'list' or 'subtitle'
  language: { type: String, default: 'both' } // 'en', 'vi', 'both'
});

const emit = defineEmits(['seek']);

const activeIndex = ref(-1);
const listContainer = ref(null);

// Find active segment based on time
watch(() => props.currentTime, (time) => {
  if (!props.transcript) {
    activeIndex.value = -1;
    return;
  }
  
  // Find the segment where time is between start and start + duration (or next start)
  // Simple check: Find last segment where start <= time
  const idx = props.transcript.findLastIndex(seg => seg.start <= time);
  if (idx !== activeIndex.value) {
    activeIndex.value = idx;
    scrollToActive();
  }
});

// Scroll to active item
function scrollToActive() {
  if (props.mode !== 'list' || !listContainer.value) return;
  
  // Use nextTick to ensure DOM is updated
  nextTick(() => {
    const activeEl = listContainer.value.querySelector('.active-segment');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}

const showEn = computed(() => props.language === 'en' || props.language === 'both');
const showVi = computed(() => props.language === 'vi' || props.language === 'both');

function handleSeek(time) {
    emit('seek', time);
}
</script>

<template>
  <div class="h-full overflow-hidden flex flex-col relative">
    <!-- List Mode -->
    <div 
        v-if="mode === 'list'" 
        ref="listContainer"
        class="flex-1 overflow-y-auto p-4 space-y-4"
    >
        <div 
            v-for="(seg, index) in transcript" 
            :key="index"
            class="p-2 rounded-lg transition-colors cursor-pointer hover:bg-gray-800"
            :class="{ 'bg-gray-800 ring-1 ring-gray-700 active-segment': index === activeIndex }"
            @click="handleSeek(seg.start)"
        >
            <div class="flex items-start gap-3">
                <span class="text-xs text-gray-500 font-mono mt-1 min-w-[35px]">{{ new Date(seg.start * 1000).toISOString().substr(14, 5) }}</span>
                <div class="flex-1 space-y-1">
                    <p v-if="showEn" class="text-sm text-gray-200">{{ seg.text }}</p>
                    <p v-if="showVi" class="text-sm text-green-400/90 italic">{{ seg.text_vi }}</p>
                </div>
            </div>
        </div>
    </div>

    <!-- Subtitle Mode (Overlay style) -->
    <div 
        v-else 
        class="flex flex-col items-center justify-center px-6 py-4 text-center space-y-1 animate-in fade-in duration-300 bg-black/60 backdrop-blur-sm rounded-xl mx-4 shadow-lg"
    >
         <div v-if="activeIndex !== -1 && transcript[activeIndex]" class="max-w-3xl animate-in fade-in slide-in-from-bottom-2 duration-300">
             <p v-if="showEn" class="text-white text-lg lg:text-xl font-medium mb-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] [text-shadow:_0_1px_2px_rgb(0_0_0_/_80%)]">
               {{ transcript[activeIndex].text }}
             </p>
             <p v-if="showVi" class="text-green-300 text-base lg:text-lg italic drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] [text-shadow:_0_1px_2px_rgb(0_0_0_/_80%)]">
               {{ transcript[activeIndex].text_vi }}
             </p>
         </div>
    </div>
  </div>
</template>
