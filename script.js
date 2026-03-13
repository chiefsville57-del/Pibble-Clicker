const state = {
  treats: 0,
  totalClicks: 0,
  treatsPerClick: 1,
  passivePerSecond: 0,
  rescues: 0,
  frenzy: 0,
  frenzyActiveUntil: 0,
  rainCooldownUntil: 0,
  upgrades: {},
  achievements: new Set(),
};

const upgrades = [
  { id: "squeaky", name: "Squeaky Toy", desc: "+1 treats/click", base: 25, type: "click", gain: 1 },
  { id: "snack", name: "Snack Stash", desc: "+3 treats/second", base: 80, type: "passive", gain: 3 },
  { id: "meme", name: "Viral Meme Clip", desc: "x1.2 all click treats", base: 220, type: "mult", gain: 1.2 },
  { id: "walker", name: "Neighborhood Walkers", desc: "+10 treats/second", base: 550, type: "passive", gain: 10 },
  { id: "sanctuary", name: "Pibble Sanctuary", desc: "+1 rescued pibble every rescue run", base: 1200, type: "rescue", gain: 1 },
];

const achievements = [
  { id: "first-boop", text: "First boop!", check: () => state.totalClicks >= 1 },
  { id: "10k", text: "10,000 treats hoarded.", check: () => state.treats >= 10_000 },
  { id: "frenzy", text: "Zoomies activated!", check: () => Date.now() < state.frenzyActiveUntil },
  { id: "rescuer", text: "Rescued 5 pibbles.", check: () => state.rescues >= 5 },
];

const el = {
  treatCount: document.getElementById("treatCount"),
  perClick: document.getElementById("perClick"),
  perSecond: document.getElementById("perSecond"),
  rescues: document.getElementById("rescues"),
  pibbleButton: document.getElementById("pibbleButton"),
  frenzyMeter: document.getElementById("frenzyMeter"),
  frenzyBtn: document.getElementById("frenzyBtn"),
  rainBtn: document.getElementById("rainBtn"),
  rescueBtn: document.getElementById("rescueBtn"),
  specialInfo: document.getElementById("specialInfo"),
  upgradeList: document.getElementById("upgradeList"),
  achievementList: document.getElementById("achievementList"),
  log: document.getElementById("log"),
  upgradeTemplate: document.getElementById("upgradeTemplate"),
};

function fmt(value) {
  return Math.floor(value).toLocaleString();
}

function upgradeLevel(id) {
  return state.upgrades[id] ?? 0;
}

function upgradeCost(upgrade) {
  return Math.floor(upgrade.base * Math.pow(1.55, upgradeLevel(upgrade.id)));
}

function logEvent(message) {
  const li = document.createElement("li");
  li.textContent = `${new Date().toLocaleTimeString()} — ${message}`;
  el.log.prepend(li);
  while (el.log.children.length > 8) el.log.removeChild(el.log.lastChild);
}

function recalcStats() {
  let click = 1;
  let passive = 0;
  let clickMult = 1;

  for (const upgrade of upgrades) {
    const level = upgradeLevel(upgrade.id);
    if (!level) continue;
    if (upgrade.type === "click") click += upgrade.gain * level;
    if (upgrade.type === "passive") passive += upgrade.gain * level;
    if (upgrade.type === "mult") clickMult *= Math.pow(upgrade.gain, level);
  }

  state.treatsPerClick = click * clickMult;
  state.passivePerSecond = passive;
}

function spend(cost) {
  if (state.treats < cost) return false;
  state.treats -= cost;
  return true;
}

function buyUpgrade(upgrade) {
  const cost = upgradeCost(upgrade);
  if (!spend(cost)) return;
  state.upgrades[upgrade.id] = upgradeLevel(upgrade.id) + 1;
  recalcStats();
  logEvent(`Bought ${upgrade.name} (Lv ${upgradeLevel(upgrade.id)}).`);
  render();
}

function gainTreats(amount, source = "boop") {
  const crit = Math.random() < 0.07 ? 2 : 1;
  const frenzyMult = Date.now() < state.frenzyActiveUntil ? 3 : 1;
  const earned = amount * crit * frenzyMult;
  state.treats += earned;
  if (source === "boop") state.frenzy = Math.min(100, state.frenzy + 2);

  if (crit > 1) logEvent("Critical boop! Double treats.");
}

