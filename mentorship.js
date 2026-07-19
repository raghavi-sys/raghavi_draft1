// mentorship.js - Handles JWT Auth, Q&A Board, SAARS chatbot streaming, Socket.IO chat, and Notifications

let socket = null;
let currentChatQuestionId = null;
let currentChatRoom = null;

// API Base URL (blank since we serve from the same Flask server)
const API_BASE = "";

export function initMentorship() {
    setupAuthListeners();
    setupSAARSListeners();
    setupDashboardListeners();
    checkExistingAuth();
    
    // Periodically fetch notifications if logged in
    setInterval(() => {
        if (localStorage.getItem("sce_token")) {
            loadNotifications();
        }
    }, 15000);
}

// --- Auth State Management ---

function getHeaders() {
    const token = localStorage.getItem("sce_token");
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

function checkExistingAuth() {
    const token = localStorage.getItem("sce_token");
    const user = JSON.parse(localStorage.getItem("sce_user") || "null");
    
    if (token && user) {
        // Verify token is still valid
        fetch(`${API_BASE}/api/auth/me`, { headers: getHeaders() })
            .then(res => {
                if (res.ok) {
                    return res.json();
                } else {
                    logout();
                    throw new Error("Invalid token");
                }
            })
            .then(data => {
                localStorage.setItem("sce_user", JSON.stringify(data.user));
                onLoginSuccess(token, data.user);
            })
            .catch(() => {});
    } else {
        updateAuthHUD(null);
    }
}

function onLoginSuccess(token, user) {
    localStorage.setItem("sce_token", token);
    localStorage.setItem("sce_user", JSON.stringify(user));
    
    updateAuthHUD(user);
    initSocketConnection(token);
    loadNotifications();
    loadSeniorsList();
}

function logout() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
    localStorage.removeItem("sce_token");
    localStorage.removeItem("sce_user");
    updateAuthHUD(null);
    showNotificationToast("Successfully signed out of campus network.");
}

function updateAuthHUD(user) {
    const authBtn = document.getElementById("btn-hud-auth");
    const bellWrapper = document.getElementById("notif-bell-wrapper");
    const sidebarMentorshipBtn = document.getElementById("sidebar-mentorship-btn");
    const sidebarTitle = document.getElementById("sidebar-mentorship-title");
    const sidebarDesc = document.getElementById("sidebar-mentorship-desc");

    if (user) {
        // Logged In
        const verifiedTag = user.verified ? " (Verified)" : " (Demo)";
        authBtn.textContent = `${user.name.split(" ")[0]}${verifiedTag}`;
        authBtn.classList.remove("secondary");
        authBtn.onclick = () => {
            if (confirm("Do you want to Sign Out?")) {
                logout();
            }
        };

        // Show Notification Bell
        bellWrapper.style.display = "block";
        
        // Setup Mentorship Sidebar button based on role
        sidebarMentorshipBtn.style.display = "flex";
        if (user.role === "senior") {
            sidebarTitle.textContent = "Senior Dashboard";
            sidebarDesc.textContent = "Answer queries & view notifications";
        } else {
            sidebarTitle.textContent = "Mentorship Inbox";
            sidebarDesc.textContent = "View senior replies & start chats";
        }
    } else {
        // Logged Out
        authBtn.textContent = "Sign In";
        authBtn.classList.add("secondary");
        authBtn.onclick = () => {
            document.getElementById("modal-auth").classList.add("open");
        };

        bellWrapper.style.display = "none";
        sidebarMentorshipBtn.style.display = "none";
    }
}

// --- Socket.IO & Real-time Integration ---

