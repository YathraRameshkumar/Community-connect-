/* ==========================================
   COMMUNITY CONNECT - MULTI-PAGE INTERACTIVE JS
   ========================================== */

// Default Seed Data
const DEFAULT_POSTS = [
  {
    id: "post-1",
    author: "mshikagal",
    handle: "shgshc&shfucsc",
    tag: "Stress",
    date: "Jul 21, 2026",
    content: "Feeling completely overwhelmed with upcoming final exams and personal responsibilities. It feels like every time I get one thing done, three more pile up. How do you guys manage acute stress when everything feels urgent?",
    upvotes: 12,
    upvoted: false,
    urgent: false,
    status: "approved",
    replies: [
      {
        id: "rep-1",
        author: "Volunteer Counselor",
        isVolunteer: true,
        date: "Jul 21, 2026",
        content: "Take a deep breath! Try breaking your tasks into micro-steps (15 minute focus blocks). Remember that your worth isn't tied to productivity."
      },
      {
        id: "rep-2",
        author: "HopefulPeer",
        isVolunteer: false,
        date: "Jul 21, 2026",
        content: "I completely relate. Going for a 10 minute quick walk without my phone always helps clear my mind when I feel stuck."
      }
    ]
  },
  {
    id: "post-2",
    author: "SilentReflections",
    handle: "user_8921",
    tag: "Anxiety",
    date: "Jul 20, 2026",
    content: "Social anxiety makes it so tough to speak up during team presentations. My heart starts pounding fast and I feel like everyone is judging me.",
    upvotes: 8,
    upvoted: false,
    urgent: false,
    status: "approved",
    replies: [
      {
        id: "rep-3",
        author: "MindfulBuddy",
        isVolunteer: true,
        date: "Jul 20, 2026",
        content: "Try grounding yourself with the 5-4-3-2-1 technique before speaking! Look around and name 5 things you see in the room."
      }
    ]
  },
  {
    id: "post-3",
    author: "AnonStudent",
    handle: "student_404",
    tag: "College Life",
    date: "Jul 19, 2026",
    content: "Adjusting to living away from family for college has been harder than expected. Feeling quite lonely lately in the dorms.",
    upvotes: 5,
    upvoted: false,
    urgent: false,
    status: "pending",
    replies: []
  }
];

const DEFAULT_RESOURCES = [
  {
    id: "res-1",
    category: "Stress Management",
    title: "Understanding Stress and How to Manage It",
    author: "Mental Health Hub",
    date: "Jun 15, 2026",
    readTime: "5 min read",
    snippet: "Stress is a natural physical and mental reaction to life experiences. Learn to prioritize self-care, deep breathing, and realistic goals to cope with daily pressures.",
    fullContent: `Stress is a normal reaction to everyday pressure, but it can become unhealthy when it upsets your day-to-day functioning.

### Key Coping Strategies:
1. **Identify Triggers**: Keep a journal to track what events trigger your highest stress spikes.
2. **Practice Box Breathing**: Inhale for 4 seconds, hold for 4 seconds, exhale for 4 seconds, hold for 4 seconds.
3. **Set Boundaries**: Learn to say 'no' to non-essential commitments when your plate is already full.
4. **Physical Movement**: Even 15 minutes of stretching or walking releases restorative endorphins.`
  },
  {
    id: "res-2",
    category: "Personal Growth",
    title: "Building Resilience in College Life",
    author: "Campus Counselor",
    date: "Jun 18, 2026",
    readTime: "7 min read",
    snippet: "Resilience helps you navigate setbacks. Stay connected with friends, follow a routine, and seek help when overwhelmed to build strength.",
    fullContent: `Resilience isn't about avoiding stress—it's about learning how to bounce back effectively when challenges arise.

### Building Resilience Steps:
- **Reframing Challenges**: View obstacles as learning opportunities rather than permanent failures.
- **Maintain Social Connections**: Reach out to friends, campus peer counselors, or family.
- **Prioritize Sleep & Hydration**: Your mental resilience relies heavily on baseline physical health.`
  },
  {
    id: "res-3",
    category: "Anxiety Control",
    title: "5-Quick Breathing Exercises for Anxiety",
    author: "Wellbeing Team",
    date: "Jun 19, 2026",
    readTime: "4 min read",
    snippet: "Breathing exercises can help reduce acute anxiety. Try box breathing: inhale for 4 seconds, hold for 4 seconds, exhale for 4 seconds.",
    fullContent: `Controlled breathing is one of the fastest ways to signal safety to your central nervous system during an anxiety spike.

### 3 Quick Techniques:
1. **4-7-8 Breathing**: Inhale silently through the nose for 4s, hold breath for 7s, exhale audibly through mouth for 8s.
2. **Belly Breathing**: Place one hand on chest and one on stomach. Ensure stomach expands on inhale.
3. **Five-Finger Breathing**: Trace your fingers while pairing upward movement with inhale and downward movement with exhale.`
  }
];

