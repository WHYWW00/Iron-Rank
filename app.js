'use strict';

const STORAGE_KEY = 'ironrank.progress.v1';
const RANKS = [
  { name: 'Новичок', min: 0, color: '#4B5563', glow: 'rgba(75,85,99,.25)' },
  { name: 'Бронза', min: 250, color: '#CD7F32', glow: 'rgba(205,127,50,.48)' },
  { name: 'Серебро', min: 750, color: '#C0C0C0', glow: 'rgba(192,192,192,.4)' },
  { name: 'Золото', min: 1600, color: '#FFD700', glow: 'rgba(255,215,0,.45)' },
  { name: 'Платина', min: 2800, color: '#E5E4E2', glow: 'rgba(56,189,248,.58)' },
  { name: 'Алмаз', min: 4500, color: '#00F0FF', glow: 'rgba(0,240,255,.58)' },
  { name: 'Олимпия', min: 7000, color: '#FF2A85', glow: 'rgba(255,42,133,.72)' }
];

const MUSCLES = [
 {id:'chest',name:'Грудь',exercises:['Жим штанги лёжа|base','Жим гантелей лёжа|base','Жим на наклонной вверх|base','Жим на наклонной вниз|base','Жим в Смите|base','Отжимания на брусьях|base','Жим в хаммере|base','Разводка гантелей|iso','Кроссовер верхний блок|iso','Кроссовер нижний блок|iso','Бабочка Pec Deck|iso','Пуловер|iso']},
 {id:'back',name:'Спина',exercises:['Становая тяга|base','Подтягивания широким хватом|base','Подтягивания обратным хватом|base','Тяга штанги в наклоне|base','Тяга гантели одной рукой|base','Тяга Т-грифа|base','Вертикальная тяга блока|iso','Горизонтальная тяга блока|iso','Тяга в хаммере|iso','Шраги|iso','Гиперэкстензия|iso','Пуловер в кроссовере|iso']},
 {id:'shoulders',name:'Плечи',exercises:['Армейский жим стоя|base','Жим гантелей сидя|base','Жим в Смите|base','Махи гантелями в стороны|iso','Махи в кроссовере|iso','Тяга штанги к подбородку|base','Махи вперёд|iso','Разведения в наклоне|iso','Обратная бабочка|iso','Face Pull|iso']},
 {id:'biceps',name:'Бицепс',exercises:['Подъём штанги стоя|base','Подъём EZ-грифа|base','Сгибания гантелей с супинацией|iso','Молотки Hammer Curls|iso','Скамья Скотта|iso','Концентрированный подъём|iso','Сгибания в кроссовере|iso','Паучьи сгибания Spider Curls|iso','Сгибания обратным хватом|iso']},
 {id:'triceps',name:'Трицепс',exercises:['Французский жим лёжа|base','Французский жим сидя|base','Жим узким хватом|base','Разгибания канат на блоке|iso','Разгибания прямая рукоять|iso','Отжимания на брусьях|base','Разгибания из-за головы|iso','Кик-бэк с гантелью|iso','Алмазные отжимания|base']},
 {id:'forearms',name:'Предплечья',exercises:['Сгибания кистей со штангой|iso','Сгибания кистей с гантелями|iso','Обратные сгибания кистей|iso','Прогулка фермера|base','Вис на турнике|base','Эспандер|iso','Обратные сгибания рук|iso','Удержание блинов|base']},
 {id:'abs',name:'Пресс',exercises:['Скручивания на полу|iso','Подъём ног в висе|base','Планка|iso','Молитва в кроссовере|iso','Русские скручивания|iso','Колесо для пресса|base','Велосипед|iso','Вакуум|iso']},
 {id:'quads',name:'Квадрицепсы',exercises:['Приседания со штангой|base','Фронтальный присед|base','Жим ногами|base','Гакк-приседания|base','Болгарские сплит-приседания|base','Выпады с гантелями|base','Разгибания ног|iso','Сисси-приседания|base']},
 {id:'hamstrings',name:'Бицепс бедра',exercises:['Румынская тяга|base','Тяга на прямых ногах|base','Сгибания ног лёжа|iso','Сгибания ног сидя|iso','Сгибания ног стоя|iso','Nordic Curls|base','Гуд-морнинг|base','Гиперэкстензия с акцентом|base']},
 {id:'glutes',name:'Ягодицы',exercises:['Ягодичный мост Hip Thrust|base','Приседания сумо|base','Выпады назад|base','Отведение ноги в кроссовере|iso','Ягодичный мост в тренажёре|base','Разведение ног сидя|iso','Болгарские сплит-приседания|base','Шаги на платформу|base']},
 {id:'calves',name:'Икры',exercises:['Подъёмы на носки стоя|base','Подъёмы на носки сидя|iso','Подъёмы в жиме ногами|base','Осёл Donkey Calf Raise|base','Подъёмы на одной ноге|base','Подъёмы носков в Смите|base','Подъёмы в тренажёре|iso','Подъёмы с паузой|iso']}
].map(m=>({...m,exercises:m.exercises.map(v=>{const [name,type]=v.split('|');return {name,type,coefficient:type==='base'?1.1:.9};})}));

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
let selectedMuscleId = null;
let activeMapSide = 'front';
let toastTimer = null;
let state = loadState();

