'use client';
// app/page.js – Main SCE Fresher Hub page (client component)
// Renders the full HUD, modals, sidebar, and widgets.
// All legacy vanilla JS modules are dynamically imported client-side to
// avoid SSR issues with Three.js / canvas / document usage.

import { useEffect } from 'react';

export default function HomePage() {
  useEffect(() => {
    // Dynamically import the vanilla-JS entry point only on the client
    // (these files use browser globals: window, document, Three.js, etc.)
    import('../main.js').catch(err => {
      console.error('Failed to load main campus module:', err);
    });

    // Import Socket.IO client script dynamically so Next.js doesn't try to SSR it
    const script = document.createElement('script');
    script.src = '/socket.io/socket.io.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, []);

  return (
    <>
      {/* ══════════════════════════════════════════════════════════════════
          LOADING SCREEN
          ══════════════════════════════════════════════════════════════════ */}
      <div id="loading-screen">
        <div className="loader-logo">SCE FRESHER HUB</div>
        <div style={{ fontSize: '13px', fontWeight: 500, letterSpacing: '2px', color: 'var(--neon-cyan)' }}>
          STUDENT-POV CAMPUS
        </div>
        <div className="loader-bar-container">
          <div className="loader-bar"></div>
        </div>
        <div className="loader-status">Initializing WebGL Context...</div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          MAIN APP CONTAINER
          ══════════════════════════════════════════════════════════════════ */}
      <div id="app-container">
        {/* WebGL Canvas target */}
        <div id="canvas-container"></div>

        {/* HUD OVERLAY */}
        <div id="hud-container">
          {/* HUD Header */}
          <div className="hud-header hud-element">
            <div className="brand">
              <div className="brand-title">SARANATHAN COLLEGE</div>
              <div className="brand-subtitle">Fresher Navigator v1.0</div>
            </div>
            <div className="top-menu-actions">
              {/* Notification Bell */}
              <div className="notif-badge-wrapper" id="notif-bell-wrapper" style={{ display: 'none' }}>
                <button className="btn-icon-glowing" id="btn-hud-notifications">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </button>
                <span className="notif-badge" id="hud-notif-count" style={{ display: 'none' }}>0</span>
              </div>

              <button className="btn-neon secondary" id="btn-hud-auth">Sign In</button>

              <button className="btn-neon" id="btn-open-menu">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
                Fresher Menu
              </button>
            </div>
          </div>

          {/* Location Badge */}
          <div className="hud-location-badge">
            <div className="location-dot"></div>
            <div className="location-name" id="hud-active-location">Campus Grounds</div>
          </div>

          {/* Proximity Prompt */}
          <div className="proximity-prompt" id="hud-prompt-overlay">
            <div className="prompt-badge">E</div>
            <div className="prompt-text" id="prompt-action-text">OPEN ADMIN BLOCK</div>
          </div>

          {/* Keyboard Controls Guide */}
          <div className="controls-guide-panel hud-element">
            <div className="controls-guide-title">NAVIGATION HELP</div>
            <div className="controls-row">
              <div className="keys-display">
                <span className="key-cap">W</span>
                <span className="key-cap">A</span>
                <span className="key-cap">S</span>
                <span className="key-cap">D</span>
              </div>
              <span className="action-label">Move Avatar</span>
            </div>
            <div className="controls-row">
              <div className="keys-display">
                <span className="key-cap wide">SPACE / CLICK</span>
              </div>
              <span className="action-label">Interact</span>
            </div>
          </div>

          {/* Mobile Joystick */}
          <div id="mobile-controls" className="hud-element">
            <div className="joystick-wrapper" id="touch-joystick">
              <div className="joystick-knob" id="joystick-knob"></div>
            </div>
            <div className="mobile-action-btn" id="touch-action-btn">ENTER</div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          SIDEBAR
          ══════════════════════════════════════════════════════════════════ */}
      <div className="sidebar-panel glass" id="fresher-sidebar">
        <div className="sidebar-header">
          <h3 className="sidebar-title">FRESHER MENU</h3>
          <button className="btn-close" id="btn-close-menu">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="sidebar-content">
          <button className="sidebar-category-btn" data-target="onboarding">
            <div className="icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="9" y1="15" x2="15" y2="15" />
                <line x1="9" y1="11" x2="15" y2="11" />
              </svg>
            </div>
            <div className="btn-text-content">
              <span className="btn-title">Survival Checklist</span>
              <span className="btn-desc">ID cards, Wi-Fi keys, and senior tips</span>
            </div>
          </button>

          <button className="sidebar-category-btn" data-target="academics">
            <div className="icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
              </svg>
            </div>
            <div className="btn-text-content">
              <span className="btn-title">Department Insiders</span>
              <span className="btn-desc">Lab secrets &amp; placement prep guides</span>
            </div>
          </button>

          <button className="sidebar-category-btn" data-target="food">
            <div className="icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <div className="btn-text-content">
              <span className="btn-title">Canteen &amp; Mess Menu</span>
              <span className="btn-desc">Canteen prices &amp; daily mess scheduler</span>
            </div>
          </button>

          <button className="sidebar-category-btn" data-target="ngl">
            <div className="icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <div className="btn-text-content">
              <span className="btn-title">Anonymous Q&amp;A Board</span>
              <span className="btn-desc">Submit queries &amp; view confessions (NGL style)</span>
            </div>
          </button>

          {/* Bus Routes */}
          <button className="sidebar-category-btn" data-target="bus">
            <div className="icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="1" y="3" width="15" height="13" rx="2" />
                <path d="M16 8h4l3 3v5h-7V8z" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
              </svg>
            </div>
            <div className="btn-text-content">
              <span className="btn-title">Bus Routes</span>
              <span className="btn-desc">Boarding points &amp; annual bus fares</span>
            </div>
          </button>

          {/* Stationery */}
          <button className="sidebar-category-btn" data-target="stationery">
            <div className="icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </div>
            <div className="btn-text-content">
              <span className="btn-title">Stationery Shop</span>
              <span className="btn-desc">Available items &amp; prices</span>
            </div>
          </button>

          {/* Mentorship (shown when logged in) */}
          <button className="sidebar-category-btn" data-target="mentorship" id="sidebar-mentorship-btn" style={{ display: 'none' }}>
            <div className="icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div className="btn-text-content">
              <span className="btn-title" id="sidebar-mentorship-title">Mentorship Inbox</span>
              <span className="btn-desc" id="sidebar-mentorship-desc">View replies &amp; chat with seniors</span>
            </div>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          MODALS
          ══════════════════════════════════════════════════════════════════ */}

      {/* Modal 1: Survival Checklist */}
      <div className="modal-overlay" id="modal-guide">
        <div className="modal-window glass">
          <div className="modal-header">
            <h3 className="modal-title">SURVIVAL CHECKLIST &amp; GUIDES</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body" id="guide-board-root"></div>
        </div>
      </div>

      {/* Modal 2: Department Tips */}
      <div className="modal-overlay" id="modal-dept">
        <div className="modal-window glass">
          <div className="modal-header">
            <h3 className="modal-title">DEPARTMENT INSIDER TIPS</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body" id="dept-board-root"></div>
        </div>
      </div>

      {/* Modal 3: Canteen */}
      <div className="modal-overlay" id="modal-canteen">
        <div className="modal-window glass">
          <div className="modal-header">
            <h3 className="modal-title">CANTEEN &amp; MESS SCHEDULER</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body" id="canteen-board-root"></div>
        </div>
      </div>

      {/* Modal 4: NGL Board */}
      <div className="modal-overlay" id="modal-ngl">
        <div className="modal-window glass">
          <div className="modal-header">
            <h3 className="modal-title">NGL ANONYMOUS BOARD</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body" id="ngl-board-root"></div>
        </div>
      </div>

      {/* Modal 5: Bus Routes */}
      <div className="modal-overlay" id="modal-bus">
        <div className="modal-window glass">
          <div className="modal-header">
            <h3 className="modal-title">BUS ROUTES &amp; TIMINGS</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body" id="bus-board-root"></div>
        </div>
      </div>

      {/* Modal 6: Stationery */}
      <div className="modal-overlay" id="modal-stationery">
        <div className="modal-window glass">
          <div className="modal-header">
            <h3 className="modal-title">STATIONERY SHOP</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body" id="stationery-board-root"></div>
        </div>
      </div>

      {/* Modal 7: Auth */}
      <div className="modal-overlay" id="modal-auth">
        <div className="modal-window glass" style={{ maxWidth: '450px' }}>
          <div className="modal-header">
            <h3 className="modal-title" id="auth-modal-title">CAMPUS NETWORK LOGIN</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body">
            <div className="auth-tabs">
              <button className="auth-tab-btn active" id="tab-login-btn">SIGN IN</button>
              <button className="auth-tab-btn" id="tab-signup-btn">REGISTER</button>
            </div>

            {/* Login Form */}
            <form className="auth-form" id="auth-login-form">
              <div className="form-group">
                <label htmlFor="login-email">College Email / Batch Number</label>
                <input type="text" className="auth-input" id="login-email" placeholder="282001 or student@saranathan.ac.in" required />
              </div>
              <div className="form-group">
                <label htmlFor="login-password">Password / Date of Birth</label>
                <input type="password" className="auth-input" id="login-password" placeholder="Password or DD-MM-YYYY (for students)" required />
              </div>
              <div className="auth-info" style={{ fontSize: '11px', color: 'var(--neon-cyan)', marginBottom: '8px', lineHeight: 1.4 }}>
                💡 Students: Login with your Batch Number and DOB (DD-MM-YYYY) as password
              </div>
              <div className="auth-error" id="login-error-msg" style={{ display: 'none' }}></div>
              <button type="submit" className="btn-neon" style={{ alignSelf: 'center', marginTop: '10px' }}>Sign In</button>
            </form>

            {/* Signup Form */}
            <form className="auth-form" id="auth-signup-form" style={{ display: 'none' }}>
              <div className="form-group">
                <label htmlFor="signup-name">Full Name</label>
                <input type="text" className="auth-input" id="signup-name" placeholder="John Doe" required />
              </div>
              <div className="form-group">
                <label htmlFor="signup-email">Email Address</label>
                <input type="email" className="auth-input" id="signup-email" placeholder="name@saranathan.ac.in" required />
              </div>
              <div className="form-group">
                <label htmlFor="signup-password">Password</label>
                <input type="password" className="auth-input" id="signup-password" placeholder="Min 6 characters" required />
              </div>
              <div className="form-group">
                <label htmlFor="signup-role">Role</label>
                <select className="auth-select" id="signup-role" required>
                  <option value="junior">Junior Student (Freshman)</option>
                  <option value="senior">Senior Student (Mentor)</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="signup-dept">Department</label>
                <select className="auth-select" id="signup-dept" required>
                  <option value="CSE">CSE (Computer Science)</option>
                  <option value="ECE">ECE (Electronics &amp; Comm)</option>
                  <option value="EEE">EEE (Electrical &amp; Electronics)</option>
                  <option value="ICE">ICE (Instrumentation &amp; Control)</option>
                  <option value="MECH">Mechanical Eng.</option>
                  <option value="CIVIL">Civil Eng.</option>
                  <option value="AI&DS">AI &amp; Data Science</option>
                  <option value="MBA">MBA (Management)</option>
                </select>
              </div>
              <div className="form-group" id="signup-domain-group" style={{ display: 'none' }}>
                <label htmlFor="signup-domain">Senior Domain Area</label>
                <input type="text" className="auth-input" id="signup-domain" placeholder="e.g. Placements, Hostel Life, Coding Clubs" />
              </div>
              <div className="auth-error" id="signup-error-msg" style={{ display: 'none' }}></div>
              <button type="submit" className="btn-neon" style={{ alignSelf: 'center', marginTop: '10px' }}>Register Account</button>
            </form>
          </div>
        </div>
      </div>

      {/* Modal 8: Mentorship Inbox/Dashboard */}
      <div className="modal-overlay" id="modal-mentorship">
        <div className="modal-window glass">
          <div className="modal-header">
            <h3 className="modal-title" id="mentorship-modal-title">MENTORSHIP INBOX</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body" id="mentorship-board-root"></div>
        </div>
      </div>

      {/* Modal 9: Chat Room */}
      <div className="modal-overlay" id="modal-chat-room">
        <div className="modal-window glass" style={{ maxWidth: '500px' }}>
          <div className="modal-header">
            <h3 className="modal-title" id="chat-room-title">MENTORSHIP REAL-TIME CHAT</h3>
            <button className="btn-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="modal-body">
            <div className="chat-room-container">
              <div className="chat-room-messages" id="chat-room-feed"></div>
              <form className="chat-room-input-area" id="chat-room-form">
                <input type="text" className="saars-input" id="chat-room-text-input" placeholder="Type a message..." autoComplete="off" required />
                <button type="submit" className="saars-send-btn">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          SAARS CHATBOT WIDGET
          ══════════════════════════════════════════════════════════════════ */}
      <div className="saars-widget hud-element">
        <div className="saars-chat-panel glass" id="saars-chat-panel">
          <div className="saars-chat-header">
            <div className="saars-title-wrapper">
              <div className="saars-avatar-small">🧠</div>
              <div className="saars-title-info">
                <span className="saars-name">SAARS AI</span>
                <span className="saars-status">Online</span>
              </div>
            </div>
            <button className="btn-close" id="btn-close-saars">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="saars-messages" id="saars-messages-feed">
            <div className="saars-msg assistant">
              <p>Hello! I am <strong>SAARS</strong> (Smart AI Academic Response System). Ask me anything about Academics, Faculty, Bus Routes, Stationery, Placements, or Saranathan campus life!</p>
            </div>
          </div>

          <div className="saars-suggested-prompts">
            <div className="saars-prompt-chip" data-prompt="Who are the CSE professors?">👨‍🏫 CSE Faculty</div>
            <div className="saars-prompt-chip" data-prompt="What are the bus routes and fares?">🚌 Bus Routes</div>
            <div className="saars-prompt-chip" data-prompt="What is available in the stationery shop?">📝 Stationery</div>
            <div className="saars-prompt-chip" data-prompt="How do we prepare for placements?">💼 Placement Prep</div>
          </div>

          <form className="saars-input-area" id="saars-chat-form">
            <input type="text" className="saars-input" id="saars-text-input" placeholder="Ask SAARS about campus..." autoComplete="off" required />
            <button type="submit" className="saars-send-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>

        <button className="saars-toggle-btn" id="saars-toggle-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      </div>

      {/* Toast Notifications */}
      <div className="toast-container" id="toast-container"></div>
    </>
  );
}
