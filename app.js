const $ = (id) => document.getElementById(id);
const cfg = window.PARTY_CONFIG || {};
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
// 제목 글꼴에 없는 글자(드문 한글, 일본어, 악센트)가 하나라도 있으면 그 문장 전체를 본문 글꼴로 보여줍니다.
const ks = new TextDecoder("euc-kr"), tall = new Set("–—‘’“”…");
for (let i = 32; i < 127; i++) if (i !== 96) tall.add(String.fromCharCode(i));
for (let a = 0xb0; a < 0xc9; a++) for (let b = 0xa1; b < 0xff; b++) tall.add(ks.decode(new Uint8Array([a, b]))); // 자주 쓰는 한글 2,350자
const isEmoji = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/u; // 이모지는 어느 글꼴이든 기기 것으로 나옵니다
const big = (id, t) => { t = t.normalize("NFC"); $(id).textContent = t; $(id).classList.toggle("plain", [...t].some((c) => !tall.has(c) && !isEmoji.test(c))); };
const say = (t, cls = "") => { $("status").textContent = t; $("status").className = cls; };
let hint = ""; // 다른 알림이 없을 때 계속 보일 안내
const notice = (t) => { t = t || hint; $("notice").textContent = t; $("notice").hidden = !t; };

// 배경 효과: 들어올 때마다 눈이나 별 중 하나
const rnd = (a, b) => a + Math.random() * (b - a);
$("sky").className = Math.random() < 0.5 ? "snow" : "stars";
$("sky").append(...Array.from({ length: innerWidth < 900 ? 40 : 80 }, () => {
  const i = el("i"), snow = $("sky").className === "snow", d = snow ? rnd(12, 26) : rnd(3, 7);
  const v = { x: `${rnd(0, 100)}%`, y: `${rnd(0, 98)}%`, s: `${snow ? 2 * Math.round(rnd(2, 5)) : 5 * Math.round(rnd(2, 4))}px`, d: `${d}s`, w: `${-rnd(0, d)}s` };
  for (const k in v) i.style.setProperty("--" + k, v[k]);
  return i;
}));

