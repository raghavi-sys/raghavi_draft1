// Canteen and Hostel Mess Menu Guide

export const canteenItems = [
  { name: "Canteen Special Podi Dosa", price: "₹45" },
  { name: "Canteen Parotta (2 Pcs with Salna)", price: "₹40" },
  { name: "Lemon Rice / Tomato Rice", price: "₹35" },
  { name: "Medu Vada (1 Pc)", price: "₹12" },
  { name: "Samosa (1 Pc)", price: "₹10" },
  { name: "Filter Coffee / Tea", price: "₹15" },
  { name: "Rose Milk (Ice Cold!)", price: "₹25" }
];

export const messMenus = {
  boys: {
    title: "Boys Hostel Mess (On-Campus)",
    menu: {
      Monday: { breakfast: "Idli, Sambar, Coconut Chutney", lunch: "Rice, Drumstick Sambar, Cabbage Poriyal, Appalam", dinner: "Chapati, Kurma, Rasam Rice" },
      Tuesday: { breakfast: "Puri Masala, Tea", lunch: "Rice, Kara Kuzhambu, Potato Fry, Curd", dinner: "Dosa, Onion Chutney, Sambhar Rice" },
      Wednesday: { breakfast: "Pongal, Medu Vada, Sambar", lunch: "Veg Biryani, Onion Raitha, Bread Halwa", dinner: "Chapati, Veg Salna, Curd Rice" },
      Thursday: { breakfast: "Semiya Upma, Chutney", lunch: "Rice, Mor Kuzhambu, Beetroot Poriyal", dinner: "Parotta, Chana Masala, Rasam Rice" },
      Friday: { breakfast: "Adai Dosa, Avial", lunch: "Rice, Rasam, Bitterguard Fry, Papad", dinner: "Chapati, Paneer Butter Masala" },
      Saturday: { breakfast: "Idli, Podi, Sambhar", lunch: "Rice, Keerai Kootu, Tomato Rasam, Papad", dinner: "Puri, Potato Masala, Curd Rice" },
      Sunday: { breakfast: "Special Masala Dosa", lunch: "Special Chicken Biryani (Veg option: Paneer Biryani)", dinner: "Chapati, Egg/Veg Salna, Milk" }
    }
  },
  girls: {
    title: "Girls Hostel Mess (Off-Campus - 6km)",
    menu: {
      Monday: { breakfast: "Puri, Potato Kurma", lunch: "Rice, Tomato Pappu, Snakeguard Poriyal", dinner: "Dosa, Sambar, Coconut Chutney" },
      Tuesday: { breakfast: "Idli, Sambhar, Chutney", lunch: "Rice, Vatha Kuzhambu, Potato Fry, Curd", dinner: "Chapati, Chana Masala" },
      Wednesday: { breakfast: "Rava Khichdi, Coconut Chutney", lunch: "Special Veg Biryani, Raitha, Chips", dinner: "Idiyappam, Coconut Milk / Kurma" },
      Thursday: { breakfast: "Puttu, Kadala Curry", lunch: "Rice, Garlic Sambar, Beans Poriyal", dinner: "Uthappam, Tomato Chutney" },
      Friday: { breakfast: "Pongal, Vada, Chutney", lunch: "Rice, Rasam, Eggplant Fry, Appalam", dinner: "Chapati, Veg Kurma, Rasam Rice" },
      Saturday: { breakfast: "Idli, Sambar, Gunpowder", lunch: "Rice, Veg Kootu, Butter Milk, Fryums", dinner: "Puri, Peas Masala" },
      Sunday: { breakfast: "Special Ghee Roast Dosa", lunch: "Hostel Special Biryani (Chicken / Mushroom)", dinner: "Chapati, Egg/Veg Salna, Banana" }
    }
  }
};

const ratingReviews = {
  1: "Tastes like cardboard. Standard hostel survival test.",
  2: "Slightly below average. Edible if you are extremely hungry.",
  3: "Edible. Keep your GPay open for a canteen backup, though.",
  4: "Surprisingly decent. Compliments to the chef today!",
  5: "Is it Sunday Biryani day? Absolutely legendary!"
};