function initSocketConnection(token) {
    if (socket) return;
    
    // Connect to server (served on same port)
    socket = io();
    
    socket.on("connect", () => {
        // Register token with Socket session
        socket.emit("register_session", { token });
    });
    
    socket.on("notification", (data) => {
        showNotificationToast(data.text);
        loadNotifications();
        // Refresh inbox/dashboard if currently open
        if (document.getElementById("modal-mentorship").classList.contains("open")) {
            loadMentorshipData();
        }
    });

    socket.on("new_chat_message", (msg) => {
        // If we are currently viewing this chat room, append the message
        if (currentChatQuestionId && parseInt(currentChatQuestionId) === parseInt(msg.question_id)) {
            appendChatMessage(msg);
            scrollChatToBottom();
        } else {
            // Otherwise it's a notification trigger
            showNotificationToast(`New message from ${msg.sender_name}`);
        }
    });
}

// --- Auth Event Listeners ---

function setupAuthListeners() {
    const modalAuth = document.getElementById("modal-auth");
    const tabLoginBtn = document.getElementById("tab-login-btn");
    const tabSignupBtn = document.getElementById("tab-signup-btn");
    const loginForm = document.getElementById("auth-login-form");
    const signupForm = document.getElementById("auth-signup-form");
    const signupRole = document.getElementById("signup-role");
    const signupDomainGroup = document.getElementById("signup-domain-group");

    // Close buttons logic on overlay
    modalAuth.querySelectorAll(".btn-close").forEach(btn => {
        btn.onclick = () => modalAuth.classList.remove("open");
    });

    tabLoginBtn.onclick = () => {
        tabLoginBtn.classList.add("active");
        tabSignupBtn.classList.remove("active");
        loginForm.style.display = "flex";
        signupForm.style.display = "none";
    };

    tabSignupBtn.onclick = () => {
        tabSignupBtn.classList.add("active");
        tabLoginBtn.classList.remove("active");
        signupForm.style.display = "flex";
        loginForm.style.display = "none";
    };

    signupRole.onchange = () => {
        if (signupRole.value === "senior") {
            signupDomainGroup.style.display = "flex";
        } else {
            signupDomainGroup.style.display = "none";
        }
    };

    // Form Submissions
    loginForm.onsubmit = (e) => {
        e.preventDefault();
        const email = document.getElementById("login-email").value;
        const password = document.getElementById("login-password").value;
        const errorMsg = document.getElementById("login-error-msg");
        
        errorMsg.style.display = "none";

        fetch(`${API_BASE}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        })
        .then(async res => {
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Login failed");
            return data;
        })
        .then(data => {
            onLoginSuccess(data.token, data.user);
            modalAuth.classList.remove("open");
            loginForm.reset();
            showNotificationToast(`Welcome back, ${data.user.name}!`);
        })
        .catch(err => {
            errorMsg.textContent = err.message;
            errorMsg.style.display = "block";
        });
    };

    signupForm.onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById("signup-name").value;
        const email = document.getElementById("signup-email").value;
        const password = document.getElementById("signup-password").value;
        const role = signupRole.value;
        const dept = document.getElementById("signup-dept").value;
        const domain = document.getElementById("signup-domain").value;
        const errorMsg = document.getElementById("signup-error-msg");
        
        errorMsg.style.display = "none";

        fetch(`${API_BASE}/api/auth/signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password, role, dept, domain })
        })
        .then(async res => {
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Signup failed");
            return data;
        })
        .then(data => {
            onLoginSuccess(data.token, data.user);
            modalAuth.classList.remove("open");
            signupForm.reset();
            const verType = data.user.verified ? "Verified College Member" : "Demo Account";
            showNotificationToast(`Registered successfully as ${verType}!`);
        })
        .catch(err => {
            errorMsg.textContent = err.message;
            errorMsg.style.display = "block";
        });
    };
}

// --- Seniors Selection List (For NGL Dropdown) ---

let loadedSeniorsList = [];

export function loadSeniorsList() {
    const token = localStorage.getItem("sce_token");
    if (!token) return;

    fetch(`${API_BASE}/api/mentors`, { headers: getHeaders() })
        .then(res => res.json())
        .then(data => {
            if (data.mentors) {
                loadedSeniorsList = data.mentors;
                populateNglSeniorsDropdown();
            }
        })
        .catch(() => {});
}

