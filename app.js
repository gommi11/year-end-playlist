const $ = (id) => document.getElementById(id);
const cfg = window.PARTY_CONFIG || {};
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
let hint = ""; // 다른 알림이 없을 때 계속 보일 안내
const notice = (t) => { t = t || hint; $("notice").textContent = t; $("notice").hidden = !t; };

// 방 주소: 링크를 아는 사람만 같은 목록을 봅니다.
let room = location.hash.slice(1);
if (!/^[a-z0-9]{16,64}$/.test(room)) {
  if (!localStorage.partyRoom) hint = "새 목록을 만들었어요. 친구가 만든 목록에 넣으려면 받은 초대 링크로 열어주세요.";
  room = localStorage.partyRoom || [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
  history.replaceState(null, "", "#" + room);
}
localStorage.partyRoom = room;
addEventListener("hashchange", () => location.reload());
const base = `${(cfg.databaseUrl || "").replace(/\/$/, "")}/rooms/${room}/songs`;
let songs = {};

// 새로고침해도 이어서 틀 수 있게 이 방의 재생 상태를 저장합니다.
const saveKey = "party-" + room;
let saved = {};
try { saved = JSON.parse(localStorage[saveKey]) || {}; } catch {}
const save = (part) => { saved = { ...saved, ...part }; localStorage[saveKey] = JSON.stringify(saved); };

const thumb = (id) => { const i = el("img"); i.src = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`; i.alt = ""; return i; };

function renderSongs() {
  const list = Object.entries(songs).sort((a, b) => b[1].at - a[1].at);
  $("count").textContent = list.length; $("empty").hidden = list.length > 0;
  $("songs").replaceChildren(...list.map(([id, s]) => {
    const li = el("li"), d = el("div"), del = el("button", "삭제");
    d.append(el("div", `${s.artist} – ${s.title}`));
    if (s.by === localStorage.partyName) d.append(el("div", "내 추천", "dim")); // 다른 사람 이름은 숨깁니다
    del.setAttribute("aria-label", `${s.title} 삭제`);
    del.onclick = async () => {
      if (!confirm(`'${s.title}'을(를) 목록에서 뺄까요?`)) return;
      try { if (!(await fetch(`${base}/${id}.json`, { method: "DELETE" })).ok) throw 0; }
      catch { alert("삭제하지 못했어요. 다시 시도해주세요."); }
    };
    li.append(thumb(s.videoId), d, del); return li;
  }));
  syncQueue();
}

function connect() {
  const es = new EventSource(base + ".json");
  const apply = (e, merge) => {
    const { path, data } = JSON.parse(e.data), [id, field] = path.split("/").filter(Boolean);
    if (!id) songs = merge ? { ...songs, ...data } : data || {};
    else if (field) { if (songs[id]) songs[id][field] = data; }
    else songs[id] = merge ? { ...songs[id], ...data } : data;
    for (const k in songs) if (!songs[k]) delete songs[k];
    notice(""); restore(); renderSongs();
  };
  es.addEventListener("put", (e) => apply(e, false));
  es.addEventListener("patch", (e) => apply(e, true));
  es.addEventListener("cancel", () => notice("목록을 읽을 권한이 없어요. Firebase 규칙을 확인해주세요."));
  es.onerror = () => {
    notice("목록 서버에 연결하지 못했어요. 인터넷과 Firebase 설정을 확인해주세요.");
    if (es.readyState === EventSource.CLOSED) setTimeout(connect, 5000);
  };
}

// 검색
async function yt(path, params) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key: cfg.youtubeApiKey })}`);
  const j = await r.json().catch(() => null);
  if (!j) throw new Error("유튜브가 잠시 응답하지 않아요. 조금 뒤에 다시 해주세요.");
  if (!r.ok) {
    const why = j.error?.errors?.[0]?.reason || "";
    throw new Error(/quota|rateLimit/i.test(why) || r.status === 429 ? "오늘 쓸 수 있는 검색 횟수를 다 썼어요. 내일 다시 해주세요." : `유튜브 검색에 실패했어요. API 키 설정을 확인해주세요. (${why || r.status})`);
  }
  return j;
}
async function search(artist, title) {
  const s = await yt("search", { part: "snippet", q: `${artist} ${title}`, type: "video", videoEmbeddable: "true", maxResults: 50, regionCode: "KR" });
  const ids = (s.items || []).map((i) => i.id.videoId).filter(Boolean);
  if (!ids.length) return [];
  const v = await yt("videos", { part: "snippet,statistics,status,contentDetails", id: ids.join(",") });
  const by = Object.fromEntries((v.items || []).map((x) => [x.id, x]));
  return PartyPick.rank(ids.map((i) => by[i]).filter(Boolean), artist, title);
}
$("by").value = localStorage.partyName || "";
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const artist = $("artist").value.trim(), title = $("title").value.trim(), by = $("by").value.trim();
  const blank = !by ? "by" : !artist ? "artist" : !title ? "title" : "";
  if (blank) { $("status").textContent = { by: "내 이름을 입력해주세요.", artist: "가수를 입력해주세요.", title: "제목을 입력해주세요." }[blank]; $(blank).focus(); return; }
  if (localStorage.partyName !== by) { localStorage.partyName = by; renderSongs(); }
  $("find").disabled = true; $("results").replaceChildren(); $("status").textContent = "찾는 중…";
  try {
    const found = await search(artist, title), best = found[0];
    $("status").textContent = !best ? "찾지 못했어요. 철자를 바꾸거나 영어 이름으로 해보세요."
      : best.tier === 0 ? "공식 영상을 찾았어요." : best.tier === 1 ? "공식 영상이 없어서 조회수가 가장 높은 영상을 골랐어요."
      : "딱 맞는 영상이 없어요. 아래에서 맞는 걸 골라주세요.";
    $("results").replaceChildren(...found.slice(0, 5).map((r, i) => {
      const li = el("li"), d = el("div"), b = el("button", "추가", i === 0 && r.tier < 2 ? "main" : "");
      d.append(el("div", r.videoTitle), el("div", `${r.channel}${r.official ? " · 공식" : ""} · 조회수 ${r.views.toLocaleString("ko-KR")}`, "dim"));
      b.onclick = () => add({ artist, title, by, videoId: r.videoId, channel: r.channel.slice(0, 200), at: Date.now() });
      li.append(thumb(r.videoId), d, b); return li;
    }));
  } catch (err) { $("status").textContent = err instanceof TypeError ? "인터넷 연결을 확인해주세요." : err.message; }
  $("find").disabled = false;
};
async function add(song) {
  const url = `${base}/${song.videoId}.json`, done = "이미 있는 곡이에요.";
  if (Object.values(songs).some((s) => s.videoId === song.videoId)) { $("status").textContent = done; return; }
  const busy = (on) => [$("find"), ...$("results").querySelectorAll("button")].forEach((b) => (b.disabled = on));
  busy(true);
  try {
    // 영상 ID가 키라서 같은 곡은 하나뿐이고, 이미 있으면 규칙이 덮어쓰기를 거부합니다.
    const r = await fetch(url, { method: "PUT", body: JSON.stringify(song) });
    if (r.ok) {
      if (hint) { hint = ""; notice(""); }
      $("results").replaceChildren(); $("artist").value = $("title").value = "";
      $("status").textContent = `'${song.title}' 추가했어요.`; $("artist").focus();
    } else if (await (await fetch(url)).json().then((s) => s?.videoId)) $("status").textContent = done;
    else throw 0;
  } catch { $("status").textContent = "추가하지 못했어요. 다시 시도해주세요."; }
  busy(false);
}