export function renderCanteenMenu(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const savedRating = localStorage.getItem('sce_mess_rating') || '3';
  const savedHostel = localStorage.getItem('sce_active_hostel') || 'boys';

  const canteenHtml = `
    <div class="canteen-container">
      <div>
        <h4 class="group-title" style="margin-bottom: 12px;">Canteen Price List (Student-POV Favorites) 🍿</h4>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          ${canteenItems.map(item => `
            <div class="food-row">
              <span class="food-item">${item.name}</span>
              <span class="food-price">${item.price}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div style="margin-top: 10px;">
        <h4 class="group-title" style="margin-bottom: 12px;">Hostel Mess Scheduler 🍽️</h4>
        
        <div style="display: flex; gap: 10px; margin-bottom: 16px;">
          <button class="btn-neon secondary ${savedHostel === 'boys' ? 'active' : ''}" id="hostel-boys-btn" style="flex: 1; font-size: 11px; padding: 8px;">Boys Hostel</button>
          <button class="btn-neon secondary ${savedHostel === 'girls' ? 'active' : ''}" id="hostel-girls-btn" style="flex: 1; font-size: 11px; padding: 8px;">Girls Hostel</button>
        </div>

        <div id="mess-menu-display" style="background: rgba(20, 10, 50, 0.3); border: 1px solid rgba(157, 0, 255, 0.15); border-radius: 12px; padding: 18px;">
          <!-- Active mess menu content populated dynamically -->
        </div>
      </div>

      <div class="rating-section">
        <div class="rating-title">Rate Today's Mess Meal ⭐️</div>
        <div class="rating-input-group">
          <input type="range" min="1" max="5" value="${savedRating}" class="slider-rating" id="mess-rating-slider">
          <span class="slider-val" id="mess-rating-val">${savedRating}/5</span>
        </div>
        <div id="rating-review-text" style="font-size: 12px; color: var(--text-muted); font-style: italic; margin-top: 10px; line-height: 1.4;">
          ${ratingReviews[savedRating]}
        </div>
      </div>
    </div>
  `;

  container.innerHTML = canteenHtml;

  // Add event listeners
  const boysBtn = container.querySelector('#hostel-boys-btn');
  const girlsBtn = container.querySelector('#hostel-girls-btn');
  const slider = container.querySelector('#mess-rating-slider');
  const sliderVal = container.querySelector('#mess-rating-val');
  const reviewText = container.querySelector('#rating-review-text');

  function updateMessMenu(hostel) {
    localStorage.setItem('sce_active_hostel', hostel);
    if (hostel === 'boys') {
      boysBtn.classList.add('active');
      girlsBtn.classList.remove('active');
    } else {
      girlsBtn.classList.add('active');
      boysBtn.classList.remove('active');
    }

    const messInfo = messMenus[hostel];
    const dayMenu = messInfo.menu[currentDay] || messInfo.menu['Monday']; // Fallback

    const displayContainer = container.querySelector('#mess-menu-display');
    displayContainer.innerHTML = `
      <div style="font-size: 13px; font-weight: 700; color: var(--neon-cyan); text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.5px;">
        ${messInfo.title} - ${currentDay}'s Feast
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px; font-size: 13px;">
        <div><strong>Breakfast:</strong> <span style="color: var(--text-muted);">${dayMenu.breakfast}</span></div>
        <div><strong>Lunch:</strong> <span style="color: var(--text-muted);">${dayMenu.lunch}</span></div>
        <div><strong>Dinner:</strong> <span style="color: var(--text-muted);">${dayMenu.dinner}</span></div>
      </div>
    `;
  }

  // Init mess view
  updateMessMenu(savedHostel);

  boysBtn.addEventListener('click', () => updateMessMenu('boys'));
  girlsBtn.addEventListener('click', () => updateMessMenu('girls'));

  slider.addEventListener('input', (e) => {
    const val = e.target.value;
    sliderVal.textContent = `${val}/5`;
    reviewText.textContent = ratingReviews[val];
    localStorage.setItem('sce_mess_rating', val);
  });
}
