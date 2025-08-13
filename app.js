
/* SynapseLink: client-side MVP with local persistence and heuristic matching */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  challenges: [],
  contributors: 0,
  matches: 0,
};

const STORAGE_KEY = "synapselink:v1";

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function load() {
  const s = localStorage.getItem(STORAGE_KEY);
  if (s) Object.assign(state, JSON.parse(s));
}

function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
function today() { return new Date().toISOString().slice(0,10); }

// Simple rate limit (basic spam guard)
let lastSubmit = 0;
function canSubmit() {
  const now = Date.now();
  return now - lastSubmit > 5000; // 5 seconds
}

const seedDirectory = [
  { skill: "Water Systems Engineer", tags: ["Health","Infrastructure","Climate"], regions: ["global"] },
  { skill: "NGO Coordinator", tags: ["Crisis Response","Health","Education"], regions: ["global"] },
  { skill: "Logistics Specialist", tags: ["Infrastructure","Crisis Response"], regions: ["global"] },
  { skill: "Educator", tags: ["Education"], regions: ["global"] },
  { skill: "Supply Chain Manager", tags: ["Infrastructure","Health"], regions: ["global"] },
];

function heuristicMatch(challenge) {
  // Score directory entries by category overlap and presence of location
  const matches = seedDirectory
    .map((entry) => ({ 
      entry, 
      score: (entry.tags.includes(challenge.category) ? 2 : 0) + (challenge.location ? 1 : 0) 
    }))
    .filter(x => x.score > 0)
    .sort((a,b) => b.score - a.score)
    .slice(0,3)
    .map((x, i) => ({ 
      id: uid(),
      expert: `${["Dr.","Ms.","Mr.","Mx."][i%4]} Candidate (${x.entry.skill})`, 
      proposal: proposalFor(challenge, x.entry.skill),
      createdAt: new Date().toISOString() 
    }));
  state.matches += matches.length;
  return matches;
}

function proposalFor(ch, skill) {
  const base = [
    "Organize a local taskforce and define 3 immediate actions within 48 hours.",
    "Prototype a low-cost solution using locally available materials, then iterate weekly.",
    "Map stakeholders and create an outreach plan to unlock resources quickly.",
    "Collect baseline metrics and set measurable goals to verify impact."
  ];
  if (skill.includes("Water")) return "Deploy solar-powered purification and rainwater harvesting, with maintenance by trained local stewards.";
  if (skill.includes("Logistics")) return "Repurpose idle regional inventory and coordinate last-mile delivery with community groups.";
  if (skill.includes("NGO")) return "Mobilize volunteers, secure micro-grants, and negotiate in-kind donations from suppliers.";
  return base[Math.floor(Math.random()*base.length)];
}

function renderKPIs() {
  $("#kpiChallenges").textContent = state.challenges.length;
  $("#kpiContributors").textContent = Math.max(state.contributors, 5 + state.challenges.length);
  $("#kpiMatches").textContent = state.matches;
}

function renderList(items = state.challenges) {
  const list = $("#challengeList");
  list.innerHTML = items.map(ch => `
    <article class="card-item" data-id="${ch.id}">
      <div class="row between"><div class="title">${escapeHtml(ch.title)}</div><span class="badge">${ch.category}</span></div>
      <div class="small">Location: ${escapeHtml(ch.location || "—")} • Needed by: ${ch.deadline || "—"}</div>
      <p>${escapeHtml(ch.description).slice(0,220)}${ch.description.length>220?"…":""}</p>
      <details>
        <summary>AI Suggestions</summary>
        <ul>
          ${ch.matches.map(m => `<li><strong>${m.expert}</strong>: ${escapeHtml(m.proposal)}</li>`).join("")}
        </ul>
      </details>
      <div class="row">
        <button class="btn" onclick="shareChallenge('https://your-domain.com', '${ch.id}')">Share</button>
        <button class="btn" onclick="deleteChallenge('${ch.id}')">Delete</button>
      </div>
    </article>
  `).join("");
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
}

function searchChallenges(q) {
  q = q.trim().toLowerCase();
  if (!q) return renderList();
  const res = state.challenges.filter(ch => 
    ch.title.toLowerCase().includes(q) ||
    ch.description.toLowerCase().includes(q) ||
    ch.category.toLowerCase().includes(q) ||
    (ch.location||'').toLowerCase().includes(q));
  renderList(res);
}

function shareChallenge(base, id) {
  const url = `${base}/#challenge=${encodeURIComponent(id)}`;
  navigator.clipboard.writeText(url).then(()=> alert("Link copied to clipboard!"));
}

function deleteChallenge(id) {
  state.challenges = state.challenges.filter(c => c.id !== id);
  save(); renderKPIs(); renderList();
}

function openFromHash() {
  const h = new URLSearchParams(location.hash.replace('#','?'));
  const id = h.get('challenge');
  if (id) {
    const ch = state.challenges.find(c => c.id === id);
    if (ch) {
      alert(`Challenge: ${ch.title}\n\n${ch.description}`);
    }
  }
}

window.addEventListener('hashchange', openFromHash);

function init() {
  load();
  renderKPIs();
  renderList();
  $("#challengeForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!canSubmit()) return alert("Please wait a few seconds between submissions.");
    lastSubmit = Date.now();
    const ch = {
      id: uid(),
      title: $("#title").value.trim(),
      description: $("#description").value.trim(),
      category: $("#category").value,
      location: $("#location").value.trim(),
      deadline: $("#deadline").value || null,
      email: $("#email").value.trim(),
      createdAt: new Date().toISOString(),
      matches: []
    };
    if (!ch.title || !ch.description) return alert("Please fill title and description.");
    ch.matches = heuristicMatch(ch);
    state.challenges.unshift(ch);
    save();
    (Array.from(document.querySelectorAll("#challengeForm input, #challengeForm textarea"))).forEach(el => el.value = "");
    $("#category").value = "Health";
    renderKPIs();
    renderList();
    window.scrollTo({ top: document.querySelector("#discover").offsetTop - 80, behavior: 'smooth' });
  });

  $("#search").addEventListener("input", (e) => searchChallenges(e.target.value));
  $("#exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state,null,2)], {type: "application/json"});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = "synapselink-export.json";
    a.click();
  });
  $("#importFile").addEventListener("change", (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data && Array.isArray(data.challenges)) { Object.assign(state, data); save(); renderKPIs(); renderList(); }
        else alert("Invalid JSON format.");
      } catch(err) { alert("Could not parse JSON."); }
    };
    reader.readAsText(file);
  });

  // PWA install
  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; $("#installBtn").disabled = false; });
  $("#installBtn").addEventListener('click', async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; });

  openFromHash();
}

document.addEventListener("DOMContentLoaded", init);