// 재생
let player, queue = [], known = new Set(), current = null, playing = false, revealed = false;
let failed = new Set(), errorTimer, ready = false, restored = false, resume = false;
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function refill() {
  queue = shuffle(Object.keys(songs)); known = new Set(queue);
  if (queue.length > 1 && queue[0] === current?.id) queue.push(queue.shift());
}
function syncQueue() {
  if (!playing) return;
  queue = queue.filter((id) => songs[id]);
  for (const id in songs) if (!known.has(id)) { known.add(id); queue.splice(Math.floor(Math.random() * (queue.length + 1)), 0, id); }
  savePlay(); showNow();
}
const savePlay = () => save({ current: current?.id, queue, known: [...known] });
const startLabel = () => { if (ready) $("start").textContent = resume ? "이어서 재생" : "랜덤재생"; };
function restore() { // 목록을 처음 받았을 때 한 번만
  if (restored) return;
  restored = true;
  queue = (saved.queue || []).filter((id) => songs[id]); known = new Set(saved.known);
  if (songs[saved.current]) current = { id: saved.current, ...songs[saved.current] };
  resume = !!current || queue.length > 0;
  startLabel(); showNow();
}
function showNow() {
  if (!current) return;
  const hide = $("guess").checked && !revealed;
  $("now").textContent = `${current.artist} – ${current.title}`;
  $("who").textContent = hide ? "누가 골랐을까요?" : `${current.by}의 추천곡`;
  $("reveal").hidden = !hide; $("left").textContent = `이번 바퀴에 ${queue.length}곡 남았어요`;
}
function next() {
  clearTimeout(errorTimer);
  if (!queue.length) refill();
  if (!queue.length) { player.stopVideo(); playing = false; current = null; savePlay(); $("start").disabled = false; $("next").disabled = true; $("reveal").hidden = true; $("now").textContent = "아직 곡이 없어요"; $("who").textContent = $("left").textContent = ""; return; }
  const id = queue.shift(); current = { id, ...songs[id] }; revealed = false;
  savePlay(); showNow(); player.loadVideoById(current.videoId);
}
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("player", { playerVars: { playsinline: 1, rel: 0 }, events: {
    onReady: () => { ready = true; $("start").disabled = false; startLabel(); },
    onStateChange: (e) => { if (e.data === YT.PlayerState.PLAYING) failed.delete(current?.id); if (e.data === YT.PlayerState.ENDED && playing) next(); },
    onError: () => {
      if (!playing) return;
      clearTimeout(errorTimer); failed.add(current.id);
      const ids = Object.keys(songs);
      if (ids.length && ids.every((id) => failed.has(id))) { playing = false; $("start").disabled = false; $("next").disabled = true; notice("재생할 수 있는 곡이 없어요. 인터넷 연결을 확인해주세요."); }
      else errorTimer = setTimeout(next, 800);
    },
  } });
};
let lock;
async function keepAwake() { try { if (playing && document.visibilityState === "visible") lock = await navigator.wakeLock?.request("screen"); } catch {} }
document.addEventListener("visibilitychange", keepAwake);
$("start").onclick = () => { if (!Object.keys(songs).length) { $("now").textContent = "먼저 곡을 모아주세요"; return; } playing = true; failed = new Set(); hint = ""; notice(""); $("start").disabled = true; $("next").disabled = false;
  if (resume) syncQueue(); else refill();
  if (resume && songs[current?.id]) player.loadVideoById(current.videoId); else next();
  resume = false; startLabel(); keepAwake(); };
