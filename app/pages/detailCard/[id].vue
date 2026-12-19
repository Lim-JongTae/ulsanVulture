<template>
  <div v-if="post" class="post-view">
    <div class="container quillWrapper">     
      <h2>{{ post.blogTitle }}</h2>
      <h4>게시일: {{ new Date(post.blogDate).toLocaleString('ko-KR', {dateStyle: 'long' })}}</h4>
      <img :src="post.blogCoverPhoto" alt="Cover Photo" />
      <div class="post-content ql-editor" v-html="post.blogHTML"></div>
    </div>
    <div class="text-center">
      <UButton to="/views/blogs" icon="i-heroicons-receipt-refund-16-solid">되돌아가기</UButton>
    </div>
  </div>
</template>

<script setup>
definePageMeta({
  layout: 'create-layout'
})
  const route = useRoute()

  const post = ref(null)
  const cardStore = useGetCardStore()
  onMounted(async() => {
    post.value = await cardStore.fetchPostById(String(route.params.id))
  })
</script>

<style scoped>
.post-view {   
  position: relative;
  height: 100%;
}
.container {
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 20px;
  text-align: left;
}
.container img {
  width: 100%;
  height: auto;
  border-radius: 20px;
  object-fit: cover;
  box-shadow: 5px 5px 5px grey;
}
.container h2 {
  position: absolute;
  padding: 0 1rem;
  top: 8%;
  left: 5%;
  text-align: left;
  font-size: 1.5rem;
  margin-bottom: 2rem;
  background: rgba(41, 40, 40, 0.5);
  border-radius: 10px;;
  backdrop-filter: blur(50%);
  color: beige;
}
.post-content {
  font-size: 1rem;
  font-weight: 500;  
  margin-top: 1rem;
  text-align: center;
}
</style>