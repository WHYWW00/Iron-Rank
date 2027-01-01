'use strict';

const APP_VERSION = 'v2.2';
const DATA_SCHEMA_VERSION = 2;
const APP_CONFIG = Object.freeze({
  monsterMinRank: 5,          // Алмаз и выше
  monsterOneRMBodyweight: 1.5, // 1RM от 1.5× веса тела
  highVolumeTonnageKg: 10000,  // тоннаж за календарный день
  legRestDaysForAchievement: 14
});
const STORAGE_KEY = 'ironrank.progress.v1';
const RETURN_AFTER_RESET_KEY = 'ironrank.return-after-reset.v1';
const RETURN_ACHIEVEMENT_WORKOUTS = 10;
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
  return {
    version: DATA_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    sets: [],
    profile: { name: '', age: null, bodyWeight: 80, currentWeight: null, weightHistory: [] },
    creatine: { dose: 5, reminder: '09:00', enabled: false, days: [] },
    cardioSessions: [],
    achievements: [],
    achievementDates: {},
    deletedOnce: false,
    returnedAfterReset: localStorage.getItem(RETURN_AFTER_RESET_KEY) === '1'
  };
}
function normalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sets)) {
    throw new Error('Unsupported progress structure');
  }
  const base = emptyState();
  const incomingProfile = parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : {};
  const legacyBodyWeight = Number(incomingProfile.bodyWeight);
  const migratedCurrentWeight = Number.isFinite(Number(incomingProfile.currentWeight)) && Number(incomingProfile.currentWeight) > 0
    ? Number(incomingProfile.currentWeight)
    : (!('currentWeight' in incomingProfile) && Number.isFinite(legacyBodyWeight) && legacyBodyWeight > 0 && legacyBodyWeight !== 80 ? legacyBodyWeight : null);
  let weightHistory = Array.isArray(incomingProfile.weightHistory)
    ? incomingProfile.weightHistory.filter(x => x && Number.isFinite(Number(x.value)) && Number(x.value) > 0 && typeof x.date === 'string').map(x => ({ date: x.date, value: Number(x.value) }))
    : [];
  if (!weightHistory.length && migratedCurrentWeight != null) {
    weightHistory = [{ date: parsed.createdAt || new Date().toISOString(), value: migratedCurrentWeight }];
  }
  const oldAchievements = Array.isArray(parsed.achievements) ? parsed.achievements.filter(x => typeof x === 'string') : [];
  const migratedAchievements = oldAchievements;
  const cardioSessions = Array.isArray(parsed.cardioSessions)
    ? parsed.cardioSessions.filter(x => x && typeof x.date === 'string').map(x => ({ id: String(x.id || makeId()), date: x.date, note: String(x.note || '') }))
    : [];
  return {
    ...base,
    ...parsed,
    version: DATA_SCHEMA_VERSION,
    profile: {
      ...base.profile,
      ...incomingProfile,
      name: String(incomingProfile.name || '').slice(0, 40),
      age: Number.isInteger(Number(incomingProfile.age)) && Number(incomingProfile.age) > 0 ? Number(incomingProfile.age) : null,
      bodyWeight: migratedCurrentWeight || (Number.isFinite(legacyBodyWeight) && legacyBodyWeight > 0 ? legacyBodyWeight : 80),
      currentWeight: migratedCurrentWeight,
      weightHistory
    },
    creatine: { ...base.creatine, ...(parsed.creatine || {}), days: Array.isArray(parsed.creatine?.days) ? [...new Set(parsed.creatine.days.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))] : [] },
    sets: parsed.sets.filter(isValidSet),
    cardioSessions,
    achievements: [...new Set(migratedAchievements)],
    achievementDates: parsed.achievementDates && typeof parsed.achievementDates === 'object' ? parsed.achievementDates : {},
    deletedOnce: Boolean(parsed.deletedOnce),
    returnedAfterReset: Boolean(parsed.returnedAfterReset) || localStorage.getItem(RETURN_AFTER_RESET_KEY) === '1'
  };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (parsed.version !== DATA_SCHEMA_VERSION || !('cardioSessions' in parsed) || !parsed.profile?.weightHistory) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); }
      catch (migrationError) { console.warn('Progress was migrated in memory but could not be rewritten:', migrationError); }
    }
    return normalized;
  } catch (error) {
    console.warn('Could not load local progress; starting with a safe empty state:', error);
    return emptyState();
  }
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
function bodyWeightForRanks() { return Math.max(1, Number(state.profile.currentWeight) || Number(state.profile.bodyWeight) || 80); }
function muscleStats(id) {
 const sets=state.sets.filter(x=>x.muscleId===id), xp=sets.reduce((a,x)=>a+x.xp,0), tonnage=sets.reduce((a,x)=>a+x.tonnage,0);
 const best=Math.max(0,...sets.map(x=>x.oneRM||x.weight*(1+x.reps/30)));
 const bestSet=sets.filter(x=>(x.oneRM||0)===best).sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
 return {xp,tonnage,sets:sets.length,best1rm:best,bestSet};
}
const RATIO_BASE=[0,.35,.55,.8,1.05,1.35,1.7], RATIO_ISO=[0,.12,.2,.3,.42,.58,.78];
function rankForMuscle(id) {
 const m=muscleById(id), sets=state.sets.filter(x=>x.muscleId===id); let best=0;
 sets.forEach(x=>{const ratio=(x.oneRM||x.weight*(1+x.reps/30))/bodyWeightForRanks(); const iso=(m.exercises.find(e=>e.name===x.exercise)?.type||'base')==='iso'; const thresholds=iso?RATIO_ISO:RATIO_BASE; let r=0; thresholds.forEach((v,i)=>{if(ratio>=v)r=i;}); best=Math.max(best,r);}); return best;
}
function rankForXp(xp){let i=0;for(let n=0;n<RANKS.length;n++)if(xp>=RANKS[n].min)i=n;return i;}
function rankProgress(xp){const i=rankForXp(xp);return i===6?{index:i,percent:100,next:null,remaining:0}:{index:i,percent:Math.min(100,(xp-RANKS[i].min)/(RANKS[i+1].min-RANKS[i].min)*100),next:RANKS[i+1].min,remaining:RANKS[i+1].min-xp};}
function muscleProgress(id){const sets=state.sets.filter(x=>x.muscleId===id);let best=0,thresholds=RATIO_BASE;sets.forEach(x=>{const iso=(muscleById(id).exercises.find(e=>e.name===x.exercise)?.type||'base')==='iso',t=iso?RATIO_ISO:RATIO_BASE,r=(x.oneRM||x.weight*(1+x.reps/30))/bodyWeightForRanks();if(r>=best){best=r;thresholds=t;}});const index=rankForMuscle(id);if(index===6)return {index,percent:100,remaining:0};const lo=thresholds[index],hi=thresholds[index+1];return {index,percent:Math.max(0,Math.min(100,(best-lo)/(hi-lo)*100)),remaining:Math.max(0,hi-best)};}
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
  const versionNode = $('#appVersion');
  if (versionNode) versionNode.textContent = `IRON RANK · ${APP_VERSION}`;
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
  checkAchievements({notify:true});
  renderAll();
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
let toastQueue = [];
let toastBusy = false;
function showToast(message) {
  toastQueue.push(String(message));
  if (toastBusy) return;
  const toast = $('#toast');
  const showNext = () => {
    const next = toastQueue.shift();
    if (!next) { toastBusy = false; toast.classList.remove('show'); return; }
    toastBusy = true;
    toast.textContent = next;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(showNext, 240);
    }, 2500);
  };
  showNext();
}
let resetFocusTarget = null;
let resetInProgress = false;