$("next").onclick = next;
$("reveal").onclick = () => { revealed = true; showNow(); };
$("guess").checked = localStorage.partyGuess !== "off"; // 맞히기 게임이 기본
$("guess").onchange = () => { localStorage.partyGuess = $("guess").checked ? "on" : "off"; showNow(); };

function tab(party) {
  save({ party });
  $("collect").hidden = party; $("party").hidden = !party;
  $("tabCollect").setAttribute("aria-pressed", !party); $("tabParty").setAttribute("aria-pressed", party);
  if (party && !window.YT && !$("ytapi")) {
    $("start").disabled = true; $("start").textContent = "플레이어 준비 중…";
    const s = el("script"); s.id = "ytapi"; s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { s.remove(); notice("유튜브 플레이어를 불러오지 못했어요. 파티 재생을 다시 눌러주세요."); };
    document.head.append(s);
  }
}
$("tabCollect").onclick = () => tab(false); $("tabParty").onclick = () => tab(true);
$("share").onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); $("share").textContent = "복사했어요"; setTimeout(() => ($("share").textContent = "친구 초대 링크 복사"), 2000); }
  catch { prompt("이 링크를 친구에게 보내세요", location.href); }
};

if (saved.party) tab(true);
if (hint) notice("");
if (cfg.youtubeApiKey && cfg.databaseUrl) connect();
else { notice("아직 설정 전이에요. config.js에 유튜브 API 키와 Firebase 주소를 넣어주세요."); $("find").disabled = true; }
