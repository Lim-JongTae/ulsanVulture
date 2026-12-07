<template>
  <ClientOnly>
    <Teleport to="body">
      <div
        v-if="isOpen"
        class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3"
        @click.self="close"
      >
        <div class="relative w-full max-w-[440px] h-[85vh] bg-[#faf6ee] rounded-2xl overflow-hidden shadow-2xl flex flex-col">
          <!-- 상단 닫기 바 -->
          <div class="flex items-center justify-between px-4 py-2.5 bg-[#3b2314] text-white text-xs">
            <span class="font-bold">{{ title }}</span>
            <div class="flex items-center gap-3">
              <a :href="popupUrl" target="_blank" rel="noopener noreferrer" class="underline text-amber-300">
                새 창
              </a>
              <button type="button" class="modal-btn font-bold text-sm text-white" aria-label="닫기" @click="close">
                ✕
              </button>
            </div>
          </div>

          <!-- Vercel 배포 URL 임베드 -->
          <iframe
            :src="popupUrl"
            class="w-full flex-1 border-0 bg-[#faf6ee]"
            :title="title"
          />

          <!-- 하단 오늘 하루 보지 않기 -->
          <div class="flex items-center justify-between px-4 py-2.5 bg-stone-100 text-xs text-stone-600 border-t border-stone-200">
            <button type="button" class="modal-btn hover:underline text-stone-600" @click="closeForToday">
              오늘 하루 보지 않기
            </button>
            <button type="button" class="modal-btn font-bold text-stone-800" @click="close">
              닫기
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </ClientOnly>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = withDefaults(defineProps<{
  popupUrl?: string
  title?: string
}>(), {
  popupUrl: 'https://ulsan-vulture-form.vercel.app',
  title: '울산독수리학교 안내 · 참가신청'
})

const STORAGE_KEY = 'vulture_school_modal_hide_until'
const isOpen = ref(false)

const open = () => {
  isOpen.value = true
}

const close = () => {
  isOpen.value = false
}

const closeForToday = () => {
  const tomorrow = Date.now() + 24 * 60 * 60 * 1000
  localStorage.setItem(STORAGE_KEY, String(tomorrow))
  isOpen.value = false
}

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isOpen.value) {
    close()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  const hideUntil = localStorage.getItem(STORAGE_KEY)
  if (!hideUntil || Date.now() > Number(hideUntil)) {
    isOpen.value = true
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})

defineExpose({ open, close })
</script>

<style scoped>
/* Reset global.css button defaults inside this modal */
.modal-btn {
  margin-top: 0;
  padding: 0.25rem 0.4rem;
  background-color: transparent;
  border-radius: 0.25rem;
  text-transform: none;
  line-height: 1.2;
}

.modal-btn:hover {
  background-color: transparent;
  opacity: 0.8;
}
</style>

