<script setup lang="ts">
import { computed, ref, watch } from 'vue'

/**
 * Table with the consultancy's layout: sortable headers, striped rows, a footer that reads "Showing a–b of n",
 * a per-page selector (5, 10, 25, 50, 100), and pagination.
 *
 * Client mode: pass all items; the table sorts and pages them. Server mode: pass `total` and the current page's
 * items, then handle `update:page` and `update:page-size` to load the next page.
 */
export interface DataHeader {
  key: string
  title: string
  sortable?: boolean
  align?: 'start' | 'end' | 'center'
  width?: string
}

const props = withDefaults(defineProps<{
  headers: DataHeader[]
  items: Record<string, unknown>[]
  total?: number
  loading?: boolean
  page?: number
  pageSize?: number
  pageSizes?: number[]
  emptyText?: string
  rowKey?: string
}>(), {
  total: undefined,
  loading: false,
  page: 1,
  pageSize: 10,
  pageSizes: () => [5, 10, 25, 50, 100],
  emptyText: 'No data found',
  rowKey: 'id',
})

const emit = defineEmits<{
  'update:page': [value: number]
  'update:page-size': [value: number]
}>()

const serverMode = computed(() => typeof props.total === 'number')
const localPage = ref(1)
const localSize = ref(props.pageSize)
watch(() => props.pageSize, v => (localSize.value = v))
watch(() => props.page, v => (localPage.value = v))

const currentPage = computed(() => (serverMode.value ? props.page : localPage.value))
const perPage = computed(() => (serverMode.value ? props.pageSize : localSize.value))

const sortKey = ref<string | null>(null)
const sortDir = ref<'asc' | 'desc'>('asc')
const toggleSort = (key: string) => {
  if (sortKey.value === key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  else { sortKey.value = key; sortDir.value = 'asc' }
  localPage.value = 1
}
const sortIcon = (key: string) => (sortKey.value !== key ? 'ri-expand-up-down-line' : sortDir.value === 'asc' ? 'ri-arrow-up-line' : 'ri-arrow-down-line')

const sorted = computed(() => {
  if (serverMode.value || !sortKey.value) return props.items
  const key = sortKey.value
  const dir = sortDir.value === 'asc' ? 1 : -1

  return [...props.items].sort((a, b) => {
    const av = String(a[key] ?? '')
    const bv = String(b[key] ?? '')

    return (av > bv ? 1 : av < bv ? -1 : 0) * dir
  })
})

const skeletonRows = [1, 2, 3, 4, 5]
const skeletonWidth = (row: number, key: string): string => `${40 + ((row * 17 + key.length * 7) % 45)}%`

const count = computed(() => (serverMode.value ? (props.total as number) : props.items.length))
const pageCount = computed(() => Math.max(1, Math.ceil(count.value / perPage.value)))
const visibleItems = computed(() => {
  if (serverMode.value) return props.items
  const start = (localPage.value - 1) * localSize.value

  return sorted.value.slice(start, start + localSize.value)
})

const firstShown = computed(() => (count.value === 0 ? 0 : (currentPage.value - 1) * perPage.value + 1))
const lastShown = computed(() => Math.min(currentPage.value * perPage.value, count.value))

const goToPage = (p: number) => {
  if (serverMode.value) emit('update:page', p)
  else localPage.value = p
}
const setPageSize = (s: number) => {
  if (serverMode.value) emit('update:page-size', s)
  else { localSize.value = s; localPage.value = 1 }
}
</script>

<template>
  <div class="data-table">
    <div class="table-scroll">
      <table class="data-table__table" :aria-busy="loading">
        <thead>
          <tr>
            <th
              v-for="h in headers"
              :key="h.key"
              :style="{ width: h.width, textAlign: h.align ?? 'start' }"
              :aria-sort="sortKey === h.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined"
            >
              <button v-if="h.sortable" type="button" class="sort-btn" :class="{ 'sort-active': sortKey === h.key }" @click="toggleSort(h.key)">
                {{ h.title }}
                <VIcon :icon="sortIcon(h.key)" size="14" />
              </button>
              <span v-else>{{ h.title }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr v-for="n in skeletonRows" :key="'s' + n" class="skeleton-row">
              <td v-for="h in headers" :key="h.key"><div class="skeleton-bar" :style="{ width: skeletonWidth(n, h.key) }" /></td>
            </tr>
          </template>
          <template v-else>
            <tr v-for="(row, i) in visibleItems" :key="String(row[rowKey] ?? i)" class="data-row" :class="{ 'row-alt': Number(i) % 2 === 1 }">
              <td v-for="h in headers" :key="h.key" :style="{ textAlign: h.align ?? 'start' }">
                <slot :name="`cell.${h.key}`" :item="row" :value="row[h.key]">
                  <slot name="cell" :item="row" :column="h.key" :value="row[h.key]">{{ row[h.key] ?? '—' }}</slot>
                </slot>
              </td>
            </tr>
            <tr v-if="visibleItems.length === 0">
              <td :colspan="headers.length" class="empty-cell">
                <div class="d-flex flex-column align-center ga-2 py-8">
                  <VAvatar color="primary" variant="tonal" size="48"><VIcon icon="ri-inbox-archive-line" /></VAvatar>
                  <div class="font-weight-medium">{{ emptyText }}</div>
                  <slot name="empty" />
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <div class="table-footer">
      <div class="text-body-2 text-medium-emphasis" aria-live="polite">
        Showing <strong>{{ firstShown }}</strong> – <strong>{{ lastShown }}</strong> of <strong>{{ count }}</strong>
      </div>
      <div class="d-flex align-center ga-3 flex-wrap justify-end">
        <div class="d-flex align-center ga-2 text-body-2 text-medium-emphasis">
          Rows
          <VSelect
            :model-value="perPage"
            :items="pageSizes"
            density="compact"
            variant="outlined"
            hide-details
            class="page-size-select"
            aria-label="Rows per page"
            @update:model-value="(v: number) => setPageSize(v)"
          />
        </div>
        <VPagination
          :model-value="currentPage"
          :length="pageCount"
          :total-visible="5"
          density="comfortable"
          rounded="lg"
          active-color="primary"
          @update:model-value="(p: number) => goToPage(p)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.data-table {
  width: 100%;
}
.table-scroll {
  overflow-x: auto;
}
.data-table__table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.92rem;
}
.data-table__table thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 12px 16px;
  background: rgb(var(--v-theme-on-surface), 0.03);
  color: rgb(var(--v-theme-on-surface), 0.7);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border-bottom: 1px solid rgb(var(--v-theme-on-surface), 0.08);
  white-space: nowrap;
}
.sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  color: inherit;
  cursor: pointer;
}
.sort-btn:hover,
.sort-active {
  color: rgb(var(--v-theme-primary));
}
.data-table__table tbody td {
  padding: 12px 16px;
  border-bottom: 1px solid rgb(var(--v-theme-on-surface), 0.06);
  vertical-align: middle;
}
.data-row {
  transition: background 0.12s ease;
}
.data-row:hover td {
  background: rgb(var(--v-theme-primary), 0.04);
}
.row-alt td {
  background: rgb(var(--v-theme-on-surface), 0.015);
}
.empty-cell {
  text-align: center;
}
.skeleton-bar {
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgb(var(--v-theme-on-surface), 0.06), rgb(var(--v-theme-on-surface), 0.12), rgb(var(--v-theme-on-surface), 0.06));
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.table-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-top: 1px solid rgb(var(--v-theme-on-surface), 0.08);
}
.page-size-select {
  width: 92px;
}
</style>
