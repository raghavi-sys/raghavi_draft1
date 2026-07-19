// Main App Controller: coordinates HUD, sidebar, modals, and WebGL canvas

import { initCampus, setJoystickValue, handleActionPress, landmarks } from './canvas.js';
import { renderNglBoard } from './ngl.js';
import { renderChecklist } from './guide.js';
import { renderDepartmentTips } from './dept.js';
import { renderCanteenMenu } from './canteen.js';
import { initMentorship } from './mentorship.js';
import { renderBusRoutes } from './bus.js';
import { renderStationery } from './stationery.js';

let activeBuildingNear = null;

document.addEventListener('DOMContentLoaded', () => {
  // Simulate asset load
  simulateLoading();

  // Initialize 3D Canvas
  initCampus('canvas-container', handleNearBuildingChange);

  // Initialize Mentorship, Auth, SAARS AI
  initMentorship();

  // Setup UI event listeners
  setupMenuListeners();
  setupTouchControls();

  // Keyboard shortcut for action button ('e' or 'Enter')
  window.addEventListener('keydown', (e) => {
    if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
      // Don't trigger if user is typing inside a text input or textarea
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
        return;
      }
      triggerActiveBuildingModal();
    }
  });
});

// Loading Screen Simulation
function simulateLoading() {
  const loaderBar = document.querySelector('.loader-bar');
  const statusText = document.querySelector('.loader-status');
  const screen = document.getElementById('loading-screen');
  
  const loadingSteps = [
    { progress: 20, text: "Initializing WebGL Context..." },
    { progress: 45, text: "Compiling Cyberpunk Grid Shaders..." },
    { progress: 70, text: "Constructing Campus Landmarks..." },
    { progress: 90, text: "Syncing Confession Board Database..." },
    { progress: 100, text: "Loading Complete! Welcome Freshers." }
  ];

  let stepIdx = 0;
  
  const interval = setInterval(() => {
    if (stepIdx < loadingSteps.length) {
      const step = loadingSteps[stepIdx];
      loaderBar.style.width = `${step.progress}%`;
      statusText.textContent = step.text;
      stepIdx++;
    } else {
      clearInterval(interval);
      setTimeout(() => {
        screen.style.opacity = '0';
        setTimeout(() => {
          screen.style.display = 'none';
        }, 500);
      }, 300);
    }
  }, 350);
}

// Handler for WebGL player proximity changes
function handleNearBuildingChange(building) {
  activeBuildingNear = building;
  
  const badgeLocation = document.getElementById('hud-active-location');
  const promptOverlay = document.getElementById('hud-prompt-overlay');
  
  if (building) {
    // Player is near a building
    badgeLocation.textContent = building.name;
    
    // Customize prompt text
    const actionText = document.getElementById('prompt-action-text');
    actionText.textContent = `OPEN ${building.name.toUpperCase()}`;
    
    promptOverlay.classList.add('visible');
  } else {
    // Player is in open grounds
    badgeLocation.textContent = "Campus Grounds";
    promptOverlay.classList.remove('visible');
  }
}

// Triggers active building modal window
function triggerActiveBuildingModal() {
  const activeNear = handleActionPress();
  if (activeNear) {
    openPanelById(activeNear.id);
  }
}

// Menu and sidebar controls
function setupMenuListeners() {
  const sidebar = document.getElementById('fresher-sidebar');
  const openMenuBtn = document.getElementById('btn-open-menu');
  const closeMenuBtn = document.getElementById('btn-close-menu');
  const promptOverlay = document.getElementById('hud-prompt-overlay');

  // Open Sidebar Menu
  openMenuBtn.addEventListener('click', () => {
    sidebar.classList.add('open');
  });

  // Close Sidebar Menu
  closeMenuBtn.addEventListener('click', () => {
    sidebar.classList.remove('open');
  });

  // Action prompt button in HUD
  promptOverlay.addEventListener('click', () => {
    triggerActiveBuildingModal();
  });

  // Sidebar navigation options
  const catButtons = sidebar.querySelectorAll('.sidebar-category-btn');
  catButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      sidebar.classList.remove('open'); // Auto close sidebar
      openPanelById(targetId);
    });
  });

  // Setup close buttons on all modals
  const modals = document.querySelectorAll('.modal-overlay');
  modals.forEach(modal => {
    const closeBtn = modal.querySelector('.btn-close');
    closeBtn.addEventListener('click', () => {
      modal.classList.remove('open');
    });

    // Close when clicking overlay backdrop
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('open');
      }
    });
  });
}

// Mounts and opens the requested modal panel by ID
function openPanelById(id) {
  // Find which modal to open
  let modalId = 'modal-general';
  
  if (id === 'ngl') {
    modalId = 'modal-ngl';
    renderNglBoard('ngl-board-root');
  } else if (id === 'admin' || id === 'auditorium' || id === 'onboarding') {
    modalId = 'modal-guide';
    renderChecklist('guide-board-root');
  } else if (id === 'csg' || id === 'academics') {
    modalId = 'modal-dept';
    renderDepartmentTips('dept-board-root');
  } else if (id === 'canteen' || id === 'food') {
    modalId = 'modal-canteen';
    renderCanteenMenu('canteen-board-root');
  } else if (id === 'mentorship') {
    // Mentorship dashboard handled by mentorship.js
    import('./mentorship.js').then(m => m.openMentorshipModal());
    return;
  } else if (id === 'bus') {
    modalId = 'modal-bus';
    renderBusRoutes('bus-board-root');
  } else if (id === 'stationery') {
    modalId = 'modal-stationery';
    renderStationery('stationery-board-root');
  }

  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('open');
  }
}

// Touch controls virtual joystick and action button
function setupTouchControls() {
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const mobileHUD = document.getElementById('mobile-controls');

  if (isTouchDevice) {
    mobileHUD.style.display = 'flex'; // show controls
  } else {
    return; // Hide joystick for desktop users
  }

  const joystick = document.getElementById('touch-joystick');
  const knob = document.getElementById('joystick-knob');
  const actionBtn = document.getElementById('touch-action-btn');

  let joystickActive = false;
  let startX = 0;
  let startY = 0;
  const maxRadius = 40; // Pixels knob can move from center

  joystick.addEventListener('touchstart', (e) => {
    joystickActive = true;
    const touch = e.touches[0];
    const rect = joystick.getBoundingClientRect();
    startX = rect.left + rect.width / 2;
    startY = rect.top + rect.height / 2;
    
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    if (!joystickActive) return;
    const touch = e.touches[0];
    
    // Calculate distance from center
    let dx = touch.clientX - startX;
    let dy = touch.clientY - startY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Limit within maxRadius boundary
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    // Move knob visually
    knob.style.transform = `translate(${dx}px, ${dy}px)`;

    // Map to normalized velocity values (-1 to 1) for canvas engine
    const vx = dx / maxRadius;
    const vz = dy / maxRadius;
    setJoystickValue(vx, vz);
    
    e.preventDefault();
  }, { passive: false });

  const resetJoystick = () => {
    if (!joystickActive) return;
    joystickActive = false;
    knob.style.transform = 'translate(0px, 0px)';
    setJoystickValue(0, 0); // stop player
  };

  window.addEventListener('touchend', resetJoystick);
  window.addEventListener('touchcancel', resetJoystick);

  // Setup mobile action tap
  actionBtn.addEventListener('touchstart', (e) => {
    triggerActiveBuildingModal();
    e.preventDefault();
  }, { passive: false });
}
