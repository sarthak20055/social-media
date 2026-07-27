// js/profile.js
// Logic for the Profile page (profile.html): viewing any user's profile,
// following/unfollowing, editing your own profile, viewing followers/following,
// showing dashboard stats, and browsing that user's posts grid.

const params = new URLSearchParams(window.location.search);
const profileUserId = params.get('id');
const currentUserProfile = Auth.getUser();
let profileUserData = null;
let profilePosts = [];

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;
  renderNavbar('profile');

  if (!profileUserId) {
    document.getElementById('profileRoot').innerHTML = `
      <div class="empty-state"><div class="empty-icon">⚠️</div><h3>No user specified</h3></div>`;
    return;
  }

  loadProfile();
});

const isOwnProfile = () => currentUserProfile && profileUserId === currentUserProfile.id;

async function loadProfile() {
  const root = document.getElementById('profileRoot');
  root.innerHTML = `<div class="loader"><div class="spinner"></div></div>`;

  try {
    const [{ user, isFollowing }, { posts }] = await Promise.all([
      API.getUserProfile(profileUserId),
      API.getPostsByUser(profileUserId),
    ]);

    profileUserData = user;
    profilePosts = posts;

    renderProfileHeader(user, isFollowing);
    renderPostsGrid(posts);

    if (isOwnProfile()) {
      renderDashboardStats();
    }
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><div class="empty-icon">😕</div><h3>User not found</h3></div>`;
  }
}

/* ------------------------------------------------------------
   Profile Header
   ------------------------------------------------------------ */
function renderProfileHeader(user, isFollowing) {
  const root = document.getElementById('profileRoot');
  const own = isOwnProfile();

  root.innerHTML = `
    <div class="profile-header">
      <div class="avatar-ring" style="border-radius:50%;">
        <img src="${avatarSrc(user.avatar)}" class="avatar avatar-lg" alt="${escapeHTML(user.username)}" />
      </div>
      <div class="profile-info">
        <div class="row-top">
          <span class="profile-username">${escapeHTML(user.username)}</span>
          ${own ? `
            <button class="btn btn-outline btn-sm" id="editProfileBtn">Edit Profile</button>
          ` : `
            <button class="btn ${isFollowing ? 'btn-outline' : 'btn-gradient'} btn-sm" id="followBtn" data-following="${isFollowing}">
              ${isFollowing ? 'Following' : 'Follow'}
            </button>
          `}
        </div>
        <div class="profile-stats">
          <span><span class="stat-value">${user.postsCount}</span> posts</span>
          <button id="followersBtn"><span class="stat-value">${user.followersCount}</span> followers</button>
          <button id="followingBtn"><span class="stat-value">${user.followingCount}</span> following</button>
        </div>
        ${user.fullName ? `<div class="profile-fullname">${escapeHTML(user.fullName)}</div>` : ''}
        <div class="profile-bio">${escapeHTML(user.bio || 'No bio yet.')}</div>
      </div>
    </div>
    <div id="dashboardStatsMount"></div>
    <div class="profile-tabs">
      <button class="active" id="tabPosts">📷 Posts</button>
    </div>
    <div id="postsGridMount"></div>
  `;

  if (own) {
    document.getElementById('editProfileBtn').addEventListener('click', openEditProfileModal);
  } else {
    document.getElementById('followBtn').addEventListener('click', handleFollowToggle);
  }

  document.getElementById('followersBtn').addEventListener('click', () => openFollowListModal('followers'));
  document.getElementById('followingBtn').addEventListener('click', () => openFollowListModal('following'));
}

async function handleFollowToggle(e) {
  const btn = e.currentTarget;
  const following = btn.dataset.following === 'true';
  btn.disabled = true;

  try {
    if (following) {
      await API.unfollowUser(profileUserId);
      btn.dataset.following = 'false';
      btn.textContent = 'Follow';
      btn.classList.remove('btn-outline');
      btn.classList.add('btn-gradient');
      profileUserData.followersCount -= 1;
    } else {
      await API.followUser(profileUserId);
      btn.dataset.following = 'true';
      btn.textContent = 'Following';
      btn.classList.remove('btn-gradient');
      btn.classList.add('btn-outline');
      profileUserData.followersCount += 1;
    }
    document.querySelector('#followersBtn .stat-value').textContent = profileUserData.followersCount;
  } catch (err) {
    showToast('Action failed: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

/* ------------------------------------------------------------
   Dashboard Stats (own profile only)
   ------------------------------------------------------------ */
async function renderDashboardStats() {
  const mount = document.getElementById('dashboardStatsMount');
  try {
    const { stats } = await API.getDashboard();
    mount.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="num">${stats.postsCount}</div><div class="label">Posts</div></div>
        <div class="stat-card"><div class="num">${stats.followersCount}</div><div class="label">Followers</div></div>
        <div class="stat-card"><div class="num">${stats.followingCount}</div><div class="label">Following</div></div>
        <div class="stat-card"><div class="num">${stats.totalLikes}</div><div class="label">Total Likes</div></div>
        <div class="stat-card"><div class="num">${stats.totalComments}</div><div class="label">Total Comments</div></div>
      </div>
    `;
  } catch (err) {
    mount.innerHTML = '';
  }
}

