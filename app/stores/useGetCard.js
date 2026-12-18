import { defineStore } from 'pinia'
import { collection, getDocs, doc, query, orderBy, deleteDoc, limit, startAfter, getDoc } from "firebase/firestore";

export const useGetCardStore = defineStore('cardStore', () => {
  const blogPosts= ref([])
  const blogHTML= ref('문장을 입력하세요.')
  const postLoaded= ref(false)
  const blogTitle= ref('')
  const blogPhotoName= ref('')
  const blogPhotoFileURL= ref(null)
  const blogPhotoPreview= ref(null)    
  const editPost= ref(null)  
  const blogID = ref(null)  
  let lastVisible = ref(null)
  let userCount = ref(0)

  function filterBlogPost(id) {
    blogPosts.value = blogPosts.value.filter((post) => post.blogID !== id)
  }
  const normalizePost = (docSnap) => {
    const d = docSnap.data()
    return {
      blogID: docSnap.id,
      blogHTML: d.blogHTML,
      blogCoverPhoto: d.blogCoverPhoto,
      blogTitle: d.blogTitle,
      blogDate: d.date,
      blogCoverPhotoName: d.blogCoverPhotoName,
      blogPhotoFileURL: d.blogCoverPhoto,
    }
  }
  const upsertPost = (data) => {
    const idx = blogPosts.value.findIndex((post) => post.blogID === data.blogID)
    if (idx >= 0) {
      blogPosts.value[idx] = data
    } else {
      blogPosts.value.push(data)
    }
    blogPosts.value.sort((a, b) => (b.blogDate || 0) - (a.blogDate || 0))
  }
  const fetchPostById = async (id) => {
    if (!id) return null
    const found = blogPosts.value.find((post) => post.blogID === id)
    if (found) return found
    const { $db } = useNuxtApp()
    if (!$db) return null
    try {
      const docSnap = await getDoc(doc($db, 'blogPosts', id))
      if (!docSnap.exists()) return null
      return normalizePost(docSnap)
    } catch (error) {
      console.log('Error fetching post:', error)
      return null
    }
  }
  const updatePost = async (id) => {
    const { $db } = useNuxtApp()
    const docSnap = await getDoc(doc($db, 'blogPosts', id))
    if (!docSnap.exists()) {
      filterBlogPost(id)
      return
    }
    upsertPost(normalizePost(docSnap))
  }
  const getPost = async () => {
    const { $db } = useNuxtApp();
    try {               
      const first = query(collection($db, "blogPosts"),orderBy("date", "desc"), limit(4));            
      const documentSnapshots = await getDocs(first);  
      
      if (documentSnapshots.docs.length > 0) {
        lastVisible.value = documentSnapshots.docs[documentSnapshots.docs.length - 1];
      }
      documentSnapshots.forEach((docSnap) => {
        upsertPost(normalizePost(docSnap))
      });  
      
      postLoaded.value = true;
      // console.log('Final blogPosts:', blogPosts.value);
    } 
    catch (error) {
      console.log("Error fetching posts:", error);
    }
  }
  const getNext = async () => {
    if (!lastVisible.value) return
    const { $db } = useNuxtApp();
    try {      
      const next = query(collection($db, "blogPosts"),
        orderBy("date", "desc"),
        startAfter(lastVisible.value),
        limit(4));
        const dbResults = await getDocs(next);  // Fetch more documents as needed
        // console.log("last next", lastVisible.value);  
      dbResults.forEach((doc) => {        
        if (!blogPosts.value.some((post) => post.blogID === doc.id)) {          
          const data = {
            blogID: doc.id,  // Use doc.id for the document ID
            blogHTML: doc.data().blogHTML,
            blogCoverPhoto: doc.data().blogCoverPhoto,
            blogTitle: doc.data().blogTitle,
            blogDate: doc.data().date,
            blogCoverPhotoName: doc.data().blogCoverPhotoName,
            blogPhotoFileURL: doc.data().blogCoverPhoto,
          };          
          blogPosts.value.push(data);         
        }
      });  
      if (dbResults.docs.length > 0) {
        lastVisible.value = dbResults.docs[dbResults.docs.length - 1];
      }
      
      postLoaded.value = true;
      // console.log('Final blogPosts:', blogPosts.value);
    } 
    catch (error) {
      console.log("Error fetching posts:", error);
    }
  }
  
  // const blogPostsCards = computed(() => {
  //   return blogPosts.value.slice(0, blogPosts.value.length)
  // })
  const toggleEditPost = (payload) => {
    editPost.value = payload
  }
  const deletePost = async (id) => {
    const { $storage, $db } = useNuxtApp()    
    const docRef = doc($db, 'blogPosts', id) 
    await deleteDoc(docRef)
    filterBlogPost(id)
  }
  const setBlogState = (payload) => {
    if (!payload) return
    blogTitle.value = payload.blogTitle || ''
    blogHTML.value = payload.blogHTML || ''
    blogPhotoFileURL.value = payload.blogCoverPhoto || null
    blogPhotoName.value = payload.blogCoverPhotoName || ''
  }
  const resetBlogState = () => {
    blogTitle.value = ''
    blogHTML.value = ''
    blogPhotoName.value = ''
    blogPhotoFileURL.value = null
    blogPhotoPreview.value = false
  }
  function updateBlogTitle(payload) {
    blogTitle.value = payload
  }
  function newBlogPost(body) {
    blogHTML.value = body       
  }
  function fileNameChange(payload) {
    blogPhotoName.value = payload    
  }
  function createFileURL(payload) {
    blogPhotoFileURL.value = payload
    // console.log('file url',this.blogPhotoFileURL)
  }
  function openPhotoPreview() {
    blogPhotoPreview.value = !blogPhotoPreview.value
  }
  function getOnePost(id) {
    // console.log('id', id)
    return blogPosts.value.filter((post) => post.blogID === id)
  }  

  async function fetchUserCount() {
  const { $db } = useNuxtApp();
  try {
    const userCountDoc = await getDoc(doc($db, 'metrics', 'userCount'));
    if (userCountDoc.exists()) {
      userCount.value = userCountDoc.data().count;
    } else {
      userCount.value = 0;
    }
  } catch (error) {
    console.error('회원 수 조회 오류:', error);
  }      
}

  return { 
    getPost,   
    blogID,  
    postLoaded, 
    blogPosts, 
    blogHTML,      
    blogTitle, 
    blogPhotoFileURL,    
    blogPhotoName, 
    editPost,    
    blogPhotoPreview,
    userCount,
    // blogPostsCards,
    toggleEditPost,
    filterBlogPost,
    deletePost,
    setBlogState,
    resetBlogState,
    fetchPostById,
    updateBlogTitle,
    newBlogPost,
    fileNameChange,
    createFileURL,
    openPhotoPreview,
    updatePost,
    getOnePost,
    getNext,    
    fetchUserCount
  }
})