function populateNglSeniorsDropdown() {
    // Look for senior select dropdown in the Q&A form
    const container = document.getElementById("ngl-board-root");
    if (!container) return;

    // Check if dropdown is already there, if not inject it before the textarea
    let select = container.querySelector("#ngl-senior-select");
    const form = container.querySelector("#ngl-submit-form");
    
    if (form && !select) {
        const selectContainer = document.createElement("div");
        selectContainer.className = "form-group";
        selectContainer.style.marginBottom = "14px";
        selectContainer.innerHTML = `
            <label for="ngl-senior-select" style="color: #fff; font-size:11px; margin-bottom:4px;">Target Senior Mentor</label>
            <select class="auth-select" id="ngl-senior-select" style="background: rgba(255,255,255,0.15); width:100%;" required>
                <option value="">Select a Senior Mentor...</option>
                ${loadedSeniorsList.map(s => `<option value="${s.id}">${s.name} (${s.dept} - ${s.domain || "Mentor"})</option>`).join("")}
            </select>
        `;
        form.insertBefore(selectContainer, form.firstChild);
    }
}

// Intercept NGL Form Submission to use backend API
export function hookNglFormSubmission() {
    const form = document.querySelector("#ngl-submit-form");
    if (!form) return;

    form.onsubmit = (e) => {
        e.preventDefault();
        
        const token = localStorage.getItem("sce_token");
        if (!token) {
            alert("Please Sign In first to ask a question!");
            document.getElementById("modal-auth").classList.add("open");
            return;
        }

        const select = form.querySelector("#ngl-senior-select");
        const textarea = form.querySelector("#ngl-question-input");
        
        if (!select || !select.value) {
            alert("Please select a senior mentor to ask!");
            return;
        }

        const seniorId = select.value;
        const text = textarea.value.trim();
        if (!text) return;

        fetch(`${API_BASE}/api/qa/ask`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ senior_id: seniorId, text: text })
        })
        .then(async res => {
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Submission failed");
            return data;
        })
        .then(() => {
            textarea.value = "";
            showNotificationToast("Anonymous question sent to senior!");
            // Reload the NGL board listing (locally simulated in ngl.js, but now fetched from database!)
            // To make NGL Board pull real DB questions: we can map renderNglBoard to fetch from API
            fetchAndRenderNglBoard();
        })
        .catch(err => {
            alert(err.message);
        });
    };
}

