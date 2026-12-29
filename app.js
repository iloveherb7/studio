// 제작실: 텔레그램 안에서 열리는 화면 (docs/29 29.13절).
// 상태는 주소의 # 뒤에 담겨 오고(웹 서버로 가지 않음), 누른 일은 sendData로 봇 대화방에 돌아간다.
"use strict";
{
  const $ = (id) => document.getElementById(id);
  const tg = window.Telegram?.WebApp;
  const demo = location.hash.startsWith("#demo");
  const inside = !!tg && tg.platform !== "unknown";

  const SAMPLE = {
    v: 1, t: Math.floor(Date.now() / 1000) - 60, c: "14:20", m: "waiting", z: 0, x: 0, r: ["", 412],
    a: [
      { i: "t1", k: "topic", o: ["하룻밤에 사라진 호수", "바위산에 갇힌 수천 명", "천 년 동안 꺼지지 않은 불"], p: [10, 1] },
      { i: "s1", k: "script", t: "대본을 확인해 주세요.\n제목: 우물도 없는 성에서 버틴 47일\n장면 80개, 예상 길이 10분 2초", b: [["승인", "approve"], ["다음 날로", "next_day"], ["만들지 않기", "reject"]] },
      { i: "thumb-demo-1", k: "thumb", t: "썸네일을 골라 주세요: 돌로 만든 다리가 600년을 버틴 이유\n대화방에 보낸 그림의 번호를 누르세요. AI 추천은 2번이고, 고르지 않으면 2번을 씁니다. 올린 뒤에 골라도 유튜브 썸네일이 바뀝니다.", h: 1, b: [["1번", "approve:0"], ["2번", "approve:1"], ["3번", "approve:2"]] },
      { i: "title-demo-1", k: "title", t: "제목을 골라 주세요 (점수 순):\n1. 돌로 만든 다리가 600년을 버틴 이유\n2. 600년 된 돌다리, 무너지지 않는 비밀은 무엇일까\n3. 시멘트 없이 쌓은 다리가 지금도 서 있는 까닭\n고르지 않으면 1번을 씁니다. 올린 뒤에 골라도 유튜브 제목이 바뀝니다.", b: [["1번", "approve:0"], ["2번", "approve:1"], ["3번", "approve:2"]] },
    ],
    e: [["demo-1", "돌로 만든 다리가 600년을 버틴 이유", "rendering", "장면 영상", 34, 80, 2530], ["demo-2", "우물도 없는 성에서 버틴 47일", "review"], ["demo-3", "사막 한가운데의 얼음 창고", "done"]],
    s: [["트렌드 검색", "07:00"], ["주제 마감", "12:00"], ["대본 쓰기", "12:30"], ["대본 마감", "20:00"], ["영상 만들기", "21:00"]],
    n: [["13:52", "광고 제한 예상: 폭력 범주 높음\n비공개로만 올렸고 공개 예약을 걸지 않았습니다. 대본을 확인해 주세요.", 1],
      ["07:02", "후보 주제 3개를 골랐습니다.\n확인할 일에서 오늘 만들 주제를 골라 주세요.", 0],
      ["04:31", "백업을 마쳤습니다.\n보관한 편 2개, 검사 통과.", 0],
      ["03:12", "어젯밤 영상 2편을 비공개로 올렸습니다.\n18:00, 20:00에 공개됩니다.", 0]],
  };

  function read() {
    if (demo) return SAMPLE;
    const found = location.hash.match(/[#&]s=([\w-]+)/);
    if (!found) return null;
    try {
      const raw = atob(found[1].replace(/-/g, "+").replace(/_/g, "/"));
      const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (ch) => ch.charCodeAt(0))));
      return data.v === 1 ? data : null;
    } catch { return null; }
  }

  // 글은 모두 textContent로만 넣는다 (댓글처럼 남이 쓴 글이 섞여 온다)
  function el(tag, cls, text, ...kids) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    node.append(...kids);
    return node;
  }
  function icon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    svg.setAttribute("class", "ic");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", `#i-${name}`);
    svg.append(use);
    return svg;
  }
  const badge = (name, tone = "") => el("div", `badge ${tone}`, "", icon(name));
  function button(text, cls, act) {
    const b = el("button", cls, text);
    b.type = "button";
    b.addEventListener("click", act);
    return b;
  }
  let timer = 0;
  function toast(text) {
    $("toast").textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { $("toast").textContent = ""; }, 3500);
  }
  let sent = false;
  function send(order) {
    if (demo) return toast(`연습 화면입니다. 보낼 내용: ${order}`);
    if (!inside) return toast("텔레그램 안에서 열어야 누를 수 있습니다.");
    if (sent) return;
    sent = true;
    tg.sendData(order); // 보내면 창이 닫히고 결과는 대화방에 나온다
  }
  let yes = () => {};
  function confirm(title, text, label, order, stop = false) {
    $("ask-title").textContent = title;
    $("ask-text").textContent = text;
    $("ask-yes").textContent = label;
    $("ask-yes").className = stop ? "stop" : "primary";
    yes = () => send(order);
    $("ask").showModal();
  }

  const left = (sec) => {
    const m = Math.max(1, Math.round(sec / 60));
    return m < 60 ? `약 ${m}분 남음` : `약 ${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""} 남음`;
  };
  // 상태 → [이름, 색, 아이콘]
  const STATE = { queued: ["대본 쓸 차례", "", "clock"], scripting: ["대본 쓰는 중", "go", "file-text"], review: ["대본 승인 대기", "warn", "user-check"],
    approved: ["영상 만들 차례", "", "clock"], rendering: ["영상 만드는 중", "go", "play"], done: ["다 만듦", "go", "circle-check"], failed: ["멈춤", "bad", "octagon-alert"] };
  const KIND = { topic: ["오늘 만들 주제", "sparkles"], script: ["대본 승인", "file-text"], kids: ["아동용 확인", "user-check"], comment: ["댓글 확인", "send"], blog: ["블로그 원고", "file-text"], sns: ["SNS 게시물", "send"], thumb: ["썸네일 고르기", "image"], title: ["제목 고르기", "file-text"], sponsor: ["협찬 확인", "user-check"], care: ["채널 설정 점검", "user-check"], voices: ["연재 목소리", "user-check"] };

  function head(d) {
    const busy = d.e.find((e) => e[2] === "rendering" || e[2] === "scripting");
    const bad = d.e.find((e) => e[2] === "failed");
    let kicker = "", title = "지금은 쉬고 있습니다", sub = d.a.length ? `확인할 일이 ${d.a.length + (d.more || 0)}개 있습니다.` : "만드는 영상이 없습니다.";
    if (d.x) [title, sub] = ["긴급 정지 중입니다", "Mac에서 직접 풀어야 다시 시작합니다."];
    else if (d.m === "crashed") [title, sub] = ["작업이 갑자기 멈췄습니다", "Mac을 확인해 주세요."];
    else if (d.z) [title, sub] = ["일시정지 중입니다", "조작에서 다시 시작을 누르면 이어서 만듭니다."];
    else if (busy) [kicker, title, sub] = [busy[3] ? `${busy[3]} 만드는 중` : STATE[busy[2]][0], busy[1], ""];
    else if (bad) [kicker, title, sub] = ["영상 하나가 멈췄습니다", bad[1], ""];
    $("kicker").textContent = kicker;
    $("title").textContent = title;
    $("sub").textContent = sub;
    if (!busy || !busy[5] || d.x || d.z || d.m === "crashed") return;
    const [, , , , done, total, eta] = busy, n = Math.min(total, 100), on = Math.floor(done / total * n);
    $("strip").replaceChildren(...Array.from({ length: n }, (_, i) => el("i", i < on ? "on" : i === on ? "now" : "")));
    $("strip").setAttribute("role", "img");
    $("strip").setAttribute("aria-label", `장면 ${total}개 중 ${done}개 완료`);
    $("count-done").textContent = `장면 ${done}/${total}`;
    $("count-left").textContent = eta ? left(eta) : "";
    $("film").hidden = $("count").hidden = false;
  }

  function approval(a, n) {
    const [name, sign] = KIND[a.k] || ["확인", "user-check"];
    const box = el("div", "card ask", "", el("div", "top", "", badge(sign, "warn"), el("h2", "", name)));
    if (a.k === "topic") {
      const value = (name) => box.querySelector(`input[name="${name}-${n}"]:checked`)?.value;
      const order = () => {
        const base = `a:${a.i}:approve:${value("topic")}`;
        const full = value("look") === "full" ? ":v" : "";  // 100% 동영상 (docs/34)
        if (!a.p) return full ? `${base}::${full}` : base;
        return `${base}:${value("min")}:${value("form") === "one" ? 1 : value("eps")}${full}`;
      };
      const go = button("이 주제로 만들기", "primary", () => send(order()));
      const need = el("p", "small", "위에서 주제를 먼저 골라 주세요.");
      need.id = `need-${n}`;
      go.setAttribute("aria-describedby", need.id);
      go.disabled = true;
      a.o.forEach((topic, i) => {
        const input = el("input");
        Object.assign(input, { type: "radio", name: `topic-${n}`, id: `topic-${n}-${i}`, value: i });
        input.addEventListener("change", () => { go.disabled = false; need.hidden = true; });
        box.append(el("label", "pick", "", input, el("span", "", topic), icon("circle-check")));
      });
      if (a.p) box.append(...planner(a.p, n));
      const look = chips(`look-${n}`, [["some", "핵심 장면만"], ["full", "모든 장면"]], "some", "움직이는 영상");
      const slow = el("p", "small", "모든 장면을 동영상으로 만들면 영상 시간이 약 5배라 하룻밤에 끝나지 않을 수 있습니다.");
      slow.hidden = true;
      look.addEventListener("change", () => { slow.hidden = value("look") !== "full"; });
      box.append(el("p", "small cap", "움직이는 영상"), look, slow, need);
      box.append(el("div", "row", "", go, button("오늘 쉬기", "", () => confirm("오늘은 쉴까요?", "오늘은 영상을 만들지 않습니다.", "쉬기", `a:${a.i}:reject`))));
      return box;
    }
    box.append(el("p", "say", a.t));
    if (a.cut) box.append(el("p", "small", "글이 길어 줄였습니다. 전체 글은 대화방에 있습니다."));
    const row = el("div", "row");
    const best = a.h ?? (a.k === "kids" || a.k === "thumb" ? -1 : 0); // 강조할 단추. 썸네일은 AI가 권한 번호
    a.b.forEach(([label, what], i) => {
      const order = `a:${a.i}:${what}`;
      row.append(button(i === a.h ? `${label} 추천` : label, i === best ? "primary" : "", () => what === "reject" ? confirm(`${label}로 정할까요?`, "정한 뒤에는 되돌릴 수 없습니다.", label, order) : send(order)));
    });
    box.append(row);
    return box;
  }

  // 편당 길이·단편/연재·회차 (docs/27 27.1). 기본값은 장르 설정이고, 고른 값은 이 편(연재면 시리즈 전체)에만 쓴다.
  const MINUTES = [1, 3, 5, 10, 15, 20, 30, 45, 60], EPISODES = [3, 5, 8, 12, 20];
  function chips(name, items, chosen, label) {
    const row = el("div", "chips");
    row.setAttribute("role", "radiogroup");
    row.setAttribute("aria-label", label);
    items.forEach(([value, text]) => {
      const input = el("input");
      Object.assign(input, { type: "radio", name, value, checked: String(value) === String(chosen) });
      row.append(el("label", "chip", "", input, el("span", "", text)));
    });
    return row;
  }
  function planner([minutes, episodes], n) {
    const near = MINUTES.reduce((a, b) => Math.abs(b - minutes) < Math.abs(a - minutes) ? b : a);
    const many = episodes > 1, eps = EPISODES.includes(episodes) ? episodes : 5;
    const count = chips(`eps-${n}`, EPISODES.map((e) => [e, `${e}회`]), eps, "회차 수");
    const countBox = el("div", "", "", el("p", "small cap", "회차 수"), count);
    countBox.hidden = !many;
    const form = chips(`form-${n}`, [["one", "단편"], ["many", "연재"]], many ? "many" : "one", "단편 또는 연재");
    form.addEventListener("change", () => { countBox.hidden = form.querySelector(":checked").value === "one"; });
    return [el("p", "small cap", "편당 길이 (3분 이하는 세로 쇼츠)"), chips(`min-${n}`, MINUTES.map((m) => [m, `${m}분`]), near, "편당 길이"),
      el("p", "small cap", "형식"), form, countBox];
  }

  function empty(sign, title, text) {
    return el("div", "card empty", "", badge(sign, "go"), el("b", "", title), el("p", "small", text));
  }

  function plan([id, topic, state, stage, done, total], d) {
    const [name, tone, sign] = STATE[state] || [state, "", "clock"];
    const words = el("div", "", "", el("p", "", topic), el("span", "state", stage ? `${stage}${total ? ` ${done}/${total}` : ""}` : name));
    const box = el("div", "card plan", "", el("div", `line ${tone}`, "", badge(sign), words));
    if (total) {
      const bar = el("i");
      bar.style.width = `${done / total * 100}%`;
      words.append(el("div", "meter", "", bar));
    }
    const row = el("div", "row");
    if (state === "failed") row.append(button("이어서 만들기", "primary", () => send(`r:${id}`)));
    if (state === "done") row.append(button("지금 공개", "", () => confirm("지금 공개할까요?", `${topic}\n공개하면 누구나 볼 수 있습니다.`, "공개하기", `/publish-now ${id}`)));
    if (["queued", "approved", "failed"].includes(state)) row.append(button("건너뛰기", "", () => confirm("이 영상을 건너뛸까요?", topic, "건너뛰기", `/skip ${id}`)));
    if (row.children.length && !d.x) box.append(row);
    return box;
  }

  // 알림: 대화방에는 한 줄만 가고, 전체 글은 여기서 본다 (29.13절)
  function news([time, text, urgent]) {
    const [first, ...rest] = text.split("\n");
    return el("li", urgent ? "warn" : "", "", badge(urgent ? "triangle-alert" : "bell", urgent ? "warn" : ""),
      el("div", "", "", el("p", "", first), ...(rest.length ? [el("p", "small", rest.join("\n"))] : [])), el("time", "", time));
  }

  function tool(sign, text, small, ...buttons) {
    return el("div", "tool", "", badge(sign), el("div", "", "", el("p", "", text), el("p", "small", small)), el("div", "pair", "", ...buttons));
  }

  const TABS = ["asks", "news", "plans", "days", "tools"];
  function show(name) {
    document.querySelector("header").classList.toggle("slim", name !== "asks" && !$("film").hidden); // 다른 탭에서는 머리를 한 줄로
    for (const t of TABS) {
      $(`p-${t}`).hidden = t !== name;
      $(`t-${t}`).setAttribute("aria-selected", t === name);
      $(`t-${t}`).tabIndex = t === name ? 0 : -1;
    }
  }

  function age(t) {
    const m = Math.floor((Date.now() / 1000 - t) / 60);
    return m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`;
  }

  function draw(d) {
    const old = Date.now() / 1000 - d.t > 1800;
    const tick = () => { $("asof").textContent = `${d.c} (${age(d.t)})`; };
    tick();
    setInterval(tick, 30000);
    head(d);
    if (d.r[0] || old) {
      $("alert").querySelector("span").textContent = d.r[0] ? `Mac 상태를 확인해 주세요: ${d.r[0]}` : "조금 지난 상태입니다. 오른쪽 위의 새로 고침을 눌러 주세요.";
      $("alert").classList.toggle("bad", !!d.r[0]);
      $("alert").hidden = false;
    }
    $("p-asks").append(...(d.a.length ? d.a.map(approval) : [empty("circle-check", "확인할 일이 없습니다", "새로 생기면 대화방으로 알려 드립니다.")]));
    if (d.more) $("p-asks").append(el("p", "small", `${d.more}개가 더 있습니다. 대화방에서 확인해 주세요.`));
    $("badge").textContent = d.a.length + (d.more || 0);
    $("badge").hidden = !d.a.length;
    const notes = d.n || [];
    $("p-news").append(notes.length ? el("ol", "card news", "", ...notes.map(news)) : empty("bell", "새 알림이 없습니다", "하루 동안 받은 알림이 여기에 나옵니다."));
    $("news-dot").hidden = !notes.some((n) => n[2]);
    $("p-plans").append(...(d.e.length ? d.e.map((e) => plan(e, d)) : [empty("moon", "진행 중인 영상이 없습니다", "주제를 정하면 여기에 나옵니다.")]));
    const next = d.s.findIndex(([, time]) => time > d.c);
    $("days").append(...d.s.map(([name, time], i) => el("li", i === next ? "next" : next < 0 || i < next ? "past" : "", "", el("span", "", name), el("b", "", time))));
    if (!d.x) {
      $("tools").append(
        d.z ? tool("play", "다시 시작", "멈춘 곳부터 이어서 만듭니다.", button("시작", "", () => send("/resume")))
          : tool("pause", "일시정지", "지금 하는 장면까지 끝내고 멈춥니다.", button("멈추기", "", () => send("/pause"))),
        tool("zap", "지금 만들기", "승인한 영상을 밤까지 기다리지 않고 만듭니다.", button("만들기", "", () => send("/run-now"))),
        tool("calendar-clock", "내일 만들 편수", "내일 하루만 바뀝니다.", button("1편", "", () => send("/episodes 1")), button("2편", "", () => send("/episodes 2"))));
    }
    $("tools").hidden = !!d.x;
    $("panic").hidden = !!d.x;
    $("foot").textContent = `Mac 남은 공간 ${d.r[1]}GB. 단추를 누르면 창이 닫히고 결과가 대화방에 나옵니다.${demo ? " 지금은 예시 화면입니다." : ""}`;
    $("main").hidden = $("tabs").hidden = false;
    const want = demo && location.hash.slice(6); // 예시 화면에서 탭을 골라 열기: #demo-news
    show(TABS.includes(want) ? want : d.a.length ? "asks" : notes.length ? "news" : "plans");
  }

  $("ask-no").addEventListener("click", () => $("ask").close());
  $("ask-yes").addEventListener("click", () => { $("ask").close(); yes(); });
  $("panic").addEventListener("click", () => confirm("긴급 정지할까요?", "모든 제작과 업로드가 멈춥니다. 푸는 것은 Mac에서만 할 수 있습니다.", "긴급 정지", "/panic", true));
  $("refresh").addEventListener("click", () => send("/app"));

  TABS.forEach((t, i) => {
    $(`t-${t}`).setAttribute("aria-controls", `p-${t}`);
    $(`t-${t}`).addEventListener("click", () => show(t));
    $(`t-${t}`).addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: TABS.length - 1 }[e.key];
      if (!step) return;
      const to = TABS[(i + step) % TABS.length];
      show(to);
      $(`t-${to}`).focus();
    });
  });

  if (inside) {
    tg.ready();
    tg.expand();
    if (tg.isVersionAtLeast("6.1")) { tg.setHeaderColor("#17714A"); tg.setBackgroundColor("#F3F5F3"); }
    if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes(); // 목록을 내리다가 창이 닫히지 않게
    if (tg.isVersionAtLeast("7.10")) tg.setBottomBarColor("#FFFFFF"); // 안드로이드 아래쪽 막대를 탭과 같은 색으로
  }
  const data = read();
  $("refresh").hidden = !data;
  if (data) draw(data);
}