function openFullResetModal() {
  if (resetInProgress) return;
  resetFocusTarget = document.activeElement;
  $('#resetStepOne').hidden = false;
  $('#resetStepTwo').hidden = true;
  $('#fullResetModal').hidden = false;
  $('#fullResetModal').setAttribute('aria-hidden', 'false');
  document.body.classList.add('reset-modal-open');
  $('#resetProceed').focus({ preventScroll: true });
}
function closeFullResetModal() {
  const modal = $('#fullResetModal');
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  modal.setAttribute('aria-hidden', 'true');
  if (!$('#muscleSheet').classList.contains('open')) document.body.classList.remove('reset-modal-open');
  if (resetFocusTarget && typeof resetFocusTarget.focus === 'function') {
    try { resetFocusTarget.focus({ preventScroll: true }); } catch (_) { resetFocusTarget.focus(); }
  }
  resetFocusTarget = null;
}
function isIronRankStorageKey(key) {
  const value = String(key || '').toLowerCase();
  const compact = value.replace(/[^a-z0-9]/g, '');
  return value === STORAGE_KEY.toLowerCase() || compact.includes('ironrank') || value === 'creatinenotice';
}
function removeIronRankStorageKeys(storage, label, report) {
  if (!storage) return;
  let keys = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key !== null) keys.push(key);
    }
  } catch (error) {
    report.errors.push({ area: label, message: `Не удалось прочитать ${label}: ${error.message}` });
    return;
  }
  keys.filter(isIronRankStorageKey).forEach(key => {
    try {
      storage.removeItem(key);
      report[label].push(key);
    } catch (error) {
      report.errors.push({ area: label, key, message: `Не удалось удалить ${key}: ${error.message}` });
    }
  });
  // Verify that no matching keys are left behind.
  try {
    const leftovers = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key !== null && isIronRankStorageKey(key)) leftovers.push(key);
    }
    if (leftovers.length) {
      leftovers.forEach(key => report.errors.push({ area: label, key, message: `Ключ остался после очистки: ${key}` }));
    }
  } catch (error) {
    report.errors.push({ area: label, message: `Не удалось проверить очистку ${label}: ${error.message}` });
  }
}
async function clearIronRankPwaArtifacts(report) {
  // Unregister only this app's worker. GitHub Pages may host other apps on the same origin.
  if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistrations === 'function') {
    try {
      const expectedScript = new URL('./sw.js', location.href);
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        const workers = [registration.active, registration.waiting, registration.installing].filter(Boolean);
        const belongsToThisApp = workers.some(worker => {
          try {
            const script = new URL(worker.scriptURL);
            return script.origin === expectedScript.origin && script.pathname === expectedScript.pathname;
          } catch (_) { return false; }
        });
        if (belongsToThisApp) {
          const unregistered = await registration.unregister();
          if (unregistered) report.unregisteredServiceWorkers.push(registration.scope);
        }
      }
    } catch (error) {
      report.errors.push({ area: 'serviceWorker', message: `Не удалось снять регистрацию Service Worker: ${error.message}` });
    }
  }

  // Delete only caches named for IRON RANK; preserve other applications' caches on this origin.
  if ('caches' in window && window.caches && typeof window.caches.keys === 'function') {
    try {
      const names = await window.caches.keys();
      for (const name of names) {
        if (!isIronRankStorageKey(name)) continue;
        try {
          if (await window.caches.delete(name)) report.deletedCaches.push(name);
        } catch (error) {
          report.errors.push({ area: 'cacheStorage', key: name, message: `Не удалось удалить кэш ${name}: ${error.message}` });
        }
      }
    } catch (error) {
      report.errors.push({ area: 'cacheStorage', message: `Не удалось прочитать Cache Storage: ${error.message}` });
    }
  }
}
function resetRuntimeUi() {
  clearTimeout(undoDeleteTimer);
  clearTimeout(toastTimer);
  toastQueue = [];
  toastBusy = false;
  $('#toast').classList.remove('show');
  $('#toast').textContent = '';
  $('#undoToast').hidden = true;

  closeSheet();
  selectedMuscleId = null;
  activeMapSide = 'front';
  $('#rankupOverlay').classList.remove('open');
  $('#rankupOverlay').setAttribute('aria-hidden', 'true');
  $('#exerciseSearch').value = '';
  $('#exerciseFilter').value = 'all';
  $('#achievementFilter').value = 'all';
  $('#dataFeedback').textContent = '';

  // Replace the whole in-memory model, not just its persistent copy.
  state = emptyState();
  renderAll();
  switchMapSide('front');
  switchTab('map');
}
async function performFullReset() {
  if (resetInProgress) return;
  resetInProgress = true;
  const confirmButton = $('#resetConfirm');
  confirmButton.disabled = true;
  confirmButton.textContent = 'Стираем…';

  const report = {
    localStorage: [],
    sessionStorage: [],
    deletedCaches: [],
    unregisteredServiceWorkers: [],
    errors: []
  };

  try { removeIronRankStorageKeys(window.localStorage, 'localStorage', report); }
  catch (error) { report.errors.push({ area: 'localStorage', message: `LocalStorage недоступен: ${error.message}` }); }
  try { removeIronRankStorageKeys(window.sessionStorage, 'sessionStorage', report); }
  catch (error) { report.errors.push({ area: 'sessionStorage', message: error.message }); }

  // One-purpose marker survives the wipe so the next clean launch can award the comeback achievement.
  try { localStorage.setItem(RETURN_AFTER_RESET_KEY, '1'); report.localStorage.push(`${RETURN_AFTER_RESET_KEY} (установлен маркер возвращения)`); }
  catch (error) { report.errors.push({ area: 'localStorage', message: `Не удалось установить маркер возвращения: ${error.message}` }); }

  resetFocusTarget = null;
  closeFullResetModal();
  resetRuntimeUi();
  await clearIronRankPwaArtifacts(report);

  console.groupCollapsed(`IRON RANK ${APP_VERSION} · отчёт полного сброса`);
  console.info('Удалённые ключи LocalStorage:', report.localStorage.length ? report.localStorage : 'совпадений нет');
  console.info('Удалённые ключи SessionStorage:', report.sessionStorage.length ? report.sessionStorage : 'совпадений нет');
  console.info('Удалённые кэши Cache Storage:', report.deletedCaches.length ? report.deletedCaches : 'совпадений нет');
  console.info('Снятые регистрации Service Worker:', report.unregisteredServiceWorkers.length ? report.unregisteredServiceWorkers : 'совпадений нет');
  if (report.errors.length) console.warn('Ошибки при очистке:', report.errors);
  console.groupEnd();

  const storageFailed = report.errors.some(item => item.area === 'localStorage' || item.area === 'sessionStorage');
  const pwaFailed = report.errors.some(item => item.area === 'cacheStorage' || item.area === 'serviceWorker');
  if (storageFailed) {
    showToast('Не все данные удалось удалить — смотри консоль');
    resetInProgress = false;
    confirmButton.disabled = false;
    confirmButton.textContent = 'Стереть всё';
    return;
  }

  showToast(pwaFailed ? 'Данные удалены; кэш PWA очистился не полностью' : 'Все данные IRON RANK удалены');
  // The immediate render is already clean; reload after the toast so the app boots
  // without the old controller and registers a fresh v2.1 service worker.
  window.setTimeout(() => window.location.reload(), 2750);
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
  const payload = { app: 'IRON RANK', appVersion: APP_VERSION, schemaVersion: DATA_SCHEMA_VERSION, exportedAt: new Date().toISOString(), progress: state };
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
      if (!imported || !Array.isArray(imported.sets) || !imported.sets.every(isValidSet)) throw new Error('Unsupported or invalid progress structure');
      const normalized = normalizeState(imported);
      if (!window.confirm(`Импортировать ${imported.sets.length} подходов? Текущая история будет заменена.`)) return;
      const previous = state;
      state = normalized;
      if (!persist()) { state = previous; return; }
      checkAchievements({notify:false});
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

function dayKey(d = new Date()) {
  const date = d instanceof Date ? d : new Date(d);
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function workoutDays() {
  const fromSets = state.sets.map(x => dayKey(new Date(x.date)));
  const fromCardio = state.cardioSessions.map(x => dayKey(new Date(x.date)));
  return [...new Set([...fromSets, ...fromCardio])].sort();
}
function streakCount() {
  const days = workoutDays();
  if (!days.length) return 0;
  let cursor = new Date(); cursor.setHours(0,0,0,0);
  if (!days.includes(dayKey(cursor))) cursor.setDate(cursor.getDate()-1);
  let n = 0, missed = 0;
  while (true) {
    const key = dayKey(cursor);
    if (days.includes(key)) { n++; missed = 0; }
    else if (++missed > 1) break;
    cursor.setDate(cursor.getDate()-1);
    if (n > 3660) break;
  }
  return n;
}
function creatineStreak() {
  const days = new Set(state.creatine.days);
  let cursor = new Date(); cursor.setHours(0,0,0,0);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate()-1);
  let n = 0;
  while (days.has(dayKey(cursor))) { n++; cursor.setDate(cursor.getDate()-1); if (n > 3660) break; }
  return n;
}
function workoutCount() { return workoutDays().length; }
function dayTonnageMap() {
  return state.sets.reduce((map, set) => {
    const key = dayKey(new Date(set.date));
    map[key] = (map[key] || 0) + (Number(set.tonnage) || Number(set.weight) * Number(set.reps));
    return map;
  }, {});
}
function hasWeightGain() {
  const history = state.profile.weightHistory || [];
  return history.some((entry, index) => index > 0 && entry.value > history[index-1].value + 0.05);
}
function monsterUnlocked() {
  const bestRatio = Math.max(0, ...state.sets.map(set => (Number(set.oneRM) || set.weight * (1 + set.reps/30)) / bodyWeightForRanks()));
  return MUSCLES.some(m => rankForMuscle(m.id) >= APP_CONFIG.monsterMinRank) || bestRatio >= APP_CONFIG.monsterOneRMBodyweight;
}
function hasOverSixSameExercise() {
  const counts = new Map();
  for (const set of state.sets) {
    const key = `${dayKey(new Date(set.date))}|${set.muscleId}|${set.exercise}`;
    counts.set(key, (counts.get(key) || 0) + 1);
    if (counts.get(key) > 6) return true;
  }
  return false;
}
function legsBreakUnlocked() {
  if (!state.sets.length) return false;
  const legIds = new Set(['quads','hamstrings','glutes','calves']);
  const legDates = state.sets.filter(x => legIds.has(x.muscleId)).map(x => new Date(x.date).getTime()).filter(Number.isFinite);
  const allDates = [...state.sets.map(x => new Date(x.date).getTime()), ...state.cardioSessions.map(x => new Date(x.date).getTime())].filter(Number.isFinite);
  if (!allDates.length) return false;
  const baseline = legDates.length ? Math.max(...legDates) : Math.min(...allDates);
  const daysWithoutLegs = (Date.now() - baseline) / 86400000;
  const cutoff = Date.now() - APP_CONFIG.legRestDaysForAchievement * 86400000;
  const otherTrainingRecently = state.sets.some(x => !legIds.has(x.muscleId) && new Date(x.date).getTime() >= cutoff) || state.cardioSessions.some(x => new Date(x.date).getTime() >= cutoff);
  return daysWithoutLegs >= APP_CONFIG.legRestDaysForAchievement && otherTrainingRecently;
}
function armsOnlyWorkout() {
  const armIds = new Set(['biceps','triceps','forearms']);
  const byDay = new Map();
  state.sets.forEach(set => {
    const key = dayKey(new Date(set.date));
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(set);
  });
  return [...byDay.values()].some(daySets => daySets.length > 0 && daySets.every(set => armIds.has(set.muscleId)));
}
function trainingDateValues() {
  return [...state.sets.map(x => x.date), ...state.cardioSessions.map(x => x.date)];
}
function unusualTrainingTime() {
  return trainingDateValues().some(value => {
    const d = new Date(value), h = d.getHours();
    return Number.isFinite(d.getTime()) && (h >= 23 || h < 7);
  });
}
function fridayOrSaturdayTraining() {
  return trainingDateValues().some(value => {
    const d = new Date(value), day = d.getDay(), h = d.getHours();
    return Number.isFinite(d.getTime()) && ((day === 5 && h >= 17) || (day === 6 && h < 12));
  });
}
function achievementDefs() {
  const days = streakCount();
  const creatineDays = creatineStreak();
  const totalWorkouts = workoutCount();
  const highVolume = Object.values(dayTonnageMap()).some(v => v >= APP_CONFIG.highVolumeTonnageKg);
  const cardioDone = state.cardioSessions.length > 0;
  const weightEntered = state.sets.some(x => Number(x.weight) > 0 || Number(x.oneRM) > 0);
  const defs = [
    {id:'first',icon:'🌱',name:'Подснежник',desc:'Сохрани первую тренировку.',rarity:'common',ok:state.sets.length>0},
    {id:'everything_will_work_out',icon:'🧭',name:'Всё получится',desc:'Без лишнего шума. Просто иди к цели.',rarity:'epic',ok:!!state.returnedAfterReset || totalWorkouts>=RETURN_ACHIEVEMENT_WORKOUTS,stage:state.returnedAfterReset?'Возвращение после полного сброса':`${RETURN_ACHIEVEMENT_WORKOUTS} тренировок`},
    {id:'first_weight',icon:'🏋️',name:'Одной ногой в Олимпии',desc:'Запиши первый рабочий вес или расчётный 1RM.',rarity:'common',ok:weightEntered},
    {id:'weight_gain',icon:'📈',name:'Набор веса',desc:'Зафиксируй увеличение относительно предыдущего замера.',rarity:'uncommon',ok:hasWeightGain()},
    {id:'tonnage',icon:'🥞',name:'Блинный вор',desc:'Набери 5 000 кг суммарного тоннажа за тренировочный день.',rarity:'rare',ok:Object.values(dayTonnageMap()).some(v=>v>=5000)},
    {id:'monster',icon:'👹',name:'Да ты монстр',desc:`Достигни ранга ${RANKS[APP_CONFIG.monsterMinRank].name} или 1RM ≥ ${APP_CONFIG.monsterOneRMBodyweight}× веса тела.`,rarity:'epic',ok:monsterUnlocked()},
    {id:'cardio',icon:'🏃',name:'Кардио есть — характер тоже',desc:`Отметь кардио-сессию или набери ${fmt(APP_CONFIG.highVolumeTonnageKg)} кг тоннажа за день.`,rarity:'uncommon',ok:cardioDone||highVolume},
    {id:'workouts10',icon:'🎟️',name:'Железная прописка',desc:'Заверши 10 тренировочных дней.',rarity:'uncommon',stage:'10 тренировок',ok:totalWorkouts>=10},
    {id:'workouts25',icon:'🏆',name:'Железная прописка · VIP',desc:'Заверши 25 тренировочных дней.',rarity:'epic',stage:'25 тренировок',ok:totalWorkouts>=25},
    {id:'over6',icon:'♾️',name:'Бро, ну ещё один подход',desc:'Сделай больше 6 подходов одного упражнения за день.',rarity:'rare',ok:hasOverSixSameExercise()},
    {id:'legsBreak',icon:'🦵',name:'День ног отменён',desc:`14 дней без ног при наличии других тренировок.`,rarity:'secret',ok:legsBreakUnlocked()},
    {id:'legs',icon:'🦿',name:'Донт скип лег дей',desc:'Запиши упражнение на ноги.',rarity:'common',ok:state.sets.some(x=>['quads','hamstrings','glutes','calves'].includes(x.muscleId))},
    {id:'creatine7',icon:'💧',name:'Креатиновый календарь',desc:'Отмечай креатин 7 дней подряд.',rarity:'uncommon',stage:'7 дней',ok:creatineDays>=7},
    {id:'creatine30',icon:'🧪',name:'Креатиновый марафон',desc:'Отмечай креатин 30 дней подряд.',rarity:'epic',stage:'30 дней',ok:creatineDays>=30},
    {id:'night',icon:'🌙',name:'Ночной рейд',desc:'Запиши тренировку до 07:00 или начиная с 23:00.',rarity:'secret',ok:unusualTrainingTime()},
    {id:'armsOnly',icon:'💪',name:'Бицепс ради бицепса',desc:'Проведи тренировочный день только на руки.',rarity:'rare',ok:armsOnlyWorkout()},
    {id:'streak7',icon:'🔥',name:'Памятник себе нерукотворный',desc:'Поддерживай серию 7 дней.',rarity:'uncommon',stage:'7 дней',ok:days>=7},
    {id:'streak14',icon:'🗿',name:'Памятник себе нерукотворный · II',desc:'Поддерживай серию 14 дней.',rarity:'rare',stage:'14 дней',ok:days>=14},
    {id:'streak30',icon:'⚡',name:'Памятник себе нерукотворный · III',desc:'Поддерживай серию 30 дней.',rarity:'epic',stage:'30 дней',ok:days>=30},
    {id:'specialTime',icon:'📅',name:'Сорян, я в зале',desc:'Тренируйся в пятницу вечером или в субботу утром.',rarity:'secret',ok:fridayOrSaturdayTraining()},
    {id:'reps',icon:'🔁',name:'Марафон повторений',desc:'Запиши подход на 20 или больше повторений.',rarity:'common',ok:state.sets.some(x=>x.reps>=20)},
    {id:'delete',icon:'🗑️',name:'Анти-отказ',desc:'Удали хотя бы один записанный подход.',rarity:'common',ok:!!state.deletedOnce},
    {id:'streak',icon:'🐦',name:'Железный Дуолинго',desc:'Серия тренировок достигла 7 дней.',rarity:'uncommon',ok:days>=7},
    {id:'olympia',icon:'👑',name:'Бог Олимпии',desc:'Выведи хотя бы одну мышечную группу на ранг Олимпия.',rarity:'epic',ok:MUSCLES.some(m=>rankForMuscle(m.id)===6)},
    {id:'creatine',icon:'💦',name:'Водяной',desc:'Отметь креатин 7 дней подряд.',rarity:'uncommon',ok:creatineDays>=7}
  ];
  return defs;
}
function checkAchievements({notify = true} = {}) {
  const old = new Set(state.achievements || []);
  const newlyUnlocked = achievementDefs().filter(a => a.ok && !old.has(a.id));
  if (!newlyUnlocked.length) return false;
  const now = new Date().toISOString();
  newlyUnlocked.forEach(a => {
    old.add(a.id);
    state.achievementDates[a.id] = now;
  });
  state.achievements = [...old];
  if (old.has('everything_will_work_out')) {
    state.returnedAfterReset = false;
    try { localStorage.removeItem(RETURN_AFTER_RESET_KEY); } catch (error) { console.warn('Не удалось очистить маркер возвращения:', error); }
  }
  persist();
  if (notify) newlyUnlocked.forEach(a => showToast(`🏆 Ачивка получена: ${a.name}`));
  return true;
}
function renderAchievements() {
  const defs = achievementDefs();
  const unlocked = new Set(state.achievements || []);
  const earnedCount = defs.filter(a => unlocked.has(a.id)).length;
  const countNode = $('#achievementProgress');
  if (countNode) countNode.textContent = `${earnedCount} / ${defs.length} открыто`;
  const rarityFilter = $('#achievementFilter')?.value || 'all';
  const visible = defs.filter(a => rarityFilter === 'all' || a.rarity === rarityFilter);
  const names = {common:'Обычная',uncommon:'Необычная',rare:'Редкая',epic:'Эпическая',secret:'Секретная'};
  $('#achievementList').innerHTML = visible.map(a => {
    const earned = unlocked.has(a.id);
    const secretHidden = a.rarity === 'secret' && !earned;
    const name = secretHidden ? '???' : a.name;
    const description = secretHidden ? 'Секретная ачивка. Условие скрыто.' : (earned ? `${a.desc}${a.stage ? ` · ${a.stage}` : ''}` : a.desc);
    const stamp = earned ? `ОТКРЫТО${state.achievementDates[a.id] ? ` · ${new Date(state.achievementDates[a.id]).toLocaleDateString('ru-RU')}` : ''}` : 'ЗАКРЫТО';
    const icon = secretHidden ? '🔒' : a.icon;
    return `<article class="achievement rarity-${a.rarity} ${earned?'earned':''} ${secretHidden?'secret-hidden':''}" aria-label="${secretHidden?'Секретная ачивка':escapeHtml(name)}"><span class="achievement-icon">${icon}</span><div class="achievement-copy"><b>${escapeHtml(name)}</b><small>${escapeHtml(description)}</small><em>${names[a.rarity]} · ${stamp}</em></div></article>`;
  }).join('') || '<p class="muted">В этой категории пока пусто.</p>';
}
function renderExtras() {
  const streak = streakCount();
  const status = streak>=14?'Тренер сам у тебя списывает':streak>=7?'Железный киборг':streak>=5?'Машина пошла':streak>=3?'Красавчик!':streak===2?'Мда, размялся':streak===1?'Ну, слабо...':'Диванный воин';
  $('#streakValue').textContent = streak;
  $('#streakStatus').textContent = status;
  const trainingDays = new Set(workoutDays());
  const days = Array.from({length:35},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(34-i));const k=dayKey(d);const done=trainingDays.has(k);return `<i class="heat-day ${done?'done':''}" title="${k}">${done?'🔥':''}</i>`}).join('');
  $('#workoutCalendar').innerHTML = days;
  $('#bodyWeight').value = state.profile.currentWeight == null ? '' : state.profile.currentWeight;
  $('#athleteName').value = state.profile.name || '';
  $('#athleteAge').value = state.profile.age == null ? '' : state.profile.age;
  renderAthletePass();
  renderWeightHistory();
  $('#creatineDose').value = state.creatine.dose;
  $('#creatineTime').value = state.creatine.reminder;
  $('#creatineEnabled').checked = !!state.creatine.enabled;
  const today=dayKey(),taken=state.creatine.days.includes(today);
  $('#creatineToday').textContent=taken?'✓ Выпито сегодня':`Выпил ${state.creatine.dose}г сегодня`;
  $('#creatineToday').classList.toggle('done',taken);
  renderAchievements();
}
function ageStatus(age) {
  if (!Number.isInteger(Number(age)) || Number(age) <= 0) return 'возраст не указан';
  if (Number(age) < 20) return 'молодой реактор';
  if (Number(age) <= 29) return 'прайм';
  return 'колени уже предупреждают';
}
function renderAthletePass() {
  const profile = state.profile;
  const name = profile.name.trim() || 'НОВЫЙ АТЛЕТ';
  $('#passDisplayName').textContent = name;
  $('#passAgeStatus').textContent = profile.age ? `${profile.age} · (${ageStatus(profile.age)})` : ageStatus(null);
  $('#passWeight').textContent = profile.currentWeight == null ? 'Вес не указан' : `${fmt(profile.currentWeight)} кг`;
  $('#ageStatus').textContent = profile.age ? `Статус: ${ageStatus(profile.age)}` : 'Укажи возраст, чтобы получить статус атлета.';
}
function renderWeightHistory() {
  const target = $('#weightHistoryList');
  if (!target) return;
  const history = [...(state.profile.weightHistory || [])].slice().reverse().slice(0,6);
  target.innerHTML = history.length ? history.map(item => `<div class="weight-history-row"><span>${new Date(item.date).toLocaleDateString('ru-RU',{day:'2-digit',month:'short',year:'numeric'})}</span><strong>${fmt(item.value)} кг</strong></div>`).join('') : '<p class="muted">История замеров появится после первого ввода веса.</p>';
}
let undoDeleteTimer = null;
function deleteSet(id) {
  const index = state.sets.findIndex(x => x.id === id);
  if (index < 0) return;
  const [removed] = state.sets.splice(index, 1);
  state.deletedOnce = true;
  if (!persist()) { state.sets.splice(index, 0, removed); return; }
  checkAchievements({notify:true});
  renderAll();
  showToast('Подход удалён. История пересчитана.');
  const undoToast = $('#undoToast');
  undoToast.replaceChildren(document.createTextNode('Подход удалён · '));
  const undo = document.createElement('button');
  undo.type = 'button'; undo.className = 'toast-undo'; undo.textContent = 'Вернуть';
  undoToast.appendChild(undo);
  undoToast.hidden = false;
  undo.addEventListener('click', () => {
    clearTimeout(undoDeleteTimer);
    state.sets.push(removed);
    persist(); renderAll();
    undoToast.hidden = true;
    showToast('Подход возвращён');
  }, {once:true});
  clearTimeout(undoDeleteTimer);
  undoDeleteTimer = setTimeout(() => { undoToast.hidden = true; }, 4000);
}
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
$('#athleteName').addEventListener('change', e => {
  state.profile.name = String(e.target.value || '').trim().slice(0,40);
  persist(); renderAthletePass();
});
$('#athleteAge').addEventListener('change', e => {
  const age = Number(e.target.value);
  state.profile.age = Number.isInteger(age) && age > 0 && age <= 120 ? age : null;
  persist(); renderAthletePass();
});
$('#bodyWeight').addEventListener('change', e => {
  const value = Number(e.target.value);
  if (e.target.value.trim() === '' || !Number.isFinite(value) || value <= 0) {
    state.profile.currentWeight = null;
    state.profile.bodyWeight = 80;
  } else {
    const rounded = Math.round(value * 10) / 10;
    state.profile.currentWeight = rounded;
    state.profile.bodyWeight = rounded;
    const history = state.profile.weightHistory || (state.profile.weightHistory = []);
    if (history.length === 0 || history[history.length-1].value !== rounded) history.push({date:new Date().toISOString(),value:rounded});
  }
  persist(); checkAchievements({notify:true}); renderAll();
});
$('#exerciseSearch').addEventListener('input',renderExerciseOptions);
$('#exerciseFilter').addEventListener('change',renderExerciseOptions);
$('#achievementFilter').addEventListener('change', renderAchievements);
$('#checkComebackAchievement').addEventListener('click', () => {
  const before = new Set(state.achievements || []);
  const unlocked = checkAchievements({ notify: true });
  renderAchievements();
  if (!unlocked || before.has('everything_will_work_out')) showToast(`Проверка выполнена: нужно возвращение после сброса или ${RETURN_ACHIEVEMENT_WORKOUTS} тренировок.`);
});
$('#markCardio').addEventListener('click', () => {
  const today = dayKey();
  if (!state.cardioSessions.some(x => dayKey(new Date(x.date)) === today)) state.cardioSessions.push({id:makeId(),date:new Date().toISOString(),note:'Кардио'});
  persist(); checkAchievements({notify:true}); renderAll(); showToast('Кардио-сессия отмечена');
});
$('#creatineToday').addEventListener('click',()=>{const k=dayKey();if(!state.creatine.days.includes(k))state.creatine.days.push(k);persist();checkAchievements();renderAll();showToast('💧 Креатин отмечен!');});$('#creatineDose').addEventListener('change',e=>{state.creatine.dose=Math.max(.1,Number(e.target.value)||5);persist();renderAll();});$('#creatineTime').addEventListener('change',e=>{state.creatine.reminder=e.target.value;persist();});$('#creatineEnabled').addEventListener('change',async e=>{state.creatine.enabled=e.target.checked;persist();if(e.target.checked&&'Notification'in window&&Notification.permission==='default')await Notification.requestPermission();maybeCreatineReminder();});$('#healthConnect').addEventListener('click',()=>showToast('Samsung Health: потребуется Android Health Connect + Capacitor Bridge.'));$('#shareWorkout').addEventListener('click',()=>{const text=state.sets.slice(-30).map(x=>`${muscleById(x.muscleId).name}: ${x.exercise} — ${x.weight}×${x.reps} (1RM ${fmt(x.oneRM||0)} кг)`).join('\n');navigator.clipboard?.writeText(text).then(()=>showToast('Тренировка скопирована')).catch(()=>showToast('Не удалось скопировать'));});
$('#fullResetStart').addEventListener('click', openFullResetModal);
$('#resetProceed').addEventListener('click', () => {
  $('#resetStepOne').hidden = true;
  $('#resetStepTwo').hidden = false;
  $('#resetConfirm').focus({ preventScroll: true });
});
$('#resetBack').addEventListener('click', () => {
  $('#resetStepTwo').hidden = true;
  $('#resetStepOne').hidden = false;
  $('#resetProceed').focus({ preventScroll: true });
});
$('#resetConfirm').addEventListener('click', performFullReset);
$$('[data-reset-cancel]').forEach(button => button.addEventListener('click', closeFullResetModal));
$('#fullResetModal').addEventListener('click', event => {
  if (event.target === $('#fullResetModal')) closeFullResetModal();
});
$('#importData').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', event => {
  importData(event.target.files && event.target.files[0]);
  event.target.value = '';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (!$('#fullResetModal').hidden) closeFullResetModal();
    else if ($('#rankupOverlay').classList.contains('open')) $('#closeRankup').click();
    else if ($('#muscleSheet').classList.contains('open')) closeSheet();
  }
});

renderAll();
checkAchievements({notify:false});
renderAll();
maybeCreatineReminder();
switchMapSide(activeMapSide);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('PWA service worker unavailable:', error)));
}
