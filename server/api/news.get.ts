import { defineEventHandler } from 'h3'

const GITHUB_NEWS_URL = 'https://raw.githubusercontent.com/Lim-JongTae/vulture-news/refs/heads/main/news.json'

export default defineEventHandler(async () => {
  try {
    const rawData = await $fetch<any[] | string>(GITHUB_NEWS_URL, {
      parseResponse: JSON.parse
    })
    const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.error('Failed to fetch news from GitHub:', err)
    return []
  }
})
