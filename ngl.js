// ngl.js - Live NGL Anonymous Query Board (Instagram style Q&A) connected to database

import { fetchAndRenderNglBoard, hookNglFormSubmission } from './mentorship.js';

export function renderNglBoard(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const nglHtml = `
    <div class="ngl-container">
      <!-- NGL Submit Card -->
      <div class="ngl-card">
        <div class="ngl-badge-header">
          <div class="ngl-avatar">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#7600ec" stroke-width="2.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div class="ngl-username">
            <span class="ngl-user-tag">@sce_freshers_ngl</span>
            <span class="ngl-sub-tag">send anonymous queries to seniors!</span>
          </div>
        </div>
        <form class="ngl-form" id="ngl-submit-form">
          <!-- The senior select dropdown will be injected here dynamically by mentorship.js -->
          <textarea class="ngl-textarea" id="ngl-question-input" placeholder="Ask anything anonymously... (e.g. Can we bring laptops? Is the food good?)" required></textarea>
          <button type="submit" class="ngl-submit-btn">Send Anonymously</button>
        </form>
      </div>

      <!-- Public Confession Wall -->
      <div>
        <div class="ngl-feed-header">
          <span class="ngl-feed-title">SCE Confession & Query Board</span>
          <span class="ngl-feed-count" id="ngl-query-count">0 messages</span>
        </div>
        <div class="ngl-grid" id="ngl-wall-grid" style="margin-top: 16px;">
          <!-- Populated dynamically -->
        </div>
      </div>
    </div>
  `;

  container.innerHTML = nglHtml;

  // Render and hook up backend interactions
  fetchAndRenderNglBoard();
  hookNglFormSubmission();
}