function emptyState() {
  return { version: 1, createdAt: new Date().toISOString(), sets: [], profile:{bodyWeight:80}, creatine:{dose:5,reminder:'09:00',enabled:false,days:[]}, achievements:[], deletedOnce:false };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 1 && Array.isArray(parsed.sets)) {
      return { ...emptyState(), ...parsed, profile:{bodyWeight:80,...parsed.profile}, creatine:{dose:5,reminder:'09:00',enabled:false,days:[],...parsed.creatine}, sets: parsed.sets.filter(isValidSet) };
    }
  } catch (error) {
    console.warn('Could not load local progress:', error);
  }
  return emptyState();
}
function isValidSet(item) {
  return item && typeof item === 'object' && MUSCLES.some(m => m.id === item.muscleId) &&
    typeof item.exercise === 'string' && Number.isFinite(item.weight) && Number.isFinite(item.reps) &&
    Number.isFinite(item.xp) && Number.isFinite(item.tonnage) && typeof item.date === 'string';
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    showToast('Не удалось сохранить данные в браузере');
    console.error(error);
    return false;
  }
}
function muscleById(id) { return MUSCLES.find(m => m.id === id); }
function muscleStats(id) {
 const sets=state.sets.filter(x=>x.muscleId===id), xp=sets.reduce((a,x)=>a+x.xp,0), tonnage=sets.reduce((a,x)=>a+x.tonnage,0);
 const best=Math.max(0,...sets.map(x=>x.oneRM||x.weight*(1+x.reps/30)));
 const bestSet=sets.filter(x=>(x.oneRM||0)===best).sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
 return {xp,tonnage,sets:sets.length,best1rm:best,bestSet};
}
const RATIO_BASE=[0,.35,.55,.8,1.05,1.35,1.7], RATIO_ISO=[0,.12,.2,.3,.42,.58,.78];
function rankForMuscle(id) {
 const m=muscleById(id), sets=state.sets.filter(x=>x.muscleId===id); let best=0;
 sets.forEach(x=>{const ratio=(x.oneRM||x.weight*(1+x.reps/30))/Math.max(1,Number(state.profile.bodyWeight)||80); const iso=(m.exercises.find(e=>e.name===x.exercise)?.type||'base')==='iso'; const thresholds=iso?RATIO_ISO:RATIO_BASE; let r=0; thresholds.forEach((v,i)=>{if(ratio>=v)r=i;}); best=Math.max(best,r);}); return best;
}
function rankForXp(xp){let i=0;for(let n=0;n<RANKS.length;n++)if(xp>=RANKS[n].min)i=n;return i;}
function rankProgress(xp){const i=rankForXp(xp);return i===6?{index:i,percent:100,next:null,remaining:0}:{index:i,percent:Math.min(100,(xp-RANKS[i].min)/(RANKS[i+1].min-RANKS[i].min)*100),next:RANKS[i+1].min,remaining:RANKS[i+1].min-xp};}
function muscleProgress(id){const sets=state.sets.filter(x=>x.muscleId===id);let best=0,thresholds=RATIO_BASE;sets.forEach(x=>{const iso=(muscleById(id).exercises.find(e=>e.name===x.exercise)?.type||'base')==='iso',t=iso?RATIO_ISO:RATIO_BASE,r=(x.oneRM||x.weight*(1+x.reps/30))/Math.max(1,Number(state.profile.bodyWeight)||80);if(r>=best){best=r;thresholds=t;}});const index=rankForMuscle(id);if(index===6)return {index,percent:100,remaining:0};const lo=thresholds[index],hi=thresholds[index+1];return {index,percent:Math.max(0,Math.min(100,(best-lo)/(hi-lo)*100)),remaining:Math.max(0,hi-best)};}
function overallStats() {
  const indices = MUSCLES.map(m => rankForMuscle(m.id));
  const average = indices.reduce((sum, value) => sum + value, 0) / indices.length;
  const roundedRank = Math.floor(average);
  const totalXp = MUSCLES.reduce((sum, m) => sum + muscleStats(m.id).xp, 0);
  const totalTonnage = state.sets.reduce((sum, set) => sum + set.tonnage, 0);
  return { average, rankIndex: roundedRank, totalXp, totalTonnage, sets: state.sets.length };
}
function fmt(value) { return numberFormat.format(value); }
function rankFillFor(muscleId) {
  const index = rankForMuscle(muscleId);
  const rank = RANKS[index];
  if (index === RANKS.length - 1) return { color: rank.color, fill: 'url(#olympiaGrad)', shadow: `drop-shadow(0 0 5px ${rank.glow}) drop-shadow(0 0 10px rgba(255,42,133,.22))` };
  const color = rank.color;
  return { color, fill: color, shadow: `drop-shadow(0 0 ${index >= 4 ? 6 : 3}px ${rank.glow})` };
}
function renderMapColors() {
  $$('.body-map .muscle').forEach(group => {
    const id = group.dataset.muscle;
    const xp = muscleStats(id).xp;
    const rank = rankForMuscle(id);
    const style = rankFillFor(id);
    const gradientId = group.closest('svg').id === 'frontMap' ? 'olympiaGradFront' : 'olympiaGradBack';
    group.style.setProperty('--muscle-color', rank === 6 ? `url(#${gradientId})` : style.fill);
    group.style.filter = style.shadow;
    group.dataset.rank = String(rank);
    group.setAttribute('aria-label', `${muscleById(id).name}, ${RANKS[rank].name}, ${fmt(xp)} XP`);
    group.classList.toggle('selected', id === selectedMuscleId);
  });
}
function renderLegend() {
  $('#rankLegend').innerHTML = RANKS.map(rank => `<span class="legend-item"><i class="legend-dot" style="background:${rank.color};box-shadow:0 0 7px ${rank.glow}"></i>${rank.name}</span>`).join('');
}
function renderMuscleList() {
  $('#muscleList').innerHTML = MUSCLES.map(muscle => {
    const stats = muscleStats(muscle.id);
    const progress = muscleProgress(muscle.id);
    const rank = RANKS[progress.index];
    return `<button class="muscle-row ${selectedMuscleId === muscle.id ? 'active' : ''}" data-muscle-open="${muscle.id}" aria-label="Открыть ${muscle.name}, ранг ${rank.name}">
      <i class="muscle-color" style="background:${rank.color};color:${rank.color};box-shadow:0 0 9px ${rank.glow}"></i>
      <span class="muscle-row-main"><span class="muscle-row-top"><span class="muscle-name">${muscle.name}</span><span class="muscle-rank">${rank.name}</span></span><span class="mini-track"><span style="width:${progress.percent}%;background:${rank.color}"></span></span></span>
      <span class="muscle-row-xp">${fmt(stats.xp)} XP</span>
    </button>`;
  }).join('');
}
function renderOverall() {
  const stats = overallStats();
  const rank = RANKS[stats.rankIndex];
  $('#mapOverallRank').textContent = rank.name;
  $('#mapOverallScore').textContent = `${stats.average.toFixed(1)} / 6.0`;
  $('#totalSets').textContent = String(stats.sets);
  $('#logTotalXp').textContent = fmt(stats.totalXp);
  $('#logTotalTonnage').innerHTML = `${fmt(stats.totalTonnage)} <small>кг</small>`;
  $('#profileOverallRank').textContent = rank.name;
  $('#profileOverallRank').style.color = rank.color;
  $('#profileOverallScore').textContent = `${stats.average.toFixed(1)} / 6.0`;
  $('#rankMedal').textContent = String(stats.rankIndex + 1).padStart(2, '0');
  $('#rankMedal').style.color = rank.color;
  $('#rankMedal').style.borderColor = `${rank.color}66`;
  $('#overallProgressFill').style.width = `${(stats.average / 6) * 100}%`;
  $('#overallProgressFill').style.background = rank.color;
  $('#profileXp').textContent = fmt(stats.totalXp);
  $('#profileSets').textContent = String(stats.sets);
  $('#profileTonnage').textContent = `${fmt(stats.totalTonnage)} кг`;
  $('#historyCount').textContent = `${stats.sets} ЗАПИСЕЙ`;
}
function renderHistory() {
  const sorted = [...state.sets].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!sorted.length) {
    $('#historyList').innerHTML = '<div class="history-empty"><strong>Пока нет записей</strong>Сохранённые подходы появятся здесь.</div>';
    return;
  }
  $('#historyList').innerHTML = sorted.slice(0, 80).map(set => {
    const muscle = muscleById(set.muscleId);
    const date = new Date(set.date);
    const dateText = Number.isNaN(date.getTime()) ? 'Дата неизвестна' : date.toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `<article class="history-item"><div class="history-main"><div class="history-title">${escapeHtml(set.exercise)}</div><div class="history-sub">${muscle.name} · ${fmt(set.weight)} кг × ${set.reps} повт. · коэф. ${Number(set.coefficient).toFixed(2)}</div></div><div><div class="history-xp">+${fmt(set.xp)} XP</div><div class="history-date">${dateText}</div><button class="delete-set" data-delete="${set.id}" aria-label="Удалить подход">🗑</button></div></article>`;
  }).join('');
}
function renderProfileRanks() {
  $('#profileRanks').innerHTML = MUSCLES.map(muscle => {
    const stats = muscleStats(muscle.id);
    const rank = RANKS[rankForMuscle(muscle.id)];
    return `<div class="profile-rank-item"><i class="muscle-color" style="background:${rank.color};color:${rank.color};box-shadow:0 0 8px ${rank.glow}"></i><span class="profile-rank-name">${muscle.name}</span><span class="profile-rank-value">${rank.name}</span></div>`;
  }).join('');
}
function renderAll() {
  renderMapColors();
  renderLegend();
  renderMuscleList();
  renderOverall();
  renderHistory();
  renderProfileRanks();
  renderExtras();
  if (selectedMuscleId && $('#muscleSheet').classList.contains('open')) renderSheet(selectedMuscleId);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function openMuscle(id) {
  if (!muscleById(id)) return;
  selectedMuscleId = id;
  renderAll();
  renderSheet(id);
  $('#sheetBackdrop').classList.add('open');
  $('#sheetBackdrop').setAttribute('aria-hidden', 'false');
  $('#muscleSheet').classList.add('open');
  $('#muscleSheet').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#exerciseSelect').focus({ preventScroll: true }), 250);
}
function closeSheet() {
  $('#sheetBackdrop').classList.remove('open');
  $('#sheetBackdrop').setAttribute('aria-hidden', 'true');
  $('#muscleSheet').classList.remove('open');
  $('#muscleSheet').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  $$('.muscle').forEach(group => group.classList.remove('selected'));
}
function renderSheet(id) {
  const muscle = muscleById(id);
  if (!muscle) return;
  const stats = muscleStats(id);
  const progress = muscleProgress(id);
  const rank = RANKS[progress.index];
  $('#sheetTitle').textContent = muscle.name;
  $('#sheetRank').textContent = rank.name;
  $('#sheetRank').style.color = rank.color;
  $('#sheetXp').textContent = `${fmt(stats.xp)} XP`;
  $('#sheetNext').textContent = progress.index===6 ? 'Максимальный ранг' : `До ${RANKS[progress.index + 1].name}: ${(progress.remaining*100).toFixed(0)} п.п. коэффициента`; 
  $('#sheetProgressFill').style.width = `${progress.percent}%`;
  $('#sheetProgressFill').style.background = rank.color;
  $('#sheetProgressFill').parentElement.style.setProperty('--rank-color', rank.color);
  $('#sheetProgressLabel').textContent = `${Math.round(progress.percent)}%`;
  $('#sheetTonnage').textContent = `Тоннаж: ${fmt(stats.tonnage)} кг · 1RM: ${fmt(stats.best1rm)} кг`;
  $('#sheetBest').textContent = stats.bestSet ? `Лучший подход: ${fmt(stats.bestSet.weight)} кг × ${stats.bestSet.reps}` : 'Лучший подход: пока нет';
  $('#muscleSetHistory').innerHTML = state.sets.filter(x=>x.muscleId===id).slice().reverse().map(x=>`<div class="set-mini"><span>${escapeHtml(x.exercise)} · ${fmt(x.weight)}×${x.reps} · 1RM ${fmt(x.oneRM||0)}</span><button class="delete-set" data-delete="${x.id}" aria-label="Удалить подход">🗑</button></div>`).join('') || '<p class="muted">Подходов пока нет</p>';
  $('#exerciseSearch').value=''; $('#exerciseFilter').value='all';
  const currentValue = $('#exerciseSelect').value;
  renderExerciseOptions();
  if (currentValue && Number(currentValue) < muscle.exercises.length) $('#exerciseSelect').value = currentValue;
  updateXpPreview();
}
function renderExerciseOptions(){const m=muscleById(selectedMuscleId);if(!m)return;const q=($('#exerciseSearch')?.value||'').toLowerCase(),f=$('#exerciseFilter')?.value||'all';const items=m.exercises.map((e,i)=>({...e,i})).filter(e=>e.name.toLowerCase().includes(q)&&(f==='all'||e.type===f));$('#exerciseSelect').innerHTML=items.map(e=>`<option value="${e.i}">${e.name} · ${e.type==='base'?'База':'Изоляция'}</option>`).join('');}
function currentExercise() {
  const muscle = muscleById(selectedMuscleId);
  if (!muscle) return null;
  return muscle.exercises[Number($('#exerciseSelect').value)] || muscle.exercises[0];
}
function getFormValues() {
  const weight = Number($('#weightInput').value);
  const reps = Number($('#repsInput').value);
  const exercise = currentExercise();
  if (!exercise || !Number.isFinite(weight) || !Number.isFinite(reps)) return null;
  return { weight, reps, exercise, xp: Math.round(weight * reps * exercise.coefficient), tonnage: weight * reps };
}
function updateXpPreview() {
  const value = getFormValues();
  const exercise = currentExercise();
  if (!exercise) return;
  $('#coefficientLabel').textContent = `× ${exercise.coefficient.toFixed(2)}`;
  $('#xpPreview').textContent = value ? `1RM ${fmt(value.weight*(1+value.reps/30))} кг · +${fmt(value.xp)} XP` : '+0 XP';
}
function saveSet(event) {
  event.preventDefault();
  if (!selectedMuscleId) return;
  const weight = Number($('#weightInput').value);
  const reps = Number($('#repsInput').value);
  if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) { showToast('Введи вес от 0,1 до 1000 кг'); $('#weightInput').focus(); return; }
  if (!Number.isInteger(reps) || reps < 1 || reps > 100) { showToast('Повторения: целое число от 1 до 100'); $('#repsInput').focus(); return; }
  const exercise = currentExercise();
  if (!exercise) return;
  const beforeXp = muscleStats(selectedMuscleId).xp;
  const oldRank = rankForMuscle(selectedMuscleId);
  const xp = Math.round(weight * reps * exercise.coefficient);
  const oneRM = weight * (1 + reps / 30);
  const set = {
    id: makeId(), muscleId: selectedMuscleId, exercise: exercise.name,
    weight, reps, coefficient: exercise.coefficient, xp, oneRM,
    tonnage: weight * reps, date: new Date().toISOString()
  };
  state.sets.push(set);
  if (!persist()) { state.sets.pop(); return; }
  const newRank = rankForMuscle(selectedMuscleId);
  renderAll(); checkAchievements();
  if (newRank > oldRank) {
    $('#rankupMuscle').textContent = muscleById(selectedMuscleId).name;
    $('#rankupNewRank').textContent = RANKS[newRank].name;
    $('#rankupOverlay').classList.add('open');
    $('#rankupOverlay').setAttribute('aria-hidden', 'false');
    closeSheet();
  } else {
    closeSheet();
    showToast(`Подход сохранён · +${fmt(xp)} XP`);
  }
}
function makeId() {
  if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `set-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function switchTab(tab) {
  const map = { map: 'mapView', log: 'logView', profile: 'profileView' };
  if (!map[tab]) return;
  closeSheet();
  $$('.view').forEach(view => view.classList.toggle('active', view.id === map[tab]));
  $$('.nav-item').forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function switchMapSide(side) {
  if (!['front', 'back'].includes(side)) return;
  activeMapSide = side;
  $('#frontMap').classList.toggle('hidden', side !== 'front');
  $('#backMap').classList.toggle('hidden', side !== 'back');
  $$('.segment').forEach(button => {
    const active = button.dataset.view === side;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}
function exportData() {
  const payload = { app: 'IRON RANK', version: 1, exportedAt: new Date().toISOString(), progress: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `iron-rank-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  $('#dataFeedback').textContent = 'JSON-файл подготовлен для сохранения.';
}
function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => { $('#dataFeedback').textContent = 'Не удалось прочитать файл.'; };
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const imported = parsed.progress || parsed;
      if (!imported || imported.version !== 1 || !Array.isArray(imported.sets)) throw new Error('Unsupported structure');
      if (!imported.sets.every(isValidSet)) throw new Error('Invalid set data');
      if (!window.confirm(`Импортировать ${imported.sets.length} подходов? Текущая история будет заменена.`)) return;
      const previous = state;
      state = { ...emptyState(), ...imported, profile:{bodyWeight:80,...imported.profile}, sets: imported.sets };
      if (!persist()) { state = previous; return; }
      renderAll();
      $('#dataFeedback').textContent = `Импортировано записей: ${state.sets.length}.`;
      showToast('Прогресс успешно импортирован');
    } catch (error) {
      console.error(error);
      $('#dataFeedback').textContent = 'Файл не распознан. Выбери JSON-экспорт IRON RANK.';
    }
  };
  reader.readAsText(file);
}

