import { defineEventHandler } from 'h3'
import newsData from '../../newsData.json'

export default defineEventHandler(() => {
  return Array.isArray(newsData) ? newsData : []
})
