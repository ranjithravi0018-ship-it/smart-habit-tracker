let currentUser = localStorage.getItem("user");
let habits = [], points = 0, moods = [];
let currentChart = null;
let reminderIntervals = [];

// ===== HELPER FUNCTIONS =====
function showError(msg) {
  const errorDiv = document.getElementById("authError");
  errorDiv.innerText = msg;
  errorDiv.style.display = "block";
  setTimeout(() => errorDiv.style.display = "none", 3000);
}

function toggleForm() {
  document.getElementById("loginForm").style.display = 
    document.getElementById("loginForm").style.display === "none" ? "block" : "none";
  document.getElementById("registerForm").style.display = 
    document.getElementById("registerForm").style.display === "none" ? "block" : "none";
}

// ===== AUTH =====
function register(){
  const username = document.getElementById("regUsername").value.trim();
  const pin = document.getElementById("regPin").value.trim();
  const sec = document.getElementById("regSec").value.trim();

  if(!username || !pin || !sec) {
    showError("All fields are required!");
    return;
  }
  if(pin.length < 4) {
    showError("PIN must be at least 4 digits!");
    return;
  }

  let users = JSON.parse(localStorage.getItem("users")) || {};
  
  if(users[username]) {
    showError("Username already exists!");
    return;
  }

  users[username] = {
    pin: pin,
    sec: sec,
    habits: [],
    points: 0,
    moods: [],
    avatar: null,
    theme: "#f8f9fa",
    memberSince: new Date().toDateString()
  };
  
  localStorage.setItem("users", JSON.stringify(users));
  alert("✅ Registered successfully!");
  toggleForm();
  document.getElementById("regUsername").value = "";
  document.getElementById("regPin").value = "";
  document.getElementById("regSec").value = "";
}

function login(){
  const username = document.getElementById("username").value.trim();
  const pin = document.getElementById("pin").value.trim();

  if(!username || !pin) {
    showError("Username and PIN required!");
    return;
  }

  let users = JSON.parse(localStorage.getItem("users"));
  
  if(!users || !users[username]) {
    showError("User not found!");
    return;
  }

  if(users[username].pin !== pin) {
    showError("Invalid PIN!");
    return;
  }

  localStorage.setItem("user", username);
  init();
}

function logout(){
  if(confirm("Are you sure you want to logout?")) {
    clearReminders();
    localStorage.removeItem("user");
    location.reload();
  }
}