function dayKey(d=new Date()){return d.toLocaleDateString('en-CA');}
function workoutDays(){return [...new Set(state.sets.map(x=>dayKey(new Date(x.date))))].sort();}
function streakCount(){const days=workoutDays();if(!days.length)return 0;let cursor=new Date();cursor.setHours(0,0,0,0);let key=dayKey(cursor);if(!days.includes(key)){cursor.setDate(cursor.getDate()-1);key=dayKey(cursor);}let n=0,rest=0;while(rest<1){if(days.includes(key)){n++;rest=0;}else{rest++;if(rest>1)break;}cursor.setDate(cursor.getDate()-1);key=dayKey(cursor);}return n;}
function renderExtras(){const streak=streakCount(),status=streak>=14?'Тренер сам у тебя списывает':streak>=7?'Железный киборг':streak>=5?'Машина пошла':streak>=3?'Красавчик!':streak===2?'Мда, размялся':streak===1?'Ну, слабо...':'Диванный воин';$('#streakValue').textContent=streak;$('#streakStatus').textContent=status;const days=Array.from({length:35},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(34-i));const k=dayKey(d);return `<i class="heat-day ${workoutDays().includes(k)?'done':''}" title="${k}">${workoutDays().includes(k)?'🔥':''}</i>`}).join('');$('#workoutCalendar').innerHTML=days;$('#bodyWeight').value=state.profile.bodyWeight;$('#creatineDose').value=state.creatine.dose;$('#creatineTime').value=state.creatine.reminder;$('#creatineEnabled').checked=!!state.creatine.enabled;const today=dayKey(),taken=state.creatine.days.includes(today);$('#creatineToday').textContent=taken?'✓ Выпито сегодня':`Выпил ${state.creatine.dose}г сегодня`;$('#creatineToday').classList.toggle('done',taken);$('#achievementList').innerHTML=achievementDefs().map(a=>`<div class="achievement ${state.achievements.includes(a.id)?'earned':''}"><span>${a.icon}</span><b>${a.name}</b><small>${state.achievements.includes(a.id)?'Получено':a.desc}</small></div>`).join('');}
function achievementDefs(){const days=streakCount();return [{id:'first',icon:'🌱',name:'Подснежник',desc:'Первая тренировка',ok:state.sets.length>0},{id:'tonnage',icon:'🥞',name:'Блинный вор',desc:'Тоннаж тренировки 5 000 кг',ok:Object.values(state.sets.reduce((a,x)=>{const k=dayKey(new Date(x.date));a[k]=(a[k]||0)+x.tonnage;return a;},{})).some(v=>v>=5000)},{id:'legs',icon:'🦵',name:'Донт скип лег дей',desc:'Тренировка ног',ok:state.sets.some(x=>['quads','hamstrings'].includes(x.muscleId))},{id:'night',icon:'🌙',name:'Ночной жмот',desc:'Подход после 23:00',ok:state.sets.some(x=>new Date(x.date).getHours()>=23)},{id:'reps',icon:'♾️',name:'Самоубийца',desc:'20+ повторений',ok:state.sets.some(x=>x.reps>=20)},{id:'delete',icon:'🗑️',name:'Анти-отказ',desc:'Удалил первый подход',ok:!!state.deletedOnce},{id:'streak',icon:'🔥',name:'Железный Дуолинго',desc:'Серия 7 дней',ok:days>=7},{id:'olympia',icon:'👑',name:'Бог Олимпии',desc:'Олимпия в любой группе',ok:MUSCLES.some(m=>rankForMuscle(m.id)===6)},{id:'creatine',icon:'💧',name:'Водяной',desc:'7 дней креатина подряд',ok:creatineStreak()>=7}];}
function checkAchievements(){const defs=achievementDefs(),old=[...state.achievements],next=defs.filter(a=>a.ok).map(a=>a.id);state.achievements=next;const unlocked=defs.find(a=>a.ok&&!old.includes(a.id));if(unlocked)showToast(`🏆 Ачивка: ${unlocked.name}`);persist();}
function creatineStreak(){let n=0,d=new Date();for(;;){if(!state.creatine.days.includes(dayKey(d)))break;n++;d.setDate(d.getDate()-1);}return n;}
function deleteSet(id){const i=state.sets.findIndex(x=>x.id===id);if(i<0)return;const [removed]=state.sets.splice(i,1);state.deletedOnce=true;persist();checkAchievements();renderAll();showToast('Подход удалён · отмена доступна 4 сек');const t=$('#toast');t.innerHTML='Подход удалён · <button id="undoDelete">Вернуть</button>';$('#undoDelete').onclick=()=>{state.sets.push(removed);persist();renderAll();showToast('Подход возвращён');};setTimeout(()=>{if($('#undoDelete'))$('#undoDelete').remove();},4000);}
function maybeCreatineReminder(){if(!state.creatine.enabled||state.creatine.days.includes(dayKey()))return;const now=new Date(),[h,m]=state.creatine.reminder.split(':').map(Number);if(now.getHours()*60+now.getMinutes()<h*60+m)return;$('#creatineReminder').hidden=false;if('Notification'in window&&Notification.permission==='granted'&&!sessionStorage.getItem('creatineNotice')){new Notification('IRON RANK',{body:'Пора закинуть креатин!'});sessionStorage.setItem('creatineNotice','1');}}
// UI events
$$('.nav-item').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tab)));
$('#quickProfile').addEventListener('click', () => switchTab('profile'));
$('#goToMap').addEventListener('click', () => switchTab('map'));
$$('.segment').forEach(button => button.addEventListener('click', () => switchMapSide(button.dataset.view)));
$$('.body-map').forEach(svg => {
  svg.addEventListener('click', event => {
    const group = event.target.closest('.muscle');
    if (group) openMuscle(group.dataset.muscle);
  });
  svg.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const group = event.target.closest('.muscle');
    if (group) { event.preventDefault(); openMuscle(group.dataset.muscle); }
  });
});
$('#muscleList').addEventListener('click', event => {
  const button = event.target.closest('[data-muscle-open]');
  if (button) openMuscle(button.dataset.muscleOpen);
});
$('#closeSheet').addEventListener('click', closeSheet);
$('#sheetBackdrop').addEventListener('click', closeSheet);
$('#setForm').addEventListener('submit', saveSet);
['input', 'change'].forEach(eventName => {
  $('#weightInput').addEventListener(eventName, updateXpPreview);
  $('#repsInput').addEventListener(eventName, updateXpPreview);
  $('#exerciseSelect').addEventListener(eventName, updateXpPreview);
});
$('#closeRankup').addEventListener('click', () => {
  $('#rankupOverlay').classList.remove('open');
  $('#rankupOverlay').setAttribute('aria-hidden', 'true');
});
$('#rankupOverlay').addEventListener('click', event => {
  if (event.target === $('#rankupOverlay')) $('#closeRankup').click();
});
$('#exportData').addEventListener('click', exportData);
$('#historyList').addEventListener('click',e=>{const b=e.target.closest('[data-delete]');if(b)deleteSet(b.dataset.delete);});$('#muscleSetHistory').addEventListener('click',e=>{const b=e.target.closest('[data-delete]');if(b)deleteSet(b.dataset.delete);});
$('#bodyWeight').addEventListener('change',e=>{state.profile.bodyWeight=Math.max(1,Number(e.target.value)||80);persist();renderAll();});$('#exerciseSearch').addEventListener('input',renderExerciseOptions);$('#exerciseFilter').addEventListener('change',renderExerciseOptions);
$('#creatineToday').addEventListener('click',()=>{const k=dayKey();if(!state.creatine.days.includes(k))state.creatine.days.push(k);persist();checkAchievements();renderAll();showToast('💧 Креатин отмечен!');});$('#creatineDose').addEventListener('change',e=>{state.creatine.dose=Math.max(.1,Number(e.target.value)||5);persist();renderAll();});$('#creatineTime').addEventListener('change',e=>{state.creatine.reminder=e.target.value;persist();});$('#creatineEnabled').addEventListener('change',async e=>{state.creatine.enabled=e.target.checked;persist();if(e.target.checked&&'Notification'in window&&Notification.permission==='default')await Notification.requestPermission();maybeCreatineReminder();});$('#healthConnect').addEventListener('click',()=>showToast('Samsung Health: потребуется Android Health Connect + Capacitor Bridge.'));$('#shareWorkout').addEventListener('click',()=>{const text=state.sets.slice(-30).map(x=>`${muscleById(x.muscleId).name}: ${x.exercise} — ${x.weight}×${x.reps} (1RM ${fmt(x.oneRM||0)} кг)`).join('\n');navigator.clipboard?.writeText(text).then(()=>showToast('Тренировка скопирована')).catch(()=>showToast('Не удалось скопировать'));});
$('#importData').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', event => {
  importData(event.target.files && event.target.files[0]);
  event.target.value = '';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if ($('#rankupOverlay').classList.contains('open')) $('#closeRankup').click();
    else if ($('#muscleSheet').classList.contains('open')) closeSheet();
  }
});

renderAll();
checkAchievements(); maybeCreatineReminder();
switchMapSide(activeMapSide);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('PWA service worker unavailable:', error)));
}
