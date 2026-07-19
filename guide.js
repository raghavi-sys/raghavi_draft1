// Onboarding Checklists and Survival Guides (Student-POV)

export const onboardingChecklist = [
  {
    id: "id-card",
    category: "Day 1 Essentials",
    title: "Grab your Student ID Card",
    desc: "Head over to the Admin Block (office counter 3). Make sure you have your admission receipt. Pro tip: Don't mess up your photo, you'll carry this card for 4 years!"
  },
  {
    id: "wifi-pass",
    category: "Day 1 Essentials",
    title: "Apply for Campus Wi-Fi",
    desc: "Get the Wi-Fi application form from the CSG (Computer Support Group) Lab. Fill it out and submit it to get your login ID & password. This gives you high-speed internet across campus blocks."
  },
  {
    id: "lib-card",
    category: "Day 1 Essentials",
    title: "Library Barcode Activation",
    desc: "Visit the Central Library with your ID card. Register your barcode so you can issue books. The library has excellent study zones and past question papers!"
  },
  {
    id: "mess-card",
    category: "Hostel life",
    title: "Hostel Warden Registration & Room Key",
    desc: "For hostellers: Meet your warden, submit your local guardian details, and grab your room key. Verify all fittings (lights, fans, cupboards) are working before signing in."
  },
  {
    id: "canteen-acct",
    category: "Daily Life",
    title: "Set up Canteen Token System",
    desc: "Head to the canteen counter and ask for the tokens. Cash is accepted, but getting canteen cards or GPay ready makes the lunch rush 5x faster."
  }
];

export const survivalRules = [
  {
    title: "CSG Lab Survival Hack",
    desc: "The CSG (Computer Support Group) labs have powerful air-conditioning. It feels like Antarctica! Always carry a hoodie or jacket when you have CSG lab classes, even in peak summer."
  },
  {
    title: "The Golden Lunch Rule",
    desc: "The Canteen's hot Podi Dosa and Parotta are legendary, but they sell out fast. If you want a good hot lunch, try to get there by 12:40 PM. By 1:10 PM, the lines are massive and options are limited."
  },
  {
    title: "Bus Terminal Connection",
    desc: "The campus is directly opposite the new Trichy Integrated Bus Terminal (IBT) in Panjappur. This means traveling home on weekends is super convenient. Just walk across or grab a quick share-auto."
  },
  {
    title: "Internal Exams & Attendance",
    desc: "Don't ignore the monthly internal exams. Scoring well in internals makes your final internal assessment marks solid (which helps keep your GPA high with less pressure in finals!). Also, maintain that 75%+ attendance."
  }
];

export function renderChecklist(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const savedProgress = JSON.parse(localStorage.getItem('sce_checklist_progress') || '{}');

  // Group by category
  const categories = {};
  onboardingChecklist.forEach(item => {
    if (!categories[item.category]) {
      categories[item.category] = [];
    }
    categories[item.category].push(item);
  });

  let html = `<div class="checklist-container">`;

  for (const catName in categories) {
    html += `
      <div class="checklist-group">
        <h4 class="group-title">${catName}</h4>
    `;

    categories[catName].forEach(item => {
      const isCompleted = !!savedProgress[item.id];
      html += `
        <div class="check-item ${isCompleted ? 'completed' : ''}" data-id="${item.id}">
          <div class="check-checkbox">
            ${isCompleted ? '✓' : ''}
          </div>
          <div class="check-text-wrapper">
            <div class="check-title">${item.title}</div>
            <div class="check-desc">${item.desc}</div>
          </div>
        </div>
      `;
    });

    html += `</div>`; // end group
  }

  // Add survival guides section
  html += `
    <div class="checklist-group" style="margin-top: 20px;">
      <h4 class="group-title">Senior Survival Hacks 💡</h4>
      <div style="display: flex; flex-direction: column; gap: 14px;">
  `;

  survivalRules.forEach(rule => {
    html += `
      <div class="tip-block" style="border-left: 3px solid var(--neon-pink);">
        <div class="tip-block-title">${rule.title}</div>
        <div class="tip-block-text">${rule.desc}</div>
      </div>
    `;
  });

  html += `
      </div>
    </div>
  </div>`;

  container.innerHTML = html;

  // Add click listeners to items
  container.querySelectorAll('.check-item').forEach(elem => {
    elem.addEventListener('click', () => {
      const itemId = elem.getAttribute('data-id');
      savedProgress[itemId] = !savedProgress[itemId];
      localStorage.setItem('sce_checklist_progress', JSON.stringify(savedProgress));

      // Toggle DOM state
      elem.classList.toggle('completed');
      const box = elem.querySelector('.check-checkbox');
      box.innerHTML = savedProgress[itemId] ? '✓' : '';
    });
  });
}
