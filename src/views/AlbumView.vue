<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import NavBar from '@/components/layout/NavBar.vue'
import ImageGrid from '@/components/ImageGrid.vue'
import ImagePreview from '@/components/ImagePreview.vue'
import { useImages, kindOf, type ImageRecord } from '@/composables/useImages'

const {
  images,
  loading,
  error,
  fetchImages,
  deleteImage
} = useImages()

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'image', label: '图片' },
  { key: 'video', label: '视频' },
  { key: 'audio', label: '音频' },
  { key: 'doc', label: '文档' },
  { key: 'other', label: '其他' },
] as const
type FilterKey = typeof FILTERS[number]['key']

const filter = ref<FilterKey>('all')
const query = ref('')

function groupOf(img: ImageRecord): FilterKey {
  const k = kindOf(img)
  if (k === 'image' || k === 'video' || k === 'audio') return k
  if (k === 'pdf' || k === 'text' || k === 'doc') return 'doc'
  return 'other'
}

// 筛选 + 搜索后的列表；预览的上一个/下一个也基于它
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return images.value.filter(
    (img) => (filter.value === 'all' || groupOf(img) === filter.value) && (!q || img.name.toLowerCase().includes(q)),
  )
})

const selectedIndex = ref(-1)
const showPreview = ref(false)

function handleSelect(image: ImageRecord) {
  selectedIndex.value = filtered.value.indexOf(image)
  showPreview.value = true
}

function handleClose() {
  showPreview.value = false
  selectedIndex.value = -1
}

function handlePrev() {
  if (selectedIndex.value > 0) {
    selectedIndex.value--
  }
}

function handleNext() {
  if (selectedIndex.value < filtered.value.length - 1) {
    selectedIndex.value++
  }
}

async function handleDelete(id: string) {
  if (confirm('确定要删除这个文件吗？')) {
    const success = await deleteImage(id)
    if (success) {
      handleClose()
    }
  }
}

onMounted(() => {
  fetchImages()
})
</script>

<template>
  <div class="min-h-screen">
    <NavBar />

    <main class="max-w-6xl mx-auto px-4 py-8">
      <div class="flex items-center justify-between mb-8">
        <div>
          <h1 class="text-3xl font-bold gradient-text tracking-tight">我的文件</h1>
          <p class="text-sm text-text-secondary mt-2">共 <span class="gradient-text font-bold">{{ images.length }}</span> 个文件<template v-if="filtered.length !== images.length"> · 当前显示 {{ filtered.length }} 个</template> · 永久保存</p>
        </div>
        <button
          @click="fetchImages"
          class="px-6 py-3 rounded-xl gradient-btn text-white font-semibold transition-all duration-300 hover:scale-105 shadow-lg"
        >
          刷新
        </button>
      </div>

      <div class="mb-6 flex flex-col sm:flex-row gap-3 sm:items-center">
        <input
          v-model="query"
          type="search"
          placeholder="搜索文件名…"
          class="flex-1 min-w-0 px-4 py-3 rounded-xl glass-card text-text-primary bg-transparent outline-none focus:ring-2 focus:ring-accent/40"
        />
        <div class="flex flex-wrap gap-2">
          <button
            v-for="f in FILTERS"
            :key="f.key"
            @click="filter = f.key"
            :class="[
              'px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300',
              filter === f.key ? 'gradient-btn text-white shadow-lg' : 'glass-card text-text-secondary hover:scale-105'
            ]"
          >
            {{ f.label }}
          </button>
        </div>
      </div>

      <div v-if="error" class="mb-6 glass-card rounded-2xl p-4 border-red-500/30 bg-red-500/10">
        <div class="flex items-center gap-3 text-red-500">
          <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span class="font-medium">{{ error }}</span>
        </div>
      </div>

      <ImageGrid :images="filtered" :loading="loading" @select="handleSelect" />

      <div
        v-if="!loading && filtered.length === 0"
        class="text-center py-20"
      >
        <div class="w-24 h-24 mx-auto mb-6 rounded-3xl glass-card flex items-center justify-center shadow-lg">
          <svg class="w-12 h-12 gradient-text" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p class="text-text-secondary text-lg font-medium">{{ images.length === 0 ? '还没有上传过文件' : '没有符合条件的文件' }}</p>
      </div>
    </main>

    <ImagePreview
      v-if="showPreview && selectedIndex >= 0"
      :image="filtered[selectedIndex]"
      :has-prev="selectedIndex > 0"
      :has-next="selectedIndex < filtered.length - 1"
      @close="handleClose"
      @prev="handlePrev"
      @next="handleNext"
      @delete="handleDelete"
    />
  </div>
</template>