// 방 주소: 링크를 아는 사람만 같은 목록을 봅니다.
let room = location.hash.slice(1), bare = false; // bare: 방 코드 없이 주소만 연 경우
if (!/^[a-z0-9]{16,64}$/.test(room)) {
  bare = !!localStorage.partyRoom;
  if (!bare) hint = "새 목록을 만들었어요. 친구가 만든 목록에 넣으려면 받은 초대 링크로 열어주세요.";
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

// 이름에 이모지를 더하거나 바꿔도 같은 사람으로 봅니다
const person = (name) => { const n = [...(name || "")].filter((c) => !isEmoji.test(c)).join("").trim(); return n || name || ""; };
// 한 곡을 고른 사람들. 첫 사람은 곡에, 겹친 사람은 also에 저장됩니다.
const picks = (s) => [{ path: "", by: s.by, note: s.note }, ...Object.entries(s.also || {}).map(([k, a]) => ({ path: `also/${k}/`, by: a.by, note: a.note }))];
const myPick = (s) => localStorage.partyName ? picks(s).find((p) => person(p.by) === person(localStorage.partyName)) : null;
const urlPath = (p) => p.split("/").map(encodeURIComponent).join("/");

function renderSongs() {
  const list = Object.entries(songs).sort((a, b) => b[1].at - a[1].at);
  $("count").textContent = $("badge").textContent = list.length; $("badge").hidden = !list.length; if (!current) caller(""); $("empty").hidden = list.length > 0;
  $("songs").replaceChildren(...list.map(([id, s]) => {
    const li = el("li"), d = el("div"), del = el("button", "삭제"), my = myPick(s);
    d.append(el("div", `${s.artist} – ${s.title}`));
    if (my) { // 다른 사람 이름과 메시지는 파티 때까지 숨깁니다
      const edit = el("button", my.note ? "메시지 고치기" : "메시지 쓰기");
      edit.setAttribute("aria-label", `${s.title} ${edit.textContent}`); edit.onclick = () => openNote(id);
      d.append(el("div", "내 추천", "mine")); if (my.note) d.append(el("div", my.note, "mynote")); d.append(edit);
    }
    del.setAttribute("aria-label", `${s.title} 삭제`);
    del.onclick = async () => {
      if (!confirm(`'${s.title}'을(를) 목록에서 뺄까요?`)) return;
      try { if (!(await remove(id)).ok) throw 0; }
      catch { alert("삭제하지 못했어요. 다시 시도해주세요."); }
    };
    li.append(thumb(s.videoId), d, del); return li;
  }));
  syncQueue();
}

// 같이 고른 사람이 있으면 내 추천만 빼고 곡은 남깁니다
function remove(id) {
  const my = myPick(songs[id]), other = picks(songs[id])[1];
  if (my?.path) return fetch(`${base}/${id}/${urlPath(my.path.slice(0, -1))}.json`, { method: "DELETE" });
  if (my && other) return fetch(`${base}/${id}.json`, { method: "PATCH", body: JSON.stringify({ by: other.by, note: other.note || null, [other.path.slice(0, -1)]: null }) });
  return fetch(`${base}/${id}.json`, { method: "DELETE" });
}

function setIn(o, keys, v) { // null이면 지우고, 빈 묶음도 지웁니다
  const [k, ...rest] = keys;
  if (rest.length) { o[k] = { ...o[k] }; setIn(o[k], rest, v); if (!Object.keys(o[k]).length) delete o[k]; }
  else if (v === null) delete o[k]; else o[k] = v;
}

function connect() {
  const es = new EventSource(base + ".json");
  const apply = (e, merge) => {
    const { path, data } = JSON.parse(e.data), at = path.split("/").filter(Boolean);
    const set = (keys, v) => { if (keys.length < 2 || songs[keys[0]]) setIn(songs, keys, v); };
    if (merge) for (const k in data) set([...at, ...k.split("/")], data[k]);
    else if (at.length) set(at, data);
    else songs = data || {};
    if (bare && !Object.keys(songs).length) hint = "아직 비어 있는 목록이에요. 친구가 만든 목록에 넣으려면 받은 초대 링크로 열어주세요.";
    bare = false; notice(""); restore(); renderSongs();
  };
  es.addEventListener("put", (e) => apply(e, false));
  es.addEventListener("patch", (e) => apply(e, true));
  es.addEventListener("cancel", () => notice("목록을 읽을 권한이 없어요. Firebase 규칙을 확인해주세요."));
  es.onerror = () => {
    notice("목록 서버에 연결하지 못했어요. 인터넷과 Firebase 설정을 확인해주세요.");
    if (es.readyState === EventSource.CLOSED) setTimeout(connect, 5000);
  };
}

// 이모지 고르기: 누른 칸 바로 아래에 열립니다
const emos = el("div", null, "emos");
emos.append(...["🎄", "⛄", "❄️", "🎅", "🎁", "🔔", "✨", "🥂", "🍰", "🍓", "🎵", "🍀", "🌙", "⭐", "🐰", "🐻", "🐱", "🐶", "🐥", "🐧", "🦊", "💖", "💌", "🥰", "😎", "🤫", "😂", "😭"].map((e) => { const b = el("button", e); b.type = "button"; return b; }));
let emoFor;
function closeEmos() { emoFor?.setAttribute("aria-expanded", "false"); emoFor = null; emos.remove(); }
document.querySelectorAll(".emo").forEach((b) => (b.onclick = () => {
  const again = emoFor === b; closeEmos();
  if (!again) { emoFor = b; b.setAttribute("aria-expanded", "true"); b.closest(".fld").after(emos); }
}));
emos.onclick = (e) => {
  const input = $(emoFor.dataset.for), t = e.target.textContent;
  if (e.target === emos || input.value.length + t.length > input.maxLength) return;
  input.setRangeText(t, input.selectionStart, input.selectionEnd, "end"); // 커서가 있던 자리에 넣음
};

// 내 메시지 쓰기/고치기
let noteId;
function openNote(id) {
  closeEmos(); noteId = id; $("noteFor").textContent = songs[id].title; $("noteEdit").value = myPick(songs[id])?.note || ""; $("noteMsg").textContent = ""; $("noteBox").showModal();
}
$("noteCancel").onclick = () => $("noteBox").close();
$("noteForm").onsubmit = async (e) => {
  e.preventDefault();
  const note = $("noteEdit").value.trim(), save = e.submitter || $("noteForm").querySelector(".main");
  save.disabled = true;
  try {
    if (!(await fetch(`${base}/${noteId}/${urlPath(myPick(songs[noteId]).path)}note.json`, note ? { method: "PUT", body: JSON.stringify(note) } : { method: "DELETE" })).ok) throw 0;
    $("noteBox").close();
  } catch { $("noteMsg").textContent = "저장하지 못했어요. 다시 시도해주세요."; }
  save.disabled = false;
};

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
  const one = !artist || !title; // 하나만 넣으면 음악 영상 중에서 찾습니다
  const s = await yt("search", { ...(one && { videoCategoryId: "10" }), part: "snippet", q: `${artist} ${title}`.trim(), type: "video", videoEmbeddable: "true", maxResults: 50, regionCode: "KR" });
  const ids = (s.items || []).map((i) => i.id.videoId).filter(Boolean);
  if (!ids.length) return [];
  const v = await yt("videos", { part: "snippet,statistics,status,contentDetails", id: ids.join(",") });
  const by = Object.fromEntries((v.items || []).map((x) => [x.id, x]));
  return PartyPick[one ? "rankOne" : "rank"](ids.map((i) => by[i]).filter(Boolean), artist, title);
}
$("by").value = localStorage.partyName || "";
// 이름은 한 번 정하면 이 기기에서 바꿀 수 없습니다
const lockName = () => { const on = !!(localStorage.partyNameSet && localStorage.partyName); $("by").readOnly = on; document.querySelector(".emo[data-for=by]").hidden = $("nameTip").hidden = on; };
lockName();
function setName(by) {
  if ($("by").readOnly) return true;
  const known = person(by) !== person(localStorage.partyName) && Object.values(songs).some((s) => picks(s).some((p) => person(p.by) === person(by)));
  if (!confirm(`${known ? "이미 누군가 쓰고 있는 이름이에요. 다른 기기에서 쓰던 내 이름이 아니면 취소하고 다르게 정해주세요.\n\n" : ""}이름을 '${by}'(으)로 정할까요? 한 번 정하면 바꿀 수 없어요.`)) { $("by").focus(); return false; }
  localStorage.partyName = by; localStorage.partyNameSet = "1"; closeEmos(); lockName(); renderSongs(); return true;
}
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const artist = $("artist").value.trim(), title = $("title").value.trim(), by = $("by").value.trim();
  const blank = !by ? "by" : !artist && !title ? "artist" : "";
  if (blank) { say({ by: "내 이름을 입력해주세요.", artist: "가수나 제목을 입력해주세요." }[blank], "bad"); $(blank).focus(); return; }
  if (!setName(by)) return;
  closeEmos(); asked = { artist, title }; $("linkForm").hidden = true; $("link").value = $("linkMsg").textContent = "";
  $("find").disabled = true; $("results").replaceChildren(); say("찾는 중…", "busy"); document.activeElement.blur();
  try {
    const found = await search(artist, title), best = found[0], one = !artist || !title;
    say(!best ? "찾지 못했어요. 철자를 바꾸거나 영어 이름으로 해보세요."
      : one ? (title ? "어떤 가수의 노래인지 골라주세요." : "듣고 싶은 노래를 골라주세요. 없으면 제목도 넣어보세요.")
      : best.tier === 0 ? "공식 영상을 찾았어요." : best.tier === 1 ? "공식 영상이 없어서 조회수가 가장 높은 영상을 골랐어요."
      : "딱 맞는 영상이 없어요. 아래에서 맞는 걸 골라주세요.", best ? "" : "bad");
    $("results").replaceChildren(...found.slice(0, one ? 10 : 5).map((r, i) => {
      const top = !one && i === 0 && r.tier < 2, li = el("li", null, top ? "best" : ""), d = el("div"), b = el("button", top ? "이 곡 추가" : "추가", top ? "main" : "");
      d.append(el("div", one ? `${r.artist} – ${r.title}` : r.videoTitle), el("div", `${r.channel}${r.official ? " · 공식" : ""} · 조회수 ${r.views.toLocaleString("ko-KR", { notation: "compact" })}`, "dim"));
      b.onclick = () => add(song(r.videoId, r.channel, r));
      li.append(thumb(r.videoId), d, b); return li;
    }));
    if (best) $("status").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  } catch (err) { say(err instanceof TypeError ? "인터넷 연결을 확인해주세요." : err.message, "bad"); }
  $("find").disabled = false; $("linkForm").hidden = false;
};
let asked; // 마지막으로 찾은 가수와 제목
const song = (videoId, channel, { artist, title }) => { // 비워둔 가수나 제목은 영상에서 채운 값
  const note = $("note").value.trim();
  return { artist: asked.artist || artist, title: asked.title || title, by: localStorage.partyName, videoId, channel: channel.slice(0, 200), at: Date.now(), ...(note && { note }) };
};
$("linkForm").onsubmit = async (e) => { // 마음에 드는 결과가 없을 때 직접 고른 영상
  e.preventDefault();
  const id = PartyPick.linkId($("link").value), msg = (t) => ($("linkMsg").textContent = t);
  if (!id) { msg("유튜브 영상 링크가 아니에요. 영상의 공유 버튼에서 링크를 복사해주세요."); return; }
  msg(""); $("linkAdd").disabled = true;
  try {
    const v = (await yt("videos", { part: "snippet,status,contentDetails", id })).items?.[0];
    if (!v) msg("영상을 찾지 못했어요. 비공개이거나 삭제된 영상일 수 있어요.");
    else if (!PartyPick.embeddable(v)) msg("이 영상은 유튜브 밖에서 재생할 수 없어요. 다른 영상을 넣어주세요.");
    else await add(song(id, v.snippet.channelTitle || "", PartyPick.fill(v, asked.artist, asked.title)));
  } catch (err) { msg(err instanceof TypeError ? "인터넷 연결을 확인해주세요." : err.message); }
  $("linkAdd").disabled = false;
};
const same = (t) => { const n = t.normalize("NFKC").toLowerCase(); return n.replace(/[^\p{L}\p{N}]/gu, "") || n; }; // 띄어쓰기와 기호 차이는 무시
const twin = (song) => songs[song.videoId] ? song.videoId : Object.keys(songs).find((id) => (same(songs[id].artist) === same(song.artist) || PartyPick.sameArtist(songs[id].artist, song.artist)) && same(songs[id].title) === same(song.title));
function added(text, cls) {
  if (hint) { hint = ""; notice(""); }
  $("results").replaceChildren(); $("linkForm").hidden = true; $("artist").value = $("title").value = $("note").value = "";
  say(text, cls); if (matchMedia("(pointer:fine)").matches) $("artist").focus();
}
async function join(id, s, song) { // 이미 있는 곡이면 나도 고른 사람으로 더합니다
  if (myPick(s)) { say("이미 내가 넣은 곡이에요."); return; }
  const key = person(song.by).replace(/[.#$[\]/\x00-\x1f\x7f]/g, "_");
  const r = await fetch(`${base}/${id}/also/${encodeURIComponent(key)}.json`, { method: "PUT", body: JSON.stringify({ by: song.by, at: song.at, note: song.note }) });
  if (!r.ok) throw 0;
  added(`찌찌뽕! '${s.title}', 누군가와 겹쳤어요. 누군지는 파티에서 밝혀져요.`, "twin");
}
async function add(song) {
  const url = `${base}/${song.videoId}.json`;
  const busy = (on) => [$("find"), $("linkAdd"), ...$("results").querySelectorAll("button")].forEach((b) => (b.disabled = on));
  busy(true);
  try {
    const id = twin(song);
    if (id) { await join(id, songs[id], song); busy(false); return; }
    // 영상 ID가 키라서 같은 곡은 하나뿐이고, 이미 있으면 규칙이 덮어쓰기를 거부합니다.
    const put = (s) => fetch(url, { method: "PUT", body: JSON.stringify(s) });
    let r = await put(song), lost = false;
    const now = r.ok ? null : await (await fetch(url)).json(); // 거의 동시에 다른 사람이 넣은 경우
    if (r.status === 401 && song.note && !now) { r = await put({ ...song, note: undefined }); lost = r.ok; } // 메시지 규칙이 아직 없는 데이터베이스
    if (r.ok) added(`'${song.title}' 추가했어요.${lost ? " 메시지는 저장하지 못했어요." : ""}`, lost ? "bad" : "");
    else if (now?.videoId) await join(song.videoId, now, song);
    else throw 0;
  } catch { say("추가하지 못했어요. 다시 시도해주세요.", "bad"); }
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
const setPlaying = (on) => { playing = on; document.body.classList.toggle("playing", on); };
function caller(state) { // 통화 화면의 발신자 칸: hidden(숨김) | shown(공개) | fail | ""(대기)
  const n = Object.keys(songs).length;
  document.body.dataset.caller = state; if (state !== "hidden" && state !== "shown") showNote([]);
  $("callerId").textContent = { hidden: "발신번호 표시제한", shown: "발신자 확인", fail: "연결하지 못했어요" }[state] || (n ? `${n}곡이 기다리고 있어요` : "아직 모인 곡이 없어요");
}
const showNote = (list) => { // 여럿이 고른 곡은 메시지도 모두 보여줍니다
  $("noteNow").replaceChildren(...list.map((t) => el("p", t))); $("noteNow").hidden = !list.length;
  document.body.classList.toggle("hasnote", !!list.length); document.body.style.setProperty("--more", Math.max(0, list.length - 1));
};
// 앱 제목 글자 모양: 곡마다 4가지 중 하나(곡 ID로 정해져서 같은 곡은 늘 같은 모양)
const mark = () => { document.body.dataset.mark = current && !$("party").hidden ? [...current.id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 4 : 0; };
function showNow() {
  if (!current) return;
  const hide = $("guess").checked && !revealed, who = picks(songs[current.id] || current), many = who.length > 1;
  big("now", current.title); $("artistNow").textContent = current.artist; caller(hide ? "hidden" : "shown"); mark();
  if (many) $("callerId").textContent += ` (${who.length}명)`;
  showNote(who.filter((p) => p.note).map((p) => many && !hide ? `${p.by}: ${p.note}` : p.note));
  document.body.style.setProperty("--left", queue.length / Math.max(1, known.size));
  big("who", hide ? "누가 골랐을까요?" : `${who.map((p) => p.by).join(" & ")}의 추천곡`);
  $("reveal").hidden = !hide; $("left").textContent = `이번 바퀴에 ${queue.length}곡 남았어요`;
}
function next() {
  clearTimeout(errorTimer);
  if (!queue.length) refill();
  if (!queue.length) { player.stopVideo(); setPlaying(false); current = null; caller(""); savePlay(); $("start").disabled = false; $("next").disabled = true; $("reveal").hidden = true; big("now", "아직 곡이 없어요"); $("artistNow").textContent = $("who").textContent = $("left").textContent = ""; return; }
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
      if (ids.length && ids.every((id) => failed.has(id))) { setPlaying(false); current = null; caller("fail"); big("now", "재생할 수 있는 곡이 없어요"); $("artistNow").textContent = "인터넷 연결을 확인하고 랜덤재생을 다시 눌러주세요."; $("who").textContent = $("left").textContent = ""; $("reveal").hidden = true; $("start").disabled = false; $("next").disabled = true; notice("재생할 수 있는 곡이 없어요. 인터넷 연결을 확인해주세요."); }
      else errorTimer = setTimeout(next, 800);
    },
  } });
};
let lock;
async function keepAwake() { try { if (playing && document.visibilityState === "visible") lock = await navigator.wakeLock?.request("screen"); } catch {} }
document.addEventListener("visibilitychange", keepAwake);
$("start").onclick = () => { if (!Object.keys(songs).length) { big("now", "먼저 곡을 모아주세요"); return; } setPlaying(true); failed = new Set(); hint = ""; notice(""); $("start").disabled = true; $("next").disabled = false;
  if (resume) syncQueue(); else refill();
  if (resume && songs[current?.id]) player.loadVideoById(current.videoId); else next();
  resume = false; startLabel(); keepAwake(); };
