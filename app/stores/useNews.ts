import { defineStore } from 'pinia'
import type { NewsItem } from '~~/types/my-types'

export const useNewsStore = defineStore('newsStore', {
  state: () => ({
    news: [] as NewsItem[],
    loading: true,
    error: null as any
  }),

  getters: {
    sortedNews: (state) => {
      return [...state.news].sort((a, b) => {
        const aId = typeof a.id === 'number' ? a.id : Number(a.id) || 0
        const bId = typeof b.id === 'number' ? b.id : Number(b.id) || 0
        return bId - aId
      })
    },
    newsCount: (state) => state.news.length
  },

  actions: {
    async fetchNews(force = false) {
      if (this.news.length > 0 && !force) return
      if (process.server) return

      this.loading = true
      this.error = null

      try {
        const data = await $fetch<NewsItem[]>('/api/news')
        this.news = Array.isArray(data) ? data : []
      } catch (error: any) {
        console.error('News fetch error:', error)
        this.error = error?.message || error
      } finally {
        this.loading = false
      }
    },

    async refreshNews() {
      this.news = []
      await this.fetchNews(true)
    }
  }
})