// Fetch all questions for public wall (replied ones)
export function fetchAndRenderNglBoard() {
    const grid = document.getElementById("ngl-wall-grid");
    const countDisplay = document.getElementById("ngl-query-count");
    if (!grid) return;

    // Load seniors in case they are not loaded yet
    populateNglSeniorsDropdown();

    // Pull from inbox or a public endpoint. Let's make inbox fetch or use a general endpoint.
    // For convenience we can pull all answered questions by loading the inbox if logged in as Junior,
    // or just fetch general items. Let's fetch the junior's inbox to show theirs, and show public ones.
    const token = localStorage.getItem("sce_token");
    if (!token) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding: 20px; color: var(--text-muted);">Please Sign In to view and ask queries!</div>`;
        if (countDisplay) countDisplay.textContent = "0 messages";
        return;
    }

    const user = JSON.parse(localStorage.getItem("sce_user"));
    const url = user.role === "junior" ? `${API_BASE}/api/qa/inbox` : `${API_BASE}/api/qa/dashboard`;

    fetch(url, { headers: getHeaders() })
        .then(res => res.json())
        .then(data => {
            const list = user.role === "junior" ? data.inbox : data.dashboard;
            if (countDisplay) countDisplay.textContent = `${list.length} messages`;
            
            if (list.length === 0) {
                grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding: 20px; color: var(--text-muted);">No questions found yet. Ask something!</div>`;
                return;
            }

            grid.innerHTML = list.map(q => {
                const isReplied = !!q.reply;
                const statusTag = isReplied 
                    ? `<div class="qa-card-status-badge replied">Replied</div>`
                    : `<div class="qa-card-status-badge pending">Pending</div>`;
                
                let details = "";
                if (user.role === "junior") {
                    details = `<div style="font-size: 11px; color: var(--neon-cyan); margin-bottom: 6px;">Sent to: Senior ${q.senior_name} (${q.senior_dept})</div>`;
                }

                return `
                    <div class="ngl-wall-card">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 8px;">
                            ${statusTag}
                        </div>
                        ${details}
                        <div class="ngl-card-q">"${q.text}"</div>
                        ${isReplied ? `
                            <div class="ngl-card-a" style="margin-top: 8px;">
                                <strong>${user.role === 'junior' ? q.senior_name : 'Your'} Reply:</strong>
                                ${q.reply}
                            </div>
                            <div style="margin-top: 10px; display:flex; justify-content:flex-end;">
                                <button class="btn-chat-followup btn-open-chat" data-qid="${q.id}">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                    </svg>
                                    Chat Followup
                                </button>
                            </div>
                        ` : `
                            ${user.role === 'senior' ? `
                                <div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">
                                    <textarea class="reply-input" style="height: 60px; resize:none;" placeholder="Type senior advice..." id="dashboard-reply-input-${q.id}"></textarea>
                                    <button class="btn-reply btn-submit-dashboard-reply" data-qid="${q.id}">Submit Reply</button>
                                </div>
                            ` : `
                                <div style="font-size: 11px; color: var(--neon-pink); font-weight:700; text-transform:uppercase; margin-top:8px;">Waiting for Senior...</div>
                            `}
                        `}
                        <span class="ngl-card-date" style="margin-top: 6px;">${new Date(q.created_at).toLocaleDateString()}</span>
                    </div>
                `;
            }).join("");

            // Attach listeners to chat buttons
            grid.querySelectorAll(".btn-open-chat").forEach(btn => {
                btn.onclick = () => {
                    const qid = btn.getAttribute("data-qid");
                    openChatRoom(qid);
                };
            });

            // Attach listeners to senior reply submissions
            grid.querySelectorAll(".btn-submit-dashboard-reply").forEach(btn => {
                btn.onclick = () => {
                    const qid = btn.getAttribute("data-qid");
                    const textarea = grid.querySelector(`#dashboard-reply-input-${qid}`);
                    const replyText = textarea.value.trim();
                    if (!replyText) return;

                    fetch(`${API_BASE}/api/qa/reply`, {
                        method: "POST",
                        headers: getHeaders(),
                        body: JSON.stringify({ question_id: qid, reply: replyText })
                    })
                    .then(res => {
                        if (res.ok) {
                            showNotificationToast("Reply submitted!");
                            fetchAndRenderNglBoard();
                        } else {
                            alert("Failed to submit reply");
                        }
                    });
                };
            });
        })
        .catch(() => {});
}

// --- Mentorship Modal (Inbox/Dashboard) Handling ---

function setupDashboardListeners() {
    const sidebar = document.getElementById("fresher-sidebar");
    
    // Intercept clicks on category buttons to reload inbox/dashboard
    const mentorshipBtn = document.getElementById("sidebar-mentorship-btn");
    mentorshipBtn.onclick = () => {
        sidebar.classList.remove("open"); // Close sidebar
        openMentorshipModal();
    };

    const bellBtn = document.getElementById("btn-hud-notifications");
    bellBtn.onclick = () => {
        openMentorshipModal();
    };
}