function checkAchievements() {
  achievements.forEach((achievement) => {
    if (state.achievements.has(achievement.id)) return;
    if (achievement.check()) {
      state.achievements.add(achievement.id);
      const li = document.createElement("li");
      li.textContent = `🏆 ${achievement.text}`;
      el.achievementList.appendChild(li);
      logEvent(`Achievement unlocked: ${achievement.text}`);
    }
  });
}

function renderUpgrades() {
  el.upgradeList.innerHTML = "";
  upgrades.forEach((upgrade) => {
    const clone = el.upgradeTemplate.content.cloneNode(true);
    const button = clone.querySelector(".upgrade-btn");
    const cost = upgradeCost(upgrade);
    button.querySelector(".name").textContent = `${upgrade.name} (Lv ${upgradeLevel(upgrade.id)})`;
    button.querySelector(".desc").textContent = upgrade.desc;
    button.querySelector(".cost").textContent = `Cost: ${fmt(cost)} treats`;
    button.disabled = state.treats < cost;
    button.addEventListener("click", () => buyUpgrade(upgrade));
    el.upgradeList.appendChild(clone);
  });
}

function updateSpecialButtons() {
  el.frenzyBtn.disabled = state.frenzy < 100 || Date.now() < state.frenzyActiveUntil;
  const rainLeft = Math.max(0, Math.ceil((state.rainCooldownUntil - Date.now()) / 1000));
  el.rainBtn.disabled = rainLeft > 0;
  el.rainBtn.textContent = rainLeft ? `Treat Rain (${rainLeft}s)` : "Treat Rain";
  el.rescueBtn.disabled = state.treats < 10_000;
}

function render() {
  el.treatCount.textContent = fmt(state.treats);
  el.perClick.textContent = state.treatsPerClick.toFixed(1);
  el.perSecond.textContent = state.passivePerSecond.toFixed(1);
  el.rescues.textContent = String(state.rescues);
  el.frenzyMeter.value = state.frenzy;
  renderUpgrades();
  updateSpecialButtons();
  checkAchievements();
}

el.pibbleButton.addEventListener("click", () => {
  state.totalClicks += 1;
  gainTreats(state.treatsPerClick);
  el.pibbleButton.classList.add("pop");
  setTimeout(() => el.pibbleButton.classList.remove("pop"), 80);
  render();
});

el.frenzyBtn.addEventListener("click", () => {
  if (state.frenzy < 100 || Date.now() < state.frenzyActiveUntil) return;
  state.frenzy = 0;
  state.frenzyActiveUntil = Date.now() + 10000;
  el.specialInfo.textContent = "ZOOMIES! 3x treats for 10 seconds.";
  logEvent("Zoomies activated.");
  render();
});

el.rainBtn.addEventListener("click", () => {
  if (Date.now() < state.rainCooldownUntil) return;
  state.rainCooldownUntil = Date.now() + 25000;
  const burst = 150 + Math.random() * 250;
  gainTreats(burst, "rain");
  el.specialInfo.textContent = `Treat rain dropped ${fmt(burst)} treats!`;
  logEvent("Treat rain event collected.");
  render();
});

el.rescueBtn.addEventListener("click", () => {
  if (!spend(10_000)) return;
  const bonus = 1 + upgradeLevel("sanctuary");
  state.rescues += bonus;
  state.treatsPerClick *= 1.1;
  state.passivePerSecond *= 1.1;
  el.specialInfo.textContent = `Rescue run success! +${bonus} rescued pibbles and 10% global boost.`;
  logEvent(`Rescue run complete. +${bonus} rescued pibbles.`);
  render();
});

setInterval(() => {
  if (Date.now() < state.frenzyActiveUntil) {
    el.specialInfo.textContent = `Zoomies active: ${Math.ceil((state.frenzyActiveUntil - Date.now()) / 1000)}s`;
  } else if (!el.specialInfo.textContent.includes("Treat rain")) {
    el.specialInfo.textContent = "Build combos: crits + zoomies + rescue boosts.";
  }

  gainTreats(state.passivePerSecond / 5, "passive");
  render();
}, 200);

recalcStats();
logEvent("Welcome to Pibble Clicker.");
render();
