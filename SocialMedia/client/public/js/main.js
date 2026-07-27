// js/main.js
// Logic for the Home Feed page (index.html): rendering the latest posts,
// creating new posts, liking/unliking, commenting, editing and deleting.

let feedPage = 1;
let feedHasMore = true;
let feedLoading = false;
const currentUser = Auth.getUser();

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;
  renderNavbar('home');
  setupCreatePostBox();
  loadFeed();
  setupInfiniteScroll();
});

/* ------------------------------------------------------------
   Fetch & render feed
   ------------------------------------------------------------ */
async function loadFeed() {
  if (feedLoading || !feedHasMore) return;
  feedLoading = true;

  const loader = document.getElementById('feedLoader');
  loader.classList.remove('hidden');

  try {
    const data = await API.getFeed(feedPage, 10);
    const feedContainer = document.getElementById('feedContainer');

    if (data.posts.length === 0 && feedPage === 1) {
      feedContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <h3>No posts yet</h3>
          <p>Follow people or create your first post to see content here.</p>
        </div>`;
    } else {
      data.posts.forEach((post) => feedContainer.insertAdjacentHTML('beforeend', renderPostCard(post)));
      attachPostCardListeners();
    }

    feedHasMore = data.hasMore;
    feedPage += 1;

    if (!feedHasMore && data.totalPosts > 0) {
      document.getElementById('endOfFeed').classList.remove('hidden');
    }
  } catch (err) {
    showToast('Failed to load feed: ' + err.message, 'error');
  } finally {
    feedLoading = false;
    loader.classList.add('hidden');
  }
}

function setupInfiniteScroll() {
  window.addEventListener('scroll', () => {
    const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 400;
    if (nearBottom) loadFeed();
  });
}

/* ------------------------------------------------------------
   Post card template
   ------------------------------------------------------------ */
function renderPostCard(post) {
  const isOwner = currentUser && post.user._id === currentUser.id;
  const isLiked = currentUser && post.likes.includes(currentUser.id);

  return `
    <article class="post-card" data-post-id="${post._id}">
      <div class="post-header">
        <a href="/profile.html?id=${post.user._id}" class="user-info">
          <img src="${avatarSrc(post.user.avatar)}" class="avatar avatar-sm" alt="${escapeHTML(post.user.username)}" />
          <div>
            <div class="username">${escapeHTML(post.user.username)}</div>
            <div class="timestamp">${timeAgo(post.createdAt)}</div>
          </div>
        </a>
        ${isOwner ? `
          <div class="post-menu">
            <button class="icon-btn menu-toggle" aria-label="Post options">⋯</button>
            <div class="post-menu-dropdown hidden">
              <button class="edit-post-btn">✏️ Edit Post</button>
              <button class="delete-post-btn">🗑️ Delete Post</button>
            </div>
          </div>` : ''}
      </div>

      ${post.image ? `
        <div class="post-image-wrapper">
          <img src="${post.image}" class="post-image" alt="Post image" loading="lazy" />
        </div>` : ''}

      <div class="post-actions">
        <button class="action-btn like-btn ${isLiked ? 'liked' : ''}" data-liked="${isLiked}">
          <span class="heart-icon">${isLiked ? '❤️' : '🤍'}</span> <span class="like-label">${isLiked ? 'Liked' : 'Like'}</span>
        </button>
        <button class="action-btn toggle-comments-btn">
          💬 <span>Comment</span>
        </button>
      </div>

      <div class="post-stats">
        <span class="likes-count">${post.likes.length}</span> like${post.likes.length !== 1 ? 's' : ''}
      </div>

      ${post.caption ? `
        <div class="post-caption">
          <span class="cap-username">${escapeHTML(post.user.username)}</span>${escapeHTML(post.caption)}
        </div>` : ''}

      <div class="comments-section hidden">
        <button class="view-comments-link">View all ${post.commentsCount} comments</button>
        <div class="comments-list"></div>
        <form class="add-comment-form">
          <input type="text" placeholder="Add a comment..." class="comment-input" maxlength="500" required />
          <button type="submit">Post</button>
        </form>
      </div>
    </article>
  `;
}

/* ------------------------------------------------------------
   Event delegation for post cards
   ------------------------------------------------------------ */
function attachPostCardListeners() {
  document.querySelectorAll('.post-card').forEach((card) => {
    if (card.dataset.bound) return;
    card.dataset.bound = 'true';
    const postId = card.dataset.postId;

    // Like / unlike
    card.querySelector('.like-btn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      try {
        const res = await API.toggleLike(postId);
        btn.dataset.liked = res.liked;
        btn.classList.toggle('liked', res.liked);
        btn.querySelector('.heart-icon').textContent = res.liked ? '❤️' : '🤍';
        btn.querySelector('.like-label').textContent = res.liked ? 'Liked' : 'Like';
        const likesCountEl = card.querySelector('.likes-count');
        likesCountEl.textContent = res.likesCount;
        likesCountEl.nextSibling.textContent = ` like${res.likesCount !== 1 ? 's' : ''}`;
      } catch (err) {
        showToast('Failed to update like: ' + err.message, 'error');
      }
    });

    // Toggle comments visibility
    const commentsSection = card.querySelector('.comments-section');
    const showComments = async () => {
      commentsSection.classList.remove('hidden');
      await loadComments(postId, card);
    };
    card.querySelector('.toggle-comments-btn').addEventListener('click', () => {
      commentsSection.classList.contains('hidden') ? showComments() : commentsSection.classList.add('hidden');
    });
    card.querySelector('.view-comments-link').addEventListener('click', showComments);

    // Add comment
    card.querySelector('.add-comment-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = card.querySelector('.comment-input');
      const text = input.value.trim();
      if (!text) return;
      try {
        await API.addComment(postId, text);
        input.value = '';
        await loadComments(postId, card);
        const link = card.querySelector('.view-comments-link');
        const currentCount = parseInt(link.textContent.match(/\d+/)?.[0] || '0', 10);
        link.textContent = `View all ${currentCount + 1} comments`;
      } catch (err) {
        showToast('Failed to add comment: ' + err.message, 'error');
      }
    });

    // Post menu (owner only)
    const menuToggle = card.querySelector('.menu-toggle');
    if (menuToggle) {
      const dropdown = card.querySelector('.post-menu-dropdown');
      menuToggle.addEventListener('click', () => dropdown.classList.toggle('hidden'));
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.post-menu')) dropdown.classList.add('hidden');
      });

      card.querySelector('.edit-post-btn').addEventListener('click', () => openEditPostModal(postId, card));
      card.querySelector('.delete-post-btn').addEventListener('click', () => confirmDeletePost(postId, card));
    }
  });
}

async function loadComments(postId, card) {
  const list = card.querySelector('.comments-list');
  list.innerHTML = '<div class="loader"><div class="spinner"></div></div>';
  try {
    const { comments } = await API.getComments(postId);
    if (comments.length === 0) {
      list.innerHTML = `<p style="color:var(--text-muted); font-size:0.85rem; padding: 6px 0;">No comments yet. Be the first!</p>`;
      return;
    }
    list.innerHTML = comments.map((c) => renderComment(c)).join('');
    attachCommentListeners(list, postId, card);
  } catch (err) {
    list.innerHTML = `<p style="color:var(--like-red); font-size:0.85rem;">Failed to load comments</p>`;
  }
}

function renderComment(comment) {
  const isOwner = currentUser && comment.user._id === currentUser.id;
  return `
    <div class="comment-item" data-comment-id="${comment._id}">
      <img src="${avatarSrc(comment.user.avatar)}" class="avatar avatar-sm" alt="${escapeHTML(comment.user.username)}" />
      <div class="comment-text">
        <span class="comment-username">${escapeHTML(comment.user.username)}</span>${escapeHTML(comment.text)}
        <span class="comment-time">${timeAgo(comment.createdAt)}</span>
      </div>
      ${isOwner ? `<button class="delete-comment" title="Delete comment">🗑️</button>` : ''}
    </div>
  `;
}

function attachCommentListeners(list, postId, card) {
  list.querySelectorAll('.delete-comment').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const item = e.currentTarget.closest('.comment-item');
      const commentId = item.dataset.commentId;
      try {
        await API.deleteComment(commentId);
        item.remove();
        const link = card.querySelector('.view-comments-link');
        const currentCount = parseInt(link.textContent.match(/\d+/)?.[0] || '1', 10);
        link.textContent = `View all ${Math.max(0, currentCount - 1)} comments`;
      } catch (err) {
        showToast('Failed to delete comment: ' + err.message, 'error');
      }
    });
  });
}

/* ------------------------------------------------------------
   Create Post
   ------------------------------------------------------------ */
function setupCreatePostBox() {
  const mount = document.getElementById('createPostMount');
  mount.innerHTML = `
    <div class="create-post-box">
      <img src="${avatarSrc(currentUser.avatar)}" class="avatar avatar-md" alt="${escapeHTML(currentUser.username)}" />
      <button class="prompt" id="openCreatePostModal">What's on your mind, ${escapeHTML(currentUser.username)}?</button>
    </div>
  `;
  document.getElementById('openCreatePostModal').addEventListener('click', openCreatePostModal);
}

function openCreatePostModal() {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>Create Post</h3>
        <button class="icon-btn" id="closeCreateModal">✕</button>
      </div>
      <div class="modal-body">
        <form id="createPostForm">
          <div class="form-group">
            <textarea id="postCaption" placeholder="Write a caption..." maxlength="2200"></textarea>
          </div>
          <label class="upload-label" for="postImageInput">📷 <span id="uploadLabelText">Add a photo (optional)</span></label>
          <input type="file" id="postImageInput" accept="image/*" class="hidden" />
          <div id="imagePreviewContainer"></div>
          <div class="modal-footer" style="padding:16px 0 0;">
            <button type="button" class="btn btn-ghost" id="cancelCreatePost">Cancel</button>
            <button type="submit" class="btn btn-gradient">Share</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeModal = () => overlay.remove();
  overlay.querySelector('#closeCreateModal').addEventListener('click', closeModal);
  overlay.querySelector('#cancelCreatePost').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

  const imageInput = overlay.querySelector('#postImageInput');
  const previewContainer = overlay.querySelector('#imagePreviewContainer');
  let selectedFile = null;

  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (!file) return;
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      previewContainer.innerHTML = `
        <div class="image-preview-wrapper">
          <img src="${e.target.result}" alt="Preview" />
          <button type="button" class="remove-preview" id="removePreview">✕</button>
        </div>`;
      overlay.querySelector('#removePreview').addEventListener('click', () => {
        selectedFile = null;
        imageInput.value = '';
        previewContainer.innerHTML = '';
      });
    };
    reader.readAsDataURL(file);
  });

  overlay.querySelector('#createPostForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const caption = overlay.querySelector('#postCaption').value.trim();

    if (!caption && !selectedFile) {
      showToast('Add a caption or a photo to post', 'error');
      return;
    }

    const submitBtn = overlay.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Posting...';

    try {
      const formData = new FormData();
      formData.append('caption', caption);
      if (selectedFile) formData.append('image', selectedFile);

      const { post } = await API.createPost(formData);

      // Prepend new post to the feed
      document.getElementById('feedContainer').insertAdjacentHTML('afterbegin', renderPostCard(post));
      attachPostCardListeners();

      showToast('Post created successfully!');
      closeModal();
    } catch (err) {
      showToast('Failed to create post: ' + err.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Share';
    }
  });
}

/* ------------------------------------------------------------
   Edit Post
   ------------------------------------------------------------ */
function openEditPostModal(postId, card) {
  const currentCaption = card.querySelector('.post-caption')?.textContent.replace(card.querySelector('.cap-username')?.textContent || '', '').trim() || '';

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>Edit Post</h3>
        <button class="icon-btn" id="closeEditModal">✕</button>
      </div>
      <div class="modal-body">
        <form id="editPostForm">
          <div class="form-group">
            <textarea id="editCaption" maxlength="2200">${escapeHTML(currentCaption)}</textarea>
          </div>
          <label class="upload-label" for="editImageInput">📷 <span>Replace photo (optional)</span></label>
          <input type="file" id="editImageInput" accept="image/*" class="hidden" />
          <div id="editImagePreview"></div>
          <div class="modal-footer" style="padding:16px 0 0;">
            <button type="button" class="btn btn-ghost" id="cancelEditPost">Cancel</button>
            <button type="submit" class="btn btn-gradient">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeModal = () => overlay.remove();
  overlay.querySelector('#closeEditModal').addEventListener('click', closeModal);
  overlay.querySelector('#cancelEditPost').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

  let selectedFile = null;
  const imageInput = overlay.querySelector('#editImageInput');
  const previewContainer = overlay.querySelector('#editImagePreview');
  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (!file) return;
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      previewContainer.innerHTML = `<div class="image-preview-wrapper"><img src="${e.target.result}" alt="Preview" /></div>`;
    };
    reader.readAsDataURL(file);
  });

  overlay.querySelector('#editPostForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const caption = overlay.querySelector('#editCaption').value.trim();
    const submitBtn = overlay.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      const formData = new FormData();
      formData.append('caption', caption);
      if (selectedFile) formData.append('image', selectedFile);

      const { post } = await API.updatePost(postId, formData);

      // Replace the card in place
      const newCardHTML = renderPostCard(post);
      card.outerHTML = newCardHTML;
      attachPostCardListeners();

      showToast('Post updated successfully!');
      closeModal();
    } catch (err) {
      showToast('Failed to update post: ' + err.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Changes';
    }
  });
}

/* ------------------------------------------------------------
   Delete Post
   ------------------------------------------------------------ */
function confirmDeletePost(postId, card) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" style="max-width: 380px;">
      <div class="modal-body" style="text-align:center; padding: 28px 20px;">
        <h3 style="font-family: var(--font-display); margin-bottom: 10px;">Delete post?</h3>
        <p style="color: var(--text-secondary); font-size: 0.88rem; margin-bottom: 20px;">This action cannot be undone.</p>
        <div style="display:flex; gap:10px; justify-content:center;">
          <button class="btn btn-ghost" id="cancelDelete">Cancel</button>
          <button class="btn btn-danger" style="background:var(--like-red); color:#fff;" id="confirmDelete">Delete</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#cancelDelete').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  overlay.querySelector('#confirmDelete').addEventListener('click', async () => {
    try {
      await API.deletePost(postId);
      card.remove();
      showToast('Post deleted');
      overlay.remove();
    } catch (err) {
      showToast('Failed to delete post: ' + err.message, 'error');
    }
  });
}