// ===== INIT =====
function init(){
  document.getElementById("authPage").style.display = "none";
  document.getElementById("app").style.display = "block";
  
  currentUser = localStorage.getItem("user");
  let users = JSON.parse(localStorage.getItem("users"));
  let u = users[currentUser];

  document.getElementById("user").innerText = currentUser;
  
  habits = u.habits || [];
  points = u.points || 0;
  moods = u.moods || [];

  // Load saved avatar and theme
  if(u.avatar) document.getElementById("avatar").src = u.avatar;
  if(u.theme) {
    document.body.style.backgroundColor = u.theme;
  }

  // Load profile info
  loadProfileInfo();
  loadMoodHistory();
  render();
  show("home");
  
  // Request notification permission
  if("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

function loadProfileInfo(){
  const users = JSON.parse(localStorage.getItem("users"));
  const u = users[currentUser];
  
  // Profile header
  document.getElementById("profileUsername").innerText = currentUser;
  const memberDate = u.memberSince || new Date().toDateString();
  document.getElementById("profileStats").innerText = `Member since ${memberDate}`;
  
  // Account info
  document.getElementById("accUsername").innerText = currentUser;
  document.getElementById("accMemberDate").innerText = u.memberSince || new Date().toDateString();
  
  // Statistics
  document.getElementById("statHabits").innerText = habits.length;
  document.getElementById("statPoints").innerText = points;
  document.getElementById("statMoods").innerText = moods.length;
}

// ===== SAVE =====
function save(){
  let users = JSON.parse(localStorage.getItem("users"));
  users[currentUser].habits = habits;
  users[currentUser].points = points;
  users[currentUser].moods = moods;
  localStorage.setItem("users", JSON.stringify(users));
}

// ===== HABITS =====
function addHabit(){
  const habitName = document.getElementById("habitName").value.trim();
  const cat = document.getElementById("cat").value;

  if(!habitName) {
    alert("Please enter a habit name!");
    return;
  }

  habits.push({
    name: habitName,
    category: cat,
    streak: 0,
    history: [],
    createdDate: new Date().toDateString()
  });

  save();
  document.getElementById("habitName").value = "";
  render();
}

function check(i){
  let today = new Date().toDateString();
  
  if(habits[i].history.includes(today)) {
    alert("Already marked as done today!");
    return;
  }

  habits[i].history.push(today);
  habits[i].streak++;
  points += 10;

  playSound();
  notify(habits[i].name);
  save();
  render();
  loadProfileInfo();
}

function del(i){
  if(confirm("Delete this habit?")) {
    habits.splice(i, 1);
    save();
    render();
  }
}

function render(){
  const habitList = document.getElementById("habitList");
  habitList.innerHTML = "";

  if(habits.length === 0) {
    habitList.innerHTML = '<div class="col-12"><div class="alert alert-info"><i class="bi bi-info-circle"></i> No habits yet. Create one to get started!</div></div>';
    pointsEl();
    updateQuickStats();
    return;
  }

  habits.forEach((h, i) => {
    const categoryIcons = {
      "Health": "🏥",
      "Study": "📚",
      "Fitness": "💪",
      "Work": "💼",
      "Personal": "🎯"
    };
    
    const icon = categoryIcons[h.category] || "📌";
    const today = new Date().toDateString();
    const isDone = h.history.includes(today);

    habitList.innerHTML += `
      <div class="col-md-6 col-lg-4 mb-3">
        <div class="card p-3 h-100 ${isDone ? 'border-success border-3' : ''}" style="${isDone ? 'background-color: #f0f8f4;' : ''}">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <div>
              <h6 class="mb-1">${icon} ${h.name}</h6>
              <small class="text-muted">${h.category}</small>
            </div>
            <span class="badge bg-warning text-dark">🔥 ${h.streak}</span>
          </div>
          <div class="my-2">
            <div class="progress mb-2" style="height: 20px;">
              <div class="progress-bar" role="progressbar" style="width: ${(h.history.length % 30) * 3.33}%">
                <small>${h.history.length} days</small>
              </div>
            </div>
            <small class="text-muted">Created: ${h.createdDate}</small>
          </div>
          <div class="mt-3">
            <button class="btn btn-sm ${isDone ? 'btn-success' : 'btn-outline-success'} w-100 mb-2" 
              onclick="check(${i})" ${isDone ? 'disabled' : ''}>${isDone ? '✅ Done Today' : '📋 Mark Done'}</button>
            <button class="btn btn-sm btn-outline-danger w-100" onclick="del(${i})"><i class="bi bi-trash"></i> Delete</button>
          </div>
        </div>
      </div>
    `;
  });

  pointsEl();
  updateChart();
  updateQuickStats();
  updateHabitStats();
  loadProfileInfo();
}

// ===== QUICK STATS =====
function updateQuickStats(){
  let totalHabits = habits.length;
  let bestStreak = 0;
  
  habits.forEach(h => {
    if(h.streak > bestStreak) bestStreak = h.streak;
  });
  
  document.getElementById("quickHabits").innerText = totalHabits;
  document.getElementById("quickStreak").innerText = bestStreak;
}

// ===== HABIT STATS =====
function updateHabitStats(){
  const statsDiv = document.getElementById("habitStats");
  
  if(habits.length === 0) {
    statsDiv.innerHTML = '<p class="text-muted">No habits to analyze yet.</p>';
    return;
  }
  
  let html = '<table class="table table-sm"><thead><tr><th>Habit</th><th>Days Done</th><th>Streak</th><th>Success %</th></tr></thead><tbody>';
  
  habits.forEach(h => {
    const daysSinceCreated = Math.floor((new Date() - new Date(h.createdDate)) / (1000 * 60 * 60 * 24)) + 1;
    const successRate = Math.round((h.history.length / daysSinceCreated) * 100);
    
    html += `<tr>
      <td><strong>${h.name}</strong></td>
      <td>${h.history.length}</td>
      <td>🔥 ${h.streak}</td>
      <td><span class="badge ${successRate >= 70 ? 'bg-success' : successRate >= 50 ? 'bg-warning' : 'bg-danger'}">${successRate}%</span></td>
    </tr>`;
  });
  
  html += '</tbody></table>';
  statsDiv.innerHTML = html;
}

// ===== CHART =====
function updateChart(){
  if(habits.length === 0) {
    if(currentChart) currentChart.destroy();
    const chartEl = document.getElementById("chart");
    if(chartEl) chartEl.style.display = "none";
    return;
  }
  
  const chartEl = document.getElementById("chart");
  if(chartEl) chartEl.style.display = "block";
  
  if(currentChart) currentChart.destroy();

  currentChart = new Chart(document.getElementById("chart"), {
    type: 'line',
    data: {
      labels: habits.map(h => h.name),
      datasets: [{
        label: 'Days Completed',
        data: habits.map(h => h.history.length),
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: 'rgba(75, 192, 192, 1)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true }
      },
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
}

// ===== ANALYTICS UPDATES =====
function updateAnalytics(){
  // Total completed
  let totalCompleted = 0;
  let bestStreak = 0;
  
  habits.forEach(h => {
    totalCompleted += h.history.length;
    if(h.streak > bestStreak) bestStreak = h.streak;
  });
  
  document.getElementById("totalCompleted").innerText = totalCompleted;
  document.getElementById("bestStreak").innerText = bestStreak;
  updateHabitStats();
}

// ===== REWARDS UPDATES =====
function updateRewards(){
  // Update progress bar
  const level = Math.floor(points / 50) + 1;
  const pointsInLevel = points % 50;
  const progressPercent = (pointsInLevel / 50) * 100;
  
  document.getElementById("progressBar").style.width = progressPercent + "%";
  document.getElementById("progressText").innerText = Math.round(progressPercent) + "%";
  document.getElementById("progressLevel").innerText = `Level ${level}: ${pointsInLevel}/50 points`;
  
  // Update achievements
  updateAchievements();
}

// ===== ACHIEVEMENTS =====
function updateAchievements(){
  const achievementsDiv = document.getElementById("achievements");
  achievementsDiv.innerHTML = "";
  
  const achievements = [
    { name: "First Step", icon: "👣", condition: habits.length >= 1, desc: "Create first habit" },
    { name: "Point Collector", icon: "💰", condition: points >= 50, desc: "Earn 50 points" },
    { name: "Week Warrior", icon: "📅", condition: habits.some(h => h.streak >= 7), desc: "7-day streak" },
    { name: "Champion", icon: "🏆", condition: points >= 100, desc: "Earn 100 points" },
    { name: "Unstoppable", icon: "⚡", condition: habits.some(h => h.streak >= 30), desc: "30-day streak" },
    { name: "Master", icon: "👑", condition: points >= 200, desc: "Earn 200 points" }
  ];
  
  achievements.forEach(ach => {
    const earned = ach.condition;
    achievementsDiv.innerHTML += `
      <div class="col-md-4 mb-3">
        <div class="card p-3 text-center ${earned ? '' : 'opacity-50'}" style="${earned ? 'background: linear-gradient(135deg, #ffd89b 0%, #19547b 100%);' : 'background: #f0f0f0;'}">
          <h3>${ach.icon}</h3>
          <h6>${ach.name}</h6>
          <small>${earned ? '✅ Unlocked' : '🔒 Locked'}</small>
          <div class="mt-2"><small>${ach.desc}</small></div>
        </div>
      </div>
    `;
  });
}

// ===== REWARDS =====
function pointsEl(){
  document.getElementById("pointsDisplay").innerText = points;
  updateRewards();
}

// ===== MOOD =====
function setMood(emoji, label){
  const entry = {
    date: new Date().toDateString(),
    time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
    emoji: emoji,
    label: label
  };
  
  moods.push(entry);
  save();
  loadMoodHistory();
  loadProfileInfo();
  alert(`Mood recorded: ${emoji}`);
}

function loadMoodHistory(){
  const moodHistory = document.getElementById("moodHistory");
  moodHistory.innerHTML = "";
  
  if(moods.length === 0) {
    moodHistory.innerHTML = '<p class="text-muted">No mood entries yet.</p>';
    return;
  }

  moods.slice().reverse().forEach(m => {
    moodHistory.innerHTML += `
      <div class="mood-entry">
        <strong>${m.emoji} ${m.label}</strong>
        <br><small>${m.date} at ${m.time}</small>
      </div>
    `;
  });
}

// ===== REMINDER =====
function clearReminders(){
  reminderIntervals.forEach(id => clearInterval(id));
  reminderIntervals = [];
}

function setReminder(){
  const timeInput = document.getElementById("time").value;
  
  if(!timeInput) {
    alert("Please select a time!");
    return;
  }

  const status = document.getElementById("reminderStatus");
  status.innerText = `✅ Reminder set for ${timeInput}`;
  status.style.display = "block";

  // Check every minute
  const intervalId = setInterval(() => {
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5);
    
    if(currentTime === timeInput) {
      notify("Time to complete your habits! 🎯");
      if("Notification" in window && Notification.permission === "granted") {
        new Notification("Habit Reminder", {
          body: "Time to complete your habits!",
          icon: "🎯"
        });
      }
    }
  }, 60000);

  reminderIntervals.push(intervalId);
  document.getElementById("time").value = "";
}

// ===== PROFILE =====
function uploadAvatar(e){
  const file = e.target.files[0];
  if(!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    document.getElementById("avatar").src = event.target.result;
    let users = JSON.parse(localStorage.getItem("users"));
    users[currentUser].avatar = event.target.result;
    localStorage.setItem("users", JSON.stringify(users));
    alert("✅ Avatar updated!");
  };
  reader.readAsDataURL(file);
}

function removeAvatar(){
  if(confirm("Remove your avatar?")) {
    document.getElementById("avatar").src = "";
    let users = JSON.parse(localStorage.getItem("users"));
    users[currentUser].avatar = null;
    localStorage.setItem("users", JSON.stringify(users));
    alert("✅ Avatar removed!");
  }
}

function theme(c){
  document.body.style.backgroundColor = c;
  let users = JSON.parse(localStorage.getItem("users"));
  users[currentUser].theme = c;
  localStorage.setItem("users", JSON.stringify(users));
}

function setTheme(c){
  document.getElementById("themeColor").value = c;
  theme(c);
}

function showChangePIN(){
  document.getElementById("changePINForm").style.display = "block";
}

function hidePINForm(){
  document.getElementById("changePINForm").style.display = "none";
  document.getElementById("oldPin").value = "";
  document.getElementById("newPin").value = "";
  document.getElementById("confirmPin").value = "";
}

function changePIN(){
  const oldPin = document.getElementById("oldPin").value.trim();
  const newPin = document.getElementById("newPin").value.trim();
  const confirmPin = document.getElementById("confirmPin").value.trim();
  
  let users = JSON.parse(localStorage.getItem("users"));
  
  if(users[currentUser].pin !== oldPin) {
    alert("❌ Current PIN is incorrect!");
    return;
  }
  
  if(!newPin || newPin.length < 4) {
    alert("❌ New PIN must be at least 4 digits!");
    return;
  }
  
  if(newPin !== confirmPin) {
    alert("❌ PIN confirmation doesn't match!");
    return;
  }
  
  users[currentUser].pin = newPin;
  localStorage.setItem("users", JSON.stringify(users));
  alert("✅ PIN updated successfully!");
  hidePINForm();
}

function clearData(){
  if(confirm("⚠️ Are you sure? This will delete ALL your data (habits, points, moods). This cannot be undone!")) {
    if(confirm("⚠️ FINAL WARNING: Delete all data?")) {
      let users = JSON.parse(localStorage.getItem("users"));
      users[currentUser] = {
        pin: users[currentUser].pin,
        sec: users[currentUser].sec,
        habits: [],
        points: 0,
        moods: [],
        avatar: null,
        theme: "#f8f9fa",
        memberSince: users[currentUser].memberSince
      };
      localStorage.setItem("users", JSON.stringify(users));
      
      habits = [];
      points = 0;
      moods = [];
      
      loadProfileInfo();
      loadMoodHistory();
      render();
      
      alert("✅ All data cleared!");
    }
  }
}

// ===== SOUND =====
function playSound(){
  try {
    const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj==");
    audio.play().catch(e => console.log("Sound play failed:", e));
  } catch(e) {
    console.log("Error playing sound");
  }
}

// ===== NOTIFY =====
function notify(name){
  if("Notification" in window) {
    if(Notification.permission === "granted") {
      new Notification("Habit Complete ✅", {
        body: `Great job completing: ${name}!`,
        icon: "✅"
      });
    }
  }
}

// ===== NAV =====
function show(page){
  const pages = ["home", "analytics", "rewards", "mood", "reminder", "profile"];
  pages.forEach(p => {
    const el = document.getElementById(p);
    if(el) el.style.display = "none";
  });
  
  const pageEl = document.getElementById(page);
  if(pageEl) pageEl.style.display = "block";
  
  // Update page-specific content
  if(page === "profile") {
    loadProfileInfo();
  } else if(page === "analytics") {
    updateChart();
    updateAnalytics();
  } else if(page === "rewards") {
    updateRewards();
  }
}

// ===== AUTO LOGIN =====
if(currentUser) {
  const users = JSON.parse(localStorage.getItem("users"));
  if(users && users[currentUser]) {
    init();
  } else {
    localStorage.removeItem("user");
    location.reload();
  }
}