export function openMentorshipModal() {
    const modal = document.getElementById("modal-mentorship");
    const title = document.getElementById("mentorship-modal-title");
    const user = JSON.parse(localStorage.getItem("sce_user"));
    
    if (!user) return;
    
    if (user.role === "senior") {
        title.textContent = "SENIOR MENTOR DASHBOARD";
    } else {
        title.textContent = "MY ANONYMOUS INBOX";
    }

    modal.classList.add("open");
    loadMentorshipData();
    
    // Clear notifications
    fetch(`${API_BASE}/api/notifications/read`, { method: "POST", headers: getHeaders() })
        .then(() => loadNotifications());
}

function loadMentorshipData() {
    const root = document.getElementById("mentorship-board-root");
    const user = JSON.parse(localStorage.getItem("sce_user"));
    
    root.innerHTML = `<div style="text-align:center; padding: 40px; color: var(--neon-cyan);">Loading board data...</div>`;
    
    const url = user.role === "junior" ? `${API_BASE}/api/qa/inbox` : `${API_BASE}/api/qa/dashboard`;

    fetch(url, { headers: getHeaders() })
        .then(res => res.json())
        .then(data => {
            const list = user.role === "junior" ? data.inbox : data.dashboard;
            
            if (list.length === 0) {
                root.innerHTML = `<div style="text-align:center; padding: 40px; color: var(--text-muted);">
                    No questions found yet. You can submit questions via the <strong>NGL Anonymous Mailbox</strong> on campus grounds!
                </div>`;
                return;
            }

            root.innerHTML = `
                <div class="mentorship-card-grid">
                    ${list.map(q => {
                        const isReplied = !!q.reply;
                        const statusTag = isReplied 
                            ? `<span class="qa-card-status-badge replied">Replied</span>`
                            : `<span class="qa-card-status-badge pending">Pending</span>`;
                        
                        let headerDetails = "";
                        if (user.role === "junior") {
                            headerDetails = `<span style="font-size: 12px; color: var(--text-muted);">Mentor: <strong>${q.senior_name}</strong> (${q.senior_dept})</span>`;
                        } else {
                            headerDetails = `<span style="font-size: 12px; color: var(--text-muted);">Anonymous Junior Question</span>`;
                        }

                        return `
                            <div class="tip-block" style="border-left: 3px solid ${isReplied ? 'var(--neon-green)' : 'var(--neon-pink)'};">
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 8px;">
                                    ${headerDetails}
                                    ${statusTag}
                                </div>
                                <div style="font-size: 14.5px; font-weight: 500; font-style: italic; margin-bottom: 12px;">
                                    "${q.text}"
                                </div>
                                ${isReplied ? `
                                    <div class="ngl-card-a">
                                        <strong>${user.role === 'junior' ? q.senior_name : 'Your'} Reply:</strong>
                                        ${q.reply}
                                    </div>
                                    <div style="margin-top: 12px; display:flex; justify-content:flex-end;">
                                        <button class="btn-chat-followup btn-modal-chat" data-qid="${q.id}">
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                            </svg>
                                            Open Followup Chat
                                        </button>
                                    </div>
                                ` : `
                                    ${user.role === 'senior' ? `
                                        <div style="display:flex; flex-direction:column; gap:8px; margin-top:8px;">
                                            <textarea class="auth-input" style="height: 70px; resize:none;" id="modal-reply-text-${q.id}" placeholder="Type advice for this student..."></textarea>
                                            <button class="btn-neon btn-modal-reply" data-qid="${q.id}" style="padding: 6px 14px; font-size:12px; align-self:flex-end;">Submit Advice</button>
                                        </div>
                                    ` : `
                                        <div style="font-size: 12px; color: var(--neon-pink); font-weight: 700; text-transform: uppercase;">
                                            Waiting for senior advice...
                                        </div>
                                    `}
                                `}
                            </div>
                        `;
                    }).join("")}
                </div>
            `;

            // Register event listeners inside modal
            root.querySelectorAll(".btn-modal-chat").forEach(btn => {
                btn.onclick = () => {
                    const qid = btn.getAttribute("data-qid");
                    openChatRoom(qid);
                };
            });

            root.querySelectorAll(".btn-modal-reply").forEach(btn => {
                btn.onclick = () => {
                    const qid = btn.getAttribute("data-qid");
                    const textarea = root.querySelector(`#modal-reply-text-${qid}`);
                    const replyText = textarea.value.trim();
                    if (!replyText) return;

                    fetch(`${API_BASE}/api/qa/reply`, {
                        method: "POST",
                        headers: getHeaders(),
                        body: JSON.stringify({ question_id: qid, reply: replyText })
                    })
                    .then(res => {
                        if (res.ok) {
                            showNotificationToast("Reply submitted!");
                            loadMentorshipData();
                        } else {
                            alert("Failed to submit reply");
                        }
                    });
                };
            });
        })
        .catch(() => {
            root.innerHTML = `<div style="text-align:center; padding: 40px; color: var(--neon-pink);">Failed to fetch data.</div>`;
        });
}