$("next").onclick = next;
$("reveal").onclick = () => { revealed = true; showNow(); };
$("guess").checked = localStorage.partyGuess !== "off"; // 맞히기 게임이 기본
$("guess").onchange = () => { localStorage.partyGuess = $("guess").checked ? "on" : "off"; showNow(); };

function tab(party) {
  save({ party }); document.body.classList.toggle("party", party);
  $("collect").hidden = party; $("party").hidden = !party; mark();
  $("tabCollect").setAttribute("aria-pressed", !party); $("tabParty").setAttribute("aria-pressed", party);
  if (party && !window.YT && !$("ytapi")) {
    $("start").disabled = true; $("start").textContent = "플레이어 준비 중…";
    const s = el("script"); s.id = "ytapi"; s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { s.remove(); notice("유튜브 플레이어를 불러오지 못했어요. 파티 재생을 다시 눌러주세요."); };
    document.head.append(s);
  }
}
$("tabCollect").onclick = () => { tab(false); scrollTo(0, 0); }; $("goSongs").onclick = () => { tab(false); $("songsBox").scrollIntoView(); }; $("tabParty").onclick = () => tab(true);
$("share").onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); $("shareText").textContent = "복사했어요"; setTimeout(() => ($("shareText").textContent = "초대 링크"), 2000); }
  catch { prompt("이 링크를 친구에게 보내세요", location.href); }
};

if (saved.party) tab(true);
if (hint) notice("");
if (cfg.youtubeApiKey && cfg.databaseUrl) connect();
else { notice("아직 설정 전이에요. config.js에 유튜브 API 키와 Firebase 주소를 넣어주세요."); $("find").disabled = true; }