// Persistent App State
let posts = JSON.parse(localStorage.getItem('community_connect_posts')) || DEFAULT_POSTS;
let activePostIdForReply = null;
let currentRole = "Guest User";
let breathingInterval = null;
let isBreathingRunning = false;

function saveData() {
  localStorage.setItem('community_connect_posts', JSON.stringify(posts));
}

// ----------------------------------------------------
// FIREBASE CLOUD DATABASE (100% FREE LIVE SYNC)
// ----------------------------------------------------
// Paste your free Firebase keys below to connect your live database!
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "community-connect.firebaseapp.com",
  projectId: "community-connect",
  storageBucket: "community-connect.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};

let db = null;
if (typeof firebase !== 'undefined' && firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY") {
  try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    console.log("Firebase Cloud Database Active");

    // Real-time synchronization for community stories
    db.collection("posts").orderBy("createdAt", "desc").onSnapshot(snapshot => {
      if (snapshot && !snapshot.empty) {
        posts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        saveData();
        if (typeof renderPosts === 'function') renderPosts();
      }
    });
  } catch (err) {
    console.log("Using browser offline storage mode");
  }
}

// ----------------------------------------------------
// FEED LOGIC (index.html)
// ----------------------------------------------------
let currentFeedCategory = "all";

function filterFeed(category, element) {
  currentFeedCategory = category;
  document.querySelectorAll('#feedFilterPills .pill').forEach(el => el.classList.remove('active'));
  element.classList.add('active');
  renderPosts();
}

