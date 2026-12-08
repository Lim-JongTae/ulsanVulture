<template>
  <div>                
    <AppNavNew />        
    <main class="main-content">
      <slot />            
    </main>  
    <AppFooter /> 
  </div>
</template>

<script setup>
useSeoMeta({
  title: 'with Ulsan Vulture',
  description: '울산독수리 보호및 녹색에너지 교육활동',
  ogTitle: 'With 울산독수리',
  ogDescription: '지속가능한개발목표(SDGs),생물다양성,기후변화대처',  
  ogImage: 'https://xn--iq1bz5i5vggpbc3k.com/og_2.jpg',
  ogUrl: 'https://xn--iq1bz5i5vggpbc3k.com',
  ogLocale: 'ko_KR',
  ogSiteName: 'With울산독수리',
  twitterTitle: 'With 울산독수리',
  twitterDescription: '울산독수리 보호 및 녹색에너지 교육활동',
  twitterImage: 'https://xn--iq1bz5i5vggpbc3k.com/og_2.jpg',
  twitterCard: 'summary_large_image'
})

useHead({
  titleTemplate: '%s - 울산독수리',
  htmlAttrs: {
    lang: 'ko'
  },
  link: [
    {
      rel: 'icon',
      type: 'image/ico',
      href: '/favicon.ico'
    }
  ]
})
</script>

<style scoped>
.main-content {
  padding-top: calc(var(--header-height, 0.5rem));
}
</style>