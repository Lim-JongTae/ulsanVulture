<template>
  <div>   
    <blog-cover-preview v-if="cardStore.blogPhotoPreview && cardStore.blogPhotoFileURL" />  
    <LoadingView v-show="loading" />
    <div class="create-post">
      <div class="container">
        <div :class="{ invisible: !error }" class="err-message">
          <p><span>{{ errorMsg }}</span></p>
        </div>
        <div class="blog-info">
          <UInput variant="ghost" 
            class="input h-16" 
            type="text" 
            autofocus 
            placeholder="블로그 제목을 입력하세요" 
            v-model="blogTitle"
          />         
          <div class="flex justify-start items-center">
            <div class="upload-file">
              <label for="blog-photo" class="-ml-40 -mb-9">사진선택</label>
              <input 
                variant="ghost"    
                class="input"                
                type="file"                  
                accept=".png, .jpg, .jpeg"                 
                id="blog-photo" 
                icon="i-heroicons-paper-clip-solid"
                @change="fileChange"
              />
           </div>
           <div class="mr-36 relative -mb-4">
             <UButton
              id="dis"
              icon="i-heroicons-eye" 
              class="preview button" 
              :disabled="!blogPhotoFileURL"
              :class="buttonClass"
              @click="openPreview"
             >
             사진 미리보기
            </UButton>                          
            <div class="file-selector" v-show="blogPhotoName">
              <div>파일 명:</div>
              <div class="text-align">{{ blogPhotoName }}</div>
            </div>
          </div>
          </div>          
        </div>
        <div v-if="notFound" class="text-center py-20">
          <p class="mb-6">게시글을 찾을 수 없습니다.</p>
          <UButton to="/views/blogs">목록으로 돌아가기</UButton>
        </div>
        <ClientOnly v-else-if="isLoaded">
          <QuillEditor 
            :options="options" 
            v-model:content="blogHTML"             
            content-type="html"
            @image-added="imageHandle"
          />      
        </ClientOnly>
      </div>
      <div class="blog-actions" v-if="isLoaded">
        <UButton @click="updateBlog" class="button">수정하기</UButton>
        <NuxtLink class="link-button" :to="`/viewEdit/${routeID}`"><UButton class="mt-8">미리보기 변경</UButton></NuxtLink>
      </div>
     </div>
    <div>      
    </div>
  </div>
 
  </template>

<script setup>  
definePageMeta({
  layout: 'create-layout'
}) 
  import { QuillEditor } from '@vueup/vue-quill'
  import '@vueup/vue-quill/dist/vue-quill.snow.css';  
  import { storeToRefs } from 'pinia';  
  import { uploadBytes, ref as ref1, getDownloadURL,  } from "firebase/storage";
  import { addDoc, collection, doc, setDoc, updateDoc } from 'firebase/firestore';

  const toolbarOptions = [
    ['bold', 'italic', 'underline', 'strike'],        // toggled buttons
    ['blockquote', 'code-block'],
    ['link', 'image', 'video', 'formula'],

    [{ 'header': 1 }, { 'header': 2 }],               // custom button values
    [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'list': 'check' }],
    [{ 'script': 'sub'}, { 'script': 'super' }],      // superscript/subscript
    [{ 'indent': '-1'}, { 'indent': '+1' }],          // outdent/indent
    [{ 'direction': 'rtl' }],                         // text direction

    [{ 'size': ['small', false, 'large', 'huge'] }],  // custom dropdown
    [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
    [{ 'color': [] }, { 'background': [] }],          // dropdown with defaults from theme
    [{ 'font': [] }],
    [{ 'align': [] }],
    ['clean']                                         // remove formatting button
  ];

  const options = ref({
    modules: {
      toolbar: toolbarOptions
    },        
    readOnly: false,
    theme:'snow',  
  })
  // import Quill from "quill"
  // window.Quill = Quill
  // const ImageResize = require("quill-image-resize-module").default
  // Quill.register('modules/imageResize', ImageResize)
  // import Quill from 'quill'
  // import 'quill/dist/quill.core.css'
  // import 'quill/dist/quill.snow.css'  
  const route = useRoute()
  const cardStore = useGetCardStore()
  const userStore = useUsersStore()
  const { blogPhotoFileURL, blogPhotoName } = storeToRefs(cardStore)
  const error = ref(null)
  const errorMsg = ref(null)
  const file = ref(null)
  const toast = useToast()
  const loading = ref(false)
  const routeID = ref(null)
  const currnetBlog = ref(null)
  const isLoaded = ref(false)
  const notFound = ref(false)

  const buttonClass = computed(() => {
    return {'button-inactive': !blogPhotoFileURL.value}
  })
  onMounted(async () => {
    routeID.value = String(route.params.id)
    loading.value = true
    const post = await cardStore.fetchPostById(routeID.value)
    if (!post) {
      notFound.value = true
      error.value = true
      errorMsg.value = '게시글을 찾을 수 없습니다.'
      loading.value = false
      return
    }
    currnetBlog.value = post
    cardStore.setBlogState(post)
    isLoaded.value = true
    loading.value = false
  })
  const imageHandle = async (imgFile, Editor, cursorLocation, resetUploader) => {
    const { $storage } = useNuxtApp()
    const docRef = ref1($storage, `documents/BlogCoverPhotos/${Date.now()}_${imgFile.name}`)
    try {
      const snapshot = await uploadBytes(docRef, imgFile)
      const url = await getDownloadURL(snapshot.ref)
      Editor.insertEmbed(cursorLocation, 'image', url)
      resetUploader()
    } catch (err) {
      console.log(err)
    }
  }
  const updateBlog = async () => {
    const { $storage, $db } = useNuxtApp()
    if (!blogTitle.value?.trim() || !blogHTML.value?.trim()) {
      error.value = true
      toast.add({
        title: "블로그 제목과 내용을 입력하세요",
        color: "red",
        timeout: 1500,
      })
      return
    }
    loading.value = true
    try {
      const dataBase = doc($db, 'blogPosts', routeID.value)
      const updatePayload = {
        blogHTML: blogHTML.value,
        blogTitle: blogTitle.value
      }
      if (file.value) {
        // unique name: never overwrite or delete shared existing storage objects
        const uniqueFileName = `${Date.now()}_${file.value.name}`
        const docRef = ref1($storage, `documents/BlogCoverPhotos/${uniqueFileName}`)
        const snapshot = await uploadBytes(docRef, file.value)
        updatePayload.blogCoverPhoto = await getDownloadURL(snapshot.ref)
        updatePayload.blogCoverPhotoName = uniqueFileName
      }
      await updateDoc(dataBase, updatePayload)
      await cardStore.updatePost(routeID.value)
      toast.add({
        title: "블로그를 성공적으로 수정하였습니다.",
        color: "green",
        timeout: 3000,
      })
      await navigateTo("/views/blogs/")
    } catch (err) {
      console.log('updateError', err)
      toast.add({
        title: "블로그 수정 중 오류가 발생했습니다.",
        color: "red",
        timeout: 3000,
      })
    } finally {
      loading.value = false
    }
  }
  const fileChange = (event) => {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return
    file.value = selectedFile
    cardStore.fileNameChange(selectedFile.name)
    cardStore.createFileURL(URL.createObjectURL(selectedFile))
  }
  const openPreview = () => {
    cardStore.openPhotoPreview()
  }
  const pId = computed (() => {
    return userStore.pId
  })
  const blogCoverPhotoName = computed (() => {
    return cardStore.blogPhotoName
  })
  const blogTitle = computed({
    get() {
      return cardStore.blogTitle      
    },
    set(blogTitle) {
      cardStore.updateBlogTitle(blogTitle)
    }    
  })
  
  const blogHTML = computed({
    get() {
      return cardStore.blogHTML
    },
    set(value) {
      cardStore.newBlogPost(value)      
    }
  })
 
