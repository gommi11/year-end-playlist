// 영상 고르기: 공식 음원/영상 우선, 없으면 가수+제목이 맞는 영상 중 조회수 1위.
(function (root) {
  // 한글/영문 표기가 다른 가수. 한 가수의 표기는 |로, 가수끼리는 ;로 나눕니다. 못 알아보는 가수는 여기에 더하세요.
  const ALIASES = `
    아이유|IU; 블랙핑크|BLACKPINK; 로제|ROSÉ; 제니|JENNIE; 지수|JISOO; 리사|LISA; 방탄소년단|방탄|BTS; 정국|Jung Kook; 지민|Jimin; 뷔|V; 슈가|SUGA|Agust D; 제이홉|j-hope
    뉴진스|NewJeans; 에스파|aespa; 아이브|IVE; 르세라핌|LE SSERAFIM; 아일릿|ILLIT; 베이비몬스터|BABYMONSTER; 엔믹스|NMIXX; 스테이씨|STAYC; 케플러|Kep1er; 키스오브라이프|KISS OF LIFE
    트와이스|TWICE; 레드벨벳|Red Velvet; 소녀시대|Girls' Generation|SNSD; 태연|TAEYEON; 있지|ITZY; 마마무|MAMAMOO; 화사|HWASA; 여자아이들|(G)I-DLE|i-dle; 오마이걸|OH MY GIRL; 프로미스나인|fromis_9
    에이핑크|Apink; 원더걸스|Wonder Girls; 선미|SUNMI; 청하|CHUNG HA; 현아|HyunA; 투애니원|2NE1; 씨스타|SISTAR; 카라|KARA; 티아라|T-ARA; 에프엑스|f(x); 미쓰에이|miss A; 포미닛|4MINUTE; 핑클|Fin.K.L; 보아|BoA
    빅뱅|BIGBANG; 지드래곤|G-DRAGON|GD; 태양|TAEYANG; 세븐틴|SEVENTEEN; 부석순|BSS; 스트레이 키즈|Stray Kids; 투모로우바이투게더|TOMORROW X TOGETHER|TXT; 엔하이픈|ENHYPEN; 에이티즈|ATEEZ; 라이즈|RIIZE; 투어스|TWS
    보이넥스트도어|BOYNEXTDOOR; 제로베이스원|ZEROBASEONE|ZB1; 플레이브|PLAVE; 엔시티 드림|NCT DREAM; 엔시티 127|NCT 127; 엑소|EXO; 백현|BAEKHYUN; 첸|CHEN; 샤이니|SHINee; 태민|TAEMIN; 종현|JONGHYUN
    슈퍼주니어|Super Junior; 규현|KYUHYUN; 동방신기|TVXQ!; 투피엠|2PM; 투에이엠|2AM; 갓세븐|GOT7; 몬스타엑스|MONSTA X; 비투비|BTOB; 하이라이트|Highlight; 비스트|BEAST; 인피니트|INFINITE; 빅스|VIXX; 위너|WINNER; 아이콘|iKON
    지오디|god; 젝스키스|SECHSKIES; 코요태|Koyote; 터보|TURBO; 싹쓰리|SSAK3; 비|RAIN; 비비|BIBI; 싸이|PSY; 지코|ZICO; 블락비|Block B; 크러쉬|Crush; 딘|DEAN; 헤이즈|Heize; 자이언티|Zion.T; 박재범|Jay Park
    로꼬|Loco; 그레이|GRAY; 빈지노|Beenzino; 다이나믹 듀오|Dynamic Duo; 리쌍|LeeSSang; 사이먼 도미닉|Simon Dominic; 창모|CHANGMO; 에픽하이|EPIK HIGH; 우즈|WOODZ; 이무진|Lee Mujin; 이영지|Lee Young Ji; 이하이|LEE HI
    악뮤|악동뮤지션|AKMU; 에일리|Ailee; 볼빨간사춘기|BOL4; 십센치|10cm; 폴킴|Paul Kim; 멜로망스|MeloMance; 다비치|DAVICHI; 거미|Gummy; 윤하|YOUNHA; 성시경|Sung Si Kyung; 박효신|Park Hyo Shin; 백예린|Yerin Baek
    데이식스|DAY6; 혁오|HYUKOH; 잔나비|JANNABI; 버스커 버스커|Busker Busker; 어반자카파|URBAN ZAKAPA; 스탠딩 에그|Standing Egg; 넬|NELL; 자우림|Jaurim; 국카스텐|Guckkasten; 크라잉넛|CRYING NUT; 체리필터|Cherry Filter
    검정치마|The Black Skirts; 새소년|SE SO NEON; 카더가든|Car, the garden; 실리카겔|Silica Gel; 씨엔블루|CNBLUE; FT아일랜드|FTISLAND; 엔플라잉|N.Flying; 한로로|HANRORO; 임영웅|Lim Young Woong
    머라이어 캐리|Mariah Carey; 왬|Wham!; 조지 마이클|George Michael; 마이클 부블레|Michael Bublé; 켈리 클락슨|Kelly Clarkson; 아리아나 그란데|Ariana Grande; 시아|Sia; 브렌다 리|Brenda Lee; 바비 헬름스|Bobby Helms
    빙 크로스비|Bing Crosby; 프랭크 시나트라|Frank Sinatra; 냇 킹 콜|Nat King Cole; 앤디 윌리엄스|Andy Williams; 딘 마틴|Dean Martin; 엘비스 프레슬리|Elvis Presley; 페리 코모|Perry Como; 조니 마티스|Johnny Mathis
    존 레논|John Lennon; 폴 매카트니|Paul McCartney; 밴드 에이드|Band Aid; 잭슨 파이브|Jackson 5; 호세 펠리치아노|José Feliciano; 크리스 리아|Chris Rea; 보니 엠|Boney M.; 펜타토닉스|Pentatonix; 라우페이|Laufey
    루이 암스트롱|Louis Armstrong; 엘라 피츠제럴드|Ella Fitzgerald; 카펜터스|Carpenters; 비틀즈|The Beatles; 퀸|Queen; 아바|ABBA; 마이클 잭슨|Michael Jackson; 스티비 원더|Stevie Wonder; 엘튼 존|Elton John; 빌리 조엘|Billy Joel
    휘트니 휴스턴|Whitney Houston; 셀린 디온|Céline Dion; 마돈나|Madonna; 이글스|Eagles; 사이먼 앤 가펑클|Simon & Garfunkel; 어스 윈드 앤 파이어|Earth, Wind & Fire; 본 조비|Bon Jovi; 오아시스|Oasis; 라디오헤드|Radiohead
    콜드플레이|Coldplay; 마룬 파이브|마룬5|Maroon 5; 린킨 파크|Linkin Park; 그린데이|Green Day; 이매진 드래곤스|Imagine Dragons; 원리퍼블릭|OneRepublic; 체인스모커스|The Chainsmokers; 백스트리트 보이즈|Backstreet Boys
    웨스트라이프|Westlife; 원 디렉션|One Direction; 해리 스타일스|Harry Styles; 브리트니 스피어스|Britney Spears; 비욘세|Beyoncé; 리한나|Rihanna; 레이디 가가|Lady Gaga; 케이티 페리|Katy Perry; 아델|Adele; 샘 스미스|Sam Smith
    테일러 스위프트|Taylor Swift; 브루노 마스|Bruno Mars; 저스틴 비버|Justin Bieber; 에드 시런|Ed Sheeran; 빌리 아일리시|Billie Eilish; 두아 리파|Dua Lipa; 올리비아 로드리고|Olivia Rodrigo; 사브리나 카펜터|Sabrina Carpenter
    위켄드|The Weeknd; 포스트 말론|Post Malone; 찰리 푸스|Charlie Puth; 숀 멘데스|Shawn Mendes; 앤 마리|Anne-Marie; 라우브|Lauv; 트로이 시반|Troye Sivan; 제이슨 므라즈|Jason Mraz; 혼네|HONNE; 에미넴|Eminem; 존 레전드|John Legend
    요아소비|YOASOBI; 요네즈 켄시|Kenshi Yonezu|米津玄師; 아이묭|Aimyon|あいみょん; 아도|Ado; 바운디|Vaundy; 히게단|Official髭男dism; 라드윔프스|RADWIMPS; 후지이 카제|Fujii Kaze|藤井 風
  `.split(/[;\n]/).map((line) => line.split("|").flatMap(forms));
  const LABELS = ["HYBE LABELS", "SMTOWN", "JYP Entertainment", "YG ENTERTAINMENT", "1theK (원더케이)", "1theK",
    "Stone Music Entertainment", "starshipTV", "THEBLACKLABEL", "genie music", "Mnet K-POP"].map(key);
  const COMPILATION = /^(various artists|여러 아티스트)/i;
  const VARIANTS = [/\bcover(ed)?\b|커버/i, /karaoke|노래방/i, /\b(MR|mr)\b(?!\.|\s*[A-Za-z])/, /\binst(rumental)?\b/i, /reaction|리액션/i,
    /\blive\b|라이브|직캠|fancam/i, /\bremix\b|리믹스/i, /teaser|티저/i, /1\s*(시간|hour)|\bloop\b|반복/i,
    /nightcore|sped up|slowed|8d audio/i, /tutorial|강좌/i, /메들리|medley|playlist|플레이리스트/i,
    /dance practice|choreography|안무/i, /비하인드|메이킹|behind the scenes?|making (film|video|of)|(m\/?v|video|[[(])\s*(behind|making)\b/i];
  const VERSION = /\b(ver|version|edit|edition|remaster(ed)?|mix|acoustic|ost)\b|버전|어쿠스틱/i;
  const NOISE = new Set(["mv", "official", "vevo", "video", "music", "audio", "lyric", "lyrics", "channel", "hd", "hq", "4k", "youtube", "유튜브",
    "가사", "공식", "오피셜", "채널", "음원", "뮤직비디오", "뮤비"]);

  // 단어로 나눕니다. 악센트는 떼고(NFC로 한글은 다시 합침), 한글과 영문이 붙어 있으면 가릅니다.
  function words(s) {
    return (s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase()
      .replace(/(\p{L})['’](?=\p{L})/gu, "$1").replace(/\bm\/v\b/g, "mv").replace(/&| \+ /g, " and ").replace(/(un)?official|vevo$/g, " $& ")
      .match(/\p{Script=Hangul}+|(?:(?!\p{Script=Hangul})[\p{L}\p{N}])+/gu) || [];
  }
  function key(s) { return words(s).join(""); }
  // 가수명의 여러 꼴: 앞의 The와 사이의 and는 있어도 없어도 같은 이름입니다. "The The"는 그대로 둡니다.
  function forms(s) {
    const ws = words(s), core = ws[0] === "the" && ws.some((w) => w !== "the") ? ws.slice(1) : ws;
    return [core, core.filter((w) => w !== "and")].map((x) => x.join("")).filter(Boolean).flatMap((n) => [n, "the" + n]);
  }
  // 이어진 단어들이 name과 정확히 같은 자리. 띄어쓰기는 달라도 되지만 단어 일부("눈"과 "눈물")는 아닙니다.
  function find(ws, name) {
    for (let i = 0; i < ws.length; i++)
      for (let j = i, s = ""; j < ws.length && s.length < name.length; j++) if ((s += ws[j]) === name) return [i, j - i + 1];
    return null;
  }
  const isHangul = (s) => /\p{Script=Hangul}/u.test(s);
  const unique = (a) => [...new Set(a.filter(Boolean))];
  // 가수명과 "MV", "Official" 같은 말을 뺀 나머지 단어
  function rest(ws, names) {
    ws = [...ws];
    for (const n of [...names].sort((a, b) => b.length - a.length)) for (let at; (at = find(ws, n)); ) ws.splice(...at);
    return ws.filter((w) => !NOISE.has(w));
  }
  const dropCredits = (s) => s.replace(/[(\[]\s*(feat|ft|featuring|with|prod|produced|피처링|피쳐링)(?![\p{L}])(?:[^()\[\]]|\([^()]*\))*[)\]]/giu, " ")
    .replace(/\s(feat|ft|featuring|prod|피처링|피쳐링)(?![\p{L}]).*$/iu, "");
  const segments = (s) => s.replace(/(\p{L})['’](?=\p{L})/gu, "$1")
    .split(/[()\[\]【】{}"'“”‘’「」『』<>〈〉《》|_]|\s[-–—/~:]\s/).map((x) => x.trim()).filter(Boolean);

  const withoutVariants = (s) => VARIANTS.reduce((t, r) => t.replace(r, " "), s);
  const isVersion = (s) => VERSION.test(s) || /^\d+$/.test(s);

  function namesOf(artist) {
    const m = /^(.+?)\s*[(\[]([^()\[\]]+)[)\]]$/.exec(artist.trim()); // "아이유 (IU)"
    const names = [artist, ...(m ? m.slice(1) : [])].flatMap(forms);
    return unique([...names, ...ALIASES.filter((g) => g.some((n) => names.includes(n))).flat()]);
  }
  // 쉼표/feat로 나뉜 가수는 한 명만 맞아도 되고, "&"나 "/"로 묶인 이름은 전체 또는 모두가 맞아야 합니다.
  function parseArtist(artist, videos) {
    const act = (s) => ({ names: namesOf(s), members: s.split(/[&/×]|\s(?:\+|x|and)\s/i).map(namesOf).filter((n) => n.length) });
    const whole = act(artist);
    if (videos.some((v) => isChannelOf(v, whole.names))) return [whole]; // "Earth, Wind & Fire"처럼 쉼표까지 이름인 경우
    return [whole, ...artist.split(/[,、;]|\b(?:feat|ft|featuring|with)\b\.?/i).map(act)].filter((a) => a.names.length);
  }
  function parseTitle(title, names) {
    const clean = dropCredits(title), plain = withoutVariants(clean);
    const parts = segments(plain);
    return {
      keys: unique([title, clean, plain, ...parts.filter((p) => !isVersion(p))].map(key)).filter((k) => !names.includes(k)),
      self: parts.length > 0 && parts.every((p) => names.includes(key(p))), // 가수명과 같은 제목
      versions: parts.slice(1).filter((p) => VERSION.test(p)).map(key),
      variants: VARIANTS.filter((r) => r.test(title)),
    };
  }

  const isTopic = (v) => / - Topic$/.test(v.snippet.channelTitle || "");
  // 자동 생성 음원 설명의 "제목 · 가수 · 가수" 줄
  function credits(v) {
    const d = v.snippet.description || "";
    if (!isTopic(v) && !d.startsWith("Provided to YouTube")) return [];
    return (d.split("\n").find((l) => l.includes(" · ")) || "").split(" · ").slice(1).map(key);
  }
  // 채널명 전체나 괄호 안팎 한쪽이 가수명(+Official 등)뿐이어야 그 가수의 채널입니다. "Queen Naija Official"은 퀸이 아닙니다.
  function isChannelOf(v, names) {
    const name = (v.snippet.channelTitle || "").replace(/ - Topic$/, ""), only = (ws) => names.some((n) => find(ws, n)) && !rest(ws, names).length;
    if (rest(words(name), names).some((w) => /^(fan(s|page|club|made)?|cover|unofficial|비공식|팬.*|커버)$/.test(w))) return false;
    return [name, ...name.split(/[()\[\]]/)].some((part) => only(words(part)));
  }

  function seconds(iso) {
    const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || "");
    return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0;
  }
  function embeddable(v, region = "KR") { // 우리 앱 안에서 재생할 수 있는 영상인지
    const c = v.contentDetails || {}, r = c.regionRestriction || {};
    return v.status?.embeddable !== false && c.contentRating?.ytRating !== "ytAgeRestricted" &&
      !(r.blocked || []).includes(region) && (!r.allowed || r.allowed.includes(region));
  }
  function playable(v, region) {
    const s = seconds(v.contentDetails?.duration);
    return embeddable(v, region) && s >= 60 && s <= 900;
  }
  function linkId(text) { // 유튜브 링크(공유 문구에 섞여 있어도)에서 영상 ID
    for (const t of (text || "").match(/https?:\/\/[^\s"'<>]+|(?:^|\s)(?:[\w-]+\.)*(?:youtube\.com|youtu\.be)\/[^\s"'<>]+/gi) || []) {
      const u = t.trim();
      let url; try { url = new URL(/^https?:/i.test(u) ? u : "https://" + u); } catch { continue; }
      const host = url.hostname.toLowerCase();
      const id = host === "youtu.be" ? url.pathname.split("/")[1]
        : /(^|\.)youtube\.com$/.test(host) ? url.searchParams.get("v") || /^\/(?:shorts|live|embed)\/([^/]+)/.exec(url.pathname)?.[1] : "";
      if (/^[\w-]{11}$/.test(id || "")) return id;
    }
    return "";
  }
  function matchArtist(v, acts) {
    const s = v.snippet, title = words(s.title), channel = words(s.channelTitle), credited = credits(v);
    const inTitle = (n) => find(title, n) || find(title, n + "의");
    const tags = isTopic(v) ? [] : (s.tags || []).map(key);
    const named = (n) => inTitle(n) || find(channel, n) || credited.includes(n);
    const matches = (a, test) => a.names.some(test) || (a.members.length > 1 && a.members.every((m) => m.some(test)));
    const hit = acts.filter((a) => matches(a, named)), tagged = acts.some((a) => matches(a, (n) => tags.includes(n)));
    const official = hit.some((a) => [a.names, ...a.members].some((names) => isChannelOf(v, names)) ||
      (isTopic(v) && !COMPILATION.test(s.channelTitle) && matches(a, (n) => credited.includes(n))) ||
      (LABELS.includes(key(s.channelTitle)) && matches(a, inTitle)));
    return { ok: hit.length > 0 || tagged, named: hit.length > 0, official }; // 태그는 근거가 약해 named가 아닙니다
  }
  // 제목이 통째로 같으면 "exact", 단어로 들어 있으면 "part". 짧은 제목은 들어 있기만 해서는 믿기 어려워 "weak".
  function matchTitle(videoTitle, { keys, self }, names) {
    if (self) { // 가수명을 빼고 남는 제목이 없어야 같은 이름의 곡입니다. 남으면 그 가수의 다른 곡입니다.
      const parts = segments(withoutVariants(dropCredits(videoTitle))).filter((p) => !isVersion(p));
      return parts.length && !parts.some((p) => rest(words(p), names).length) ? "exact" : "";
    }
    const same = (ws) => [ws, ws.filter(isHangul), ws.filter((w) => !isHangul(w))].some((x) => keys.includes(x.join("")));
    if (segments(dropCredits(videoTitle)).map(words).some((ws) => same(ws) || same(rest(ws, names)))) return "exact";
    const inside = keys.filter((k) => find(words(videoTitle), k));
    return inside.some((k) => k.length > (isHangul(k) ? 2 : 4)) ? "part" : inside.length ? "weak" : "";
  }
  function rank(videos, artist, title, region = "KR") {
    const acts = parseArtist(artist, videos), asked = artist + " " + title;
    const want = parseTitle(title, acts.flatMap((a) => a.names));
    const names = unique(acts.flatMap((a) => [...a.names, ...a.members.flat()]).flatMap((n) => [n + "의", n]));
    return videos.filter((v) => playable(v, region)).map((v, i) => {
      const vt = v.snippet.title, { ok, named, official } = matchArtist(v, acts), match = matchTitle(vt, want, names);
      const other = VARIANTS.some((r) => r.test(vt) && !r.test(asked)) || want.variants.some((r) => !r.test(vt)) ||
        want.versions.some((k) => !find(words(vt), k));
      const tier = !match || !ok ? 3 : other || match === "weak" ? 2 : official ? 0 : 1;
      return { videoId: v.id, videoTitle: vt, channel: v.snippet.channelTitle, views: +(v.statistics?.viewCount || 0), official, tier, i, named, exact: match === "exact" };
    }).sort((x, y) => x.tier - y.tier || (x.tier === 3 ? x.i - y.i : (x.tier === 0 && y.exact - x.exact) || y.named - x.named || y.views - x.views));
  }
  // 가수나 제목 중 하나만 받았을 때, 빈 쪽을 영상 정보에서 채웁니다.
  function fill(v, artist, title) {
    if (artist && title) return { artist, title };
    const s = v.snippet, channel = (s.channelTitle || "").replace(/ - Topic$/, ""), cut = (t) => t.trim().slice(0, 100);
    const parts = segments(withoutVariants(dropCredits(s.title))).filter((p) => rest(words(p), []).length && !isVersion(p));
    if (artist) {
      const acts = parseArtist(artist, [v]), names = unique(acts.flatMap((a) => [...a.names, ...a.members.flat()]));
      const quoted = /(?:^|[\s)\]])['"‘“「『]([^'"’”」』]+)['"’”」』]/.exec(withoutVariants(dropCredits(s.title)))?.[1];
      let left = parts.filter((p) => rest(words(p), names).length);
      if (left.length > 1 && names.some((n) => find(words(left[0]), n))) left = left.slice(1); // "Mariah Carey, Boyz II Men - One Sweet Day"
      const [a, b] = left;
      const korean = a && b && !/[가-힣]/.test(a) && /[가-힣]/.test(b) && dropCredits(s.title).replace(/\s/g, "").includes(`${a}(${b}`.replace(/\s/g, "")); // "Through the Night(밤편지)"
      return { artist, title: cut((!isTopic(v) && quoted) || (korean ? b : a) || s.title) };
    }
    const credit = isTopic(v) && (s.description || "").split("\n").find((l) => l.includes(" · "))?.split(" · ").slice(1).join(", ");
    const { keys } = parseTitle(title, []), known = new Set(ALIASES.flat());
    const left = parts.filter((p) => !matchTitle(p, { keys }, []));
    return { title, artist: cut(credit || left.find((p) => known.has(key(p))) || left.find((p) => find(words(channel), key(p))) || (isTopic(v) || !left.length ? channel : left[0])) };
  }
  // 하나만으로 찾기: 어떤 곡인지는 고르는 사람이 정하도록 서로 다른 곡을 조회수 순으로 돌려줍니다.
  function rankOne(videos, artist, title, region = "KR") {
    const acts = artist ? parseArtist(artist, videos) : [], want = title ? parseTitle(title, []) : null, seen = new Set();
    return videos.filter((v) => playable(v, region)).map((v) => {
      const s = v.snippet, a = artist ? matchArtist(v, acts) : { named: true, official: isTopic(v) || LABELS.includes(key(s.channelTitle)) };
      const match = want ? matchTitle(s.title, want, []) : "exact";
      const names = fill(v, artist, title);
      if (!artist) a.official ||= isChannelOf(v, namesOf(names.artist));
      const other = VARIANTS.some((r) => r.test(s.title) && !r.test(artist + " " + title));
      return { ...names, videoId: v.id, videoTitle: s.title, channel: s.channelTitle, views: +(v.statistics?.viewCount || 0), official: a.official, tier: !a.named || !match ? 3 : other || match === "weak" ? 2 : a.official ? 0 : 1 };
    }).filter((r) => r.tier < 3)
      .sort((x, y) => (x.tier > 1) - (y.tier > 1) || (artist ? x.tier - y.tier : 0) || y.views - x.views)
      .filter((r) => { const k = key(r.artist) + "|" + key(r.title); return !seen.has(k) && seen.add(k); });
  }
  const sameArtist = (a, b) => { const x = namesOf(b); return namesOf(a).some((n) => x.includes(n)); }; // IU와 아이유는 같은 가수
  root.PartyPick = { sameArtist, rank, rankOne, fill, seconds, embeddable, linkId };
})(typeof window === "undefined" ? globalThis : window);
