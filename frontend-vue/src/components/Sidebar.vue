<script setup>
import { computed } from 'vue';
import { ChevronRight, PlayCircle, CheckCircle } from 'lucide-vue-next';

const props = defineProps({
  modules: { type: Array, default: () => [] },
  currentLessonId: String,
  isOpen: Boolean
});

const emit = defineEmits(['selectLesson']);

const modules = computed(() => props.modules);
</script>

<template>
  <div class="h-full bg-gray-900 overflow-y-auto border-r border-gray-800 text-gray-300 select-none">
    <div v-for="mod in modules" :key="mod.title" class="mb-2">
      <div class="px-4 py-3 bg-gray-800/50 font-semibold text-sm text-gray-100 uppercase tracking-wider sticky top-0 z-10 backdrop-blur-md">
        {{ mod.title }}
      </div>
      <div>
        <div 
          v-for="lesson in mod.lessons" 
          :key="lesson.id"
          @click="emit('selectLesson', lesson)"
          class="flex items-center px-4 py-3 cursor-pointer hover:bg-gray-800 transition-colors group border-l-2"
          :class="{
            'bg-gray-800 border-green-500 text-white': currentLessonId === lesson.id,
            'border-transparent': currentLessonId !== lesson.id
          }"
        >
            <div class="mr-3 text-gray-500 group-hover:text-green-400 transition-colors">
                <PlayCircle v-if="currentLessonId === lesson.id" :size="18" />
                <div v-else class="w-[18px] h-[18px] rounded-full border border-gray-600"></div>
            </div>
            <div class="text-sm font-medium leading-tight">
                {{ lesson.title }}
            </div>
        </div>
      </div>
    </div>
  </div>
</template>