</script>

<style scoped>
/* edit size */
.create-post {
  position: relative;
  min-height: 400px;
  height:100%;
}
.create-post button {
  margin-top: 0
}
.link-button {
  text-decoration: none;
  color: #fff; 
}
label {
  transition: 500ms ease-in-out all;
  align-self: center;
  font-size: 14px;
  cursor: pointer;
  border-radius: 20px;
  padding: 12px 24px;
  color: #fff;
  background-color: green;
  text-decoration: none;
}
button, .link-button  {
  transition: 500ms ease-in-out all;
  align-self: center;
  font-size: 14px;
  cursor: pointer;
  border-radius: 20px;
  padding: 12px 24px;
  color: #fff;
  text-decoration: none;
}
.container {
  position: relative;
  height: 100%;
  padding: 10px 25px 60px;
}
.invisible {
  opacity: 0 !important;  
}
.err-message {
  width: 100%;
  padding: 12xp;
  font-weight: 600;
  border-radius: 8px;  
  margin-top: 10px;
  color: rgb(232, 133, 133);
  margin-bottom: 10px;
  background-color: #303030;
  opacity: 1;
  transition: 0.5s easy all;
}
p {
  font-size: 14px;  
}
.blog-info span {
  font-weight: 500;
  font-size: 13px;
  color: black;
}
.file-selector {
  position: absolute;
  top: 0;
  left: 70%;
  color: black;
}
.text-align {
  display: grid;
  grid-template-columns: minmax(300px,max-content) 1fr; 
}

.blog-info {
  display: flex;
  justify-content: space-around;
  margin-bottom: 32px;  
}
.blog-info .input:nth-child(1) {
  min-width: 300px;
  margin-right: auto;
}
.input {
  transition: 0.5s ease-in-out all;
  padding: 10px 40px;
  border: none;
  border-bottom: 1px solid #303030;
 
}
.input:focus {
  outline: none;
  box-shadow: 0 1px 0  0#303030;
}
.upload-file {
  flex: 1;
  position: relative;
  display: flex;
  margin-bottom: 18px;
  
  
}
/* 선택 파일 명 */
.upload-file .input {
  display: none;
}
.preview {
  margin-right: 150px;  
  text-transform: initial;
}
.upload-file span {
  font-size: 12px;
  margin-left: 16px;
  align-self: center;
}
.blog-actions {
  margin-top : 20px;
  margin-left: 22px;
  margin-bottom: 50px;
}

</style>