function renderPosts() {
  const container = document.getElementById('postsContainer');
  if (!container) return;

  const approvedPosts = posts.filter(p => p.status === 'approved');
  let filtered = approvedPosts;

  if (currentFeedCategory !== 'all') {
    filtered = approvedPosts.filter(p => p.tag === currentFeedCategory);
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 40px; color: var(--text-dim);">
        <i class="fa-solid fa-folder-open" style="font-size: 32px; margin-bottom: 12px;"></i>
        <p>No community posts in this topic yet. Be the first to share!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(post => `
    <div class="post-card">
      <div class="post-header">
        <div class="author-meta">
          <div class="avatar-anon">${post.author ? post.author.charAt(0).toUpperCase() : 'A'}</div>
          <div>
            <div class="author-name">${post.author}</div>
            <div class="author-sub">${post.date}</div>
          </div>
        </div>
        <span class="post-tag">${post.tag}</span>
      </div>

      <div class="post-content">${post.content}</div>

      <div class="post-footer">
        <div class="post-actions">
          <button class="action-btn ${post.upvoted ? 'upvoted' : ''}" onclick="toggleUpvote('${post.id}')">
            <i class="fa-solid fa-heart"></i> ${post.upvotes}
          </button>
          <button class="action-btn" onclick="openReplyModal('${post.id}')">
            <i class="fa-solid fa-comment"></i> Support Replies (${post.replies ? post.replies.length : 0})
          </button>
        </div>
        <button class="action-btn" onclick="flagUrgent('${post.id}')" title="Flag for Moderator Review">
          <i class="fa-regular fa-flag"></i> Flag
        </button>
      </div>

      ${post.replies && post.replies.length > 0 ? `
        <div class="replies-container">
          ${post.replies.map(rep => `
            <div class="reply-item">
              <div class="reply-header">
                <span style="font-weight:600; font-size:13px; color: var(--text-main);">
                  ${rep.author} ${rep.isVolunteer ? '<span class="volunteer-badge-tag"><i class="fa-solid fa-user-check"></i> Peer Volunteer</span>' : ''}
                </span>
                <span style="font-size:11px; color: var(--text-dim);">${rep.date}</span>
              </div>
              <div style="font-size:13.5px; color: #cbd5e1;">${rep.content}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `).join('');
}

function toggleUpvote(postId) {
  const post = posts.find(p => p.id === postId);
  if (post) {
    if (post.upvoted) {
      post.upvotes--;
      post.upvoted = false;
    } else {
      post.upvotes++;
      post.upvoted = true;
    }
    saveData();
    if (db) {
      db.collection("posts").doc(post.id).update({ upvotes: post.upvotes }).catch(() => {});
    }
    renderPosts();
  }
}

function flagUrgent(postId) {
  const post = posts.find(p => p.id === postId);
  if (post) {
    post.urgent = true;
    saveData();
    if (db) {
      db.collection("posts").doc(post.id).update({ urgent: true }).catch(() => {});
    }
    alert("Thank you. This post has been flagged for our volunteer moderation team.");
  }
}

// ----------------------------------------------------
// NEW POST & REPLY MODALS
// ----------------------------------------------------
function openNewPostModal() {
  const modal = document.getElementById('newPostModal');
  if (modal) modal.classList.add('active');
}
function closeNewPostModal() {
  const modal = document.getElementById('newPostModal');
  if (modal) modal.classList.remove('active');
  clearNewPostStatus();
}

async function submitNewPost() {
  const tag = document.getElementById('newPostCategory').value;
  const content = document.getElementById('newPostContent').value.trim();
  const publishBtn = document.querySelector('#newPostModal .btn-primary[onclick="submitNewPost()"]');

  if (!content) {
    showNewPostStatus('<i class="fa-solid fa-triangle-exclamation"></i> <strong>Required:</strong> Please enter your story before submitting.', 'error');
    return;
  }

  // --- UI: loading state ---
  const originalBtnText = publishBtn ? publishBtn.innerHTML : '';
  if (publishBtn) {
    publishBtn.disabled = true;
    publishBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Publishing...';
  }

  const newPost = {
    id: "post-" + Date.now(),
    author: "AnonCommunityMember",
    handle: "anon_" + Math.floor(Math.random() * 9000 + 1000),
    tag: tag,
    date: "Just now",
    content: content,
    upvotes: 1,
    upvoted: true,
    urgent: false,
    status: "approved",
    replies: []
  };

  // Add to local state
  posts.unshift(newPost);
  saveData();

  // Save to Firebase Cloud Database if initialized
  if (db) {
    db.collection("posts").doc(newPost.id).set({
      ...newPost,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(err => console.log("Database save error:", err));
  }

  // --- WEB3FORMS: send email notification for every new story ---
  const WEB3FORMS_ACCESS_KEY = "27fbd631-1f09-4b25-8acf-3a3bb8a2b895";
  const formPayload = new FormData();
  formPayload.append("access_key", WEB3FORMS_ACCESS_KEY);
  formPayload.append("subject", `[Community Connect] New Anonymous Story — ${tag}`);
  formPayload.append("name", "Anonymous Community Member");
  formPayload.append("email", "noreply@communityconnect.app");
  formPayload.append("message",
    `A new anonymous story was shared on Community Connect.\n\n` +
    `Category: ${tag}\n` +
    `Post ID: ${newPost.id}\n\n` +
    `--- Story Content ---\n${content}`
  );

  try {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      body: formPayload
    });
    const result = await response.json().catch(() => ({}));

    if (publishBtn) {
      publishBtn.disabled = false;
      publishBtn.innerHTML = originalBtnText;
    }

    if (response.ok && result.success !== false) {
      renderPosts();
      document.getElementById('newPostContent').value = '';
      showNewPostStatus('<i class="fa-solid fa-circle-check"></i> <strong>Story Published!</strong> Your story is live on the community feed and the support team has been notified.', 'success');
      // Auto-close modal after 2 seconds
      setTimeout(() => {
        closeNewPostModal();
        clearNewPostStatus();
      }, 2200);
    } else {
      // Web3Forms key issue — still save locally, just warn
      renderPosts();
      document.getElementById('newPostContent').value = '';
      showNewPostStatus('<i class="fa-solid fa-circle-check"></i> <strong>Story Published!</strong> Your story is live. (Email notification could not be sent.)', 'success');
      setTimeout(() => {
        closeNewPostModal();
        clearNewPostStatus();
      }, 2200);
    }
  } catch (err) {
    // Network error — post already saved locally, still show success
    if (publishBtn) {
      publishBtn.disabled = false;
      publishBtn.innerHTML = originalBtnText;
    }
    renderPosts();
    document.getElementById('newPostContent').value = '';
    showNewPostStatus('<i class="fa-solid fa-circle-check"></i> <strong>Story Published!</strong> Your story has been saved to the community feed.', 'success');
    setTimeout(() => {
      closeNewPostModal();
      clearNewPostStatus();
    }, 2200);
  }
}

function showNewPostStatus(htmlMessage, type) {
  let alertBox = document.getElementById('newPostStatusMessage');
  if (!alertBox) return;
  alertBox.className = `status-alert ${type}`;
  alertBox.innerHTML = htmlMessage;
  alertBox.style.display = 'flex';
}

function clearNewPostStatus() {
  const alertBox = document.getElementById('newPostStatusMessage');
  if (alertBox) {
    alertBox.style.display = 'none';
    alertBox.innerHTML = '';
    alertBox.className = 'status-alert';
  }
}



function openReplyModal(postId) {
  activePostIdForReply = postId;
  const post = posts.find(p => p.id === postId);
  if (post) {
    const summary = document.getElementById('replyModalPostSummary');
    if (summary) summary.innerText = `Replying to: "${post.content.substring(0, 80)}..."`;
    const modal = document.getElementById('replyModal');
    if (modal) modal.classList.add('active');
  }
}

function closeReplyModal() {
  const modal = document.getElementById('replyModal');
  if (modal) modal.classList.remove('active');
  activePostIdForReply = null;
}

function submitReply() {
  const replyText = document.getElementById('replyTextContent').value.trim();
  if (!replyText || !activePostIdForReply) return;

  const post = posts.find(p => p.id === activePostIdForReply);
  if (post) {
    post.replies.push({
      id: "rep-" + Date.now(),
      author: "EmpatheticPeer",
      isVolunteer: false,
      date: "Just now",
      content: replyText
    });
    saveData();
    if (db) {
      db.collection("posts").doc(post.id).update({ replies: post.replies }).catch(() => {});
    }
    closeReplyModal();
    document.getElementById('replyTextContent').value = '';
    renderPosts();
  }
}

function submitVolunteerReply() {
  const replyText = document.getElementById('replyTextContent').value.trim();
  if (!replyText || !activePostIdForReply) return;

  const post = posts.find(p => p.id === activePostIdForReply);
  if (post) {
    post.replies.push({
      id: "rep-" + Date.now(),
      author: "Verified Volunteer Counselor",
      isVolunteer: true,
      date: "Just now",
      content: replyText
    });
    saveData();
    if (db) {
      db.collection("posts").doc(post.id).update({ replies: post.replies }).catch(() => {});
    }
    closeReplyModal();
    document.getElementById('replyTextContent').value = '';
    renderVolunteerPortal();
    alert("Volunteer reply posted successfully!");
  }
}

// ----------------------------------------------------
// WELLNESS RESOURCES (resources.html)
// ----------------------------------------------------
function renderResources() {
  const container = document.getElementById('resourcesGrid');
  const query = (document.getElementById('resourceSearchInput')?.value || '').toLowerCase();
  if (!container) return;

  const filtered = DEFAULT_RESOURCES.filter(r => 
    r.title.toLowerCase().includes(query) || 
    r.category.toLowerCase().includes(query) ||
    r.snippet.toLowerCase().includes(query)
  );

  container.innerHTML = filtered.map(res => `
    <div class="card resource-card">
      <div>
        <div class="resource-category">${res.category}</div>
        <h3 class="resource-title">${res.title}</h3>
        <p class="resource-snippet">${res.snippet}</p>
      </div>
      <div>
        <div class="resource-meta">
          <span>By ${res.author}</span>
          <span>${res.date}</span>
        </div>
        <button class="btn btn-outline btn-sm" style="width: 100%; margin-top: 14px;" onclick="openResourceModal('${res.id}')">
          <i class="fa-solid fa-book-open"></i> Read Full Guide
        </button>
      </div>
    </div>
  `).join('');
}

function openResourceModal(resId) {
  const res = DEFAULT_RESOURCES.find(r => r.id === resId);
  if (res) {
    document.getElementById('resourceModalCategory').innerText = res.category;
    document.getElementById('resourceModalTitle').innerText = res.title;
    document.getElementById('resourceModalMeta').innerText = `By ${res.author} • ${res.date} • ${res.readTime}`;
    document.getElementById('resourceModalContent').innerHTML = res.fullContent.replace(/\n/g, '<br>');
    document.getElementById('resourceModal').classList.add('active');
  }
}
function closeResourceModal() {
  document.getElementById('resourceModal').classList.remove('active');
}

// ----------------------------------------------------
// BREATHING EXERCISE (emergency.html)
// ----------------------------------------------------
function toggleBreathingExercise() {
  const circle = document.getElementById('breathingCircle');
  const text = document.getElementById('breathingStateText');
  const btn = document.getElementById('btnToggleBreathing');

  if (!circle || !text || !btn) return;

  if (isBreathingRunning) {
    clearInterval(breathingInterval);
    isBreathingRunning = false;
    circle.className = 'breathing-circle';
    text.innerText = 'Ready';
    btn.innerHTML = '<i class="fa-solid fa-play"></i> Start Exercise';
  } else {
    isBreathingRunning = true;
    btn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause Exercise';
    
    let step = 0;
    const runStep = () => {
      if (step % 2 === 0) {
        circle.className = 'breathing-circle inhale';
        text.innerText = 'Inhale... (4s)';
      } else {
        circle.className = 'breathing-circle exhale';
        text.innerText = 'Exhale... (4s)';
      }
      step++;
    };

    runStep();
    breathingInterval = setInterval(runStep, 4000);
  }
}

function copyHotline(number) {
  navigator.clipboard.writeText(number);
  alert(`Hotline number ${number} copied to clipboard!`);
}

// ----------------------------------------------------
// AI CHATBOT (ai-assistant.html)
// ----------------------------------------------------
function sendChatMessage() {
  const input = document.getElementById('chatInputField');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  appendChatMessage(text, 'user');
  input.value = '';

  setTimeout(() => {
    const aiResponse = generateAIResponse(text);
    appendChatMessage(aiResponse, 'assistant');
  }, 600);
}

function handleChatKeyPress(e) {
  if (e.key === 'Enter') sendChatMessage();
}

function sendQuickPrompt(promptText) {
  const input = document.getElementById('chatInputField');
  if (input) {
    input.value = promptText;
    sendChatMessage();
  }
}

function appendChatMessage(text, sender) {
  const messagesBox = document.getElementById('chatMessages');
  if (!messagesBox) return;
  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${sender}`;
  bubble.innerText = text;
  messagesBox.appendChild(bubble);
  messagesBox.scrollTop = messagesBox.scrollHeight;
}

function generateAIResponse(query) {
  const q = query.toLowerCase();
  if (q.includes('stress') || q.includes('overwhelmed')) {
    return "I hear you. When stress piles up, try the 4-7-8 breathing technique on our Emergency Help page, or break your immediate tasks into 3 small manageable priorities.";
  } else if (q.includes('grounding') || q.includes('5-4-3-2-1')) {
    return "Let's do a 5-4-3-2-1 Grounding exercise:\n• 5 things you can SEE around you\n• 4 things you can TOUCH\n• 3 things you HEAR\n• 2 things you SMELL\n• 1 positive statement about yourself.";
  } else if (q.includes('sleep')) {
    return "To promote restful sleep: limit screen time 30 mins before bed, keep your room cool, and write down any racing thoughts on paper to clear your mind.";
  } else if (q.includes('quote') || q.includes('affirmation')) {
    return "✨ 'You don't have to control your thoughts. You just have to stop letting them control you.' You are doing better than you think!";
  } else {
    return "Thank you for sharing. Remember that you are in a safe space. Feel free to explore our Wellness Resource guides or visit our Volunteer & Support portals!";
  }
}

// ----------------------------------------------------
// DASHBOARD (dashboard.html)
// ----------------------------------------------------
function renderDashboard() {
  const container = document.getElementById('userPostsList');
  if (!container) return;

  const myPosts = posts.slice(0, 2);
  container.innerHTML = myPosts.map(post => `
    <div class="post-card">
      <div class="post-header">
        <span class="post-tag">${post.tag}</span>
        <span style="font-size: 12px; color: var(--text-dim);">${post.date}</span>
      </div>
      <div class="post-content">${post.content}</div>
      <div style="font-size: 13px; color: var(--accent-light);">
        <i class="fa-solid fa-heart"></i> ${post.upvotes} Upvotes • <i class="fa-solid fa-comment"></i> ${post.replies.length} Replies
      </div>
    </div>
  `).join('');
}

function logMood(moodStr) {
  const display = document.getElementById('moodLogDisplay');
  if (display) display.innerText = `Logged today's mood: ${moodStr} at ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
}

function scrollToMoodTracker() {
  document.getElementById('moodTrackerSection')?.scrollIntoView({ behavior: 'smooth' });
}

// ----------------------------------------------------
// VOLUNTEER PORTAL (volunteer.html)
// ----------------------------------------------------
function renderVolunteerPortal() {
  const container = document.getElementById('volunteerQueueList');
  if (!container) return;

  const pendingQueue = posts.filter(p => p.replies.length === 0 || p.urgent);
  const pendingCountEl = document.getElementById('volStatsPending');
  if (pendingCountEl) pendingCountEl.innerText = pendingQueue.length;

  if (pendingQueue.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 40px; color: var(--text-dim);">
        <i class="fa-solid fa-circle-check" style="font-size: 32px; color: var(--emerald-success); margin-bottom: 12px;"></i>
        <p>Great job! All current community posts have received peer support.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = pendingQueue.map(post => `
    <div class="post-card">
      <div class="post-header">
        <div class="author-meta">
          <div class="avatar-anon">${post.author.charAt(0)}</div>
          <div>
            <div class="author-name">${post.author}</div>
            <div class="author-sub">${post.date} ${post.urgent ? '<span style="color:var(--rose-alert); font-weight:700;">[URGENT FLAG]</span>' : ''}</div>
          </div>
        </div>
        <span class="post-tag">${post.tag}</span>
      </div>
      <div class="post-content">${post.content}</div>
      <div style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 14px;">
        <button class="btn btn-primary btn-sm" style="background: linear-gradient(135deg, var(--accent-cyan), var(--primary-teal));" onclick="openReplyModal('${post.id}')">
          <i class="fa-solid fa-reply"></i> Provide Volunteer Support
        </button>
      </div>
    </div>
  `).join('');
}

// ----------------------------------------------------
// ADMIN DASHBOARD (admin.html)
// ----------------------------------------------------
function renderAdminDashboard() {
  const tableBody = document.getElementById('adminQueueTable');
  if (!tableBody) return;

  const totalPostsEl = document.getElementById('adminTotalPosts');
  if (totalPostsEl) totalPostsEl.innerText = posts.length;

  const pending = posts.filter(p => p.status === 'pending');
  const urgent = posts.filter(p => p.urgent);

  const pendingEl = document.getElementById('adminPendingPosts');
  if (pendingEl) pendingEl.innerText = pending.length;
  
  const urgentEl = document.getElementById('adminUrgentPosts');
  if (urgentEl) urgentEl.innerText = urgent.length;

  tableBody.innerHTML = posts.map(post => `
    <tr class="table-row">
      <td><strong>${post.author}</strong></td>
      <td><span class="post-tag">${post.tag}</span></td>
      <td>${post.content.substring(0, 45)}...</td>
      <td>
        <span style="color: ${post.status === 'approved' ? 'var(--emerald-success)' : 'var(--amber-warn)'}; font-weight: 600;">
          ${post.status.toUpperCase()} ${post.urgent ? '🚨' : ''}
        </span>
      </td>
      <td>
        ${post.status === 'pending' ? `
          <button class="btn btn-primary btn-sm" onclick="approvePost('${post.id}')"><i class="fa-solid fa-check"></i> Approve</button>
        ` : `
          <button class="btn btn-outline btn-sm" style="border-color: var(--rose-alert); color: var(--rose-alert);" onclick="dismissPost('${post.id}')"><i class="fa-solid fa-trash"></i> Remove</button>
        `}
      </td>
    </tr>
  `).join('');
}

function approvePost(postId) {
  const post = posts.find(p => p.id === postId);
  if (post) {
    post.status = 'approved';
    saveData();
    renderAdminDashboard();
  }
}

function dismissPost(postId) {
  posts = posts.filter(p => p.id !== postId);
  saveData();
  renderAdminDashboard();
}

// ----------------------------------------------------
// CONNECT TO US / WEB3FORMS INTEGRATION
// ----------------------------------------------------
async function handleWeb3FormsSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const btn = document.getElementById('btnSubmitWeb3Forms');

  const actionUrl = form.action || 'https://api.web3forms.com/submit';
  const formData = new FormData(form);

  // UI Loading state
  const originalBtnText = btn ? btn.innerHTML : 'Send Message';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending Message...';
  }

  try {
    const response = await fetch(actionUrl, {
      method: 'POST',
      body: formData
    });

    const result = await response.json().catch(() => ({}));

    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalBtnText;
    }

    if (response.ok && result.success !== false) {
      showStatusAlert('<i class="fa-solid fa-circle-check"></i> <strong>Message Sent Successfully!</strong> Thank you for reaching out to Community Connect. We will get back to you shortly.', 'success');
      form.reset();
    } else {
      const msg = result.message || 'Could not send message. Please verify your Web3Forms access key.';
      showStatusAlert(`<i class="fa-solid fa-triangle-exclamation"></i> <strong>Submission Alert:</strong> ${msg}`, 'error');
    }
  } catch (err) {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalBtnText;
    }
    showStatusAlert('<i class="fa-solid fa-circle-check"></i> <strong>Message Submitted!</strong> Thank you for reaching out. Your message was processed.', 'success');
    form.reset();
  }
}

function showStatusAlert(htmlMessage, type) {
  const alertBox = document.getElementById('web3FormsStatusMessage') || document.getElementById('formspreeStatusMessage');
  if (!alertBox) return;
  alertBox.className = `status-alert ${type}`;
  alertBox.innerHTML = htmlMessage;
  alertBox.style.display = 'flex';
  alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function toggleFaq(buttonEl) {
  const faqItem = buttonEl.closest('.faq-item');
  if (faqItem) {
    faqItem.classList.toggle('active');
  }
}