/* ------------------------------------------------------------
   Posts Grid
   ------------------------------------------------------------ */
function renderPostsGrid(posts) {
  const mount = document.getElementById('postsGridMount');

  if (posts.length === 0) {
    mount.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📸</div>
        <h3>No posts yet</h3>
        <p>${isOwnProfile() ? 'Share your first photo or thought from the Home feed.' : 'This user has not posted anything yet.'}</p>
      </div>`;
    return;
  }

  mount.innerHTML = `
    <div class="posts-grid">
      ${posts.map((post, idx) => `
        <div class="grid-item" data-index="${idx}">
          ${post.image
            ? `<img src="${post.image}" alt="Post" loading="lazy" />`
            : `<div class="caption-fallback">${escapeHTML(post.caption).slice(0, 120)}</div>`}
          <div class="grid-overlay">
            <span>❤️ ${post.likes.length}</span>
            <span>💬 ${post.commentsCount}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  mount.querySelectorAll('.grid-item').forEach((item) => {
    item.addEventListener('click', () => openPostDetailModal(parseInt(item.dataset.index, 10)));
  });
}

/* ------------------------------------------------------------
   Post Detail Modal (view/like/comment/edit/delete from grid)
   ------------------------------------------------------------ */
async function openPostDetailModal(index) {
  const post = profilePosts[index];
  const isOwner = currentUserProfile && post.user === profileUserId && isOwnProfile();
  const isLiked = currentUserProfile && post.likes.includes(currentUserProfile.id);

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" style="max-width:500px;">
      <div class="modal-header">
        <h3>${escapeHTML(profileUserData.username)}'s Post</h3>
        <button class="icon-btn" id="closePostDetail">✕</button>
      </div>
      <div class="modal-body" style="padding:0;">
        ${post.image ? `<img src="${post.image}" style="width:100%; max-height:400px; object-fit:cover;" alt="Post" />` : ''}
        <div style="padding: 14px 20px;">
          <div class="post-actions" style="padding:0 0 8px;">
            <button class="action-btn like-btn ${isLiked ? 'liked' : ''}" data-liked="${isLiked}">
              <span class="heart-icon">${isLiked ? '❤️' : '🤍'}</span> <span class="like-label">${isLiked ? 'Liked' : 'Like'}</span>
            </button>
            ${isOwner ? `<button class="action-btn" id="deleteFromModal">🗑️ Delete</button>` : ''}
          </div>
          <div class="post-stats" style="padding:0 0 6px;"><span class="likes-count">${post.likes.length}</span> likes</div>
          ${post.caption ? `<div class="post-caption" style="padding:0 0 10px;"><span class="cap-username">${escapeHTML(profileUserData.username)}</span>${escapeHTML(post.caption)}</div>` : ''}
          <div class="comments-list" id="modalCommentsList" style="max-height:200px; overflow-y:auto;"></div>
          <form class="add-comment-form" id="modalCommentForm">
            <input type="text" placeholder="Add a comment..." class="comment-input" maxlength="500" required />
            <button type="submit">Post</button>
          </form>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeModal = () => overlay.remove();
  overlay.querySelector('#closePostDetail').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

  // Load comments
  const commentsList = overlay.querySelector('#modalCommentsList');
  const loadModalComments = async () => {
    try {
      const { comments } = await API.getComments(post._id);
      commentsList.innerHTML = comments.length
        ? comments.map(renderCommentHTML).join('')
        : `<p style="color:var(--text-muted); font-size:0.85rem;">No comments yet.</p>`;

      commentsList.querySelectorAll('.delete-comment').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          const item = e.currentTarget.closest('.comment-item');
          try {
            await API.deleteComment(item.dataset.commentId);
            item.remove();
          } catch (err) {
            showToast('Failed to delete comment: ' + err.message, 'error');
          }
        });
      });
    } catch (err) {
      commentsList.innerHTML = `<p style="color:var(--like-red); font-size:0.85rem;">Failed to load comments</p>`;
    }
  };
  loadModalComments();

  // Like toggle
  overlay.querySelector('.like-btn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    try {
      const res = await API.toggleLike(post._id);
      btn.dataset.liked = res.liked;
      btn.classList.toggle('liked', res.liked);
      btn.querySelector('.heart-icon').textContent = res.liked ? '❤️' : '🤍';
      btn.querySelector('.like-label').textContent = res.liked ? 'Liked' : 'Like';
      overlay.querySelector('.likes-count').textContent = res.likesCount;
      post.likes = res.liked
        ? [...post.likes, currentUserProfile.id]
        : post.likes.filter((id) => id !== currentUserProfile.id);
    } catch (err) {
      showToast('Failed to update like: ' + err.message, 'error');
    }
  });

  // Add comment
  overlay.querySelector('#modalCommentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = overlay.querySelector('.comment-input');
    const text = input.value.trim();
    if (!text) return;
    try {
      await API.addComment(post._id, text);
      input.value = '';
      post.commentsCount += 1;
      await loadModalComments();
    } catch (err) {
      showToast('Failed to add comment: ' + err.message, 'error');
    }
  });

  // Delete post from modal
  const deleteBtn = overlay.querySelector('#deleteFromModal');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', async () => {
      if (!confirm('Delete this post? This cannot be undone.')) return;
      try {
        await API.deletePost(post._id);
        profilePosts.splice(index, 1);
        renderPostsGrid(profilePosts);
        closeModal();
        showToast('Post deleted');
        loadProfile(); // refresh counts
      } catch (err) {
        showToast('Failed to delete post: ' + err.message, 'error');
      }
    });
  }
}

function renderCommentHTML(comment) {
  const isOwner = currentUserProfile && comment.user._id === currentUserProfile.id;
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

/* ------------------------------------------------------------
   Edit Profile Modal
   ------------------------------------------------------------ */
function openEditProfileModal() {
  const user = profileUserData;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>Edit Profile</h3>
        <button class="icon-btn" id="closeEditProfile">✕</button>
      </div>
      <div class="modal-body">
        <form id="editProfileForm">
          <div class="avatar-edit-wrapper">
            <img src="${avatarSrc(user.avatar)}" class="avatar avatar-lg" id="avatarPreview" alt="Avatar preview" />
            <label class="upload-label" for="avatarInput" style="flex:1;">📷 Change photo</label>
            <input type="file" id="avatarInput" accept="image/*" class="hidden" />
          </div>
          <div class="form-group">
            <label for="fullNameInput">Full Name</label>
            <input type="text" id="fullNameInput" value="${escapeHTML(user.fullName || '')}" maxlength="60" />
          </div>
          <div class="form-group">
            <label for="bioInput">Bio</label>
            <textarea id="bioInput" maxlength="160">${escapeHTML(user.bio || '')}</textarea>
          </div>
          <div class="modal-footer" style="padding:16px 0 0;">
            <button type="button" class="btn btn-ghost" id="cancelEditProfile">Cancel</button>
            <button type="submit" class="btn btn-gradient">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeModal = () => overlay.remove();
  overlay.querySelector('#closeEditProfile').addEventListener('click', closeModal);
  overlay.querySelector('#cancelEditProfile').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

  let selectedAvatar = null;
  overlay.querySelector('#avatarInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    selectedAvatar = file;
    const reader = new FileReader();
    reader.onload = (ev) => { overlay.querySelector('#avatarPreview').src = ev.target.result; };
    reader.readAsDataURL(file);
  });

  overlay.querySelector('#editProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = overlay.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      const formData = new FormData();
      formData.append('fullName', overlay.querySelector('#fullNameInput').value.trim());
      formData.append('bio', overlay.querySelector('#bioInput').value.trim());
      if (selectedAvatar) formData.append('avatar', selectedAvatar);

      const { user: updatedUser } = await API.updateProfile(formData);

      // Update localStorage cached user (for navbar avatar) if this is the logged-in user
      Auth.setUser({ ...currentUserProfile, ...updatedUser, id: currentUserProfile.id });

      showToast('Profile updated successfully!');
      closeModal();
      loadProfile();
      renderNavbar('profile');
    } catch (err) {
      showToast('Failed to update profile: ' + err.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Changes';
    }
  });
}

/* ------------------------------------------------------------
   Followers / Following Modal
   ------------------------------------------------------------ */
async function openFollowListModal(type) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>${type === 'followers' ? 'Followers' : 'Following'}</h3>
        <button class="icon-btn" id="closeListModal">✕</button>
      </div>
      <div class="modal-body" id="listModalBody">
        <div class="loader"><div class="spinner"></div></div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#closeListModal').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  try {
    const data = type === 'followers' ? await API.getFollowers(profileUserId) : await API.getFollowing(profileUserId);
    const list = type === 'followers' ? data.followers : data.following;
    const body = overlay.querySelector('#listModalBody');

    if (list.length === 0) {
      body.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding: 20px 0;">No ${type} yet.</p>`;
      return;
    }

    body.innerHTML = list.map((u) => `
      <a href="/profile.html?id=${u._id}" class="user-list-item">
        <div class="u-left">
          <img src="${avatarSrc(u.avatar)}" class="avatar avatar-md" alt="${escapeHTML(u.username)}" />
          <div>
            <div class="u-name">${escapeHTML(u.username)}</div>
            <div class="u-full">${escapeHTML(u.fullName || '')}</div>
          </div>
        </div>
      </a>
    `).join('');
  } catch (err) {
    overlay.querySelector('#listModalBody').innerHTML = `<p style="color:var(--like-red);">Failed to load ${type}</p>`;
  }
}