// --- Socket.IO Follow-up Chat Room ---

function openChatRoom(questionId) {
    currentChatQuestionId = questionId;
    currentChatRoom = `chat_${questionId}`;
    
    const modal = document.getElementById("modal-chat-room");
    const feed = document.getElementById("chat-room-feed");
    const form = document.getElementById("chat-room-form");
    const input = document.getElementById("chat-room-text-input");
    const title = document.getElementById("chat-room-title");
    
    feed.innerHTML = `<div style="text-align:center; color: var(--neon-cyan); padding:20px;">Entering secure chatroom...</div>`;
    modal.classList.add("open");

    // Connect socket to room
    if (socket) {
        socket.emit("join_chat_room", { token: localStorage.getItem("sce_token"), question_id: questionId });
    }

    // Load message logs
    fetch(`${API_BASE}/api/chat/messages/${questionId}`, { headers: getHeaders() })
        .then(res => res.json())
        .then(data => {
            title.textContent = `Q: "${data.question.text.substring(0, 25)}..."`;
            
            feed.innerHTML = `
                <div class="chat-room-msg other" style="margin-bottom: 12px; align-self: flex-start; max-width: 90%;">
                    <span class="chat-room-msg-sender">Original Query</span>
                    "${data.question.text}"
                </div>
                <div class="chat-room-msg other" style="margin-bottom: 24px; align-self: flex-start; max-width: 90%;">
                    <span class="chat-room-msg-sender">Original Reply</span>
                    "${data.question.reply}"
                </div>
            `;

            data.messages.forEach(msg => {
                appendChatMessage(msg);
            });
            scrollChatToBottom();
        })
        .catch(() => {
            feed.innerHTML = `<div style="color:var(--neon-pink);">Failed to join chat.</div>`;
        });

    // Close button logic
    modal.querySelectorAll(".btn-close").forEach(btn => {
        btn.onclick = () => {
            if (socket) {
                socket.emit("leave_chat_room", { question_id: questionId });
            }
            currentChatQuestionId = null;
            currentChatRoom = null;
            modal.classList.remove("open");
        };
    });

    // Form Send Message
    form.onsubmit = (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text || !socket) return;
        
        socket.emit("send_chat_message", {
            token: localStorage.getItem("sce_token"),
            question_id: questionId,
            text: text
        });
        
        input.value = "";
    };
}

function appendChatMessage(msg) {
    const feed = document.getElementById("chat-room-feed");
    const user = JSON.parse(localStorage.getItem("sce_user"));
    
    // Check if the message was sent by self or other
    const isSelf = parseInt(msg.sender_id) === parseInt(user.id);
    const msgClass = isSelf ? "self" : "other";
    
    const bubble = document.createElement("div");
    bubble.className = `chat-room-msg ${msgClass}`;
    
    bubble.innerHTML = `
        <span class="chat-room-msg-sender">${msg.sender_name}</span>
        ${msg.text}
        <span class="chat-room-msg-time">${new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
    `;
    
    feed.appendChild(bubble);
}

