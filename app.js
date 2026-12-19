/**
 * 서울원광초등학교 AI·에듀테크 활용 약속
 * 순수 JavaScript (빌드 없음, 외부 라이브러리 없음)
 *
 * [개인정보·보안 원칙]
 * - 학생 이름, 서명, 진행 상황은 오직 메모리 변수(state)에만 임시로 보관합니다.
 * - localStorage, sessionStorage, 쿠키, 서버 전송을 절대 사용하지 않습니다.
 */

(function () {
  "use strict";

  const DATA = window.APP_DATA;

  // 메모리 전용 상태 (새로고침 시 초기화됨)
  const state = {
    view: "home", // "home" | "value" | "certificate"
    activeValueId: null,
    activeStep: "guide", // "comic" | "guide" | "mission" | "promise"
    earned: {}, // { agency: true, ... }
    checked: {}, // { agency: [false, false, false], ... }
    missionSolved: {}, // { agency: true }
    missionState: {}, // { agency: { chosen: { topic: "left" }, wrongId: null, showHint: false } }
    soundOn: true,
    studentName: "",
    hasSignature: false,
    justEarnedId: null,
    comicIndex: 0,
    galleryValueId: null,
    galleryMissionId: null,
    galleryMissionSolved: {},
    galleryMissionState: {},
  };

  let comicTimer = null;
  let comicStartAt = 0;
  let comicRaf = null;
  let comicAudio = null;
  let comicPlayId = 0;
  let comicProgressFillEl = null;
  const COMIC_CUT_MS = 5000;

  function getComicAudio() {
    if (!comicAudio) {
      comicAudio = new Audio();
      comicAudio.preload = "auto";
    }
    return comicAudio;
  }

  function stopComicTimers() {
    comicPlayId += 1;
    if (comicTimer) {
      clearTimeout(comicTimer);
      comicTimer = null;
    }
    if (comicRaf) {
      cancelAnimationFrame(comicRaf);
      comicRaf = null;
    }
    if (comicAudio) {
      comicAudio.onended = null;
      comicAudio.onerror = null;
      try {
        comicAudio.pause();
      } catch (_e) {
        // 무시
      }
    }
  }

  // 가치별 체크 배열 초기화
  DATA.values.forEach((v) => {
    state.checked[v.id] = v.promises.map(() => false);
  });

  // ===== 간단한 8비트 효과음 (Web Audio API, 외부 파일 불필요) =====
  let audioCtx = null;

  function ensureAudio() {
    if (!state.soundOn) return null;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playBeep(freq, duration, startOffset, wave, volume) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + (startOffset || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave || "square";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playClickSound() {
    playBeep(520, 0.06, 0, "square", 0.04);
  }

  function playCheckSound(isOn) {
    if (isOn) {
      playBeep(587, 0.07, 0, "square", 0.05);
      playBeep(784, 0.09, 0.06, "square", 0.05);
    } else {
      playBeep(360, 0.07, 0, "square", 0.04);
    }
  }

  function playClearSound() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => playBeep(n, 0.14, i * 0.09, "square", 0.06));
  }

  // ===== 유틸 =====
  function getEl(id) {
    return document.getElementById(id);
  }

  function clearEl(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function getEarnedCount() {
    return DATA.values.filter((v) => Boolean(state.earned[v.id])).length;
  }

  function allBadgesEarned() {
    return getEarnedCount() === DATA.values.length;
  }

  function getActiveValue() {
    return DATA.values.find((v) => v.id === state.activeValueId) || DATA.values[0];
  }

  function getTodayText() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}. ${m}. ${d}.`;
  }

  function hasComic(value) {
    return Array.isArray(value.comicPanels) && value.comicPanels.length > 0;
  }

  function hasMission(value) {
    if (!value || !value.mission) return false;
    if (Array.isArray(value.mission.items) && value.mission.items.length > 0) return true;
    return Array.isArray(value.mission.options) && value.mission.options.length > 0;
  }

  function getFirstAvailableStep(value) {
    // 규칙: 만화 → 설명 → 미션 → 약속. 만화와 미션이 비어 있으면 설명부터 시작
    if (hasComic(value)) return "comic";
    return "guide";
  }

  function getNextStep(value, current) {
    const order = ["comic", "guide", "mission", "promise"];
    const idx = order.indexOf(current);
    for (let i = idx + 1; i < order.length; i++) {
      const s = order[i];
      if (s === "comic" && !hasComic(value)) continue;
      if (s === "mission" && !hasMission(value)) continue;
      return s;
    }
    return null;
  }

  function getPrevStep(value, current) {
    const order = ["comic", "guide", "mission", "promise"];
    const idx = order.indexOf(current);
    for (let i = idx - 1; i >= 0; i--) {
      const s = order[i];
      if (s === "comic" && !hasComic(value)) continue;
      if (s === "mission" && !hasMission(value)) continue;
      return s;
    }
    return null;
  }

  // ===== 교표 / 배지 DOM 도우미 (AI 제작 표시 자동 처리) =====
  function createEmblemNode(sizeClass) {
    const wrap = makeEl("div", "emblem-wrap");
    const hasImg = Boolean(DATA.emblem.imageSrc);
    const box = makeEl("div", `emblem-box ${sizeClass}${hasImg ? " has-img" : ""}`);
    if (hasImg) {
      const img = document.createElement("img");
      img.src = DATA.emblem.imageSrc;
      img.alt = DATA.emblem.label || "교표";
      box.appendChild(img);
    } else {
      box.textContent = DATA.emblem.label || "교표";
    }
    wrap.appendChild(box);
    if (hasImg && DATA.emblem.isAiGenerated) {
      wrap.appendChild(makeEl("p", "ai-credit", DATA.aiCreditText));
    }
    return wrap;
  }

  function createBadgeBox(value, className, isEarned, showAiCredit) {
    const hasImg = Boolean(value.badge.imageSrc);
    const box = makeEl(
      "div",
      `${className} ${isEarned ? "earned" : "locked"}${hasImg ? " has-img" : ""}`
    );
    if (isEarned && !hasImg) {
      box.style.backgroundColor = value.color;
    }
    if (hasImg) {
      const img = document.createElement("img");
      img.src = value.badge.imageSrc;
      img.alt = value.badge.label || value.name;
      box.appendChild(img);
    } else {
      box.textContent = value.badge.label || `${value.name} 배지`;
    }

    if (!showAiCredit) return box;

    const wrap = makeEl("div", "pack-badge-wrap");
    wrap.appendChild(box);
    if (value.badge.imageSrc && value.badge.isAiGenerated) {
      wrap.appendChild(makeEl("p", "ai-credit", DATA.aiCreditText));
    }
    return wrap;
  }

  function createWinControls() {
    const c = makeEl("div", "win-controls");
    c.appendChild(makeEl("span", "win-ctrl", "_"));
    c.appendChild(makeEl("span", "win-ctrl", "□"));
    c.appendChild(makeEl("span", "win-ctrl", "×"));
    return c;
  }

  function createPixelBar(filledCount, totalCount) {
    const bar = makeEl("div", "pixel-bar");
    const cells = 10;
    const filledCells = totalCount > 0 ? Math.round((filledCount / totalCount) * cells) : 0;
    for (let i = 0; i < cells; i++) {
      bar.appendChild(makeEl("span", i < filledCells ? "pixel-bar-cell filled" : "pixel-bar-cell"));
    }
    return bar;
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = getEl("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 2200);
  }

  // ===== 상단 고정 바 (5칸 배지함 + 홈 + 효과음) =====
  function renderTopBar() {
    const topBar = getEl("topBar");
    clearEl(topBar);

    const homeBtn = makeEl("button", "top-home-btn", "■ 처음으로");
    homeBtn.type = "button";
    homeBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "home";
      render();
    });

    const tray = makeEl("div", "badge-tray");
    const label = makeEl("span", "badge-tray-label", `배지 ${getEarnedCount()}/${DATA.values.length}`);
    tray.appendChild(label);

    DATA.values.forEach((v) => {
      const isEarned = Boolean(state.earned[v.id]);
      const cls = `badge-slot ${isEarned ? "earned" : "locked"}${state.justEarnedId === v.id ? " just-earned" : ""}`;
      const slot = makeEl("div", cls);
      if (isEarned) {
        slot.style.backgroundColor = v.color;
      }
      slot.setAttribute("aria-label", `${v.name} 배지 ${isEarned ? "획득" : "미획득"}`);

      const thumb = makeEl(
        "span",
        `badge-slot-thumb${v.badge.imageSrc ? " has-img" : ""}`
      );
      if (v.badge.imageSrc) {
        const img = document.createElement("img");
        img.src = v.badge.imageSrc;
        img.alt = v.name;
        thumb.appendChild(img);
      } else {
        thumb.textContent = isEarned ? "★" : "·";
      }

      const text = makeEl("span", "", v.name);
      slot.appendChild(thumb);
      slot.appendChild(text);
      tray.appendChild(slot);
    });

    const soundBtn = makeEl(
      "button",
      `sound-btn${state.soundOn ? "" : " muted"}`,
      state.soundOn ? "♪ 소리 켜짐" : "♪ 소리 꺼짐"
    );
    soundBtn.type = "button";
    soundBtn.setAttribute("aria-pressed", String(state.soundOn));
    soundBtn.addEventListener("click", () => {
      state.soundOn = !state.soundOn;
      if (state.soundOn) playClickSound();
      renderTopBar();
      if (isComicActive()) {
        const value = getActiveComicValue();
        if (value && hasComic(value) && comicProgressFillEl) {
          const total = value.comicPanels.length;
          const idx = Math.max(0, Math.min(state.comicIndex, total - 1));
          startComicCutPlayback(value, idx, total, value.comicPanels[idx], comicProgressFillEl);
        }
      }
    });

    topBar.appendChild(homeBtn);
    topBar.appendChild(tray);
    topBar.appendChild(soundBtn);

    if (state.justEarnedId) {
      setTimeout(() => {
        state.justEarnedId = null;
      }, 600);
    }
  }

  // ===== 화면 1: 시작 / 게임 팩 진열대 =====
  function renderHome(stage) {
    const screen = makeEl("div", "home-screen");

    // 상단 반투명 영역: 가이드라인 안내 한 줄 + 학교명·교표·앱 제목 + 블록 게이지
    const topArea = makeEl("div", "home-top-area");
    topArea.appendChild(makeEl("div", "guideline-banner", DATA.guidelineNotice));

    const hero = makeEl("div", "home-hero");
    const heroLeft = makeEl("div", "home-hero-left");
    heroLeft.appendChild(createEmblemNode("home-emblem"));

    const titleGroup = makeEl("div", "home-title-group");
    titleGroup.appendChild(makeEl("p", "home-school-name", DATA.schoolName));
    titleGroup.appendChild(makeEl("h1", "home-app-title", DATA.appTitle));
    heroLeft.appendChild(titleGroup);

    const progBox = makeEl("div", "home-progress-box");
    const progLabel = makeEl("div", "home-progress-label");
    progLabel.appendChild(makeEl("span", "", "배지 모으기"));
    progLabel.appendChild(makeEl("span", "", `${getEarnedCount()} / ${DATA.values.length}`));
    progBox.appendChild(progLabel);
    progBox.appendChild(createPixelBar(getEarnedCount(), DATA.values.length));

    hero.appendChild(heroLeft);
    hero.appendChild(progBox);
    topArea.appendChild(hero);
    screen.appendChild(topArea);

    // 배경 그림의 5개 빈 슬롯 위에 정확히 놓이는 게임 팩 버튼 5개
    const grid = makeEl("div", "pack-grid");
    DATA.values.forEach((v) => {
      const isEarned = Boolean(state.earned[v.id]);
      const card = makeEl("button", `pack-card${isEarned ? " earned" : ""}`);
      card.type = "button";

      const cardTop = makeEl("div", "pack-card-top", v.fileLabel);
      cardTop.style.backgroundColor = v.color;

      const cardBody = makeEl("div", "pack-card-body");
      cardBody.appendChild(createBadgeBox(v, "pack-badge-box", isEarned, true));
      cardBody.appendChild(makeEl("div", "pack-value-name", v.name));
      cardBody.appendChild(
        makeEl("div", "pack-status-text", isEarned ? "★ 클리어!" : "미획득 · 도전")
      );

      card.appendChild(cardTop);
      card.appendChild(cardBody);

      card.addEventListener("click", () => {
        playClickSound();
        openValue(v.id);
      });

      grid.appendChild(card);
    });
    screen.appendChild(grid);

    // 하단 반투명 버튼 영역
    const bottomArea = makeEl("div", "home-bottom-area");
    const actions = makeEl("div", "home-actions");
    const hintText = allBadgesEarned()
      ? "배지 5개를 모두 모았어요! 다짐서를 완성해 보세요."
      : "게임 팩을 하나씩 골라 5개 배지를 모두 모아 보세요.";
    actions.appendChild(makeEl("p", "home-hint", hintText));

    const btnRow = makeEl("div", "home-action-buttons");
    const rowMain = makeEl("div", "home-btn-row");
    const nextValue = DATA.values.find((v) => !state.earned[v.id]);
    if (nextValue) {
      const startBtn = makeEl(
        "button",
        "btn btn-primary btn-sm",
        getEarnedCount() === 0 ? "▶ 게임 시작" : `▶ ${nextValue.name} 이어하기`
      );
      startBtn.type = "button";
      startBtn.addEventListener("click", () => {
        playClickSound();
        openValue(nextValue.id);
      });
      rowMain.appendChild(startBtn);
    }

    const certBtn = makeEl(
      "button",
      allBadgesEarned() ? "btn btn-indigo btn-sm" : "btn btn-sm",
      "★ 다짐서 만들기"
    );
    certBtn.type = "button";
    certBtn.disabled = !allBadgesEarned();
    certBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "certificate";
      render();
    });
    rowMain.appendChild(certBtn);

    const certPreviewBtn = makeEl("button", "btn btn-sm", "인증서 예시 보기");
    certPreviewBtn.type = "button";
    certPreviewBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "certPreview";
      render();
    });
    rowMain.appendChild(certPreviewBtn);

    const rowSub = makeEl("div", "home-btn-row");
    const stickerBtn = makeEl("button", "btn btn-mint btn-sm", "스티커 인쇄");
    stickerBtn.type = "button";
    stickerBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "stickers";
      render();
    });
    rowSub.appendChild(stickerBtn);

    const comicsBtn = makeEl("button", "btn btn-pink btn-sm", "만화 모아보기");
    comicsBtn.type = "button";
    comicsBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "comics";
      state.galleryValueId = null;
      state.comicIndex = 0;
      render();
    });
    rowSub.appendChild(comicsBtn);

    const missionsBtn = makeEl("button", "btn btn-sm", "미션 모아보기");
    missionsBtn.type = "button";
    missionsBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "missions";
      state.galleryMissionId = null;
      render();
    });
    rowSub.appendChild(missionsBtn);

    btnRow.appendChild(rowMain);
    btnRow.appendChild(rowSub);
    actions.appendChild(btnRow);
    bottomArea.appendChild(actions);
    screen.appendChild(bottomArea);

    // 시작 화면 맨 아래 배경 그림 AI 제작 표시
    if (DATA.backgroundImage && DATA.backgroundImage.src && DATA.backgroundImage.isAiGenerated) {
      screen.appendChild(
        makeEl("p", "bg-ai-credit", DATA.backgroundImage.creditText || "배경 그림: 생성형 AI로 제작")
      );
    }

    stage.appendChild(screen);
  }

  function openValue(valueId) {
    stopComicTimers();
    const value = DATA.values.find((v) => v.id === valueId);
    if (!value) return;
    state.activeValueId = value.id;
    state.activeStep = getFirstAvailableStep(value);
    state.comicIndex = 0;
    state.view = "value";
    render();
  }

  // ===== 화면 2: 핵심 가치 단계 (만화 → 설명 → 미션 → 약속 → 배지) =====
  function renderValueView(stage) {
    const value = getActiveValue();
    const screen = makeEl("div", "value-screen");
    screen.style.setProperty("--value-key", value.keyColor || value.color);
    screen.style.setProperty("--value-key-text", value.keyTextColor || "#1E1B2E");
    screen.style.setProperty("--value-soft", value.color);

    // 상단 5단계 흐름 표시줄
    const strip = makeEl("div", "step-strip");
    const steps = [
      { key: "comic", label: "1. 만화", empty: !hasComic(value) },
      { key: "guide", label: "2. 설명", empty: false },
      { key: "mission", label: "3. 미션", empty: !hasMission(value) },
      { key: "promise", label: "4. 약속", empty: false },
      { key: "badge", label: "5. 배지", empty: false },
    ];

    const stepRank = { comic: 0, guide: 1, mission: 2, promise: 3, badge: 4 };
    const currentRank = stepRank[state.activeStep] ?? 1;

    steps.forEach((s, idx) => {
      let cls = "step-node";
      if (s.empty) {
        cls += " empty";
      } else if (s.key === state.activeStep) {
        cls += " active";
      } else if (s.key === "badge" && state.earned[value.id]) {
        cls += " done";
      } else if (idx < currentRank) {
        cls += " done";
      }

      const node = makeEl("div", cls);
      node.appendChild(makeEl("span", "", s.label));
      if (s.empty) {
        node.appendChild(makeEl("span", "step-sub", "(추후)"));
      }
      strip.appendChild(node);
    });
    screen.appendChild(strip);

    // 메인 창
    const win = makeEl("section", "y2k-window value-window");
    const tb = makeEl("div", "y2k-titlebar");
    const stepFileName = {
      comic: "comic.exe",
      guide: "guide.exe",
      mission: "mission.exe",
      promise: "promise.exe",
    }[state.activeStep];
    tb.style.backgroundColor = value.keyColor || value.color;
    tb.style.color = value.keyTextColor || "#1E1B2E";
    tb.appendChild(
      makeEl("div", "win-title-text", `${stepFileName} — ${value.order}. ${value.name}`)
    );
    tb.appendChild(createWinControls());
    win.appendChild(tb);

    const body = makeEl(
      "div",
      `y2k-body${state.activeStep === "mission" ? " is-mission" : ""}`
    );
    const content = makeEl("div", "step-content-area");

    if (state.activeStep === "comic") {
      renderComicStep(content, value);
    } else if (state.activeStep === "guide") {
      renderGuideStep(content, value);
    } else if (state.activeStep === "mission") {
      renderMissionStep(content, value);
    } else if (state.activeStep === "promise") {
      renderPromiseStep(content, value);
    }

    body.appendChild(content);

    // 하단 이동 버튼 (만화 진행 중에는 건너뛰기 불가)
    if (state.activeStep === "comic") {
      const comicFooter = makeEl("div", "step-footer comic-footer");
      const backHomeBtn = makeEl("button", "btn btn-sm", "◀ 게임 팩 목록");
      backHomeBtn.type = "button";
      backHomeBtn.addEventListener("click", () => {
        playClickSound();
        stopComicTimers();
        state.view = "home";
        render();
      });
      comicFooter.appendChild(backHomeBtn);
      body.appendChild(comicFooter);
    } else {
      const footer = makeEl("div", "step-footer");
      const prevStep = getPrevStep(value, state.activeStep);
      const backBtn = makeEl("button", "btn btn-sm", prevStep ? "◀ 이전 단계" : "◀ 게임 팩 목록");
      backBtn.type = "button";
      backBtn.addEventListener("click", () => {
        playClickSound();
        stopComicTimers();
        if (prevStep) {
          state.activeStep = prevStep;
          if (prevStep === "comic") state.comicIndex = 0;
        } else {
          state.view = "home";
        }
        render();
      });
      footer.appendChild(backBtn);

      if (state.activeStep === "promise") {
        const checks = state.checked[value.id];
        const allChecked = checks.every(Boolean);
        const getBadgeBtn = makeEl(
          "button",
          allChecked ? "btn btn-primary" : "btn",
          state.earned[value.id] ? "★ 배지 다시 보기" : "★ 배지 받기"
        );
        getBadgeBtn.type = "button";
        getBadgeBtn.disabled = !allChecked;
        getBadgeBtn.addEventListener("click", () => {
          claimBadge(value);
        });
        footer.appendChild(getBadgeBtn);
      } else if (
        state.activeStep === "mission" &&
        value.mission &&
        state.missionSolved[value.id]
      ) {
        // 완료 시 결과 칸의 [약속 보러 가기] 버튼으로 바로 이동하도록 중복 버튼 생략
      } else {
        const nextStep = getNextStep(value, state.activeStep);
        const nextLabelMap = {
          guide: "다음: 설명 보기 ▶",
          mission: "다음: 상황 미션 ▶",
          promise: "다음: 약속 체크 ▶",
        };
        const nextBtn = makeEl(
          "button",
          "btn btn-primary",
          nextLabelMap[nextStep] || "다음 ▶"
        );
        nextBtn.type = "button";
        if (state.activeStep === "mission" && !state.missionSolved[value.id]) {
          nextBtn.disabled = true;
        }
        nextBtn.addEventListener("click", () => {
          playClickSound();
          if (nextStep) {
            state.activeStep = nextStep;
            render();
          }
        });
        footer.appendChild(nextBtn);
      }

      body.appendChild(footer);
    }

    win.appendChild(body);
    screen.appendChild(win);
    stage.appendChild(screen);
  }

  function isComicActive() {
    return (
      (state.view === "value" && state.activeStep === "comic") ||
      (state.view === "comics" && Boolean(state.galleryValueId))
    );
  }

  function getActiveComicValue() {
    if (state.view === "comics" && state.galleryValueId) {
      return DATA.values.find((v) => v.id === state.galleryValueId) || null;
    }
    return getActiveValue();
  }

  function advanceComicFrom(value, idx, total) {
    if (!isComicActive()) return;
    if (idx + 1 < total) {
      state.comicIndex = idx + 1;
      render();
    } else if (state.view === "comics") {
      stopComicTimers();
      state.galleryValueId = null;
      state.comicIndex = 0;
      render();
    } else {
      const nextStep = getNextStep(value, "comic") || "guide";
      state.activeStep = nextStep;
      state.comicIndex = 0;
      render();
    }
  }

  function startComicCutPlayback(value, idx, total, panel, fill) {
    stopComicTimers();
    const myPlayId = comicPlayId;
    comicProgressFillEl = fill;

    const startFiveSecondFallback = () => {
      if (comicPlayId !== myPlayId) return;
      if (!isComicActive()) return;
      if (comicAudio) {
        comicAudio.onended = null;
        comicAudio.onerror = null;
        try {
          comicAudio.pause();
        } catch (_e) {
          // 무시
        }
      }
      if (comicRaf) cancelAnimationFrame(comicRaf);
      if (comicTimer) clearTimeout(comicTimer);

      comicStartAt = performance.now();
      const updateTimerProgress = (now) => {
        if (comicPlayId !== myPlayId) return;
        if (!isComicActive()) return;
        const elapsed = Math.min(now - comicStartAt, COMIC_CUT_MS);
        const pct = ((idx + elapsed / COMIC_CUT_MS) / total) * 100;
        fill.style.width = `${Math.min(100, pct)}%`;
        if (elapsed < COMIC_CUT_MS) {
          comicRaf = requestAnimationFrame(updateTimerProgress);
        }
      };
      comicRaf = requestAnimationFrame(updateTimerProgress);

      comicTimer = setTimeout(() => {
        if (comicPlayId !== myPlayId) return;
        advanceComicFrom(value, idx, total);
      }, COMIC_CUT_MS);
    };

    if (state.soundOn && panel.audioSrc) {
      const audio = getComicAudio();
      audio.onended = null;
      audio.onerror = null;
      audio.src = panel.audioSrc;
      try {
        audio.currentTime = 0;
      } catch (_e) {
        // 메타데이터 로드 전이면 무시
      }
      fill.style.width = `${(idx / total) * 100}%`;

      const updateAudioProgress = () => {
        if (comicPlayId !== myPlayId) return;
        if (!isComicActive()) return;
        if (audio.duration && isFinite(audio.duration) && audio.duration > 0) {
          const ratio = Math.min(1, Math.max(0, audio.currentTime / audio.duration));
          const pct = ((idx + ratio) / total) * 100;
          fill.style.width = `${Math.min(100, pct)}%`;
        }
        if (!audio.ended && !audio.paused) {
          comicRaf = requestAnimationFrame(updateAudioProgress);
        }
      };

      audio.onended = () => {
        if (comicPlayId !== myPlayId) return;
        if (comicRaf) {
          cancelAnimationFrame(comicRaf);
          comicRaf = null;
        }
        fill.style.width = `${((idx + 1) / total) * 100}%`;
        comicTimer = setTimeout(() => {
          if (comicPlayId !== myPlayId) return;
          advanceComicFrom(value, idx, total);
        }, 200);
      };

      audio.onerror = () => {
        if (comicPlayId !== myPlayId) return;
        startFiveSecondFallback();
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (comicPlayId !== myPlayId) return;
            comicRaf = requestAnimationFrame(updateAudioProgress);
          })
          .catch(() => {
            if (comicPlayId !== myPlayId) return;
            startFiveSecondFallback();
          });
      } else {
        comicRaf = requestAnimationFrame(updateAudioProgress);
      }
    } else {
      startFiveSecondFallback();
    }
  }

  function renderComicStep(container, value) {
    stopComicTimers();
    const panels = value.comicPanels;
    const total = panels.length;
    if (total === 0) return;

    const idx = Math.max(0, Math.min(state.comicIndex, total - 1));
    const panel = panels[idx];

    const viewer = makeEl("div", "comic-viewer");

    // 한 컷 크게 + 코드로 얹은 말풍선 (얼굴 가리지 않는 위치)
    const stageFrame = makeEl("div", "comic-stage-frame");
    const img = document.createElement("img");
    img.className = "comic-single-img";
    img.src = panel.imageSrc;
    img.alt = value.name;
    stageFrame.appendChild(img);

    if (panel.text) {
      const bubble = makeEl(
        "div",
        `comic-bubble pos-${panel.bubblePos || "top-left"} tail-${panel.tail || "down-center"}`
      );
      if (panel.speaker) {
        bubble.appendChild(makeEl("span", "comic-bubble-speaker", panel.speaker));
      }
      bubble.appendChild(makeEl("p", "comic-bubble-text", panel.text));
      stageFrame.appendChild(bubble);
    }

    viewer.appendChild(stageFrame);

    // 진행 바만 표시 (컷 번호, 컷 설명, 컷 고르기 버튼 없음)
    const track = makeEl("div", "comic-progress-track");
    track.setAttribute("role", "progressbar");
    const fill = makeEl("div", "comic-progress-fill");
    track.appendChild(fill);
    viewer.appendChild(track);

    // 만화 바로 아래 AI 제작 표시
    if (panel.isAiGenerated) {
      viewer.appendChild(
        makeEl(
          "p",
          "ai-credit comic-ai-credit",
          DATA.comicAiCreditText || "그림·목소리: 생성형 AI로 제작"
        )
      );
    }

    container.appendChild(viewer);

    // 소리 켜짐: 대사 음성 재생 후 다음 컷으로 / 소리 꺼짐·재생 불가: 5초 뒤 다음 컷으로
    startComicCutPlayback(value, idx, total, panel, fill);
  }

  function renderGuideStep(container, value) {
    const layout = makeEl("div", "guide-layout");
    const isEarned = Boolean(state.earned[value.id]);

    const badgePanel = makeEl("div", "guide-badge-panel");
    badgePanel.appendChild(createBadgeBox(value, "guide-badge-box", isEarned, true));
    badgePanel.appendChild(
      makeEl("p", "guide-badge-state", isEarned ? "★ 배지 획득 완료" : "배지 미획득 (흑백)")
    );

    const textPanel = makeEl("div", "guide-text-panel");
    textPanel.appendChild(makeEl("h2", "guide-heading", `${value.order}. ${value.descriptionTitle || value.name}`));
    textPanel.appendChild(makeEl("p", "guide-desc", value.description));
    if (value.descriptionSource) {
      textPanel.appendChild(makeEl("p", "guide-source", value.descriptionSource));
    }

    layout.appendChild(badgePanel);
    layout.appendChild(textPanel);
    container.appendChild(layout);
  }

  function getMissionStore(value, isGallery) {
    const stateMap = isGallery ? state.galleryMissionState : state.missionState;
    const solvedMap = isGallery ? state.galleryMissionSolved : state.missionSolved;
    if (!stateMap[value.id]) {
      stateMap[value.id] = {
        chosen: {},
        closed: {},
        hidden: {},
        placed: {},
        pickedId: null,
        selectedTagId: null,
        wrongKey: null,
        showHint: false,
      };
    }
    return {
      progress: stateMap[value.id],
      isSolved: Boolean(solvedMap[value.id]),
      markSolved: () => {
        solvedMap[value.id] = true;
      },
      reset: () => {
        delete stateMap[value.id];
        delete solvedMap[value.id];
      },
    };
  }

  function scheduleClearShake(progress) {
    if (progress.wrongKey) {
      const token = progress.wrongKey;
      setTimeout(() => {
        if (progress.wrongKey === token) {
          progress.wrongKey = null;
        }
      }, 420);
    }
  }

  function buildMissionShell(value, mission, { countText, isSolved, showHint, isGallery }) {
    const wrap = makeEl("div", "mission-shell");

    // 1. '미션' 꼬리표와 제목
    const head = makeEl("div", "mission-head");
    head.appendChild(makeEl("span", "mission-tag", mission.tag || "미션"));
    head.appendChild(makeEl("h2", "mission-title", mission.title));
    wrap.appendChild(head);

    // 2. 상황 한 문장, 그 아래 지시 한 문장(굵고 크게)
    const promptBox = makeEl("div", "mission-prompt");
    promptBox.appendChild(makeEl("p", "mission-situation", mission.situation));
    promptBox.appendChild(makeEl("p", "mission-instruction", mission.instruction));
    wrap.appendChild(promptBox);

    // 3. 조작 화면: 진짜 디벗 창처럼 보이는 카드 하나
    const deviceCard = makeEl("div", "mission-device-card");
    const deviceBar = makeEl("div", "mission-device-bar");
    deviceBar.appendChild(
      makeEl("span", "mission-device-title", `${mission.icon || "⚙️"} ${mission.screenTitle}`)
    );
    if (countText) {
      deviceBar.appendChild(makeEl("span", "mission-device-count", countText));
    }
    deviceCard.appendChild(deviceBar);

    const deviceBody = makeEl("div", "mission-device-body");
    deviceCard.appendChild(deviceBody);
    wrap.appendChild(deviceCard);

    // 4. 결과 칸
    const resultCls = isSolved
      ? "mission-result is-complete"
      : showHint
        ? "mission-result is-hint"
        : "mission-result";
    const resultBox = makeEl("div", resultCls);
    resultBox.setAttribute("aria-live", "polite");

    if (isSolved) {
      const textWrap = makeEl("div", "mission-result-text");
      textWrap.appendChild(
        makeEl("span", "mission-result-badge", mission.completeTitle || "미션 완료!")
      );
      textWrap.appendChild(makeEl("p", "mission-result-msg", mission.learned));
      resultBox.appendChild(textWrap);

      const goLabel = isGallery
        ? "미션 목록으로 ▶"
        : `${mission.nextButtonLabel || "약속 보러 가기"} ▶`;
      const goBtn = makeEl("button", "btn btn-primary btn-sm mission-go-btn", goLabel);
      goBtn.type = "button";
      goBtn.addEventListener("click", () => {
        playClickSound();
        if (isGallery) {
          state.galleryMissionId = null;
        } else {
          state.activeStep = getNextStep(value, "mission") || "promise";
        }
        render();
      });
      resultBox.appendChild(goBtn);
    } else if (showHint) {
      const textWrap = makeEl("div", "mission-result-text");
      textWrap.appendChild(makeEl("span", "mission-hint-badge", "힌트"));
      textWrap.appendChild(makeEl("p", "mission-result-msg", mission.hint));
      resultBox.appendChild(textWrap);
    } else {
      resultBox.appendChild(
        makeEl("p", "mission-result-msg is-muted", "화면 속 알맞은 곳을 눌러 미션을 완료해 보세요.")
      );
    }

    wrap.appendChild(resultBox);
    return { wrap, deviceBody };
  }

  function renderRoleSwitchMission(container, value, isGallery) {
    const mission = value.mission;
    const store = getMissionStore(value, isGallery);
    const { progress } = store;
    const total = mission.items.length;
    const correctCount = mission.items.filter(
      (item) => progress.chosen[item.id] === item.answer
    ).length;
    const isSolved = store.isSolved || correctCount === total;
    if (isSolved && !store.isSolved) store.markSolved();

    const { wrap, deviceBody } = buildMissionShell(value, mission, {
      countText: `${correctCount} / ${total}`,
      isSolved,
      showHint: progress.showHint,
      isGallery,
    });

    const list = makeEl("div", "mission-switch-list");
    mission.items.forEach((item) => {
      const picked = progress.chosen[item.id] || null;
      const isRight = picked === item.answer;
      const isWrongRow = progress.wrongKey && progress.wrongKey.startsWith(`${item.id}:`);

      const row = makeEl(
        "div",
        `mission-switch-row${isRight ? " is-done" : ""}${isWrongRow ? " is-shake" : ""}`
      );

      const labelWrap = makeEl("div", "mission-row-label");
      labelWrap.appendChild(makeEl("span", "mission-row-emoji", item.emoji));
      labelWrap.appendChild(makeEl("span", "mission-row-text", item.text));
      row.appendChild(labelWrap);

      const switchGroup = makeEl("div", "mission-toggle-group");
      switchGroup.setAttribute("role", "group");
      switchGroup.setAttribute("aria-label", item.text);

      [
        { side: "left", label: mission.leftLabel },
        { side: "right", label: mission.rightLabel },
      ].forEach((opt) => {
        const isSelected = picked === opt.side;
        const isThisWrong = progress.wrongKey === `${item.id}:${opt.side}`;
        const cls = [
          "mission-toggle-btn",
          isSelected && isRight ? "is-correct" : "",
          isThisWrong ? "is-wrong" : "",
          isRight && !isSelected ? "is-dim" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const btn = makeEl("button", cls, isSelected && isRight ? `✓ ${opt.label}` : opt.label);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(isSelected && isRight));
        if (isRight) btn.disabled = true;
        btn.addEventListener("click", () => {
          if (isRight) return;
          if (opt.side === item.answer) {
            progress.chosen[item.id] = opt.side;
            progress.wrongKey = null;
            progress.showHint = false;
            const nowCorrect = mission.items.filter(
              (it) => progress.chosen[it.id] === it.answer
            ).length;
            if (nowCorrect === total) {
              store.markSolved();
              playClearSound();
            } else {
              playCheckSound(true);
            }
            render();
          } else {
            progress.wrongKey = `${item.id}:${opt.side}`;
            progress.showHint = true;
            playCheckSound(false);
            render();
          }
        });
        switchGroup.appendChild(btn);
      });

      row.appendChild(switchGroup);
      list.appendChild(row);
    });

    deviceBody.appendChild(list);
    container.appendChild(wrap);
    scheduleClearShake(progress);
  }

  function renderCloseNotificationsMission(container, value, isGallery) {
    const mission = value.mission;
    const store = getMissionStore(value, isGallery);
    const { progress } = store;
    const targetTotal = mission.items.filter((it) => it.shouldClose).length;
    const closedCount = mission.items.filter((it) => it.shouldClose && progress.closed[it.id]).length;
    const isSolved = store.isSolved || closedCount === targetTotal;
    if (isSolved && !store.isSolved) store.markSolved();

    const { wrap, deviceBody } = buildMissionShell(value, mission, {
      countText: `닫은 알림 ${closedCount} / ${targetTotal}`,
      isSolved,
      showHint: progress.showHint,
      isGallery,
    });

    const list = makeEl("div", "mission-notif-list");
    mission.items.forEach((item) => {
      const isClosed = Boolean(progress.closed[item.id]);
      const isWrong = progress.wrongKey === item.id;

      const card = makeEl(
        "div",
        `mission-notif-card${isClosed ? " is-closed" : ""}${isWrong ? " is-shake is-wrong" : ""}`
      );

      const left = makeEl("div", "mission-row-label");
      left.appendChild(makeEl("span", "mission-row-emoji", item.emoji));
      left.appendChild(makeEl("span", "mission-row-text", item.text));
      card.appendChild(left);

      const closeBtn = makeEl(
        "button",
        `mission-close-btn${isClosed ? " is-done" : ""}`,
        isClosed ? "✓ 닫음" : "✕ 닫기"
      );
      closeBtn.type = "button";
      closeBtn.setAttribute("aria-label", `${item.text} 닫기`);
      if (isClosed) closeBtn.disabled = true;
      closeBtn.addEventListener("click", () => {
        if (isClosed) return;
        if (item.shouldClose) {
          progress.closed[item.id] = true;
          progress.wrongKey = null;
          progress.showHint = false;
          const nowCount = mission.items.filter(
            (it) => it.shouldClose && progress.closed[it.id]
          ).length;
          if (nowCount === targetTotal) {
            store.markSolved();
            playClearSound();
          } else {
            playCheckSound(true);
          }
          render();
        } else {
          progress.wrongKey = item.id;
          progress.showHint = true;
          playCheckSound(false);
          render();
        }
      });
      card.appendChild(closeBtn);
      list.appendChild(card);
    });

    deviceBody.appendChild(list);
    container.appendChild(wrap);
    scheduleClearShake(progress);
  }

  function renderRewriteMessageMission(container, value, isGallery) {
    const mission = value.mission;
    const store = getMissionStore(value, isGallery);
    const { progress } = store;
    const rightItem = mission.items.find((it) => it.isCorrect);
    const isSolved = store.isSolved || (rightItem && progress.pickedId === rightItem.id);
    if (isSolved && !store.isSolved) store.markSolved();

    const { wrap, deviceBody } = buildMissionShell(value, mission, {
      countText: isSolved ? "1 / 1" : "0 / 1",
      isSolved,
      showHint: progress.showHint,
      isGallery,
    });

    const chatWrap = makeEl("div", "mission-chat-wrap");

    // 상단: 친구 말풍선 + 내 입력 창
    const chatThread = makeEl("div", "mission-chat-thread");
    const friendRow = makeEl("div", "mission-chat-row is-friend");
    const friendBubble = makeEl("div", "mission-chat-bubble is-friend");
    friendBubble.appendChild(makeEl("span", "mission-chat-sender", `👦 ${mission.friendSpeaker}`));
    friendBubble.appendChild(makeEl("span", "mission-chat-msg", mission.friendMessage));
    friendRow.appendChild(friendBubble);
    chatThread.appendChild(friendRow);

    const draftRow = makeEl("div", "mission-chat-row is-me");
    const draftBox = makeEl(
      "div",
      `mission-chat-bubble is-draft${isSolved ? " is-rewritten" : ""}`
    );
    draftBox.appendChild(
      makeEl(
        "span",
        "mission-chat-sender",
        isSolved ? `✓ ${mission.draftSpeaker} (고쳐 썼어요!)` : `✏️ ${mission.draftSpeaker}`
      )
    );
    draftBox.appendChild(
      makeEl(
        "span",
        "mission-chat-msg",
        isSolved && rightItem ? rightItem.text : `"${mission.draftMessage}"`
      )
    );
    draftRow.appendChild(draftBox);
    chatThread.appendChild(draftRow);
    chatWrap.appendChild(chatThread);

    // 하단: 바꿔 쓸 말 카드 4개 (2×2 그리드로 한 화면에 넉넉히!)
    const optionsGrid = makeEl("div", "mission-rewrite-grid");
    mission.items.forEach((item) => {
      const isPickedRight = isSolved && item.isCorrect;
      const isWrong = progress.wrongKey === item.id;
      const cls = [
        "mission-rewrite-card",
        isPickedRight ? "is-correct" : "",
        isWrong ? "is-wrong is-shake" : "",
        isSolved && !item.isCorrect ? "is-dim" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const btn = makeEl("button", cls);
      btn.type = "button";
      if (isSolved) btn.disabled = true;
      btn.appendChild(makeEl("span", "mission-row-emoji", item.emoji));
      btn.appendChild(
        makeEl("span", "mission-row-text", isPickedRight ? `✓ ${item.text}` : item.text)
      );
      btn.addEventListener("click", () => {
        if (isSolved) return;
        if (item.isCorrect) {
          progress.pickedId = item.id;
          progress.wrongKey = null;
          progress.showHint = false;
          store.markSolved();
          playClearSound();
          render();
        } else {
          progress.wrongKey = item.id;
          progress.showHint = true;
          playCheckSound(false);
          render();
        }
      });
      optionsGrid.appendChild(btn);
    });

    chatWrap.appendChild(optionsGrid);
    deviceBody.appendChild(chatWrap);
    container.appendChild(wrap);
    scheduleClearShake(progress);
  }

  function renderHidePrivacyMission(container, value, isGallery) {
    const mission = value.mission;
    const store = getMissionStore(value, isGallery);
    const { progress } = store;
    const targetTotal = mission.items.filter((it) => it.shouldHide).length;
    const hiddenCount = mission.items.filter((it) => it.shouldHide && progress.hidden[it.id]).length;
    const isSolved = store.isSolved || hiddenCount === targetTotal;
    if (isSolved && !store.isSolved) store.markSolved();

    const { wrap, deviceBody } = buildMissionShell(value, mission, {
      countText: `가린 곳 ${hiddenCount} / ${targetTotal}`,
      isSolved,
      showHint: progress.showHint,
      isGallery,
    });

    // 사진 편집 프레임 안에 5개 물건 카드(위 3장, 아래 2장)
    const photoFrame = makeEl("div", "mission-photo-frame");
    const grid = makeEl("div", "mission-photo-grid");

    mission.items.forEach((item) => {
      const isHidden = Boolean(progress.hidden[item.id]);
      const isWrong = progress.wrongKey === item.id;
      const cls = [
        "mission-photo-item",
        isHidden ? "is-hidden" : "",
        isWrong ? "is-wrong is-shake" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const btn = makeEl("button", cls);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(isHidden));
      if (isHidden) btn.disabled = true;

      btn.appendChild(makeEl("span", "mission-photo-emoji", isHidden ? "🙈" : item.emoji));
      btn.appendChild(
        makeEl("span", "mission-photo-text", isHidden ? "개인정보 가림 완료!" : item.text)
      );
      if (isHidden) {
        btn.appendChild(makeEl("span", "mission-sticker-badge", "✓ 가림 스티커"));
      } else {
        btn.appendChild(makeEl("span", "mission-sticker-hint", "눌러서 확인"));
      }

      btn.addEventListener("click", () => {
        if (isHidden) return;
        if (item.shouldHide) {
          progress.hidden[item.id] = true;
          progress.wrongKey = null;
          progress.showHint = false;
          const nowCount = mission.items.filter(
            (it) => it.shouldHide && progress.hidden[it.id]
          ).length;
          if (nowCount === targetTotal) {
            store.markSolved();
            playClearSound();
          } else {
            playCheckSound(true);
          }
          render();
        } else {
          progress.wrongKey = item.id;
          progress.showHint = true;
          playCheckSound(false);
          render();
        }
      });

      grid.appendChild(btn);
    });

    photoFrame.appendChild(grid);
    deviceBody.appendChild(photoFrame);
    container.appendChild(wrap);
    scheduleClearShake(progress);
  }

  function renderDragSourceMission(container, value, isGallery) {
    const mission = value.mission;
    const store = getMissionStore(value, isGallery);
    const { progress } = store;
    const total = mission.slots.length;
    const matchedCount = mission.slots.filter(
      (sl) => progress.placed[sl.id] === sl.acceptTagId
    ).length;
    const isSolved = store.isSolved || matchedCount === total;
    if (isSolved && !store.isSolved) store.markSolved();

    const { wrap, deviceBody } = buildMissionShell(value, mission, {
      countText: `붙인 출처 ${matchedCount} / ${total}`,
      isSolved,
      showHint: progress.showHint,
      isGallery,
    });

    const board = makeEl("div", "mission-drag-board");

    const tryPlaceTagOnSlot = (tagId, slot) => {
      if (!tagId || progress.placed[slot.id]) return;
      if (slot.acceptTagId === tagId) {
        progress.placed[slot.id] = tagId;
        progress.selectedTagId = null;
        progress.wrongKey = null;
        progress.showHint = false;
        const nowMatched = mission.slots.filter(
          (sl) => progress.placed[sl.id] === sl.acceptTagId
        ).length;
        if (nowMatched === total) {
          store.markSolved();
          playClearSound();
        } else {
          playCheckSound(true);
        }
        render();
      } else {
        progress.wrongKey = slot.id;
        progress.selectedTagId = null;
        progress.showHint = true;
        playCheckSound(false);
        render();
      }
    };

    // 상단: 발표 자료 4칸 (빈 출처 자리)
    const slotsGrid = makeEl("div", "mission-slots-grid");
    mission.slots.forEach((slot) => {
      const placedTagId = progress.placed[slot.id];
      const placedItem = placedTagId
        ? mission.items.find((it) => it.id === placedTagId)
        : null;
      const isWrong = progress.wrongKey === slot.id;
      const cls = [
        "mission-drop-slot",
        placedItem ? "is-filled" : "",
        isWrong ? "is-wrong is-shake" : "",
        !placedItem && progress.selectedTagId ? "is-ready" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const card = makeEl("div", cls);
      card.dataset.slotId = slot.id;

      const cardHead = makeEl("div", "mission-slot-head");
      cardHead.appendChild(makeEl("span", "mission-slot-emoji", slot.emoji));
      cardHead.appendChild(makeEl("span", "mission-slot-label", slot.label));
      card.appendChild(cardHead);

      const zone = makeEl(
        "div",
        `mission-slot-zone${placedItem ? " is-filled" : ""}`,
        placedItem
          ? `✓ ${placedItem.emoji} ${placedItem.text}`
          : progress.selectedTagId
            ? "여기에 놓기 (누르기)"
            : "출처 딱지 놓는 곳"
      );
      card.appendChild(zone);

      card.addEventListener("click", () => {
        if (!placedItem && progress.selectedTagId) {
          tryPlaceTagOnSlot(progress.selectedTagId, slot);
        }
      });

      slotsGrid.appendChild(card);
    });
    board.appendChild(slotsGrid);

    // 하단: 끌 수 있는 출처 딱지 모음 (손가락 터치·마우스 끌기 + 탭 선택 모두 지원)
    const trayLabel = makeEl(
      "div",
      "mission-tray-label",
      "👇 딱지를 끌어다(또는 눌러 고른 뒤 칸을 눌러) 붙이세요"
    );
    board.appendChild(trayLabel);

    const tray = makeEl("div", "mission-tag-tray");
    const usedIds = new Set(Object.values(progress.placed));

    mission.items.forEach((item) => {
      const isUsed = usedIds.has(item.id);
      const isSelected = progress.selectedTagId === item.id;
      const cls = [
        "mission-drag-tag",
        isUsed ? "is-used" : "",
        isSelected ? "is-selected" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const chip = makeEl("button", cls, `${item.emoji} ${item.text}`);
      chip.type = "button";
      if (isUsed) {
        chip.disabled = true;
      } else {
        let dragging = false;
        let startX = 0;
        let startY = 0;
        let ghost = null;
        let hoveredSlotEl = null;

        const clearHover = () => {
          if (hoveredSlotEl) {
            hoveredSlotEl.classList.remove("is-hover");
            hoveredSlotEl = null;
          }
        };

        const cleanupDrag = () => {
          clearHover();
          if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
          ghost = null;
          chip.classList.remove("is-dragging");
        };

        chip.addEventListener("pointerdown", (e) => {
          if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
          startX = e.clientX;
          startY = e.clientY;
          dragging = false;
          try {
            chip.setPointerCapture(e.pointerId);
          } catch (_err) {
            // 무시
          }

          const onMove = (me) => {
            const dx = me.clientX - startX;
            const dy = me.clientY - startY;
            if (!dragging && Math.hypot(dx, dy) > 8) {
              dragging = true;
              chip.classList.add("is-dragging");
              ghost = makeEl("div", "mission-drag-ghost", `${item.emoji} ${item.text}`);
              document.body.appendChild(ghost);
            }
            if (dragging && ghost) {
              ghost.style.left = `${me.clientX}px`;
              ghost.style.top = `${me.clientY}px`;
              const slotEls = wrap.querySelectorAll(".mission-drop-slot");
              let found = null;
              slotEls.forEach((el) => {
                if (el.classList.contains("is-filled")) return;
                const r = el.getBoundingClientRect();
                if (
                  me.clientX >= r.left &&
                  me.clientX <= r.right &&
                  me.clientY >= r.top &&
                  me.clientY <= r.bottom
                ) {
                  found = el;
                }
              });
              if (found !== hoveredSlotEl) {
                clearHover();
                hoveredSlotEl = found;
                if (hoveredSlotEl) hoveredSlotEl.classList.add("is-hover");
              }
            }
          };

          const onUp = (ue) => {
            chip.removeEventListener("pointermove", onMove);
            chip.removeEventListener("pointerup", onUp);
            chip.removeEventListener("pointercancel", onCancel);
            try {
              chip.releasePointerCapture(ue.pointerId);
            } catch (_err) {
              // 무시
            }
            if (dragging) {
              const targetSlotEl = hoveredSlotEl;
              cleanupDrag();
              if (targetSlotEl) {
                const slot = mission.slots.find((sl) => sl.id === targetSlotEl.dataset.slotId);
                if (slot) tryPlaceTagOnSlot(item.id, slot);
              }
            } else {
              cleanupDrag();
              // 탭해서 고르기 토글
              playClickSound();
              progress.selectedTagId = progress.selectedTagId === item.id ? null : item.id;
              render();
            }
          };

          const onCancel = () => {
            chip.removeEventListener("pointermove", onMove);
            chip.removeEventListener("pointerup", onUp);
            chip.removeEventListener("pointercancel", onCancel);
            cleanupDrag();
          };

          chip.addEventListener("pointermove", onMove);
          chip.addEventListener("pointerup", onUp);
          chip.addEventListener("pointercancel", onCancel);
        });
      }

      tray.appendChild(chip);
    });
    board.appendChild(tray);

    deviceBody.appendChild(board);
    container.appendChild(wrap);
    scheduleClearShake(progress);
  }

  function renderMissionStep(container, value, isGallery = false) {
    if (!value || !value.mission) return;
    const type = value.mission.type;
    if (type === "roleSwitch") {
      renderRoleSwitchMission(container, value, isGallery);
      return;
    }
    if (type === "closeNotifications") {
      renderCloseNotificationsMission(container, value, isGallery);
      return;
    }
    if (type === "rewriteMessage") {
      renderRewriteMessageMission(container, value, isGallery);
      return;
    }
    if (type === "hidePrivacy") {
      renderHidePrivacyMission(container, value, isGallery);
      return;
    }
    if (type === "dragSource") {
      renderDragSourceMission(container, value, isGallery);
      return;
    }

    const box = makeEl("div", "mission-box");
    box.appendChild(makeEl("p", "mission-question", value.mission.question));

    const optionsWrap = makeEl("div", "mission-options");
    const feedback = makeEl("p", "mission-feedback", "");

    value.mission.options.forEach((opt) => {
      const btn = makeEl("button", "mission-option-btn", opt.text);
      btn.type = "button";
      btn.addEventListener("click", () => {
        if (opt.isCorrect) {
          playCheckSound(true);
          btn.classList.add("correct");
          feedback.textContent = opt.feedback || "정답이에요! 다음 단계로 이동할 수 있어요.";
          if (!isGallery) state.missionSolved[value.id] = true;
          render();
        } else {
          playCheckSound(false);
          btn.classList.add("wrong");
          feedback.textContent = opt.feedback || "다시 한 번 생각해 볼까요?";
        }
      });
      optionsWrap.appendChild(btn);
    });

    box.appendChild(optionsWrap);
    box.appendChild(feedback);
    container.appendChild(box);
  }

  function renderPromiseStep(container, value) {
    const checks = state.checked[value.id];
    const doneCount = checks.filter(Boolean).length;

    const header = makeEl("div", "promise-header");
    header.appendChild(makeEl("h2", "promise-heading", `${value.name} 약속 3가지 체크하기`));
    header.appendChild(makeEl("span", "promise-count", `체크 ${doneCount} / ${value.promises.length}`));
    container.appendChild(header);

    const list = makeEl("div", "promise-list");
    value.promises.forEach((promise, idx) => {
      const isChecked = Boolean(checks[idx]);
      const item = makeEl("button", `promise-item${isChecked ? " checked" : ""}`);
      item.type = "button";
      item.setAttribute("aria-pressed", String(isChecked));

      const cb = makeEl("span", "promise-checkbox", isChecked ? "✓" : "");
      const textWrap = makeEl("div", "promise-text-wrap");
      textWrap.appendChild(makeEl("span", "promise-num-text", `약속 ${idx + 1}`));
      textWrap.appendChild(makeEl("span", "promise-main-text", promise.text));
      if (promise.source) {
        textWrap.appendChild(makeEl("span", "promise-source", promise.source));
      }

      item.appendChild(cb);
      item.appendChild(textWrap);

      item.addEventListener("click", () => {
        checks[idx] = !checks[idx];
        playCheckSound(checks[idx]);
        render();
      });

      list.appendChild(item);
    });
    container.appendChild(list);
  }

  // ===== 배지 획득 팝업 (STAGE CLEAR! + 픽셀 반짝이 폭발) =====
  function claimBadge(value) {
    state.earned[value.id] = true;
    state.justEarnedId = value.id;
    playClearSound();
    renderTopBar();
    showClearModal(value);
  }

  function showClearModal(value) {
    const modal = getEl("clearModal");
    clearEl(modal);
    modal.classList.remove("hidden");

    // 픽셀 반짝이 폭발 파티클
    const sparkleLayer = makeEl("div", "sparkle-layer");
    const colors = ["#FFF0A3", "#9FD8FF", "#FFC0DB", "#A7F0D6", "#CFC8FF", "#6C63E8"];
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20;
      const dist = 120 + (i % 3) * 65;
      const p = makeEl("span", "sparkle-particle");
      p.style.backgroundColor = colors[i % colors.length];
      p.style.border = "2px solid #1E1B2E";
      p.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
      p.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist)}px`);
      p.style.animationDelay = `${(i % 4) * 0.04}s`;
      sparkleLayer.appendChild(p);
    }
    modal.appendChild(sparkleLayer);

    const win = makeEl("div", "y2k-window clear-modal");
    win.style.setProperty("--value-key", value.keyColor || value.color);
    win.style.setProperty("--value-key-text", value.keyTextColor || "#1E1B2E");
    win.style.setProperty("--value-soft", value.color);
    const tb = makeEl("div", "y2k-titlebar");
    tb.style.backgroundColor = value.keyColor || value.color;
    tb.style.color = value.keyTextColor || "#1E1B2E";
    tb.appendChild(makeEl("div", "win-title-text", "badge_get.exe"));
    tb.appendChild(createWinControls());
    win.appendChild(tb);

    const body = makeEl("div", "y2k-body clear-modal-body");
    body.appendChild(makeEl("div", "clear-stage-label", "★ STAGE CLEAR! ★"));
    body.appendChild(createBadgeBox(value, "clear-badge-box", true, true));
    body.appendChild(
      makeEl("p", "clear-message", `${value.badge.label || `${value.name} 배지`}를 얻었어요!`)
    );

    const progWrap = makeEl("div", "clear-progress-wrap");
    progWrap.appendChild(
      makeEl(
        "p",
        "clear-progress-caption",
        `이번 팩 100% CLEAR! (모은 배지 ${getEarnedCount()} / ${DATA.values.length})`
      )
    );
    progWrap.appendChild(createPixelBar(10, 10));
    body.appendChild(progWrap);

    const okBtn = makeEl(
      "button",
      "btn btn-primary",
      allBadgesEarned() ? "★ 다짐서 만들기" : "확인"
    );
    okBtn.type = "button";
    okBtn.addEventListener("click", () => {
      playClickSound();
      modal.classList.add("hidden");
      clearEl(modal);
      if (allBadgesEarned()) {
        state.view = "certificate";
      } else {
        state.view = "home";
      }
      render();
    });
    body.appendChild(okBtn);

    win.appendChild(body);
    modal.appendChild(win);
  }

  // ===== 화면 3: 올클리어 상장형 다짐서 (가로 4:3 + 서명 + PNG 내려받기) =====
  let sigCanvas = null;
  let sigCtx = null;
  let sigDrawing = false;
  let sigHintEl = null;

  function renderCertificate(stage, isPreview = false) {
    if (!isPreview) state.hasSignature = false;
    const screen = makeEl("div", "cert-screen");
    const win = makeEl("section", `y2k-window cert-window${isPreview ? " is-preview" : ""}`);

    const tb = makeEl("div", "y2k-titlebar");
    tb.style.backgroundColor = "#FFF0A3";
    tb.appendChild(
      makeEl(
        "div",
        "win-title-text",
        isPreview ? `${DATA.certificate.windowTitle} — 예시 보기` : DATA.certificate.windowTitle
      )
    );
    tb.appendChild(createWinControls());
    win.appendChild(tb);

    const body = makeEl("div", "y2k-body cert-body");

    // 상단: 교표 자리 + 학교명 + 제목 + 배지 5개
    const top = makeEl("div", "cert-top");
    const brand = makeEl("div", "cert-brand");
    brand.appendChild(createEmblemNode("cert-emblem"));
    const brandText = makeEl("div", "");
    brandText.appendChild(makeEl("p", "cert-school", `${DATA.schoolName} · ${DATA.appTitle}`));
    const headingRow = makeEl("div", "cert-heading-row");
    headingRow.appendChild(makeEl("h2", "cert-heading", DATA.certificate.heading));
    if (isPreview) {
      headingRow.appendChild(makeEl("span", "cert-preview-tag", "예시"));
    }
    brandText.appendChild(headingRow);
    brand.appendChild(brandText);

    const badgesCol = makeEl("div", "cert-badges-col");
    const badgesWrap = makeEl("div", "cert-badges");
    let anyAiBadge = false;
    DATA.values.forEach((v) => {
      const bw = makeEl("div", "cert-badge-wrap");
      const showEarned = isPreview || Boolean(state.earned[v.id]);
      bw.appendChild(createBadgeBox(v, "cert-badge-box", showEarned, false));
      if (v.badge.imageSrc && v.badge.isAiGenerated) {
        anyAiBadge = true;
      }
      badgesWrap.appendChild(bw);
    });
    badgesCol.appendChild(badgesWrap);
    if (anyAiBadge) {
      badgesCol.appendChild(makeEl("p", "ai-credit cert-badges-credit", DATA.aiCreditText));
    }

    top.appendChild(brand);
    top.appendChild(badgesCol);
    body.appendChild(top);

    // 가운데: 가치별 약속 15개 (윗줄 3칸 / 아랫줄 2칸)
    const promisesWrap = makeEl("div", "cert-promises-wrap");
    const topRow = makeEl("div", "cert-row-top");
    const bottomRow = makeEl("div", "cert-row-bottom");

    DATA.values.forEach((v, idx) => {
      const card = makeEl("div", "cert-value-card");
      const head = makeEl("div", "cert-value-head");
      head.style.backgroundColor = v.color;
      head.appendChild(makeEl("span", "", `${v.order}. ${v.name}`));
      head.appendChild(makeEl("span", "", isPreview || state.earned[v.id] ? "★" : "·"));
      card.appendChild(head);

      const ul = makeEl("ul", "cert-value-list");
      v.promises.forEach((p, pIdx) => {
        ul.appendChild(makeEl("li", "", `${pIdx + 1}. ${p.text}`));
      });
      card.appendChild(ul);

      if (idx < 3) {
        topRow.appendChild(card);
      } else {
        bottomRow.appendChild(card);
      }
    });

    promisesWrap.appendChild(topRow);
    promisesWrap.appendChild(bottomRow);
    body.appendChild(promisesWrap);

    // 다짐 문구
    body.appendChild(makeEl("div", "cert-pledge-line", DATA.certificate.pledgeText));

    // 날짜 + 이름 + 서명 캔버스
    const signArea = makeEl("div", "cert-sign-area");

    const dateField = makeEl("div", "cert-field");
    dateField.appendChild(makeEl("label", "", "날짜"));
    dateField.appendChild(makeEl("div", "cert-date-box", getTodayText()));

    const nameField = makeEl("div", "cert-field");
    const nameLabel = makeEl("label", "", "이름");
    nameLabel.setAttribute("for", "studentNameInput");
    const nameInput = document.createElement("input");
    nameInput.id = "studentNameInput";
    nameInput.type = "text";
    nameInput.className = `cert-name-input${isPreview ? " is-preview" : ""}`;
    nameInput.maxLength = 16;
    nameInput.autocomplete = "off";
    if (isPreview) {
      nameInput.value = "예시 학생";
      nameInput.readOnly = true;
      nameInput.setAttribute("aria-readonly", "true");
    } else {
      nameInput.placeholder = DATA.certificate.namePlaceholder;
      nameInput.value = state.studentName;
      nameInput.addEventListener("input", (e) => {
        state.studentName = e.target.value;
      });
    }
    nameField.appendChild(nameLabel);
    nameField.appendChild(nameInput);

    const sigField = makeEl("div", "cert-field");
    sigField.appendChild(makeEl("label", "", isPreview ? "서명 (예시)" : "서명 (손가락·펜·마우스)"));
    const sigBox = makeEl("div", "cert-sign-box");
    sigCanvas = document.createElement("canvas");
    sigCanvas.className = `cert-sign-canvas${isPreview ? " is-preview" : ""}`;
    sigHintEl = makeEl("div", "cert-sign-hint", DATA.certificate.signatureHint);
    if (isPreview || state.hasSignature) sigHintEl.classList.add("hidden");
    sigBox.appendChild(sigCanvas);
    sigBox.appendChild(sigHintEl);
    sigField.appendChild(sigBox);

    signArea.appendChild(dateField);
    signArea.appendChild(nameField);
    signArea.appendChild(sigField);
    body.appendChild(signArea);

    // 하단 버튼
    const actions = makeEl("div", "cert-actions");
    actions.appendChild(
      makeEl(
        "span",
        "cert-privacy-note",
        isPreview
          ? "예시 화면이에요. 배지 5개를 모두 모으면 직접 이름과 서명을 넣어 PNG로 저장할 수 있어요."
          : "이름·서명·진행 상황은 어디에도 저장·전송되지 않아요."
      )
    );

    const btnRow = makeEl("div", "cert-action-btns");
    if (!isPreview) {
      const clearSigBtn = makeEl("button", "btn btn-sm", "서명 지우기");
      clearSigBtn.type = "button";
      clearSigBtn.addEventListener("click", () => {
        playClickSound();
        clearSignatureCanvas();
      });

      const dlBtn = makeEl("button", "btn btn-primary btn-sm", "PNG 내려받기");
      dlBtn.type = "button";
      dlBtn.addEventListener("click", () => {
        playClickSound();
        downloadCertificatePng();
      });

      btnRow.appendChild(clearSigBtn);
      btnRow.appendChild(dlBtn);
    }

    const homeBtn = makeEl("button", "btn btn-mint btn-sm", "처음으로");
    homeBtn.type = "button";
    homeBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "home";
      render();
    });

    btnRow.appendChild(homeBtn);
    actions.appendChild(btnRow);
    body.appendChild(actions);

    win.appendChild(body);
    screen.appendChild(win);
    stage.appendChild(screen);

    requestAnimationFrame(() => initSignatureCanvas(isPreview));
  }

  function initSignatureCanvas(isPreview = false) {
    if (!sigCanvas) return;
    const rect = sigCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sigCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    sigCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    sigCtx = sigCanvas.getContext("2d");
    sigCtx.scale(dpr, dpr);
    sigCtx.lineCap = "round";
    sigCtx.lineJoin = "round";
    sigCtx.lineWidth = 3;
    sigCtx.strokeStyle = "#1E1B2E";

    if (isPreview) {
      const w = rect.width;
      const h = rect.height;
      sigCtx.save();
      sigCtx.strokeStyle = "#4F46CC";
      sigCtx.lineWidth = 2.6;
      sigCtx.beginPath();
      sigCtx.moveTo(w * 0.14, h * 0.62);
      sigCtx.bezierCurveTo(w * 0.24, h * 0.24, w * 0.30, h * 0.78, w * 0.42, h * 0.46);
      sigCtx.bezierCurveTo(w * 0.50, h * 0.26, w * 0.56, h * 0.74, w * 0.68, h * 0.48);
      sigCtx.bezierCurveTo(w * 0.75, h * 0.36, w * 0.80, h * 0.66, w * 0.88, h * 0.54);
      sigCtx.stroke();
      sigCtx.restore();
      return;
    }

    const getPos = (ev) => {
      const r = sigCanvas.getBoundingClientRect();
      return {
        x: ev.clientX - r.left,
        y: ev.clientY - r.top,
      };
    };

    sigCanvas.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      sigCanvas.setPointerCapture(ev.pointerId);
      sigDrawing = true;
      const p = getPos(ev);
      sigCtx.beginPath();
      sigCtx.moveTo(p.x, p.y);
      state.hasSignature = true;
      if (sigHintEl) sigHintEl.classList.add("hidden");
    });

    sigCanvas.addEventListener("pointermove", (ev) => {
      if (!sigDrawing) return;
      ev.preventDefault();
      const p = getPos(ev);
      sigCtx.lineTo(p.x, p.y);
      sigCtx.stroke();
    });

    const endDraw = () => {
      sigDrawing = false;
    };
    sigCanvas.addEventListener("pointerup", endDraw);
    sigCanvas.addEventListener("pointercancel", endDraw);
    sigCanvas.addEventListener("pointerleave", endDraw);
  }

  function clearSignatureCanvas() {
    if (!sigCanvas || !sigCtx) return;
    sigCtx.save();
    sigCtx.setTransform(1, 0, 0, 1, 0, 0);
    sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
    sigCtx.restore();
    state.hasSignature = false;
    if (sigHintEl) sigHintEl.classList.remove("hidden");
  }

  // ===== 가로 4:3 PNG 직접 렌더링 및 내려받기 (1600×1200) =====
  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || "").split(" ");
    const lines = [];
    let current = "";

    for (let i = 0; i < words.length; i++) {
      const test = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);

    const finalLines = maxLines ? lines.slice(0, maxLines) : lines;
    const totalH = (finalLines.length - 1) * lineHeight;
    const startY = y - totalH / 2;
    finalLines.forEach((line, idx) => {
      ctx.fillText(line, x, startY + idx * lineHeight);
    });
  }

  function drawTruncatedText(ctx, text, x, y, maxWidth) {
    let out = String(text || "");
    if (ctx.measureText(out).width <= maxWidth) {
      ctx.fillText(out, x, y);
      return;
    }
    while (out.length > 0 && ctx.measureText(`${out}…`).width > maxWidth) {
      out = out.slice(0, -1);
    }
    ctx.fillText(`${out}…`, x, y);
  }

  async function downloadCertificatePng() {
    if (!state.studentName.trim()) {
      showToast("이름을 먼저 입력해 주세요!");
      const input = getEl("studentNameInput");
      if (input) input.focus();
      return;
    }

    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // 폰트 로드 대기 실패 시 기본 폰트로 계속 진행
      }
    }

    const W = 1600;
    const H = 1200;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1) 소다 민트·스카이 모눈 배경
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#DCF7F3");
    grad.addColorStop(1, "#DDF1FF");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(137, 207, 210, 0.5)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 2) 메인 레트로 창
    const wx = 60;
    const wy = 56;
    const ww = W - 120;
    const wh = H - 112;

    // 그림자
    ctx.fillStyle = "#1E1B2E";
    ctx.fillRect(wx + 12, wy + 12, ww, wh);

    // 창 배경
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = "#1E1B2E";
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, wy, ww, wh);

    // 제목 바
    const tbh = 66;
    ctx.fillStyle = "#FFF0A3";
    ctx.fillRect(wx, wy, ww, tbh);
    ctx.strokeRect(wx, wy, ww, tbh);

    ctx.fillStyle = "#1E1B2E";
    ctx.font = 'bold 30px "DungGeunMo", "GowunDodum", sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText(DATA.certificate.windowTitle, wx + 28, wy + tbh / 2);

    // 창 우측 버튼 3개
    ["_", "□", "×"].forEach((sym, i) => {
      const bx = wx + ww - 144 + i * 44;
      const by = wy + 14;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(bx, by, 36, 36);
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, 36, 36);
      ctx.fillStyle = "#1E1B2E";
      ctx.font = 'bold 20px "DungGeunMo", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(sym, bx + 18, by + 19);
    });
    ctx.textAlign = "left";

    // 3) 상단 교표·제목·배지 5개
    const topY = wy + tbh + 28;
    const embX = wx + 36;
    const embSize = 104;
    const emblemImg = await loadImageSafe(DATA.emblem.imageSrc);
    ctx.fillStyle = emblemImg ? "#FFFFFF" : "#E2E4EA";
    ctx.fillRect(embX, topY, embSize, embSize);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1E1B2E";
    ctx.strokeRect(embX, topY, embSize, embSize);
    if (emblemImg) {
      ctx.drawImage(emblemImg, embX + 4, topY + 4, embSize - 8, embSize - 8);
      if (DATA.emblem.isAiGenerated) {
        ctx.fillStyle = "#7A7E8A";
        ctx.font = '14px "GowunDodum", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(DATA.aiCreditText, embX + embSize / 2, topY + embSize + 16);
        ctx.textAlign = "left";
      }
    } else {
      ctx.fillStyle = "#595D6D";
      ctx.font = 'bold 24px "DungGeunMo", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(DATA.emblem.label || "교표", embX + embSize / 2, topY + embSize / 2);
      ctx.textAlign = "left";
    }

    ctx.fillStyle = "#4F46CC";
    ctx.font = 'bold 26px "DungGeunMo", "GowunDodum", sans-serif';
    ctx.fillText(`${DATA.schoolName} · ${DATA.appTitle}`, embX + embSize + 24, topY + 28);

    ctx.fillStyle = "#1E1B2E";
    ctx.font = 'bold 44px "DungGeunMo", "GowunDodum", sans-serif';
    ctx.fillText(DATA.certificate.heading, embX + embSize + 24, topY + 76);

    // 우측 배지 5개
    const badgeSize = 86;
    const badgeGap = 12;
    const badgesStartX = wx + ww - 36 - (badgeSize * 5 + badgeGap * 4);
    let anyAiBadge = false;
    for (let i = 0; i < DATA.values.length; i++) {
      const v = DATA.values[i];
      const bx = badgesStartX + i * (badgeSize + badgeGap);
      const isEarned = Boolean(state.earned[v.id]);
      const bImg = await loadImageSafe(v.badge.imageSrc);

      ctx.save();
      if (bImg) {
        if (v.badge.isAiGenerated) anyAiBadge = true;
        if (!isEarned) ctx.filter = "grayscale(100%) opacity(0.68)";
        ctx.drawImage(bImg, bx, topY + 2, badgeSize, badgeSize);
        ctx.filter = "none";
      } else {
        ctx.fillStyle = isEarned ? v.color : "#E2E4EA";
        ctx.fillRect(bx, topY + 2, badgeSize, badgeSize);
        ctx.lineWidth = 4;
        ctx.strokeStyle = isEarned ? "#1E1B2E" : "#7B8090";
        if (!isEarned) ctx.setLineDash([6, 4]);
        ctx.strokeRect(bx, topY + 2, badgeSize, badgeSize);
        ctx.setLineDash([]);
        ctx.fillStyle = isEarned ? "#1E1B2E" : "#595D6D";
        ctx.font = 'bold 18px "DungGeunMo", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(v.name, bx + badgeSize / 2, topY + 2 + badgeSize / 2 - 8);
        ctx.font = '16px "DungGeunMo", sans-serif';
        ctx.fillText("배지", bx + badgeSize / 2, topY + 2 + badgeSize / 2 + 16);
      }
      ctx.restore();
    }
    if (anyAiBadge) {
      ctx.fillStyle = "#6E7382";
      ctx.font = '15px "GowunDodum", sans-serif';
      ctx.textAlign = "center";
      const badgesTotalW = badgeSize * 5 + badgeGap * 4;
      ctx.fillText(DATA.aiCreditText, badgesStartX + badgesTotalW / 2, topY + badgeSize + 18);
    }
    ctx.textAlign = "left";

    // 구분선
    const divY = topY + embSize + 30;
    ctx.strokeStyle = "#1E1B2E";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx + 36, divY);
    ctx.lineTo(wx + ww - 36, divY);
    ctx.stroke();

    // 4) 5대 가치별 약속 15개 (윗줄 3칸 / 아랫줄 2칸, 출처 없이 전문 모두 표시)
    const innerW = ww - 72;
    const gap = 22;
    const row1Y = divY + 22;
    const cardH = 274;
    const w3 = (innerW - gap * 2) / 3;
    const w2 = (innerW - gap) / 2;
    const row2Y = row1Y + cardH + 20;

    DATA.values.forEach((v, idx) => {
      const isTop = idx < 3;
      const cx = isTop ? wx + 36 + idx * (w3 + gap) : wx + 36 + (idx - 3) * (w2 + gap);
      const cy = isTop ? row1Y : row2Y;
      const cw = isTop ? w3 : w2;

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(cx, cy, cw, cardH);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1E1B2E";
      ctx.strokeRect(cx, cy, cw, cardH);

      const hh = 48;
      ctx.fillStyle = v.color;
      ctx.fillRect(cx, cy, cw, hh);
      ctx.strokeRect(cx, cy, cw, hh);

      ctx.fillStyle = "#1E1B2E";
      ctx.font = 'bold 25px "DungGeunMo", "GowunDodum", sans-serif';
      ctx.fillText(`${v.order}. ${v.name}`, cx + 18, cy + hh / 2);
      ctx.textAlign = "right";
      ctx.fillText(state.earned[v.id] ? "★" : "·", cx + cw - 18, cy + hh / 2);
      ctx.textAlign = "left";

      ctx.font = '21px "GowunDodum", "Apple SD Gothic Neo", sans-serif';
      ctx.fillStyle = "#1E1B2E";
      const rowStep = (cardH - hh - 16) / 3;
      v.promises.forEach((p, pIdx) => {
        const py = cy + hh + 8 + rowStep * (pIdx + 0.5);
        drawWrappedText(ctx, `${pIdx + 1}. ${p.text}`, cx + 16, py, cw - 32, 27, 2);
      });
    });

    // 5) 다짐 문구
    const pledgeY = row2Y + cardH + 24;
    const pledgeH = 62;
    ctx.fillStyle = "#FFF9DC";
    ctx.fillRect(wx + 36, pledgeY, innerW, pledgeH);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1E1B2E";
    ctx.strokeRect(wx + 36, pledgeY, innerW, pledgeH);
    ctx.fillStyle = "#1E1B2E";
    ctx.font = 'bold 24px "GowunDodum", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = "center";
    drawTruncatedText(ctx, DATA.certificate.pledgeText, wx + 36 + innerW / 2, pledgeY + pledgeH / 2, innerW - 40);
    ctx.textAlign = "left";

    // 6) 날짜 / 이름 / 서명
    const signY = pledgeY + pledgeH + 28;
    const fieldH = 98;
    const dateW = 240;
    const nameW = 330;
    const sigW = innerW - dateW - nameW - gap * 2;

    const drawFieldBox = (label, x, w) => {
      ctx.fillStyle = "#1E1B2E";
      ctx.font = 'bold 22px "DungGeunMo", sans-serif';
      ctx.fillText(label, x, signY);
      ctx.fillStyle = "#F7FAFC";
      ctx.fillRect(x, signY + 20, w, fieldH);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1E1B2E";
      ctx.strokeRect(x, signY + 20, w, fieldH);
    };

    drawFieldBox("날짜", wx + 36, dateW);
    ctx.fillStyle = "#1E1B2E";
    ctx.font = 'bold 28px "DungGeunMo", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(getTodayText(), wx + 36 + dateW / 2, signY + 20 + fieldH / 2);

    const nameX = wx + 36 + dateW + gap;
    ctx.textAlign = "left";
    drawFieldBox("이름", nameX, nameW);
    ctx.fillStyle = "#1E1B2E";
    ctx.font = 'bold 34px "GowunDodum", sans-serif';
    ctx.textAlign = "center";
    drawTruncatedText(ctx, state.studentName.trim(), nameX + nameW / 2, signY + 20 + fieldH / 2, nameW - 28);

    const sigX = nameX + nameW + gap;
    ctx.textAlign = "left";
    drawFieldBox("서명", sigX, sigW);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(sigX + 3, signY + 23, sigW - 6, fieldH - 6);
    if (sigCanvas && state.hasSignature) {
      ctx.drawImage(sigCanvas, sigX + 6, signY + 26, sigW - 12, fieldH - 12);
    }

    // PNG 다운로드 실행 (브라우저 내에서만 생성·저장)
    const link = document.createElement("a");
    link.download = DATA.certificate.downloadFileName || "AI_에듀테크_활용_다짐서.png";
    link.href = canvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("다짐서 PNG를 내려받았어요!");
  }

  // ===== 화면 4: 인쇄용 스티커 2종 (디벗 부착용 이름표 + 실천 점검용 A4 시트) =====
  function renderStickers(stage) {
    const screen = makeEl("div", "stickers-screen");
    const win = makeEl("section", "y2k-window stickers-window");

    const tb = makeEl("div", "y2k-titlebar");
    tb.style.backgroundColor = "#A7F0D6";
    tb.appendChild(makeEl("div", "win-title-text", "stickers_print.exe — 인쇄용 스티커 2종"));
    tb.appendChild(createWinControls());
    win.appendChild(tb);

    const body = makeEl("div", "y2k-body stickers-body");
    const grid = makeEl("div", "stickers-grid");

    // 1. 디벗 부착용 이름표 미리보기
    const col1 = makeEl("div", "sticker-preview-col");
    col1.appendChild(makeEl("h2", "sticker-col-title", "1. 디벗 부착용 이름표"));
    const box1 = makeEl("div", "sticker-preview-box");

    const nametag = makeEl("div", "nametag-sticker");
    const ntTop = makeEl("div", "nametag-top-row");
    if (DATA.emblem.imageSrc) {
      const embImg = document.createElement("img");
      embImg.className = "nametag-emblem";
      embImg.src = DATA.emblem.imageSrc;
      embImg.alt = DATA.emblem.label || "교표";
      ntTop.appendChild(embImg);
    }
    const ntTitle = makeEl("div", "nametag-title-wrap");
    ntTitle.appendChild(makeEl("p", "nametag-school", DATA.schoolName));
    ntTitle.appendChild(makeEl("p", "nametag-app", DATA.appTitle));
    ntTop.appendChild(ntTitle);
    ntTop.appendChild(makeEl("p", "nametag-blanks", "__학년 __반 __번 이름______"));
    nametag.appendChild(ntTop);

    const ntBadges = makeEl("div", "nametag-badges-row");
    DATA.values.forEach((v) => {
      const item = makeEl("div", "nametag-badge-item");
      if (v.badge.imageSrc) {
        const bImg = document.createElement("img");
        bImg.src = v.badge.imageSrc;
        bImg.alt = v.name;
        item.appendChild(bImg);
      }
      item.appendChild(makeEl("span", "nametag-badge-name", v.name));
      ntBadges.appendChild(item);
    });
    nametag.appendChild(ntBadges);

    box1.appendChild(nametag);
    box1.appendChild(makeEl("p", "sticker-sub-note", `${DATA.aiCreditText} · 인쇄 시 A4 1장에 3장 배치`));
    col1.appendChild(box1);

    // 2. 실천 점검용 스티커 A4 시트 미리보기
    const col2 = makeEl("div", "sticker-preview-col");
    col2.appendChild(makeEl("h2", "sticker-col-title", "2. 실천 점검용 스티커 (A4)"));
    const box2 = makeEl("div", "sticker-preview-box");

    const sheet = makeEl("div", "a4-sheet-preview");
    sheet.appendChild(makeEl("div", "a4-sheet-head", `${DATA.schoolName} · 실천 점검용 스티커`));
    const sheetGrid = makeEl("div", "a4-sheet-grid");
    for (let r = 0; r < 6; r++) {
      DATA.values.forEach((v) => {
        if (v.badge.imageSrc) {
          const bImg = document.createElement("img");
          bImg.src = v.badge.imageSrc;
          bImg.alt = v.name;
          sheetGrid.appendChild(bImg);
        }
      });
    }
    sheet.appendChild(sheetGrid);
    sheet.appendChild(makeEl("div", "a4-sheet-credit", DATA.aiCreditText));

    box2.appendChild(sheet);
    col2.appendChild(box2);

    grid.appendChild(col1);
    grid.appendChild(col2);
    body.appendChild(grid);

    // 하단 버튼 2개(인쇄 / PNG로 저장) + 돌아가기
    const footer = makeEl("div", "stickers-footer");
    const backBtn = makeEl("button", "btn btn-sm", "◀ 처음으로");
    backBtn.type = "button";
    backBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "home";
      render();
    });
    footer.appendChild(backBtn);

    const btns = makeEl("div", "stickers-footer-btns");
    const printBtn = makeEl("button", "btn btn-mint btn-sm", "인쇄");
    printBtn.type = "button";
    printBtn.addEventListener("click", () => {
      playClickSound();
      preparePrintArea();
      window.print();
    });

    const pngBtn = makeEl("button", "btn btn-primary btn-sm", "PNG로 저장");
    pngBtn.type = "button";
    pngBtn.addEventListener("click", () => {
      playClickSound();
      downloadStickersPng();
    });

    btns.appendChild(printBtn);
    btns.appendChild(pngBtn);
    footer.appendChild(btns);

    body.appendChild(footer);
    win.appendChild(body);
    screen.appendChild(win);
    stage.appendChild(screen);
  }

  function preparePrintArea() {
    const area = getEl("printArea");
    if (!area) return;
    clearEl(area);

    // 페이지 1: 디벗 부착용 이름표 3장 (가로로 긴 스티커)
    const p1 = makeEl("div", "print-page");
    p1.appendChild(makeEl("div", "print-page-title", `1. 디벗 부착용 이름표 — ${DATA.schoolName} ${DATA.appTitle}`));
    const ntList = makeEl("div", "print-nametag-list");
    for (let k = 0; k < 3; k++) {
      const nt = makeEl("div", "print-nametag");
      const top = makeEl("div", "print-nametag-top");
      if (DATA.emblem.imageSrc) {
        const emb = document.createElement("img");
        emb.src = DATA.emblem.imageSrc;
        emb.alt = DATA.emblem.label || "교표";
        top.appendChild(emb);
      }
      const tw = makeEl("div", "");
      tw.appendChild(makeEl("div", "print-nt-school", DATA.schoolName));
      tw.appendChild(makeEl("div", "print-nt-app", DATA.appTitle));
      top.appendChild(tw);
      top.appendChild(makeEl("div", "print-nt-blank", "__학년 __반 __번 이름______"));
      nt.appendChild(top);

      const br = makeEl("div", "print-nametag-badges");
      DATA.values.forEach((v) => {
        const bi = makeEl("div", "print-nametag-badge");
        if (v.badge.imageSrc) {
          const im = document.createElement("img");
          im.src = v.badge.imageSrc;
          im.alt = v.name;
          bi.appendChild(im);
        }
        bi.appendChild(makeEl("span", "", v.name));
        br.appendChild(bi);
      });
      nt.appendChild(br);
      ntList.appendChild(nt);
    }
    p1.appendChild(ntList);
    p1.appendChild(makeEl("div", "print-credit", DATA.aiCreditText));

    // 페이지 2: 실천 점검용 스티커 A4 한 장 (5×6 = 30개)
    const p2 = makeEl("div", "print-page");
    const sheet = makeEl("div", "print-a4-sheet");
    sheet.appendChild(makeEl("div", "print-page-title", `2. 실천 점검용 스티커 — ${DATA.schoolName}`));
    const sg = makeEl("div", "print-a4-grid");
    for (let r = 0; r < 6; r++) {
      DATA.values.forEach((v) => {
        if (v.badge.imageSrc) {
          const im = document.createElement("img");
          im.src = v.badge.imageSrc;
          im.alt = v.name;
          sg.appendChild(im);
        }
      });
    }
    sheet.appendChild(sg);
    sheet.appendChild(makeEl("div", "print-credit", DATA.aiCreditText));
    p2.appendChild(sheet);

    area.appendChild(p1);
    area.appendChild(p2);
  }

  function triggerDownload(dataUrl, fileName) {
    const link = document.createElement("a");
    link.download = fileName;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function downloadStickersPng() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // 기본 폰트로 계속 진행
      }
    }

    const emblemImg = await loadImageSafe(DATA.emblem.imageSrc);
    const badgeImgs = await Promise.all(
      DATA.values.map((v) => loadImageSafe(v.badge.imageSrc))
    );

    // 1) 디벗 부착용 이름표 PNG (1800 × 640)
    const c1 = document.createElement("canvas");
    c1.width = 1800;
    c1.height = 640;
    const x1 = c1.getContext("2d");

    x1.fillStyle = "#E5E7EB";
    x1.fillRect(0, 0, c1.width, c1.height);

    // 흰 스티커 카드 + 점선 절취선
    const px = 40;
    const py = 40;
    const pw = 1720;
    const ph = 530;
    x1.fillStyle = "#FFFFFF";
    x1.fillRect(px, py, pw, ph);
    x1.strokeStyle = "#1E1B2E";
    x1.lineWidth = 8;
    x1.setLineDash([22, 14]);
    x1.strokeRect(px, py, pw, ph);
    x1.setLineDash([]);

    // 위 줄: 교표 + 학교명 + 약속 이름 + 손으로 쓸 빈칸
    const rowTopY = py + 38;
    if (emblemImg) {
      x1.fillStyle = "#FFFFFF";
      x1.fillRect(px + 44, rowTopY, 126, 126);
      x1.lineWidth = 5;
      x1.strokeStyle = "#1E1B2E";
      x1.strokeRect(px + 44, rowTopY, 126, 126);
      x1.drawImage(emblemImg, px + 50, rowTopY + 6, 114, 114);
    }

    x1.textBaseline = "middle";
    x1.textAlign = "left";
    x1.fillStyle = "#4F46CC";
    x1.font = 'bold 34px "DungGeunMo", "GowunDodum", sans-serif';
    x1.fillText(DATA.schoolName, px + 196, rowTopY + 34);

    x1.fillStyle = "#1E1B2E";
    x1.font = 'bold 52px "DungGeunMo", "GowunDodum", sans-serif';
    x1.fillText(DATA.appTitle, px + 196, rowTopY + 90);

    x1.textAlign = "right";
    x1.font = 'bold 44px "GowunDodum", "Apple SD Gothic Neo", sans-serif';
    x1.fillText("__학년 __반 __번 이름______", px + pw - 44, rowTopY + 72);

    // 구분선
    const divLineY = rowTopY + 150;
    x1.strokeStyle = "#1E1B2E";
    x1.lineWidth = 6;
    x1.beginPath();
    x1.moveTo(px + 44, divLineY);
    x1.lineTo(px + pw - 44, divLineY);
    x1.stroke();

    // 아래 줄: 연회색 바탕 위에 흰 칼선 배지 5개 + 가치 이름
    const trayX = px + 44;
    const trayY = divLineY + 26;
    const trayW = pw - 88;
    const trayH = 282;
    x1.fillStyle = "#E4E7EE";
    x1.fillRect(trayX, trayY, trayW, trayH);
    x1.strokeStyle = "#CBD0DC";
    x1.lineWidth = 4;
    x1.strokeRect(trayX, trayY, trayW, trayH);

    const cellW = trayW / 5;
    DATA.values.forEach((v, i) => {
      const cx = trayX + cellW * (i + 0.5);
      const bImg = badgeImgs[i];
      if (bImg) {
        x1.drawImage(bImg, cx - 94, trayY + 18, 188, 188);
      }
      x1.fillStyle = "#1E1B2E";
      x1.font = 'bold 34px "DungGeunMo", "GowunDodum", sans-serif';
      x1.textAlign = "center";
      x1.fillText(v.name, cx, trayY + 242);
    });

    // 이름표 하단 AI 표기
    x1.fillStyle = "#646978";
    x1.font = '24px "GowunDodum", sans-serif';
    x1.textAlign = "center";
    x1.fillText(DATA.aiCreditText, c1.width / 2, 606);

    // 2) 실천 점검용 스티커 A4 시트 PNG (1240 × 1754)
    const c2 = document.createElement("canvas");
    c2.width = 1240;
    c2.height = 1754;
    const x2 = c2.getContext("2d");

    x2.fillStyle = "#E4E7EE";
    x2.fillRect(0, 0, c2.width, c2.height);
    x2.strokeStyle = "#1E1B2E";
    x2.lineWidth = 6;
    x2.strokeRect(18, 18, c2.width - 36, c2.height - 36);

    x2.fillStyle = "#1E1B2E";
    x2.font = 'bold 42px "DungGeunMo", "GowunDodum", sans-serif';
    x2.textAlign = "center";
    x2.textBaseline = "middle";
    x2.fillText(`${DATA.schoolName} · 실천 점검용 스티커`, c2.width / 2, 82);

    const gLeft = 56;
    const gTop = 136;
    const gW = c2.width - 112;
    const gH = c2.height - 236;
    const cols = 5;
    const rows = 6;
    const cw = gW / cols;
    const ch = gH / rows;
    const sSize = Math.min(cw, ch) * 0.88;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bImg = badgeImgs[c];
        if (!bImg) continue;
        const bx = gLeft + cw * (c + 0.5) - sSize / 2;
        const by = gTop + ch * (r + 0.5) - sSize / 2;
        x2.drawImage(bImg, bx, by, sSize, sSize);
      }
    }

    x2.fillStyle = "#646978";
    x2.font = '26px "GowunDodum", sans-serif';
    x2.textAlign = "center";
    x2.fillText(DATA.aiCreditText, c2.width / 2, c2.height - 56);

    triggerDownload(c1.toDataURL("image/png"), "디벗_부착용_이름표.png");
    setTimeout(() => {
      triggerDownload(c2.toDataURL("image/png"), "실천_점검용_스티커_A4.png");
      showToast("스티커 2종 PNG를 저장했어요!");
    }, 350);
  }

  // ===== 화면 5: 만화 모아보기 (학생 진행·배지에 영향 없음) =====
  function renderComicsGallery(stage) {
    const screen = makeEl("div", "comics-gallery-screen");
    const selectedValue = state.galleryValueId
      ? DATA.values.find((v) => v.id === state.galleryValueId && hasComic(v))
      : null;

    if (selectedValue) {
      screen.style.setProperty("--value-key", selectedValue.keyColor || selectedValue.color);
      screen.style.setProperty("--value-key-text", selectedValue.keyTextColor || "#1E1B2E");
      screen.style.setProperty("--value-soft", selectedValue.color);

      const win = makeEl("section", "y2k-window value-window");
      const tb = makeEl("div", "y2k-titlebar");
      tb.style.backgroundColor = selectedValue.keyColor || selectedValue.color;
      tb.style.color = selectedValue.keyTextColor || "#1E1B2E";
      tb.appendChild(
        makeEl(
          "div",
          "win-title-text",
          `comic_player.exe — ${selectedValue.order}. ${selectedValue.name} (모아보기)`
        )
      );
      tb.appendChild(createWinControls());
      win.appendChild(tb);

      const body = makeEl("div", "y2k-body");
      const content = makeEl("div", "step-content-area");
      renderComicStep(content, selectedValue);
      body.appendChild(content);

      const footer = makeEl("div", "step-footer comic-footer gallery-player-footer");
      const listBtn = makeEl("button", "btn btn-sm", "◀ 만화 목록");
      listBtn.type = "button";
      listBtn.addEventListener("click", () => {
        playClickSound();
        stopComicTimers();
        state.galleryValueId = null;
        state.comicIndex = 0;
        render();
      });
      const homeBtn = makeEl("button", "btn btn-sm", "■ 처음으로");
      homeBtn.type = "button";
      homeBtn.addEventListener("click", () => {
        playClickSound();
        stopComicTimers();
        state.galleryValueId = null;
        state.comicIndex = 0;
        state.view = "home";
        render();
      });
      footer.appendChild(listBtn);
      footer.appendChild(homeBtn);
      body.appendChild(footer);

      win.appendChild(body);
      screen.appendChild(win);
      stage.appendChild(screen);
      return;
    }

    const win = makeEl("section", "y2k-window value-window");
    const tb = makeEl("div", "y2k-titlebar");
    tb.style.backgroundColor = "#FFC7DE";
    tb.appendChild(makeEl("div", "win-title-text", "comics_box.exe — 만화 모아보기"));
    tb.appendChild(createWinControls());
    win.appendChild(tb);

    const body = makeEl("div", "y2k-body");
    const content = makeEl("div", "comics-gallery-body");
    content.appendChild(
      makeEl(
        "p",
        "comics-gallery-desc",
        "보고 싶은 가치 만화를 골라 보세요. (배지 진행에는 영향이 없어요.)"
      )
    );

    const grid = makeEl("div", "comics-gallery-grid");
    DATA.values.forEach((v) => {
      if (!hasComic(v)) return;
      const card = makeEl("button", "comic-pick-card");
      card.type = "button";

      const cardTop = makeEl("div", "comic-pick-top", `${v.order}. ${v.name}`);
      cardTop.style.backgroundColor = v.keyColor || v.color;
      cardTop.style.color = v.keyTextColor || "#1E1B2E";

      const thumbWrap = makeEl("div", "comic-pick-thumb");
      const img = document.createElement("img");
      img.src = v.comicPanels[0].imageSrc;
      img.alt = `${v.name} 만화`;
      thumbWrap.appendChild(img);

      const cardFoot = makeEl("div", "comic-pick-foot", "▶ 바로 보기");
      card.appendChild(cardTop);
      card.appendChild(thumbWrap);
      card.appendChild(cardFoot);

      card.addEventListener("click", () => {
        playClickSound();
        state.galleryValueId = v.id;
        state.comicIndex = 0;
        render();
      });

      grid.appendChild(card);
    });
    content.appendChild(grid);
    content.appendChild(
      makeEl(
        "p",
        "ai-credit comic-ai-credit",
        DATA.comicAiCreditText || "그림·목소리: 생성형 AI로 제작"
      )
    );
    body.appendChild(content);

    const footer = makeEl("div", "step-footer");
    const backBtn = makeEl("button", "btn btn-sm", "◀ 처음으로");
    backBtn.type = "button";
    backBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "home";
      render();
    });
    footer.appendChild(backBtn);
    body.appendChild(footer);

    win.appendChild(body);
    screen.appendChild(win);
    stage.appendChild(screen);
  }

  // ===== 화면 6: 미션 모아보기 (학생 진행·배지에 영향 없음) =====
  function renderMissionsGallery(stage) {
    const screen = makeEl("div", "missions-gallery-screen");
    const selectedValue = state.galleryMissionId
      ? DATA.values.find((v) => v.id === state.galleryMissionId && hasMission(v))
      : null;

    if (selectedValue) {
      screen.style.setProperty("--value-key", selectedValue.keyColor || selectedValue.color);
      screen.style.setProperty("--value-key-text", selectedValue.keyTextColor || "#1E1B2E");
      screen.style.setProperty("--value-soft", selectedValue.color);

      const win = makeEl("section", "y2k-window value-window");
      const tb = makeEl("div", "y2k-titlebar");
      tb.style.backgroundColor = selectedValue.keyColor || selectedValue.color;
      tb.style.color = selectedValue.keyTextColor || "#1E1B2E";
      tb.appendChild(
        makeEl(
          "div",
          "win-title-text",
          `mission_play.exe — ${selectedValue.order}. ${selectedValue.name} (모아보기)`
        )
      );
      tb.appendChild(createWinControls());
      win.appendChild(tb);

      const body = makeEl("div", "y2k-body is-mission");
      const content = makeEl("div", "step-content-area");
      renderMissionStep(content, selectedValue, true);
      body.appendChild(content);

      const footer = makeEl("div", "step-footer gallery-player-footer mission-footer");
      const listBtn = makeEl("button", "btn btn-sm", "◀ 미션 목록");
      listBtn.type = "button";
      listBtn.addEventListener("click", () => {
        playClickSound();
        state.galleryMissionId = null;
        render();
      });
      const resetBtn = makeEl("button", "btn btn-sm", "↺ 다시 하기");
      resetBtn.type = "button";
      resetBtn.addEventListener("click", () => {
        playClickSound();
        getMissionStore(selectedValue, true).reset();
        render();
      });
      const homeBtn = makeEl("button", "btn btn-sm", "■ 처음으로");
      homeBtn.type = "button";
      homeBtn.addEventListener("click", () => {
        playClickSound();
        state.galleryMissionId = null;
        state.view = "home";
        render();
      });
      footer.appendChild(listBtn);
      footer.appendChild(resetBtn);
      footer.appendChild(homeBtn);
      body.appendChild(footer);

      win.appendChild(body);
      screen.appendChild(win);
      stage.appendChild(screen);
      return;
    }

    const win = makeEl("section", "y2k-window value-window");
    const tb = makeEl("div", "y2k-titlebar");
    tb.style.backgroundColor = "#FFF0A3";
    tb.appendChild(makeEl("div", "win-title-text", "missions_box.exe — 미션 모아보기"));
    tb.appendChild(createWinControls());
    win.appendChild(tb);

    const body = makeEl("div", "y2k-body");
    const content = makeEl("div", "comics-gallery-body");
    content.appendChild(
      makeEl(
        "p",
        "comics-gallery-desc",
        "해 보고 싶은 상황 미션을 골라 보세요. (배지 진행에는 영향이 없어요.)"
      )
    );

    const grid = makeEl("div", "comics-gallery-grid");
    const iconFallback = {
      agency: "🙋",
      purpose: "🔔",
      inclusion: "💬",
      safety: "🙈",
      transparency: "📎",
    };
    DATA.values.forEach((v) => {
      if (!hasMission(v)) return;
      const card = makeEl("button", "comic-pick-card mission-pick-card");
      card.type = "button";

      const cardTop = makeEl("div", "comic-pick-top", `${v.order}. ${v.name}`);
      cardTop.style.backgroundColor = v.keyColor || v.color;
      cardTop.style.color = v.keyTextColor || "#1E1B2E";

      const iconWrap = makeEl("div", "mission-pick-body");
      iconWrap.appendChild(
        makeEl("span", "mission-pick-emoji", v.mission.icon || iconFallback[v.id] || "🎮")
      );
      iconWrap.appendChild(makeEl("span", "mission-pick-title", v.mission.title));

      const cardFoot = makeEl("div", "comic-pick-foot", "▶ 바로 하기");
      card.appendChild(cardTop);
      card.appendChild(iconWrap);
      card.appendChild(cardFoot);

      card.addEventListener("click", () => {
        playClickSound();
        state.galleryMissionId = v.id;
        render();
      });

      grid.appendChild(card);
    });
    content.appendChild(grid);
    body.appendChild(content);

    const footer = makeEl("div", "step-footer");
    const backBtn = makeEl("button", "btn btn-sm", "◀ 처음으로");
    backBtn.type = "button";
    backBtn.addEventListener("click", () => {
      playClickSound();
      state.view = "home";
      render();
    });
    footer.appendChild(backBtn);
    body.appendChild(footer);

    win.appendChild(body);
    screen.appendChild(win);
    stage.appendChild(screen);
  }

  // ===== 메인 렌더 =====
  function render() {
    if (!isComicActive()) {
      comicProgressFillEl = null;
      stopComicTimers();
    }
    renderTopBar();
    const frame = getEl("deviceFrame");
    const stage = getEl("stage");
    clearEl(stage);

    if (frame) {
      frame.classList.toggle("is-soft-bg", state.view !== "home");
    }
    stage.classList.toggle("is-home", state.view === "home");

    if (state.view === "home") {
      renderHome(stage);
    } else if (state.view === "value") {
      renderValueView(stage);
    } else if (state.view === "certificate") {
      renderCertificate(stage, false);
    } else if (state.view === "certPreview") {
      renderCertificate(stage, true);
    } else if (state.view === "stickers") {
      renderStickers(stage);
    } else if (state.view === "comics") {
      renderComicsGallery(stage);
    } else if (state.view === "missions") {
      renderMissionsGallery(stage);
    }
  }

  function init() {
    document.title = `${DATA.schoolName} ${DATA.appTitle}`;
    const bgImg = getEl("deviceBg");
    if (bgImg && DATA.backgroundImage && DATA.backgroundImage.src) {
      bgImg.src = DATA.backgroundImage.src;
    }
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
