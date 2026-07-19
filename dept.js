// Department Tips and Student-POV Guides

export const departmentData = {
  cse: {
    name: "CS / IT / AI-DS",
    subtitle: "Computer Science, Information Technology, AI & ML, CSBS",
    tips: [
      {
        title: "Coding Culture & CSG",
        text: "The Computer Support Group (CSG) lab is where you will spend most of your practical sessions. It has excellent infrastructure. Get comfortable with Linux and git early on; they will save you tons of time in your third-year projects."
      },
      {
        title: "The CSG Chill Zone",
        text: "CSG Lab is fully air-conditioned, making it a hot spot (or cold spot!) to relax after a long theory lecture. Just make sure you are doing something coding-related or studying so you don't get kicked out!"
      },
      {
        title: "Survival Advice",
        text: "Data Structures & Algorithms (DSA) and Database Management Systems (DBMS) are the most crucial courses for placements. Pay close attention to lab sessions. Start solving easy problems on LeetCode/GeeksforGeeks in your second year!"
      }
    ]
  },
  ece: {
    name: "ECE & EEE",
    subtitle: "Electronics & Communication, Electrical & Electronics",
    tips: [
      {
        title: "The Lab Experience",
        text: "ECE and EEE labs require high precision. Be very careful with the components (oscilloscopes, IC chips, breadboards) and always verify your circuit connection with a lab assistant before switching on the power supply to avoid blowing up IC chips!"
      },
      {
        title: "Math & Signal Processing",
        text: "Engineering Mathematics (M2, M3) and Signals & Systems are notorious for backlogs. Keep up with your daily notes, practice problems weekly, and don't hesitate to ask your seniors for their exam prep notes."
      },
      {
        title: "Key Placement Insight",
        text: "You can sit for both core hardware companies (like Qualcomm, Intel) and software companies. Keeping a decent CGPA (>8.0) is highly recommended for core electronics shortlist criteria."
      }
    ]
  },
  ice: {
    name: "ICE",
    subtitle: "Instrumentation & Control Engineering",
    tips: [
      {
        title: "What is ICE?",
        text: "Often mistaken for EEE, ICE is all about automation, sensors, and control systems. It's a highly practical branch with massive applications in oil & gas, manufacturing, and automation industries."
      },
      {
        title: "Lab Secrets",
        text: "The Process Control and Transducer Labs are fascinating. Spend time understanding PLC programming and SCADA systems; these are highly sought-after industry skills."
      },
      {
        title: "Survival Tip",
        text: "Core automation jobs require strong command over sensor mechanics and digital logic. Try to do an internship in a manufacturing or refinery plant during your third-year holidays."
      }
    ]
  },
  mech: {
    name: "Mech & Civil",
    subtitle: "Mechanical and Civil Engineering",
    tips: [
      {
        title: "Workshop Survival",
        text: "The mechanical workshop in the first year can be physically tiring (fitting, carpentry, welding). Always wear leather shoes and keep your hair tied if long. Drink plenty of water since Trichy summers are hot!"
      },
      {
        title: "CAD/CAM and Design Software",
        text: "Learn SolidWorks, AutoCAD, or CATIA as early as possible. Theoretical mechanics is good, but your resume will stand out 10x more if you have solid hands-on CAD design projects."
      },
      {
        title: "The Mech Courtyard",
        text: "The open corridors near the Mechanical block get a great breeze in the evenings. It's the perfect spot to discuss projects or wind down after a long workshop session."
      }
    ]
  },
  mba: {
    name: "MBA",
    subtitle: "Management Studies",
    tips: [
      {
        title: "Interactive Learning",
        text: "MBA at Saranathan is filled with case studies, group discussions, and presentations. Work on your public speaking and presentation design skills from day one."
      },
      {
        title: "Silver Jubilee Events",
        text: "Management students are often the key organizers for major college functions and guest lecture series. Use these opportunities to network with industry experts visiting the Silver Jubilee Auditorium."
      },
      {
        title: "Placement Tips",
        text: "Focus heavily on corporate communications, Excel modeling, and marketing/finance analytical tools. Doing live projects with Trichy-based businesses is a huge plus."
      }
    ]
  }
};

export function renderDepartmentTips(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Create Tabs
  let navbarHtml = `<div class="tab-navbar">`;
  let activeSet = false;
  
  for (const key in departmentData) {
    const dept = departmentData[key];
    const activeClass = !activeSet ? 'active' : '';
    activeSet = true;
    navbarHtml += `<button class="tab-btn ${activeClass}" data-target="${key}">${dept.name}</button>`;
  }
  navbarHtml += `</div>`;

  // Create Content Container
  let contentHtml = `<div id="dept-tips-content"></div>`;

  container.innerHTML = navbarHtml + contentHtml;

  // Render first department content initially
  const firstKey = Object.keys(departmentData)[0];
  showDeptTips(firstKey);

  // Tab click listeners
  container.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-target');
      showDeptTips(target);
    });
  });
}

function showDeptTips(key) {
  const displayContainer = document.getElementById('dept-tips-content');
  if (!displayContainer) return;

  const data = departmentData[key];
  
  let html = `
    <div class="tips-content show">
      <div style="margin-bottom: 8px;">
        <h3 style="color: var(--neon-cyan); font-size: 18px; font-weight: 700; margin-bottom: 4px;">${data.name}</h3>
        <p style="color: var(--text-muted); font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">${data.subtitle}</p>
      </div>
  `;

  data.tips.forEach(tip => {
    html += `
      <div class="tip-block">
        <div class="tip-block-title">${tip.title}</div>
        <div class="tip-block-text">${tip.text}</div>
      </div>
    `;
  });

  html += `</div>`;
  
  // Apply fade-in animation
  displayContainer.innerHTML = html;
}