function scrollChatToBottom() {
    const feed = document.getElementById("chat-room-feed");
    feed.scrollTop = feed.scrollHeight;
}

// --- SAARS Chatbot Integration (Streaming) ---

let saarsChatHistory = [
    { role: "assistant", text: "Hello! I am SAARS (Smart AI Academic Response System). Ask me anything about Academics, Placements, Coding, Hostels, or general Saranathan campus life!" }
];

function setupSAARSListeners() {
    const widget = document.querySelector(".saars-widget");
    const toggleBtn = document.getElementById("saars-toggle-btn");
    const closeBtn = document.getElementById("btn-close-saars");
    const chatPanel = document.getElementById("saars-chat-panel");
    const chatForm = document.getElementById("saars-chat-form");
    const textInput = document.getElementById("saars-text-input");
    const chips = widget.querySelectorAll(".saars-prompt-chip");

    // Toggle Chat Panel
    toggleBtn.onclick = () => {
        chatPanel.classList.toggle("open");
    };

    closeBtn.onclick = () => {
        chatPanel.classList.remove("open");
    };

    // Preset prompts
    chips.forEach(chip => {
        chip.onclick = () => {
            const prompt = chip.getAttribute("data-prompt");
            textInput.value = prompt;
            chatForm.dispatchEvent(new Event("submit"));
        };
    });

    // Handle SAARS Submit
    chatForm.onsubmit = (e) => {
        e.preventDefault();
        const text = textInput.value.trim();
        if (!text) return;

        textInput.value = "";
        
        // Render user message
        appendSAARSMessage("user", text);
        saarsChatHistory.push({ role: "user", text: text });
        
        // Add typing indicator
        const indicator = appendSAARSTypingIndicator();
        scrollSAARSToBottom();

        // Call backend API (streaming)
        fetch(`${API_BASE}/api/chat/saars`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ history: saarsChatHistory })
        })
        .then(res => {
            // Remove typing indicator
            indicator.remove();
            
            if (!res.ok) {
                appendSAARSMessage("assistant", "Error: SAARS backend is not reachable at the moment.");
                throw new Error();
            }
            
            // Setup response streaming body
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            
            // Create a message placeholder bubble for streaming response
            const saarsBubble = appendSAARSMessagePlaceholder();
            let accumulatedText = "";

            function readStream() {
                reader.read().then(({ done, value }) => {
                    if (done) {
                        // Stream finished
                        saarsChatHistory.push({ role: "assistant", text: accumulatedText });
                        
                        // Check if answer is uncertain and inject "Forward to Senior" button
                        if (accumulatedText.includes("[UNCERTAIN]")) {
                            injectForwardToSeniorButton(saarsBubble, accumulatedText);
                        }
                        return;
                    }
                    
                    const chunk = decoder.decode(value);
                    const lines = chunk.split("\n");
                    
                    lines.forEach(line => {
                        if (line.startsWith("data: ")) {
                            const dataText = line.substring(6);
                            accumulatedText += dataText;
                            
                            // Render raw markdown inside bubble, clean up tags
                            let cleanText = accumulatedText.replace(/\[UNCERTAIN\]/g, "");
                            saarsBubble.innerHTML = parseSimpleMarkdown(cleanText);
                            scrollSAARSToBottom();
                        }
                    });
                    
                    readStream();
                });
            }
            
            readStream();
        })
        .catch(() => {
            indicator.remove();
        });
    };
}

function appendSAARSMessage(role, text) {
    const feed = document.getElementById("saars-messages-feed");
    const msg = document.createElement("div");
    msg.className = `saars-msg ${role}`;
    
    // Strip tags and parse markdown
    let cleanText = text.replace(/\[UNCERTAIN\]/g, "");
    msg.innerHTML = parseSimpleMarkdown(cleanText);
    feed.appendChild(msg);
    scrollSAARSToBottom();
    return msg;
}

function appendSAARSMessagePlaceholder() {
    const feed = document.getElementById("saars-messages-feed");
    const msg = document.createElement("div");
    msg.className = "saars-msg assistant";
    feed.appendChild(msg);
    return msg;
}

function appendSAARSTypingIndicator() {
    const feed = document.getElementById("saars-messages-feed");
    const msg = document.createElement("div");
    msg.className = "saars-msg assistant";
    msg.innerHTML = `
        <div class="saars-typing-indicator">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;
    feed.appendChild(msg);
    return msg;
}

function scrollSAARSToBottom() {
    const feed = document.getElementById("saars-messages-feed");
    feed.scrollTop = feed.scrollHeight;
}

function injectForwardToSeniorButton(bubble, fullText) {
    const container = document.createElement("div");
    container.className = "saars-forward-box";
    container.innerHTML = `
        <button class="btn-forward-senior">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <line x1="19" y1="8" x2="19" y2="14"></line>
                <line x1="22" y1="11" x2="16" y2="11"></line>
            </svg>
            Forward to Senior
        </button>
    `;
    bubble.appendChild(container);
    
    const btn = container.querySelector(".btn-forward-senior");
    btn.onclick = () => {
        // Redirection context
        const userPromptText = saarsChatHistory[saarsChatHistory.length - 2]?.text || "";
        
        // Open NGL Modal
        const nglModal = document.getElementById("modal-ngl");
        nglModal.classList.add("open");
        
        // Pre-fill question
        setTimeout(() => {
            const input = nglModal.querySelector("#ngl-question-input");
            if (input) {
                input.value = userPromptText;
                input.focus();
                showNotificationToast("Pre-filled question from SAARS chat. Please select a senior mentor to ask!");
            }
        }, 300);
        
        // Close SAARS panel
        document.getElementById("saars-chat-panel").classList.remove("open");
    };
}

// A simple markdown parsing function supporting bold, code, list items, and paragraph wraps
function parseSimpleMarkdown(markdown) {
    let html = markdown
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") // bold
        .replace(/\*(.*?)\*/g, "<em>$1</em>") // italics
        .replace(/`(.*?)`/g, "<code>$1</code>") // inline code
        .replace(/^\s*-\s+(.*)$/gm, "<li>$1</li>"); // unordered lists
        
    // Wrap lists
    if (html.includes("<li>")) {
        html = html.replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>");
    }
    
    // Split into paragraphs (avoiding double wrapping lists)
    const paragraphs = html.split("\n\n");
    const wrapped = paragraphs.map(p => {
        if (p.trim().startsWith("<ul>") || p.trim().startsWith("<li>") || !p.trim()) {
            return p;
        }
        return `<p>${p}</p>`;
    }).join("");
    
    return wrapped;
}

// --- Notifications ---

function loadNotifications() {
    fetch(`${API_BASE}/api/notifications`, { headers: getHeaders() })
        .then(res => {
            if (res.ok) return res.json();
            throw new Error();
        })
        .then(data => {
            const countBadge = document.getElementById("hud-notif-count");
            const unreadCount = data.notifications.length;
            
            if (unreadCount > 0) {
                countBadge.textContent = unreadCount;
                countBadge.style.display = "block";
            } else {
                countBadge.style.display = "none";
            }
        })
        .catch(() => {});
}

// --- Sleek Neon Toast Notifications ---

export function showNotificationToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast-notification";
    toast.innerHTML = `
        <div class="toast-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
        </div>
        <div class="toast-body">
            <div class="toast-title">CAMPUS HUB ALERT</div>
            <div class="toast-text">${message}</div>
        </div>
    `;

    container.appendChild(toast);
    
    // Trigger transition slide-in
    setTimeout(() => toast.classList.add("show"), 100);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}
