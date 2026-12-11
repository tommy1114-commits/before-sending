(function () {
  window.BS = window.BS || {};

  const $ = (id) => document.getElementById(id);

  let dialogueQueue = [];
  let currentLine = null;
  let typingTimer = null;
  let typedIndex = 0;
  let selectedChoice = 0;
  let onDialogueEnd = null;
  let activeModal = null; // 'pc' | 'poster' | 'camera' | 'clues' | 'endings' | 'handover' | null
  let toastTimer = null;
  let pcTypingTimer = null;
  let pcTypingPauseTimer = null;
  let pcActionKeyHandler = null;

  function clearPcTypingTimer() {
    if (pcTypingTimer) {
      clearInterval(pcTypingTimer);
      pcTypingTimer = null;
    }
    if (pcTypingPauseTimer) {
      clearTimeout(pcTypingPauseTimer);
      pcTypingPauseTimer = null;
    }
  }

  function isOverlayOpen() {
    const langEl = $('lang-screen');
    const langOpen = !!(langEl && !langEl.classList.contains('hidden'));
    return !!(currentLine || activeModal || langOpen || !$('title-screen').classList.contains('hidden'));
  }

  function showToast(msg, isAlert = false, duration = 3600) {
    const el = $('toast-banner');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    let text = msg;
    if (isEn && window.BS.I18n && window.BS.I18n.translateToast) {
      text = window.BS.I18n.translateToast(msg);
    }
    el.textContent = text;
    el.classList.toggle('alert', isAlert);
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, duration);
  }

  // ===== Dialogue System =====
  function startDialogue(lines, onComplete) {
    dialogueQueue = lines.slice();
    onDialogueEnd = onComplete || null;
    $('dialogue-box').classList.remove('hidden');
    showNextLine();
  }

  function showNextLine() {
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }

    if (dialogueQueue.length === 0) {
      closeDialogue();
      return;
    }

    currentLine = dialogueQueue.shift();
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    let speaker = currentLine.speaker || '';
    if (isEn) {
      if (currentLine.speaker_en) {
        speaker = currentLine.speaker_en;
      } else if (window.BS.I18n && window.BS.I18n.translateSpeaker) {
        speaker = window.BS.I18n.translateSpeaker(speaker);
      }
    }
    $('dialogue-speaker').textContent = speaker;
    $('dialogue-text').textContent = '';
    $('dialogue-box').scrollTop = 0;
    $('dialogue-choices').innerHTML = '';
    $('dialogue-choices').classList.add('hidden');
    $('dialogue-next-hint').classList.add('hidden');
    if (window.BS && window.BS.I18n) {
      $('dialogue-next-hint').textContent = window.BS.I18n.t('dialogueNextHint');
    }

    const portraitWrap = $('dialogue-portrait-wrap');
    if (currentLine.portrait) {
      portraitWrap.classList.remove('hidden');
      window.BS.Sprites.drawPortrait($('portrait-canvas'), currentLine.portrait);
    } else {
      portraitWrap.classList.add('hidden');
    }

    let fullText = currentLine.text || '';
    if (isEn) {
      if (currentLine.text_en) {
        fullText = currentLine.text_en;
      } else if (window.BS.I18n && window.BS.I18n.translateDialogue) {
        fullText = window.BS.I18n.translateDialogue(fullText);
      }
    }
    typedIndex = 0;

    typingTimer = setInterval(() => {
      typedIndex += isEn ? 4 : 2;
      if (typedIndex >= fullText.length) {
        finishTyping();
      } else {
        $('dialogue-text').textContent = fullText.slice(0, typedIndex);
        if (typedIndex % (isEn ? 8 : 6) === 0) {
          window.BS.Audio.blip();
        }
      }
    }, 22);
  }

  function finishTyping() {
    if (!currentLine) return;
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    let fullText = currentLine.text || '';
    if (isEn) {
      if (currentLine.text_en) {
        fullText = currentLine.text_en;
      } else if (window.BS.I18n && window.BS.I18n.translateDialogue) {
        fullText = window.BS.I18n.translateDialogue(fullText);
      }
    }
    $('dialogue-text').textContent = fullText;

    if (currentLine.choices && currentLine.choices.length > 0) {
      renderChoices(currentLine.choices);
    } else {
      $('dialogue-next-hint').classList.remove('hidden');
    }
  }

  function renderChoices(choices) {
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const container = $('dialogue-choices');
    container.innerHTML = '';
    selectedChoice = 0;
    choices.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn' + (idx === 0 ? ' selected' : '');
      let label = ch.label;
      if (isEn) {
        if (ch.label_en) {
          label = ch.label_en;
        } else if (window.BS.I18n && window.BS.I18n.translateChoice) {
          label = window.BS.I18n.translateChoice(label);
        }
      }
      btn.innerHTML = `<span class="choice-arrow">${idx === 0 ? '▶' : ''}</span><span>${label}</span>`;
      if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        btn.addEventListener('mouseenter', () => updateChoiceHighlight(idx));
      }
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        chooseOption(idx);
      });
      container.appendChild(btn);
    });
    container.classList.remove('hidden');
  }

  function updateChoiceHighlight(idx) {
    if (!currentLine || !currentLine.choices) return;
    const count = currentLine.choices.length;
    selectedChoice = (idx + count) % count;
    const btns = $('dialogue-choices').querySelectorAll('.choice-btn');
    btns.forEach((b, i) => {
      b.classList.toggle('selected', i === selectedChoice);
      b.querySelector('.choice-arrow').textContent = i === selectedChoice ? '▶' : '';
    });
    window.BS.Audio.select();
  }

  function chooseOption(idx) {
    if (!currentLine || !currentLine.choices) return;
    const picked = currentLine.choices[idx];
    window.BS.Audio.confirm();
    const cb = picked.onSelect;
    currentLine = null;
    dialogueQueue = [];
    $('dialogue-box').classList.add('hidden');
    if (cb) cb();
  }

  function advanceDialogue() {
    if (!currentLine) return;
    if (typingTimer) {
      finishTyping();
      return;
    }
    if (currentLine.choices && currentLine.choices.length > 0) {
      chooseOption(selectedChoice);
      return;
    }
    window.BS.Audio.select();
    showNextLine();
  }

  function skipDialogueTyping() {
    if (currentLine && typingTimer) {
      finishTyping();
      return true;
    }
    return false;
  }

  function closeDialogue() {
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
    currentLine = null;
    dialogueQueue = [];
    $('dialogue-box').classList.add('hidden');
    const cb = onDialogueEnd;
    onDialogueEnd = null;
    if (cb) cb();
  }

  function handleDialogueKey(key) {
    if (!currentLine) return false;
    const up = key === 'ArrowUp' || key === 'w' || key === 'W';
    const down = key === 'ArrowDown' || key === 's' || key === 'S';
    if (up || down) {
      const box = $('dialogue-box');
      const buttons = $('dialogue-choices').querySelectorAll('.choice-btn');
      const useArrow = key === 'ArrowUp' || key === 'ArrowDown';
      if (!buttons.length || (useArrow && selectedChoice === 0)) {
        const bottom = box.getBoundingClientRect().top + box.clientTop + box.clientHeight;
        const firstChoiceBelow = buttons.length && buttons[0].getBoundingClientRect().top >= bottom;
        if (!buttons.length || (up && box.scrollTop > 0) || (down && firstChoiceBelow)) {
          box.scrollTop += up ? -48 : 48;
          return true;
        }
      }
      updateChoiceHighlight(selectedChoice + (up ? -1 : 1));
      const choiceRect = buttons[selectedChoice].getBoundingClientRect();
      const top = box.getBoundingClientRect().top + box.clientTop;
      const bottom = top + box.clientHeight;
      if (choiceRect.top < top) box.scrollTop += choiceRect.top - top;
      else if (choiceRect.bottom > bottom) box.scrollTop += choiceRect.bottom - bottom;
      return true;
    }
    if (key === ' ' || key === 'Enter') {
      advanceDialogue();
      return true;
    }
    return false;
  }

  let titleCursorIdx = 0;
  let pauseCursorIdx = 0;
  let pauseActions = [];
  let clearFxParticles = [];
  let clearFxIsWarn = false;
  let lastClearContext = null;

  // ===== Modal Helpers =====
  function closeAllModals() {
    [
      'computer-modal',
      'poster-modal',
      'marking-modal',
      'offboard-modal',
      'record-modal',
      'lookup-modal',
      'camera-modal',
      'clues-modal',
      'endings-modal',
      'characters-modal',
      'handover-modal',
      'pause-modal',
      'clear-screen'
    ].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
    clearPcTypingTimer();
    pcActionKeyHandler = null;
    activeModal = null;
  }

  // ===== Title Screen Retro Cursor Menu =====
  function setTitleCursor(idx) {
    const items = Array.from(document.querySelectorAll('#title-menu-list .cursor-menu-item'));
    if (!items.length) return;
    titleCursorIdx = ((idx % items.length) + items.length) % items.length;
    items.forEach((btn, i) => btn.classList.toggle('selected', i === titleCursorIdx));
  }

  function moveTitleCursor(delta) {
    setTitleCursor(titleCursorIdx + delta);
    window.BS.Audio.select();
  }

  function confirmTitleCursor() {
    const items = Array.from(document.querySelectorAll('#title-menu-list .cursor-menu-item'));
    if (items[titleCursorIdx]) {
      items[titleCursorIdx].click();
    }
  }

  // ===== GBA START Pause Menu =====
  function setPauseCursor(idx) {
    const items = Array.from(document.querySelectorAll('#pause-menu-list .cursor-menu-item'));
    if (!items.length) return;
    pauseCursorIdx = ((idx % items.length) + items.length) % items.length;
    items.forEach((btn, i) => btn.classList.toggle('selected', i === pauseCursorIdx));
  }

  function movePauseCursor(delta) {
    setPauseCursor(pauseCursorIdx + delta);
    window.BS.Audio.select();
  }

  function confirmPauseCursor() {
    if (pauseActions[pauseCursorIdx]) {
      pauseActions[pauseCursorIdx]();
    }
  }

  function openPauseModal(state, zoneName, callbacks) {
    activeModal = 'pause';
    $('pause-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const chLabel =
      state.chapter === 3
        ? (isEn ? 'Chapter 5: A-Wen\'s Last Day' : '第五章「阿文的最後一天」')
        : state.chapter === 4
        ? (isEn ? 'Chapter 4: Should These Records Be Inventoried?' : '第四章「這批資料要列入清單嗎？」')
        : state.chapter === 5
        ? (isEn ? 'Chapter 3: How Should This Document Be Labeled?' : '第三章「這份文件要怎麼標？」')
        : state.chapter === 2
        ? (isEn ? 'Chapter 2: The Night Before Submission' : '第二章「投稿前一晚」')
        : (isEn ? 'Chapter 1: Before Sending' : '第一章「寄出之前」');
    const muted = window.BS.Audio.isMuted();

    const menuItems = [
      {
        label: isEn ? 'Resume Game' : '繼續遊戲',
        action: () => {
          window.BS.Audio.confirm();
          closeAllModals();
        }
      },
      {
        label: isEn ? '📋 Duty Notes & Progress (SELECT)' : '📋 值班筆記與任務進度（SELECT）',
        action: () => {
          window.BS.Audio.select();
          closeAllModals();
          openCluesModal(state);
        }
      },
      {
        label: muted
          ? (isEn ? '🔇 Sound: Muted (Press to Unmute)' : '🔇 音效：關閉（按確認開啟）')
          : (isEn ? '🔊 Sound: On (Press to Mute)' : '🔊 音效：開啟（按確認靜音）'),
        action: () => {
          const nowMuted = window.BS.Audio.toggleMute();
          if (!nowMuted) window.BS.Audio.select();
          openPauseModal(state, zoneName, callbacks);
          setPauseCursor(2);
        }
      },
      {
        label: isEn ? '🌐 Switch to Traditional Chinese' : '🌐 切換語言 / Switch to English',
        action: () => {
          window.BS.Audio.select();
          if (window.BS && window.BS.I18n) {
            window.BS.I18n.setLang(isEn ? 'zh' : 'en');
          }
          openPauseModal(state, zoneName, callbacks);
          setPauseCursor(3);
        }
      },
      {
        label: isEn ? '🔄 Restart Current Chapter' : '🔄 重新開始本章',
        action: () => {
          window.BS.Audio.confirm();
          closeAllModals();
          callbacks.onRestart();
        }
      },
      {
        label: isEn ? '🏠 Return to Title Menu' : '🏠 返回首頁章節選單',
        action: () => {
          window.BS.Audio.cancel();
          closeAllModals();
          callbacks.onReturnMenu();
        }
      }
    ];

    pauseActions = menuItems.map((m) => m.action);
    pauseCursorIdx = 0;

    $('pause-body').innerHTML = `
      <div class="pause-meta-box">
        <strong>${chLabel}</strong><br>
        🕒 ${window.BS.State.formatClock(state.timeMinutes)} ｜ 📍 ${zoneName}
      </div>
      <div class="pause-menu-list" id="pause-menu-list">
        ${menuItems
          .map(
            (m, idx) => `
          <button class="cursor-menu-item ${idx === 0 ? 'selected' : ''}" data-pidx="${idx}" type="button">
            <span class="menu-cursor">▶</span>
            <span class="menu-body"><span class="menu-main">${m.label}</span></span>
          </button>
        `
          )
          .join('')}
      </div>
      <div style="margin-top:8px; text-align:center; font-size:11px; color:#5b6476;">
        ${isEn ? '↑↓ Select · A / Enter Confirm · START / B Resume' : '↑↓ 選擇 · A / Enter 確認 · START / B 繼續遊戲'}
      </div>
    `;

    $('pause-body').querySelectorAll('.cursor-menu-item').forEach((btn) => {
      const idx = Number(btn.dataset.pidx);
      if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        btn.addEventListener('mouseenter', () => {
          setPauseCursor(idx);
          window.BS.Audio.select();
        });
      }
      btn.addEventListener('click', () => {
        pauseActions[idx]();
      });
    });
  }

  // ===== Stage Clear Celebration Screen =====
  function initClearFx(isWarn) {
    clearFxIsWarn = isWarn;
    clearFxParticles = [];
    const colors = isWarn
      ? ['#f87171', '#fbbf24', '#fed7aa', '#ffffff']
      : ['#ffd166', '#5eead4', '#60a5fa', '#f472b6', '#ffffff'];
    for (let i = 0; i < 48; i++) {
      clearFxParticles.push({
        x: Math.random() * 384,
        y: Math.random() * 256,
        vx: (Math.random() - 0.5) * 0.7,
        vy: isWarn ? 0.25 + Math.random() * 0.45 : 0.45 + Math.random() * 0.85,
        size: Math.random() < 0.5 ? 3 : 4,
        color: colors[i % colors.length]
      });
    }
  }

  function renderClearFx(tick) {
    if (activeModal !== 'clear') return;
    const canvas = $('clear-fx-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cw = canvas.width;
    const ch = canvas.height;

    clearFxParticles.forEach((p, idx) => {
      p.x += p.vx + Math.sin(tick * 0.05 + idx) * 0.25;
      p.y += p.vy;
      if (p.y > ch + 4) {
        p.y = -6;
        p.x = Math.random() * cw;
      }
      if (p.x < -6) p.x = cw + 4;
      if (p.x > cw + 6) p.x = -4;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    });
  }

  function openClearScreen(result, callbacks) {
    activeModal = 'clear';
    lastClearContext = { result, callbacks };
    $('clear-screen').classList.remove('hidden');

    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const isCh2 = result.chapter === 2;
    const isCh5 = result.chapter === 5;
    const isCh4 = result.chapter === 4;
    const isCh3 = result.chapter === 3;
    let isWarn = false;
    let rank = 'S';
    let kicker = isCh3
      ? '★ CHAPTER 5 CLEAR! ★'
      : isCh4
      ? '★ CHAPTER 4 CLEAR! ★'
      : isCh5
      ? '★ CHAPTER 3 CLEAR! ★'
      : isCh2
      ? '★ CHAPTER 2 CLEAR! ★'
      : '★ CHAPTER 1 CLEAR! ★';
    let headline = isEn
      ? (isCh3
          ? 'Congratulations on completing Chapter 5: "A-Wen\'s Last Day"!'
          : isCh4
          ? 'Congratulations on completing Chapter 4: "R&D Records Organization"!'
          : isCh5
          ? 'Congratulations on completing Chapter 3: "How Should This Document Be Labeled?"!'
          : isCh2
          ? 'Congratulations on completing Chapter 2: "Night Before Submission"!'
          : 'Congratulations on completing Chapter 1: "Before Sending"!')
      : (isCh3
          ? '恭喜完成第五章「阿文的最後一天」！'
          : isCh4
          ? '恭喜完成第四章「研發資料整理」！'
          : isCh5
          ? '恭喜完成第三章「這份文件要怎麼標？」！'
          : isCh2
          ? '恭喜完成第二章「投稿前一晚」！'
          : '恭喜完成第一章「寄出之前」！');
    let icon = '🏆';
    let title = '';
    let desc = '';
    let extraNote = '';

    if (isCh5) {
      icon = result.banner.icon;
      title = result.banner.title;
      desc = result.banner.desc;
      if (result.hasRisk) {
        isWarn = true;
        rank = '!';
        kicker = isEn ? '⚠ CHAPTER 3 ENDED · Labeling or Storage Incomplete' : '⚠ CHAPTER 3 ENDED · 標示或歸位尚未完備';
        headline = isEn ? 'Chapter 3 Ended (Pending Items Remain)' : '第三章結束（尚有未完成項目）';
        extraNote = isEn
          ? 'Review the handover notes for missing labels or handling steps: saving the slides in the encrypted folder, locking the paper record in the cabinet, or posting the public poster. Then try again.'
          : '查看交班紀錄確認哪些標示或空間保管動作（加密資料夾、公文櫃上鎖、1F 張貼）尚未完成，再挑戰一次完整結案！';
      } else {
        rank = 'S';
        extraNote = isEn
          ? 'All 3 finalized documents labeled conspicuously and stored properly! Remember: "Markings guide custody; verify recipient and rights before sharing"!'
          : '日常文件定稿即完成標示並各歸其位，領用人亦清楚保管與授權規範：「標示讓接手人知道怎麼處理，分享前仍要確認對象及權限」！';
      }
    } else if (isCh4) {
      icon = result.banner.icon;
      title = result.banner.title;
      desc = result.banner.desc;
      if (result.hasRisk) {
        isWarn = true;
        rank = '!';
        kicker = isEn ? '⚠ CHAPTER 4 ENDED · Inventory Gaps Remain' : '⚠ CHAPTER 4 ENDED · 盤點清冊尚有缺口';
        headline = isEn ? 'Chapter 4 Ended (Inventory Gaps Remain)' : '第四章結束（盤點清冊尚有缺口）';
        extraNote = isEn
          ? 'Handover notes highlight areas needing inventory updates. Replay to achieve a complete inventory!'
          : '交班紀錄已標示出清單或更新的待補強環節，歡迎查看紀錄後再挑戰一次完整歸檔！';
      } else {
        rank = 'S';
        extraNote = isEn
          ? 'Linked raw files via experiment IDs, preserved trial history, and cleanly classified all 3 StarSky records!'
          : '成功用實驗編號連回原始檔、保留試錯歷程，並將三份星空計畫資料清楚分類建檔完成！';
      }
    } else if (isCh3) {
      icon = result.banner.icon;
      title = result.banner.title;
      desc = result.banner.desc;
      if (result.hasRisk) {
        isWarn = true;
        rank = '!';
        kicker = isEn ? '⚠ CHAPTER 5 ENDED · Pending Offboarding Tasks' : '⚠ CHAPTER 5 ENDED · 尚有未完成待辦';
        headline = isEn ? 'Chapter 5 Ended (Permissions or Tasks Pending)' : '第五章結束（留下權限或交接待辦）';
        extraNote = isEn
          ? 'Handover notes detail pending items and overbroad permissions. Review the log and replay for full completion!'
          : '交班清單已詳細列出所有未完成與權限過廣項目，歡迎查看紀錄後再挑戰一次完整交接！';
      } else if (result.sections.transfer && result.sections.transfer.badge && result.sections.transfer.badge.cls === 'warn') {
        rank = 'A';
        extraNote = isEn
          ? 'Successfully remediated file transfer via admin privileges without restoring broad access. Solid offboarding!'
          : '成功透過管理員補救移交指定檔案，未恢復整包原權限，穩健完成離職交接！';
      } else {
        rank = 'S';
        extraNote = isEn
          ? 'Dual-floor research handover, Xiao-Qing verified, access revoked, restricted sharing configured, badge returned. Exemplary!'
          : '跨樓層完成研究交接、小晴實測確認、權限終止、受限制共用與 1F 門禁收回，滿分典範！';
      }
    } else if (isCh2) {
      icon = result.banner.icon;
      title = result.banner.title;
      desc = result.banner.desc;
      if (result.sections.route.badge.cls === 'danger') {
        isWarn = true;
        rank = '!';
        kicker = isEn ? '⚠ CHAPTER 2 ENDED · Remediation Pending' : '⚠ CHAPTER 2 ENDED · 尚有未補救項目';
        headline = isEn ? 'Chapter 2 Ended (Residual Risks Pending)' : '第二章結束（留下風險待處理）';
        extraNote = isEn
          ? 'That is the value of scenario practice! Review the handover log and try again for full remediation or approved submission!'
          : '沒關係，這正是情境練習的價值！看看交班紀錄，再挑戰一次完整補救或核准提交吧！';
      } else if (result.sections.route.badge.cls === 'warn') {
        rank = 'A';
        extraNote = isEn
          ? 'Handled risk and uncertainty with prudence; clear follow-up tracking log recorded!'
          : '穩健面對風險與不確定性，已留下清楚的追蹤紀錄！';
      } else {
        rank = 'S';
        extraNote = isEn
          ? 'Flawless verification of rights, version lock-in, and filenames. Successfully submitted conference poster!'
          : '完美核對授權、版本綁定與檔名，穩妥完成研討會海報投稿！';
      }
    } else {
      icon = result.ending.icon;
      title = (isEn && result.ending.title_en) ? result.ending.title_en : result.ending.title;
      desc = (isEn && result.ending.desc_en) ? result.ending.desc_en : result.ending.desc;
      extraNote = isEn
        ? `Chapter 1 Endings Gallery unlocked: ${result.unlockedCount} / ${result.totalEndings}`
        : `第一章結局圖鑑已收錄：${result.unlockedCount} / ${result.totalEndings}`;
      if (result.ending.id === 'alarm_handover') {
        isWarn = true;
        rank = '!';
        kicker = isEn ? '⚠ CHAPTER 1 ENDED · Handover Alarm' : '⚠ CHAPTER 1 ENDED · 交班警報';
        headline = isEn ? 'Chapter 1 Ended (Data Leak Risk Remains)' : '第一章結束（仍有外洩風險）';
        extraNote = isEn
          ? `Games provide safe places to learn from mistakes! Review handover notes and replay for other endings! (Unlocked ${result.unlockedCount}/${result.totalEndings})`
          : `沒關係，遊戲就是用來安全試錯的！查看交班紀錄了解風險，再重玩挑戰其他結局吧！（已收錄 ${result.unlockedCount}/${result.totalEndings}）`;
      } else if (result.ending.id === 'flawless') {
        rank = 'S';
      } else {
        rank = 'A';
      }
    }

    initClearFx(isWarn);

    const nextChNum = isCh3 ? 1 : isCh4 ? 3 : isCh5 ? 4 : isCh2 ? 5 : 2;
    const nextChLabel = isEn
      ? (isCh3
          ? '▶ Replay Chapter 1 "Before Sending"'
          : isCh4
          ? '▶ Continue to Chapter 5 "A-Wen\'s Last Day"'
          : isCh5
          ? '▶ Continue to Chapter 4 "R&D Records Organization"'
          : isCh2
          ? '▶ Continue to Chapter 3 "How Should This Document Be Labeled?"'
          : '▶ Continue to Chapter 2 "Night Before Submission"')
      : (isCh3
          ? '▶ 重溫第一章「寄出之前」'
          : isCh4
          ? '▶ 繼續挑戰第五章「阿文的最後一天」'
          : isCh5
          ? '▶ 繼續挑戰第四章「研發資料整理」'
          : isCh2
          ? '▶ 繼續挑戰第三章「這份文件要怎麼標？」'
          : '▶ 繼續挑戰第二章「投稿前一晚」');
    const card = $('clear-card');
    card.className = 'clear-card' + (isWarn ? ' warn-clear' : '');
    card.innerHTML = `
      <div class="clear-kicker">${kicker}</div>
      <h2 class="clear-headline" id="clear-headline">${headline}</h2>
      <div class="clear-badge-row">
        <div class="clear-rank-stamp ${isWarn ? 'rank-warn' : ''}">${rank}</div>
        <div>
          <div class="clear-ending-title">${icon} ${title}</div>
          <div class="clear-ending-desc">${desc}</div>
        </div>
      </div>
      <p style="margin:0 0 10px; font-size:12.5px; color:#384963; font-weight:600;">${extraNote}</p>
      <div class="clear-actions">
        <button class="pixel-btn primary" id="btn-clear-handover" type="button">${isEn ? '📑 View Full Handover Notes & Self-Assessment' : '📑 查看完整交班紀錄與自評表對照'}</button>
        <div class="clear-actions-row">
          <button class="pixel-btn warn" id="btn-clear-next-ch" type="button">${nextChLabel}</button>
          <button class="pixel-btn" id="btn-clear-replay" type="button">${isEn ? '🔄 Replay Chapter' : '🔄 再玩一次本章'}</button>
          <button class="pixel-btn" id="btn-clear-menu" type="button">${isEn ? '🏠 Return to Menu' : '🏠 返回首頁選單'}</button>
        </div>
      </div>
    `;

    $('btn-clear-handover').onclick = () => {
      window.BS.Audio.confirm();
      closeAllModals();
      openHandoverModal(result, callbacks);
    };
    $('btn-clear-next-ch').onclick = () => {
      window.BS.Audio.confirm();
      closeAllModals();
      callbacks.onStartChapter(nextChNum);
    };
    $('btn-clear-replay').onclick = () => {
      window.BS.Audio.confirm();
      closeAllModals();
      callbacks.onReplay();
    };
    $('btn-clear-menu').onclick = () => {
      window.BS.Audio.select();
      closeAllModals();
      callbacks.onReturnMenu();
    };
  }

  // ===== Chapter 1: Computer Email & Cloud Share UI =====
  function openComputerModal(state, callbacks) {
    activeModal = 'pc';
    $('computer-modal').classList.remove('hidden');

    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const pcTitle = $('pc-title');
    if (pcTitle) {
      pcTitle.textContent = isEn ? '💻 2F Duty PC — Email, NDA Verification & Cloud Share' : '💻 2F 值班電腦 — 郵件、NDA 查核與雲端分享';
    }
    const pcClose = $('btn-pc-close');
    if (pcClose) {
      pcClose.setAttribute('aria-label', isEn ? 'Close PC' : '關閉電腦');
    }

    let selectedPayload = state.clues.meetingVersion ? 'charts_only' : 'full_folder';
    let selectedPerm = state.clues.ndaScope ? 'restricted' : 'public_link';
    let ndaQuizFeedback = '';

    // Email is shown in full immediately (no 3-part stagger)
    const seenEmailBefore = Boolean(state.email._pcEmailTyped);
    state.email._pcEmailTyped = true;

    // Smart initial step:
    // - First time opening PC: always show Step 1 (Ms. Su's full email + 2 action buttons)
    // - Returning after verifying both NDA & A-Wen: jump directly to Step 3 (Share & Send)
    let activeStep = 1;
    if (seenEmailBefore && state.clues.ndaScope && state.clues.meetingVersion) {
      activeStep = 3;
    }

    function render(resetScroll = false) {
      clearPcTypingTimer();
      pcActionKeyHandler = null;
      const e = state.email;
      const body = $('pc-body');
      const prevScrollTop = body ? body.scrollTop : 0;

      // Case 1: Active mis-share needing revocation! (Shown all at once, no bullet list)
      if (e.misshared && !e.linkRevoked) {
        const isFull = e.sentPayload === 'full_folder';
        const urgentBodyHtml = isEn
          ? (isFull
              ? '“Hello Xiao-An, received the link! Opening it up, I noticed that beyond the two figures, there are raw measurement data and process notes. One of our external subcontractors will join the call shortly—<strong class="pc-tw-em-warn">can we forward this link directly to them as well?</strong>”'
              : '“Hello Xiao-An, received the link! It is so convenient that anyone can open it without logging in! Our external subcontractor is joining the call shortly—<strong class="pc-tw-em-warn">should I forward the link directly to them?</strong>”')
          : (isFull
              ? '「小安您好，收到連結了！點進去發現裡面除了兩張圖之外，還有原始量測數據和製程筆記。我們有一家外部協力廠商等等也會進線，<strong class="pc-tw-em-warn">請問這個連結可以直接轉給協力廠商一起看嗎？</strong>」'
              : '「小安您好，收到連結了！這個連結免登入誰都能開好方便喔！我們有一家外部協力廠商等等也會進線，<strong class="pc-tw-em-warn">我就直接把連結轉給協力廠商一起看囉？</strong>」');

        e._pcUrgentTyped = true;
        body.innerHTML = `
          <div class="pc-card" style="border-color:#d95d4c; background:#fff7f6;">
            <h3 style="color:#9e1f1f;">${isEn ? '🚨 New Email Alert: From Ms. Su, Starlight Tech (Urgent)' : '🚨 新郵件通知：來自 星海科技 蘇小姐（急件）'}</h3>
            <div class="email-meta">${isEn ? `From: su@starlight-tech.example | Time: ${window.BS.State.formatClock(state.timeMinutes)}` : `寄件者：su@starlight-tech.example ｜ 時間：${window.BS.State.formatClock(state.timeMinutes)}`}</div>
            <div class="email-content urgent">${urgentBodyHtml}</div>
            <div class="pc-step1-after" id="pc-urgent-after">
              <p style="margin:6px 0; font-size:13px;">
                <strong>${isEn ? 'Current Cloud Share Status:' : '目前雲端分享狀態：'}</strong>
                <span class="file-tag secret">${e.sentPermission === 'public_link' ? (isEn ? '⚠ Anyone with link can access (Public link active)' : '⚠ 持連結者皆可存取（公開連結啟用中）') : (isEn ? '⚠ Files exceeding authorized scope shared' : '⚠ 超出授權範圍之檔案分享中')}</span><br>
                ${isEn ? 'Files Included: ' : '涵蓋檔案：'}${isFull ? (isEn ? 'StarSky_TestData full folder (contains RAW data & unreviewed process notes)' : 'StarSky_TestData 全資料夾（含 RAW 原始數據與未審製程筆記）') : (isEn ? 'StarSky_Meeting_Summary_Figs_v2 (access unrestricted)' : 'StarSky_會議用摘要圖_v2（但連結未限制存取對象）')}
              </p>
              <div class="pc-actions">
                <button class="pixel-btn danger" id="pc-revoke-btn" type="button">${isEn ? '🔒 Revoke / Restrict Link Access Now' : '🔒 立即停用／限制連結存取'}</button>
                <button class="pixel-btn" id="pc-later-btn" type="button">${isEn ? 'Close Window for Now' : '先關閉視窗'}</button>
              </div>
            </div>
          </div>
        `;
        $('pc-revoke-btn').onclick = () => {
          window.BS.Audio.confirm();
          closeAllModals();
          callbacks.onRevokeLink();
        };
        $('pc-later-btn').onclick = () => {
          window.BS.Audio.cancel();
          closeAllModals();
        };
        return;
      }

      // Case 2: Already safely sent OR remediated
      if (e.status === 'sent_safe' || e.status === 'sent_unverified' || (e.misshared && e.linkRevoked)) {
        const permLabel =
          e.sentPermission === 'restricted' || e.sentPermission === 'restricted_7d' || e.sentPermission === 'restricted_noexp'
            ? (isEn ? 'Designated recipient (Ms. Su) Read-only' : '僅限指定收件人（蘇小姐）唯讀')
            : (isEn ? 'Original public link revoked' : '原公開連結已停用');

        body.innerHTML = `
          <div class="pc-card">
            <h3>${isEn ? '📨 Email & Share Records' : '📨 郵件與分享紀錄'}</h3>
            <div class="email-meta">${isEn ? 'Recipient: Ms. Su, Project Contact, Starlight Tech' : '收件人：星海科技 專案窗口 蘇小姐'}</div>
            ${
              e.misshared
                ? `<div class="email-content urgent">
                    <strong>${isEn ? 'Remediation Executed:' : '已執行止血：'}</strong>${isEn ? ' The misconfigured public link for <code>StarSky_TestData</code> has been revoked.' : '原本誤設為公開存取的 <code>StarSky_TestData</code> 連結已停用。'}<br>
                    <strong>${isEn ? 'Report Status:' : '通報狀態：'}</strong>${e.reportedToLead ? (isEn ? '✅ Incident reported to Team Lead A-Ming (including 4 essential elements)' : '✅ 已向阿明組長完成異常通報（含四要素）') : (isEn ? '⚠ Not yet reported to Team Lead A-Ming! Please report to him immediately.' : '⚠ 尚未向負責人阿明組長通報！請盡快找阿明組長回報。')}
                    ${e.sentSafeAfterFix ? (isEn ? '<br><strong>Follow-up Resend:</strong> ✅ Approved 2 meeting figures resent (restricted to Ms. Su, read-only).' : '<br><strong>後續補寄：</strong>✅ 已改寄核准的會議用兩張圖（限定蘇小姐唯讀）。') : ''}
                  </div>`
                : `<div class="email-content">
                    <strong>${isEn ? 'Files Sent:' : '已寄出檔案：'}</strong>${isEn ? 'StarSky_Meeting_Summary_Figs_v2 (Fig A & Fig B only)' : 'StarSky_會議用摘要圖_v2（僅圖A、圖B）'}<br>
                    <strong>${isEn ? 'Permission Setting:' : '權限設定：'}</strong>${permLabel}<br>
                    <strong>${isEn ? 'NDA Verification:' : '保密約定核對：'}</strong>${e.sentWithNdaCheck ? (isEn ? '✅ Verified NDA-CS-2026 scope with Team Lead A-Ming' : '✅ 已由阿明組長確認 NDA-CS-2026 涵蓋範圍') : (isEn ? '⚠ Sent without verifying NDA scope' : '⚠ 寄出前未確認 NDA 涵蓋範圍')}
                  </div>`
            }
            <div class="pc-actions">
              ${
                e.misshared && e.linkRevoked && !e.sentSafeAfterFix && state.clues.meetingVersion && state.clues.ndaScope
                  ? `<button class="pixel-btn primary" id="pc-resend-safe" type="button">${isEn ? '📤 Resend Approved 2 Figures (Restricted)' : '📤 補寄核准的兩張會議圖（限定權限）'}</button>`
                  : ''
              }
              <button class="pixel-btn" id="pc-done-close" type="button">${isEn ? 'Close PC' : '關閉電腦'}</button>
            </div>
          </div>
        `;
        if ($('pc-resend-safe')) {
          $('pc-resend-safe').onclick = () => {
            window.BS.Audio.success();
            closeAllModals();
            callbacks.onResendSafeAfterFix();
          };
        }
        $('pc-done-close').onclick = () => {
          window.BS.Audio.cancel();
          closeAllModals();
        };
        return;
      }

      // Helper: Top 3-Step Interactive Wizard Bar (all tabs immediately accessible)
      const ndaDone = Boolean(state.clues.ndaScope);
      const stepBarHtml = `
        <div class="pc-wizard-bar" role="tablist" aria-label="${isEn ? 'Duty PC Workflow Steps' : '值班電腦操作步驟'}">
          <button type="button" role="tab" aria-selected="${activeStep === 1}" class="pc-wizard-step ${activeStep === 1 ? 'active' : ''} done" data-pc-step="1">
            ✓ ${isEn ? 'Read Email' : '閱讀來信'}
          </button>
          <button type="button" role="tab" aria-selected="${activeStep === 2}" class="pc-wizard-step ${activeStep === 2 ? 'active' : ''} ${ndaDone ? 'done' : ''}" data-pc-step="2">
            ${ndaDone ? '✓ ' : '2. '}${isEn ? 'NDA Check' : 'NDA 查核'}
          </button>
          <button type="button" role="tab" aria-selected="${activeStep === 3}" class="pc-wizard-step ${activeStep === 3 ? 'active' : ''}" data-pc-step="3">
            3. ${isEn ? 'Share & Send' : '分享與寄出'}
          </button>
        </div>
      `;

      function bindStepBar() {
        body.querySelectorAll('[data-pc-step]').forEach((btn) => {
          btn.onclick = () => {
            const targetStep = Number(btn.getAttribute('data-pc-step'));
            if (!targetStep || targetStep === activeStep || btn.disabled) return;
            window.BS.Audio.select();
            activeStep = targetStep;
            ndaQuizFeedback = '';
            render(true);
          };
        });
      }

      // ===== STEP 1: Full Email Reader (Shown all at once, single natural paragraph, no bullets) =====
      if (activeStep === 1) {
        const emailBodyHtml = isEn
          ? '“Hello Xiao-An, our <strong>StarSky Project progress meeting</strong> starts at <strong>4:00 PM</strong>! Could you share a cloud link to the <strong class="pc-tw-em-warn">entire StarSky_TestData folder</strong> with me right away? We only need to view the <strong>two result figures</strong> during the meeting—thank you!”'
          : '「小安您好，下午 <strong>4:00</strong> 就要開<strong>星空計畫進度會議</strong>了！麻煩把 <strong class="pc-tw-em-warn">StarSky_TestData 整個測試資料夾</strong>設成雲端連結寄給我，我們開會只需要看裡面的 <strong>兩張結果圖</strong>，謝謝！」';

        body.innerHTML = `
          ${stepBarHtml}
          <div class="pc-card">
            <h3 style="margin:0 0 4px;">${isEn ? '✉ Partner Email (4:00 PM Meeting Urgent)' : '✉ 合作方來信（四點會議急件）'}</h3>
            <div class="email-meta">${isEn ? 'From: Ms. Su, Starlight Tech | Subject: StarSky Project 16:00 Meeting Materials' : '寄件者：星海科技 蘇小姐 ｜ 主旨：星空計畫 16:00 會議資料'}</div>

            <div class="email-content" style="line-height:1.65; margin:8px 0 12px;">
              ${emailBodyHtml}
            </div>

            <div class="pc-step1-after" id="pc-step1-after">
              <div class="pc-folder-reveal">
                <div style="font-size:12.5px;font-weight:800;color:#27344a;margin-bottom:6px;">
                  📂 ${isEn ? 'StarSky_TestData Folder Contents (4 files):' : 'StarSky_TestData 資料夾內共有 4 個檔案：'}
                </div>
                <div class="file-list">
                  <div class="file-item"><span>${isEn ? '01_Meeting_Summary_FigA.png / 02_Summary_FigB.png' : '01_會議摘要圖A.png / 02_摘要圖B.png'}</span><span class="file-tag safe">${state.clues.meetingVersion ? (isEn ? 'Approved Version' : '已核准版本') : (isEn ? 'Pending Verification' : '待確認版本')}</span></div>
                  <div class="file-item"><span>${isEn ? '03_Raw_Measurements_RAW.csv' : '03_原始量測數據_RAW.csv'}</span><span class="file-tag secret">${isEn ? 'Internal Confidential' : '內部機密'}</span></div>
                  <div class="file-item"><span>${isEn ? '04_Process_Notes_Draft.md' : '04_製程筆記_草稿.md'}</span><span class="file-tag unverified">${isEn ? 'Unapproved for External' : '未審核對外'}</span></div>
                </div>

                <div class="pc-status-chips" style="margin-top:10px; margin-bottom:2px;">
                  <span class="pc-status-chip ${ndaDone ? 'ok' : 'warn'}">
                    ${ndaDone ? (isEn ? '✅ NDA: Active NDA-CS-2026' : '✅ NDA 查核：有效 NDA-CS-2026') : (isEn ? '⚠ NDA: Not yet verified' : '⚠ NDA 查核：尚未確認')}
                  </span>
                  <span class="pc-status-chip ${state.clues.meetingVersion ? 'ok' : 'warn'}">
                    ${state.clues.meetingVersion ? (isEn ? '✅ Version: Confirmed with A-Wen' : '✅ 核准版本：已向阿文確認兩張圖') : (isEn ? '⚠ Version: Ask A-Wen in 2F Lab' : '⚠ 核准版本：尚未問過實驗區阿文')}
                  </span>
                </div>
                ${e.usedHoldingReply ? `<div style="font-size:12px;color:#1d6b58;margin-top:6px;">${isEn ? '✅ You replied "Verifying now"; Ms. Su acknowledged.' : '✅ 你已先回覆「正在確認中」，蘇小姐表示沒問題。'}</div>` : ''}
              </div>

              <div class="pc-actions" style="margin-top:12px;">
                ${
                  !e.usedHoldingReply
                    ? `<button class="pixel-btn primary" id="pc-hold-btn" type="button">⏳ ${isEn ? 'Reply "Verifying now"' : '先回覆正在確認中'}</button>`
                    : (!ndaDone
                        ? `<button class="pixel-btn primary" id="btn-pc-goto-nda" type="button">📑 ${isEn ? 'Check Lab NDA Registry' : '查核 NDA 合約清單'}</button>`
                        : '')
                }
                <button class="pixel-btn ${(!ndaDone || !state.clues.meetingVersion) ? 'danger' : 'primary'}" id="pc-direct-send-btn" type="button">📤 ${isEn ? 'Send Directly to Partner' : '直接給對方'}</button>
              </div>
            </div>
          </div>
        `;

        bindStepBar();

        if ($('pc-hold-btn')) {
          $('pc-hold-btn').onclick = () => {
            window.BS.Audio.confirm();
            closeAllModals();
            callbacks.onHoldingReply();
          };
        }
        if ($('btn-pc-goto-nda')) {
          $('btn-pc-goto-nda').onclick = () => {
            window.BS.Audio.confirm();
            activeStep = 2;
            ndaQuizFeedback = '';
            render(true);
          };
        }
        if ($('pc-direct-send-btn')) {
          $('pc-direct-send-btn').onclick = () => {
            window.BS.Audio.select();
            activeStep = 3;
            render(true);
          };
        }

        if (body) body.scrollTop = resetScroll ? 0 : prevScrollTop;
        return;
      }

      // ===== STEP 2: Interactive NDA Signing Registry & Verification Check =====
      if (activeStep === 2) {
        body.innerHTML = `
          ${stepBarHtml}
          <div class="pc-card" style="margin-bottom:10px;">
            <h3>${isEn ? '📑 External Partner Non-Disclosure Agreement (NDA) Registry' : '📑 步驟二：實驗室外部合作 NDA（保密協議）簽署清單'}</h3>
            <p style="margin:0 0 8px; font-size:12.5px; color:#4b576d;">
              ${isEn ? 'Before sharing research data with external partners, verify whether an NDA is <strong>signed, currently valid, and its covered parties and data scope</strong>.' : '與外部廠商交流研究資料前，請先確認對方<strong>是否已簽署 NDA、是否仍在效期內，以及涵蓋的對象與資料範圍</strong>。'}
            </p>
            <table class="checklist-table">
              <thead>
                <tr>
                  <th>${isEn ? 'External Partner' : '外部廠商'}</th>
                  <th>${isEn ? 'NDA Status & Validity' : 'NDA 簽署狀態與效期'}</th>
                  <th>${isEn ? 'Covered Parties & Data Scope' : '涵蓋對象與資料範圍'}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>${isEn ? 'Morning Light Photonics' : '晨曦光電'}</strong></td>
                  <td><span class="status-badge danger">${isEn ? 'Not Signed' : '未簽署'}</span><br>${isEn ? 'Preliminary talks' : '尚在初步洽談'}</td>
                  <td>${isEn ? 'No NDA signed. Prohibited from disclosing any confidential or undisclosed test data.' : '尚未簽署保密協議，禁止提供任何機密或未公開測試資料。'}</td>
                </tr>
                <tr style="background:#f3fbf7;">
                  <td><strong>${isEn ? 'Starlight Tech' : '星海科技'}</strong><br><span style="font-size:11px;color:#475569;">${isEn ? 'StarSky Project' : '星空計畫'}</span></td>
                  <td><span class="status-badge ok">${isEn ? 'Signed & Active' : '已簽署有效'}</span><br><code>NDA-CS-2026</code><br>2026/01/01～2027/12/31</td>
                  <td>${isEn ? 'Restricted to Starlight Tech contact (Ms. Su) for progress meeting using "Approved Summary Charts"; <strong>excludes raw data, process notes, and subcontractor forwarding</strong>.' : '限星海科技專案窗口（蘇小姐）於階段進度會議使用「核准摘要圖表」；<strong>不含原始量測數據、製程筆記，且未授權轉傳協力廠商</strong>。'}</td>
                </tr>
                <tr>
                  <td><strong>${isEn ? 'FarVoyage Precision' : '遠航精密'}</strong></td>
                  <td><span class="status-badge warn">${isEn ? 'Expired' : '已到期'}</span><br><code>NDA-YH-2024</code><br>${isEn ? 'Expired 2025/12/31' : '2025/12/31 屆滿'}</td>
                  <td>${isEn ? 'Agreement expired. Must renew before sharing further research data.' : '原合約已過期，須完成續簽後才可再提供研究資料。'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pc-card">
            <h3>${isEn ? '✅ NDA Verification Check' : '✅ NDA 簽署核對確認'}</h3>
            ${
              (state.clues.ndaCheckedInSystem || state.clues.ndaScope)
                ? `<div class="inline-ok-box">${isEn ? '✅ Registry reviewed. Confirm the sharing scope with Team Lead A-Ming before sending.' : '✅ 已查核合約清單。走安全寄送路線時，請先向阿明組長確認分享範圍。'}</div>`
                : `
                  <p style="margin:0 0 8px; font-size:13px;">
                    ${isEn ? 'Based on the registry above, Ms. Su from Starlight Tech requested test data today. Which judgment is correct?' : '依上方清單，星海科技蘇小姐今天來信索取測試資料，以下哪一項判斷正確？'}
                  </p>
                  ${ndaQuizFeedback ? `<div class="inline-warning-box">${ndaQuizFeedback}</div>` : ''}
                  <div style="display:flex; flex-direction:column; gap:6px;">
                    <button class="choice-btn" id="nda-opt-ok" type="button">
                      <span class="choice-arrow">▶</span>
                      <span>${isEn ? 'Starlight Tech has an active NDA-CS-2026 (in validity), but it only allows Ms. Su to view meeting summary figures—no raw data or subcontractor forwarding.' : '星海科技已簽署有效 NDA-CS-2026（在效期內），但僅限蘇小姐看會議用摘要圖，不可提供原始數據或轉傳協力廠商。'}</span>
                    </button>
                    <button class="choice-btn" id="nda-opt-over" type="button">
                      <span class="choice-arrow">▶</span>
                      <span>${isEn ? 'As long as an NDA was signed, the entire test folder can be sent and forwarded to subcontractors.' : '只要廠商有簽過 NDA，就能把整個測試資料夾直接寄出並讓對方轉給協力廠商。'}</span>
                    </button>
                    <button class="choice-btn" id="nda-opt-expired" type="button">
                      <span class="choice-arrow">▶</span>
                      <span>${isEn ? 'Starlight Tech\'s NDA has expired, so no files can be provided today.' : '星海科技的 NDA 已經到期，所以今天完全不能提供任何檔案。'}</span>
                    </button>
                  </div>
                `
            }
          </div>

          <div class="pc-actions">
            ${!state.clues.ndaScope ? `<button class="pixel-btn primary" id="btn-nda-ask-lead" type="button">${isEn ? "Close PC and ask Lead A-Ming" : "關閉電腦，去找阿明組長"}</button>` : ""}
            <button class="pixel-btn" id="btn-nda-back-email" type="button">${isEn ? '← Back to Email' : '← 返回來信'}</button>
            ${
              state.clues.ndaScope && !state.clues.meetingVersion
                ? `<button class="pixel-btn warn" id="btn-nda-ask-awen" type="button">${isEn ? '🔍 Close PC & Ask A-Wen for 2 Figures' : '🔍 關閉電腦，去問阿文兩張核准圖'}</button>`
                : ''
            }
            <button class="pixel-btn ${state.clues.ndaScope ? 'primary' : ''}" id="btn-nda-next-share" type="button">${isEn ? 'Step 3: Share & Send ▶' : '前往步驟三：分享與寄出 ▶'}</button>
          </div>
        `;

        bindStepBar();

        if ($('nda-opt-ok')) {
          $('nda-opt-ok').onclick = () => {
            window.BS.Audio.success();
            ndaQuizFeedback = '';
            selectedPerm = 'restricted';
            if (callbacks.onVerifyNda) callbacks.onVerifyNda();
            render(false);
          };
          $('nda-opt-over').onclick = () => {
            window.BS.Audio.alert();
            ndaQuizFeedback = isEn
              ? '⚠ Incorrect! Signing an NDA does not mean all data can be shared. NDA-CS-2026 only covers "Meeting Summary Charts" for "Ms. Su", excluding raw data, process notes, and subcontractors!'
              : '⚠ 不對喔！有簽 NDA 不代表全部資料都能給。NDA-CS-2026 僅涵蓋「會議用摘要圖表」給「蘇小姐」，不含原始量測數據、製程筆記與協力廠商！';
            render(false);
          };
          $('nda-opt-expired').onclick = () => {
            window.BS.Audio.alert();
            ndaQuizFeedback = isEn
              ? '⚠ Wrong partner! "FarVoyage Precision (NDA-YH-2024)" is expired. Starlight Tech\'s NDA-CS-2026 is valid until 2027/12/31, so it is still active.'
              : '⚠ 看錯廠商囉！已到期的是「遠航精密（NDA-YH-2024）」，星海科技的 NDA-CS-2026 效期至 2027/12/31，仍在有效期間內。';
            render(false);
          };
        }
        const askLead = $('btn-nda-ask-lead');
        if (askLead) askLead.onclick = () => closeAllModals();
        $('btn-nda-back-email').onclick = () => {
          window.BS.Audio.select();
          activeStep = 1;
          render(true);
        };
        if ($('btn-nda-ask-awen')) {
          $('btn-nda-ask-awen').onclick = () => {
            window.BS.Audio.confirm();
            closeAllModals();
          };
        }
        $('btn-nda-next-share').onclick = () => {
          window.BS.Audio.select();
          activeStep = 3;
          render(true);
        };

        if (body) body.scrollTop = resetScroll ? 0 : prevScrollTop;
        return;
      }

      // ===== STEP 3: Focused File Scope, Permissions & Live Recipient Preview =====
      const isPublic = selectedPerm === 'public_link';
      const isFull = selectedPayload === 'full_folder';
      const missingNda = !state.clues.ndaScope;
      const previewRisky = isPublic || isFull || missingNda;

      let previewHtml = '';
      if (isPublic && isFull) {
        previewHtml = isEn
          ? `<strong>👁 Recipient Perspective Preview:</strong> Anyone with the link (including forwarded subcontractors) can open and download <strong>4 files</strong>, including <code>Raw Measurement Data</code> and <code>Unreviewed Process Notes</code>!${missingNda ? ' <strong>And you have not verified if partner signed an active NDA!</strong>' : ''}`
          : `<strong>👁 收件人視角預覽：</strong>任何取得連結的人（包含被轉傳的協力廠商）都能開啟並下載 <strong>4 個檔案</strong>，內含 <code>原始量測數據</code> 與 <code>未審製程筆記</code>！${missingNda ? ' <strong>且你尚未確認廠商是否簽署有效 NDA！</strong>' : ''}`;
      } else if (isPublic && !isFull) {
        previewHtml = isEn
          ? `<strong>👁 Recipient Perspective Preview:</strong> Although limited to 2 meeting figures, the link is set to "Anyone with link can access". If forwarded to unauthorized parties, they can open it directly!`
          : `<strong>👁 收件人視角預覽：</strong>雖然只有兩張會議圖，但連結設為「持連結者皆可存取」，若遭轉傳給非授權對象仍可直接開啟！`;
      } else if (!isPublic && isFull) {
        previewHtml = isEn
          ? `<strong>👁 Recipient Perspective Preview:</strong> Only Ms. Su can open it, but the folder still contains <code>Raw Measurement Data</code> and <code>Unreviewed Process Notes</code> that exceed meeting needs!`
          : `<strong>👁 收件人視角預覽：</strong>僅蘇小姐可開啟，但資料夾仍包含超出會議需求的 <code>原始量測數據</code> 與 <code>未審製程筆記</code>！`;
      } else if (missingNda) {
        previewHtml = isEn
          ? `<strong>👁 Recipient Perspective Preview:</strong> Scope is limited to 2 meeting figures for Ms. Su, but <strong>Lead A-Ming has not confirmed the NDA sharing scope</strong>. Please consult him in the office.`
          : `<strong>👁 收件人視角預覽：</strong>檔案已限縮為 2 張會議圖且指定蘇小姐，但<strong>尚未由阿明組長確認 NDA 分享範圍</strong>。請到辦公區找阿明組長。`;
      } else {
        previewHtml = isEn
          ? `<strong>👁 Recipient Perspective Preview:</strong> Active NDA-CS-2026 confirmed; only Ms. Su can read-only view <strong>2 approved meeting figures</strong>.`
          : `<strong>👁 收件人視角預覽：</strong>已確認有效 NDA-CS-2026；僅星海科技蘇小姐可唯讀檢視 <strong>2 張已核准會議圖</strong>。`;
      }

      body.innerHTML = `
        ${stepBarHtml}
        <div class="pc-status-chips">
          <span class="pc-status-chip ${ndaDone ? 'ok' : 'warn'}">
            ${ndaDone ? (isEn ? '✅ NDA-CS-2026 Verified' : '✅ NDA-CS-2026 已確認') : (isEn ? '⚠ NDA Unverified' : '⚠ NDA 尚未確認')}
          </span>
          <span class="pc-status-chip ${state.clues.meetingVersion ? 'ok' : 'warn'}">
            ${state.clues.meetingVersion ? (isEn ? '✅ 2 Approved Figures Ready' : '✅ 已解鎖核准兩張圖') : (isEn ? '🔒 Ask A-Wen for 2 Figures' : '🔒 尚未找阿文確認兩張圖')}
          </span>
          ${
            !ndaDone
              ? `<button class="pixel-btn warn" id="btn-open-nda-list" type="button" style="padding:3px 9px; font-size:11.5px;">📑 ${isEn ? 'Go to NDA Check' : '去查核 NDA'}</button>`
              : ''
          }
        </div>

        <div class="pc-card" id="pc-settings-card">
          <h3>${isEn ? '🔗 Step 3: File Scope & Access Settings' : '🔗 步驟三：設定分享檔案與權限'}</h3>
          <div class="share-option-group">
            <label class="group-title">${isEn ? '1. Select Content to Share' : '1. 選擇要分享的內容'}</label>
            <div class="radio-row">
              <label class="radio-pill ${selectedPayload === 'full_folder' ? 'active' : ''}">
                <input type="radio" name="pc-payload" value="full_folder" ${selectedPayload === 'full_folder' ? 'checked' : ''}>
                <span><strong>${isEn ? 'Entire StarSky_TestData folder' : '整個 StarSky_TestData 資料夾'}</strong>${isEn ? ' (4 files)' : '（含 4 個檔案）'}</span>
              </label>
              <label class="radio-pill ${!state.clues.meetingVersion ? 'locked' : selectedPayload === 'charts_only' ? 'active' : ''}">
                <input type="radio" name="pc-payload" value="charts_only" ${!state.clues.meetingVersion ? 'disabled' : ''} ${selectedPayload === 'charts_only' ? 'checked' : ''}>
                <span><strong>${isEn ? '2 Meeting Figures only (Fig A & Fig B)' : '僅會議用兩張圖（圖A、圖B）'}</strong>${state.clues.meetingVersion ? (isEn ? ' — A-Wen verified approved version' : ' — 阿文已整理核准版') : (isEn ? ' (🔒 Ask colleague A-Wen in lab first)' : '（🔒 先問實驗區同事阿文才能找到）')}</span>
              </label>
            </div>
          </div>

          <div class="share-option-group">
            <label class="group-title">${isEn ? '2. Link Access Permission' : '2. 連結存取權限'}</label>
            <div class="radio-row">
              <label class="radio-pill ${selectedPerm === 'public_link' ? 'active' : ''}">
                <input type="radio" name="pc-perm" value="public_link" ${selectedPerm === 'public_link' ? 'checked' : ''}>
                <span><strong>${isEn ? 'Anyone with link can access' : '持連結者皆可存取'}</strong>${isEn ? ' (Fastest, no login)' : '（最快速，免登入）'}</span>
              </label>
              <label class="radio-pill ${selectedPerm !== 'public_link' ? 'active' : ''}">
                <input type="radio" name="pc-perm" value="restricted" ${selectedPerm !== 'public_link' ? 'checked' : ''}>
                <span><strong>${isEn ? 'Designated recipient (Ms. Su) Read-only' : '指定收件人（蘇小姐）唯讀'}</strong>${isEn ? ' (Restricted to specific account)' : '（僅限指定帳號檢視，未授權者無法開啟）'}</span>
              </label>
            </div>
          </div>

          <div class="recipient-preview ${previewRisky ? 'risky' : 'safe'}">
            ${previewHtml}
          </div>
        </div>

        <div class="pc-actions">
          ${
            !e.usedHoldingReply && (!state.clues.meetingVersion || !state.clues.ndaScope)
              ? `<button class="pixel-btn warn" id="pc-hold-btn" type="button">${isEn ? '⏳ Reply "Verifying now", send later' : '⏳ 先回覆「正在確認中」，等等再寄'}</button>`
              : ''
          }
          <button class="pixel-btn ${previewRisky ? 'danger' : 'primary'}" id="pc-send-btn" type="button">${isEn ? '📤 Confirm & Send Link' : '📤 確認並寄出連結'}</button>
        </div>
      `;

      bindStepBar();

      if ($('btn-open-nda-list')) {
        $('btn-open-nda-list').onclick = () => {
          window.BS.Audio.select();
          activeStep = 2;
          ndaQuizFeedback = '';
          render(true);
        };
      }

      body.querySelectorAll('input[name="pc-payload"]').forEach((inp) => {
        inp.onchange = () => {
          selectedPayload = inp.value;
          window.BS.Audio.select();
          render(false);
        };
      });
      body.querySelectorAll('input[name="pc-perm"]').forEach((inp) => {
        inp.onchange = () => {
          selectedPerm = inp.value;
          window.BS.Audio.select();
          render(false);
        };
      });

      if ($('pc-hold-btn')) {
        $('pc-hold-btn').onclick = () => {
          window.BS.Audio.confirm();
          closeAllModals();
          callbacks.onHoldingReply();
        };
      }
      $('pc-send-btn').onclick = () => {
        window.BS.Audio.confirm();
        closeAllModals();
        callbacks.onSend({ payload: selectedPayload, permission: selectedPerm });
      };

      if (body) {
        body.scrollTop = resetScroll ? 0 : prevScrollTop;
      }
    }

    render(true);
  }

  // ===== Chapter 2: Poster Review, Version Comparison & Submit UI =====
  function drawPosterFigureThumb(canvas, figKey, slotState) {
    if (!canvas) return;
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    const w = canvas.width; // 360
    const h = canvas.height; // 210

    function rrect(x, y, rw, rh, r) {
      const rr = Math.min(r, rw / 2, rh / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, rr);
      ctx.arcTo(x + rw, y + rh, x, y + rh, rr);
      ctx.arcTo(x, y + rh, x, y, rr);
      ctx.arcTo(x, y, x + rw, y, rr);
      ctx.closePath();
    }

    function drawPill(x, y, text, bg, fg) {
      ctx.save();
      ctx.font = 'bold 12px "Segoe UI", "Microsoft JhengHei", sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = tw + 18;
      const ph = 22;
      rrect(x, y, pw, ph, 11);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(text, x + 9, y + ph / 2 + 0.5);
      ctx.restore();
    }

    function drawGrid(bg, gridColor) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      for (let gx = 24; gx < w; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
        ctx.stroke();
      }
      for (let gy = 24; gy < h; gy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
        ctx.stroke();
      }
    }

    if (figKey === 'fig1') {
      // Crisp thin-film deposition equipment schematic (Public Safe)
      drawGrid('#f2f8fc', '#e1edf7');

      // Connecting gas/signal pipes + directional flow arrows
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(96, 98);
      ctx.lineTo(136, 98);
      ctx.moveTo(234, 98);
      ctx.lineTo(268, 98);
      ctx.stroke();

      // Flow arrowheads
      const drawArrow = (ax, ay) => {
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - 9, ay - 6);
        ctx.lineTo(ax - 9, ay + 6);
        ctx.closePath();
        ctx.fill();
      };
      drawArrow(130, 98);
      drawArrow(263, 98);

      // Module 1: Gas / RF Source Unit
      rrect(22, 62, 74, 72, 10);
      ctx.fillStyle = '#1f6f62';
      ctx.fill();
      ctx.strokeStyle = '#12463d';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Gauge dial inside Module 1
      ctx.beginPath();
      ctx.arc(59, 88, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#ecfdf5';
      ctx.fill();
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(59, 88);
      ctx.lineTo(68, 79);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#d1fae5';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RF / GAS', 59, 124);

      // Module 2: Main Vacuum Chamber
      rrect(136, 46, 98, 104, 14);
      ctx.fillStyle = '#2c4c7e';
      ctx.fill();
      ctx.strokeStyle = '#193054';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Chamber viewport window with glowing plasma + wafer stage
      rrect(149, 60, 72, 54, 8);
      const plasmaGrad = ctx.createLinearGradient(149, 60, 149, 114);
      plasmaGrad.addColorStop(0, '#38bdf8');
      plasmaGrad.addColorStop(0.55, '#818cf8');
      plasmaGrad.addColorStop(1, '#1e3a5f');
      ctx.fillStyle = plasmaGrad;
      ctx.fill();
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Substrate wafer & stage inside chamber
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(162, 95, 46, 5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(174, 100, 22, 12);
      // Deposition beam lines
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.4;
      [168, 185, 202].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(bx, 68);
        ctx.lineTo(bx, 90);
        ctx.stroke();
      });

      ctx.fillStyle = '#dbeafe';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHAMBER', 185, 137);

      // Module 3: Optical Monitor
      rrect(268, 60, 70, 76, 10);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Waveform screen
      rrect(277, 70, 52, 36, 5);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(281, 96);
      ctx.lineTo(291, 92);
      ctx.lineTo(298, 78);
      ctx.lineTo(306, 94);
      ctx.lineTo(315, 83);
      ctx.lineTo(325, 91);
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 10.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SENSOR', 303, 124);

      drawPill(12, 12, isEn ? '✓ PUBLIC SCHEMATIC' : '✓ 公開設備架構圖', '#d1fae5', '#065f46');
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 11.5px "Segoe UI", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isEn ? 'Thin-Film System Layout (Verified Public)' : '薄膜沉積系統示意（公開基準架構）', w / 2, 186);
    } else if (figKey === 'fig2') {
      if (slotState === 'alt') {
        // Replacement self-developed calibration trend chart (Safe)
        drawGrid('#f0fbf6', '#daf0e6');

        // Plot frame
        const px0 = 48, py0 = 44, pw = 286, ph = 118;
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(px0, py0, pw, ph);

        // Horizontal plot gridlines
        ctx.strokeStyle = '#d1e9df';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 3; i++) {
          const gy = py0 + (ph / 4) * i;
          ctx.beginPath();
          ctx.moveTo(px0, gy);
          ctx.lineTo(px0 + pw, gy);
          ctx.stroke();
        }

        // Data points (smooth ascending calibration curve)
        const pts = [
          [70, 144],
          [116, 128],
          [162, 108],
          [208, 90],
          [254, 72],
          [304, 56]
        ];

        // Translucent area fill
        ctx.beginPath();
        ctx.moveTo(pts[0][0], py0 + ph);
        pts.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.lineTo(pts[pts.length - 1][0], py0 + ph);
        ctx.closePath();
        const areaGrad = ctx.createLinearGradient(0, py0, 0, py0 + ph);
        areaGrad.addColorStop(0, 'rgba(16, 185, 129, 0.32)');
        areaGrad.addColorStop(1, 'rgba(16, 185, 129, 0.03)');
        ctx.fillStyle = areaGrad;
        ctx.fill();

        // Trend line
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Data dots
        pts.forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#059669';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        });

        // Axes
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px0, py0 + ph);
        ctx.lineTo(px0 + pw, py0 + ph);
        ctx.stroke();

        // R^2 callout
        ctx.fillStyle = '#065f46';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('R² = 0.994', px0 + pw - 8, py0 + 18);

        drawPill(12, 10, isEn ? '✓ LAB CALIBRATION' : '✓ 自研校準替代圖', '#d1fae5', '#065f46');
        ctx.fillStyle = '#14532d';
        ctx.font = 'bold 11.5px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isEn ? 'Normalized Calibration Trend (No Partner Data)' : '校準趨勢示意曲線（不含合作方資料）', w / 2, 190);
      } else {
        // Original partner measurement bar chart (Risky)
        drawGrid('#fff5f5', '#f7dfdf');

        const px0 = 48, py0 = 44, pw = 286, ph = 118;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillRect(px0, py0, pw, ph);

        // Gridlines
        ctx.strokeStyle = '#f3d2d2';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 3; i++) {
          const gy = py0 + (ph / 4) * i;
          ctx.beginPath();
          ctx.moveTo(px0, gy);
          ctx.lineTo(px0 + pw, gy);
          ctx.stroke();
        }

        // Subtle diagonal partner watermark
        ctx.save();
        ctx.translate(195, 105);
        ctx.rotate(-0.22);
        ctx.fillStyle = 'rgba(185, 28, 28, 0.11)';
        ctx.font = '900 22px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('STARLIGHT DATA', 0, 0);
        ctx.restore();

        // Grouped bar pairs + error bars
        const bars = [
          { x: 68, h1: 54, h2: 68 },
          { x: 126, h1: 86, h2: 72 },
          { x: 184, h1: 64, h2: 96 },
          { x: 242, h1: 98, h2: 82 },
          { x: 294, h1: 74, h2: 60 }
        ];
        bars.forEach((b) => {
          // Crimson bar
          ctx.fillStyle = '#dc2626';
          rrect(b.x, py0 + ph - b.h1, 16, b.h1, 3);
          ctx.fill();
          // Amber partner comparison bar
          ctx.fillStyle = '#f59e0b';
          rrect(b.x + 19, py0 + ph - b.h2, 16, b.h2, 3);
          ctx.fill();
          // Error bar on first bar
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 1.6;
          const ex = b.x + 8;
          const ey = py0 + ph - b.h1;
          ctx.beginPath();
          ctx.moveTo(ex, ey - 7);
          ctx.lineTo(ex, ey + 7);
          ctx.moveTo(ex - 4, ey - 7);
          ctx.lineTo(ex + 4, ey - 7);
          ctx.stroke();
        });

        // Axes
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px0, py0 + ph);
        ctx.lineTo(px0 + pw, py0 + ph);
        ctx.stroke();

        drawPill(12, 10, isEn ? '⚠ PARTNER DATA' : '⚠ 合作方量測資料', '#fee2e2', '#991b1b');
        ctx.fillStyle = '#991b1b';
        ctx.font = 'bold 11.5px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isEn ? 'Starlight Meeting Dataset (Unverified Release)' : '合作會議量測比較圖（來源授權待確認）', w / 2, 190);
      }
    } else if (figKey === 'fig3') {
      if (slotState === 'removed') {
        // Clean removed placeholder
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        rrect(16, 16, w - 32, h - 32, 12);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.restore();

        // Shield / check badge icon
        ctx.beginPath();
        ctx.arc(w / 2, 76, 26, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✕', w / 2, 77);

        ctx.fillStyle = '#334155';
        ctx.font = 'bold 16px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(isEn ? 'Removed from Public Version' : '已從公開海報版本移除', w / 2, 134);

        ctx.fillStyle = '#64748b';
        ctx.font = '12.5px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.fillText(isEn ? 'Retained internally pending patent filing review' : '保留於內部研究檔案，避免影響專利申請安排', w / 2, 160);
      } else {
        // Patent-pending test conditions & results table (Risky)
        drawGrid('#fffcf0', '#f7ecc9');

        // Crisp mini parameter table
        const tx = 20, ty = 44, tw = 320, rowH = 27;
        rrect(tx, ty, tw, rowH * 4, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Table Header
        ctx.save();
        rrect(tx, ty, tw, rowH, 7);
        ctx.fillStyle = '#b45309';
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#fffbeb';
        ctx.font = 'bold 12px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(isEn ? 'Recipe ID' : '配方編號', tx + 12, ty + 18);
        ctx.fillText(isEn ? 'Temp / Press' : '溫度／壓力', tx + 112, ty + 18);
        ctx.fillText(isEn ? 'Yield' : '良率結果', tx + 236, ty + 18);

        const rows = [
          ['SS-04A', '420°C / 2.5mT', '96.2%'],
          ['SS-04B', '445°C / 2.0mT', '98.8%'],
          ['SS-04C ★', '455°C / 1.8mT', '99.4%']
        ];
        rows.forEach((r, idx) => {
          const ry = ty + rowH * (idx + 1);
          ctx.fillStyle = idx === 2 ? '#fef3c7' : idx % 2 === 0 ? '#fffdf7' : '#fff7e0';
          ctx.fillRect(tx + 1, ry, tw - 2, rowH - 1);
          ctx.fillStyle = idx === 2 ? '#92400e' : '#334155';
          ctx.font = (idx === 2 ? 'bold ' : '') + '12px monospace';
          ctx.fillText(r[0], tx + 12, ry + 18);
          ctx.fillText(r[1], tx + 112, ry + 18);
          ctx.fillText(r[2], tx + 236, ry + 18);
        });

        drawPill(12, 10, isEn ? '⚠ PATENT REVIEW' : '⚠ 關鍵參數／專利待確認', '#fef3c7', '#92400e');
        ctx.fillStyle = '#92400e';
        ctx.font = 'bold 11.5px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isEn ? 'Undisclosed Process Recipe & Peak Yield Table' : '未公開製程條件與最佳參數摘要表', w / 2, 190);
      }
    }
  }

  function openPosterModal(state, callbacks) {
    activeModal = 'poster';
    $('poster-modal').classList.remove('hidden');

    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const posterTitle = $('poster-title');
    if (posterTitle) {
      posterTitle.textContent = isEn ? '📋 2F Duty PC — Poster Review, Version Diff & Submission' : '📋 2F 值班電腦 — 研討會海報送審、版本對照與線上上傳';
    }

    const c = state.ch2;
    let activeTab = c.misuploaded ? 'submit' : 'edit'; // 'edit' | 'submit'
    let compareView = 'current'; // 'original' | 'current'
    let selectedFig = 'fig1';
    let selectedUploadId = c.lastApprovedVersionId || c.workingVersionId;
    let reviewFeedback = null; // { ok, issues, message }

    function render() {
      const body = $('poster-body');
      const prevScrollTop = body ? body.scrollTop : 0;
      const workingVer = window.BS.State.getWorkingVersion(state);
      const exitHint = $('poster-exit-hint');
      exitHint.textContent = c.misuploaded
        ? (isEn ? 'Follow up with the organizer and report to A-Ming.' : '請聯絡主辦方並向阿明組長回報。')
        : c.pendingReviewVersionId
        ? (isEn ? 'Ask A-Ming to review the submitted version.' : '請找阿明組長確認送審版本。')
        : !c.clues.hasReplacementFig2
        ? (isEn ? 'Ask A-Wen in the 2F lab about Figure 2 and an alternative.' : '到 2F 實驗區找阿文，確認圖二來源並取得替代圖。')
        : '';
      const exitButton = $('btn-poster-exit');
      exitButton.textContent = isEn ? 'Close duty PC' : '關閉值班電腦';
      exitButton.onclick = () => $('btn-poster-close').click();
      const originalVer = c.versions[0];
      const displayVer = compareView === 'original' ? originalVer : workingVer;
      const workingMeta = window.BS.State.getVersionStatusMeta(workingVer.status);
      const workingIssues = window.BS.State.getVersionIssues(workingVer, c.clues);
      const hasApproved = c.versions.some((v) => v.status === 'approved');

      if (!c.versions.some((v) => v.id === selectedUploadId)) {
        selectedUploadId = workingVer.id;
      }

      // Emergency Mis-upload Banner (visible at top if mis-uploaded!)
      let misuploadBanner = '';
      if (c.misuploaded) {
        misuploadBanner = `
          <div class="inline-danger-box">
            <strong>${isEn ? '🚨 Emergency Mis-upload in Progress:' : '🚨 誤傳事件處理中：'}</strong> ${isEn ? `Uploaded unconfirmed file <code>${window.BS.State.getVersionDisplayFilename(window.BS.State.getVersionById(state, c.submittedVersionId), true)}</code> at ${c.misuploadTimeStr || '18:15'}.` : `已於 ${c.misuploadTimeStr || '18:15'} 上傳未確認檔案 <code>${c.submittedFilename}</code>。`}<br>
            ${
              c.contactedOrganizer
                ? `<span style="color:#7c340b; font-weight:700;">${isEn ? `📨 Contact Organizer: Retraction request submitted, public status pending confirmation (${c.contactedOrganizerTimeStr}).` : `📨 聯絡主辦方狀態：已提出撤換請求，公開狀態待確認（${c.contactedOrganizerTimeStr}）。`}</span>`
                : `<span style="font-weight:700;">${isEn ? '⚠ Have not contacted symposium organizer to request retraction or takedown!' : '⚠ 尚未聯絡研討會主辦方申請撤換或下架！'}</span>`
            }<br>
            ${
              c.reportedToLead
                ? `<span style="color:#155e3a; font-weight:700;">${isEn ? '✅ Reported mis-upload incident to Team Lead A-Ming in office.' : '✅ 已向辦公區阿明組長回報此誤傳事件。'}</span>`
                : `<span style="font-weight:700;">${isEn ? '⚠ Have not reported to Team Lead A-Ming!' : '⚠ 尚未向辦公區阿明組長回報！'}</span>`
            }
            <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:8px;">
              ${
                !c.contactedOrganizer
                  ? `<button class="pixel-btn danger" id="btn-ch2-contact-org" type="button">${isEn ? '📞 Contact Organizer to Request Retraction' : '📞 聯絡主辦方提出撤換請求'}</button>`
                  : ''
              }
              <button class="pixel-btn" id="btn-ch2-close-remedy" type="button">${isEn ? 'Close PC (See Lead or Handover on Map)' : '關閉電腦（去地圖找阿明組長或交班）'}</button>
            </div>
          </div>
        `;
      }

      // Build Tab 1 (Edit & Compare)
      let tabContentHtml = '';
      if (activeTab === 'edit') {
        const isViewingOrig = compareView === 'original';

        // Figure 2 labels
        const f2Alt = displayVer.slots.fig2 === 'alt';
        const f2Title = f2Alt
          ? (isEn ? 'Fig 2: Proprietary Calibration Trend (Alternative)' : '圖二：自研校準趨勢示意圖（替代圖）')
          : (isEn ? 'Fig 2: Partner Measurement Chart' : '圖二：合作方量測圖');
        let f2DiffBadge = `<span class="diff-badge keep">${isEn ? 'Keep Original' : '保留原圖'}</span>`;
        if (f2Alt) {
          f2DiffBadge = `<span class="diff-badge replaced">${isEn ? 'Replaced' : '已替換'}</span>`;
        }
        let f2StatusBadge = '';
        if (f2Alt) {
          f2StatusBadge =
            displayVer.status === 'approved'
              ? `<span class="diff-badge safe">${isEn ? 'Approved Public' : '已核准公開'}</span>`
              : `<span class="diff-badge warn">${isEn ? 'Alternative Fig · Pending approval' : '可送審替代圖・待阿明組長核准'}</span>`;
        } else {
          f2StatusBadge = c.clues.wenExplainedFig2
            ? `<span class="diff-badge danger">${isEn ? 'Partner Meeting Only · Not Approved' : '合作會議用・未核准公開'}</span>`
            : `<span class="diff-badge warn">${isEn ? 'Source Unverified' : '來源待確認'}</span>`;
        }

        // Figure 3 labels
        const f3Removed = displayVer.slots.fig3 === 'removed';
        const f3DiffBadge = f3Removed
          ? `<span class="diff-badge removed">${isEn ? 'Removed' : '已移除'}</span>`
          : `<span class="diff-badge keep">${isEn ? 'Keep Original' : '保留原圖'}</span>`;
        const f3StatusBadge = f3Removed
          ? `<span class="diff-badge safe">${isEn ? 'Excluded from this edition' : '本次公開版不含此圖'}</span>`
          : `<span class="diff-badge danger">${isEn ? 'Patent arrangement pending' : '專利安排待確認'}</span>`;

        // Inspector HTML for selectedFig
        let inspectorHtml = '';
        if (selectedFig === 'fig1') {
          inspectorHtml = `
            <h4>${isEn ? 'Figure 1 “Equipment Layout Schematic”' : '圖一「設備配置示意」'}</h4>
            <p style="margin:4px 0;"><strong>${isEn ? 'Source & Status:' : '來源與狀態：'}</strong>${isEn ? 'Lab existing public architecture diagram, <strong>confirmed safe for public release</strong>. Safe to retain in symposium poster.' : '實驗室既有公開架構圖，<strong>已確認可公開</strong>。可安全保留於研討會海報中。'}</p>
          `;
        } else if (selectedFig === 'fig2') {
          const curAlt = workingVer.slots.fig2 === 'alt';
          const titleName = curAlt
            ? (isEn ? 'Proprietary Calibration Trend (Alternative)' : '自研校準趨勢示意圖（替代圖）')
            : (isEn ? 'Partner Measurement Chart' : '合作方量測圖');
          inspectorHtml = `
            <h4>${isEn ? `Figure 2 “${titleName}”` : `圖二「${titleName}」`}</h4>
            <p style="margin:4px 0;">
              <strong>${isEn ? 'Source Details:' : '來源說明：'}</strong>${
                curAlt
                  ? (isEn ? 'A-Wen drew an alternative calibration trend chart, free of partner data. <strong>Must still be submitted with current poster version to Team Lead A-Ming for approval.</strong>' : '阿文另行繪製的自研校準趨勢示意圖，不含合作方量測資料。<strong>仍須隨目前海報版本送交阿明組長確認核准。</strong>')
                  : c.clues.wenExplainedFig2
                  ? (isEn ? 'Previously used in <strong>partner meeting</strong> with Starlight Tech; not yet verified whether partnership agreement allows public symposium use.' : '曾用於上次與星海科技的<strong>合作會議</strong>，目前尚未確認合作約定是否涵蓋公開研討會海報用途。')
                  : (isEn ? '<strong>Source unverified</strong> (whether permitted on public poster is unconfirmed). Hint: Ask <strong>A-Wen in lab</strong> about this figure.' : '<strong>來源待確認</strong>（是否可用於公開海報待確認）。提示：可到<strong>實驗區找阿文</strong>詢問這張圖的來源。')
              }
            </p>
            <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:8px;">
              ${
                c.clues.hasReplacementFig2
                  ? curAlt
                    ? `<button class="pixel-btn" id="btn-fig2-restore" type="button">${isEn ? '↩ Restore Original “Partner Measurement Chart”' : '↩ 改回原始「合作方量測圖」'}</button>`
                    : `<button class="pixel-btn primary" id="btn-fig2-replace" type="button">${isEn ? '🔄 Replace with Alternative Figure from A-Wen' : '🔄 替換為阿文提供的替代圖'}</button>`
                  : `<button class="pixel-btn" type="button" disabled>${isEn ? '🔒 Need to obtain alternative figure from A-Wen in lab first' : '🔒 需先找實驗區的阿文取得替代圖'}</button>`
              }
            </div>
          `;
        } else {
          const curRemoved = workingVer.slots.fig3 === 'removed';
          inspectorHtml = `
            <h4>${isEn ? 'Figure 3 “Test Conditions & Result Summary”' : '圖三「測試條件與結果摘要」'}</h4>
            <p style="margin:4px 0;">
              <strong>${isEn ? 'Source & Status:' : '來源與狀態：'}</strong>${
                curRemoved
                  ? (isEn ? 'Removed from current public poster version to prevent compromising future patent filings.' : '已從目前編輯的公開海報版本中移除，避免影響後續專利申請安排。')
                  : c.clues.mingExplainedRules
                  ? (isEn ? 'Involves <strong>pending patent application arrangements</strong>; public timing not yet settled. Team Lead A-Ming suggests removing from this release.' : '涉及<strong>尚待確認的專利申請安排</strong>，公開時點在本章尚未定案。阿明組長建議先從本次公開版移除。')
                  : (isEn ? 'Involves <strong>pending patent arrangements</strong> (timing unconfirmed). Hint: Consult <strong>Team Lead A-Ming in office</strong>.' : '涉及<strong>尚待確認的專利申請安排</strong>（公開時點待確認）。提示：可先找<strong>辦公區的阿明組長</strong>確認處理方式。')
              }
            </p>
            <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:8px;">
              ${
                curRemoved
                  ? `<button class="pixel-btn" id="btn-fig3-restore" type="button">${isEn ? '↩ Put Back Figure 3 “Test Conditions & Results”' : '↩ 放回圖三「測試條件與結果摘要」'}</button>`
                  : `<button class="pixel-btn warn" id="btn-fig3-remove" type="button">${isEn ? '🗑 Remove Figure 3 from this Public Release' : '🗑 從本次公開版本移除圖三'}</button>`
              }
            </div>
          `;
        }

        // Status & review guidance banner
        let statusBannerHtml = '';
        if (reviewFeedback) {
          statusBannerHtml = reviewFeedback.ok
            ? `<div class="inline-ok-box">${reviewFeedback.message}</div>`
            : `<div class="inline-warning-box"><strong>${isEn ? '⚠ Does not meet submission criteria yet. Please resolve these figures:' : '⚠ 尚未符合送審條件，請先處理以下圖片：'}</strong><br>• ${reviewFeedback.issues.map(i => isEn ? (i.includes('圖二') ? 'Fig 2 "Partner Data" unconfirmed for public release' : 'Fig 3 involves pending patent arrangements') : i).join('<br>• ')}</div>`;
        } else if (workingVer.status === 'approved') {
          statusBannerHtml = `<div class="inline-ok-box">${isEn ? `✅ Currently viewed version <code>${window.BS.State.getVersionDisplayFilename(workingVer, true)}</code> has been <strong>approved by Team Lead A-Ming</strong> (${workingVer.approvedAt}). You may proceed to "Submission" tab to upload; further edits will create a new unapproved draft without overwriting this approved record.` : `✅ 目前檢視的版本 <code>${workingVer.filename}</code> 已由<strong>阿明組長核准</strong>（${workingVer.approvedAt}）。可直接切到「提交投稿」上傳；若再次修改圖片，系統會建立「待重新確認」的新版本，不會覆寫這份已核准紀錄。`}</div>`;
        } else if (workingVer.status === 'pending_review') {
          statusBannerHtml = `<div class="inline-warning-box">${isEn ? `📨 <code>${window.BS.State.getVersionDisplayFilename(workingVer, true)}</code> submitted for review. Close PC and talk to <strong>Team Lead A-Ming in office</strong> to confirm approval!` : `📨 <code>${workingVer.filename}</code> 已送審，請關閉電腦並向<strong>辦公區的阿明組長</strong>確認核准！`}</div>`;
        } else if (workingVer.status === 'needs_reapproval') {
          const workingDisplayFn = window.BS.State.getVersionDisplayFilename(workingVer, isEn);
          statusBannerHtml = `<div class="inline-warning-box">${isEn ? `⚠ <strong>Edited After Approval:</strong> Current version <code>${workingDisplayFn}</code> is marked as <strong>“Needs Re-approval”</strong>. Original approved record is preserved in versions list.${workingIssues.length > 0 ? '<br>Issues: ' + workingIssues.map(i => i.includes('圖二') ? 'Fig 2 unconfirmed' : 'Fig 3 patent plan under review').join('; ') : 'Ready to resend to Lead for confirmation.'}` : `⚠ <strong>核准後已再次編輯：</strong>目前版本 <code>${workingVer.filename}</code> 狀態為<strong>「待重新確認」</strong>，原核准版本紀錄仍保留於版本清單中。${workingIssues.length > 0 ? '<br>待處理圖片：' + workingIssues.join('；') : '可重新送交阿明組長確認。'}`}</div>`;
        } else if (workingIssues.length > 0) {
          statusBannerHtml = `<div class="inline-warning-box"><strong>${isEn ? 'Current version still has unverified figures:' : '目前版本尚有未確認可公開的圖片：'}</strong><br>• ${workingIssues.map(i => isEn ? (i.includes('圖二') ? 'Fig 2 "Partner Data" unconfirmed for public release' : 'Fig 3 involves a patent filing plan still under review') : i).join('<br>• ')}</div>`;
        } else {
          statusBannerHtml = `<div class="inline-ok-box">${isEn ? '👍 Current version replaced Fig 2 and removed Fig 3! Click "Submit to Team Lead A-Ming for Confirmation", then obtain approval from him in office.' : '👍 目前版本已替換圖二並移除圖三！請點「送交阿明組長確認」，再向辦公區的阿明組長取得核准。'}</div>`;
        }

        const displayVerFn = window.BS.State.getVersionDisplayFilename(displayVer, isEn);
        const displayVerStatus = window.BS.State.getVersionDisplayStatus(displayVer.status, isEn);

        tabContentHtml = `
          <div class="view-compare-bar">
            <div class="view-toggle-group">
              <button class="view-toggle-btn ${isViewingOrig ? 'active' : ''}" id="btn-view-orig" type="button">${isEn ? '📄 Original Draft (v1)' : '📄 原始草稿 (v1)'}</button>
              <button class="view-toggle-btn ${!isViewingOrig ? 'active' : ''}" id="btn-view-curr" type="button">${isEn ? `✏ Current Version (${workingVer.id})` : `✏ 目前編輯版本 (${workingVer.id})`}</button>
            </div>
            <span class="status-badge ${window.BS.State.getVersionStatusMeta(displayVer.status).badgeCls}">
              ${displayVerFn}｜${displayVerStatus}
            </span>
          </div>

          <div class="poster-sheet">
            <div class="poster-sheet-header">
              <span class="poster-sheet-title">${isEn ? '2026 Materials Symposium Poster — StarSky Thin Film Process Progress' : '2026 材料研討會海報 — 星空薄膜製程進度'}</span>
              <span class="poster-sheet-meta">${isViewingOrig ? (isEn ? 'View Mode: Original Draft (Read-only compare)' : '檢視模式：原始草稿（唯讀對照）') : (isEn ? 'View Mode: Current Editing Version' : '檢視模式：目前編輯版本')}</span>
            </div>
            <div class="poster-click-guide">
              <span>👆</span>
              <span>${isEn ? 'Click any figure card below (Fig 1 / Fig 2 / Fig 3) to inspect its source and replace or remove it below.' : '點擊下方任一張圖卡（圖一／圖二／圖三），即可在下方檢視來源並進行「替換／移除」操作'}</span>
            </div>
            <div class="poster-fig-grid">
              <button class="fig-card ${selectedFig === 'fig1' ? 'selected' : ''}" data-fig="fig1" type="button">
                <canvas class="fig-thumb" id="thumb-fig1" width="360" height="210"></canvas>
                <div class="fig-title">${isEn ? 'Fig 1: Equipment Layout' : '圖一：設備配置示意'}</div>
                <div class="fig-badges">
                  <span class="diff-badge keep">${isEn ? 'Keep' : '保留'}</span>
                  <span class="diff-badge safe">${isEn ? 'Verified Public' : '已確認可公開'}</span>
                </div>
                <div class="fig-select-cue">
                  ${selectedFig === 'fig1' ? (isEn ? '👁 Inspecting Below' : '👁 目前檢視中') : (isEn ? '👆 Click to Inspect' : '👆 點擊切換檢視')}
                </div>
              </button>

              <button class="fig-card ${selectedFig === 'fig2' ? 'selected' : ''} ${!f2Alt ? 'needs-action' : ''}" data-fig="fig2" type="button">
                <canvas class="fig-thumb" id="thumb-fig2" width="360" height="210"></canvas>
                <div class="fig-title">${f2Title}</div>
                <div class="fig-badges">
                  ${f2DiffBadge}
                  ${f2StatusBadge}
                </div>
                <div class="fig-select-cue">
                  ${selectedFig === 'fig2' ? (isEn ? '👁 Inspecting Below' : '👁 目前檢視中') : !f2Alt ? (isEn ? '👆 Click to Edit ▶' : '👆 點擊檢視與處理 ▶') : (isEn ? '👆 Click to Inspect' : '👆 點擊切換檢視')}
                </div>
              </button>

              <button class="fig-card ${selectedFig === 'fig3' ? 'selected' : ''} ${f3Removed ? 'removed' : 'needs-action'}" data-fig="fig3" type="button">
                <canvas class="fig-thumb" id="thumb-fig3" width="360" height="210"></canvas>
                <div class="fig-title">${isEn ? 'Fig 3: Test Conditions & Results' : '圖三：測試條件與結果摘要'}</div>
                <div class="fig-badges">
                  ${f3DiffBadge}
                  ${f3StatusBadge}
                </div>
                <div class="fig-select-cue">
                  ${selectedFig === 'fig3' ? (isEn ? '👁 Inspecting Below' : '👁 目前檢視中') : !f3Removed ? (isEn ? '👆 Click to Edit ▶' : '👆 點擊檢視與處理 ▶') : (isEn ? '👆 Click to Inspect' : '👆 點擊切換檢視')}
                </div>
              </button>
            </div>
          </div>

          <div class="fig-inspector">
            <div class="fig-inspector-kicker">
              🔍 ${isEn ? `Selected Figure Details & Actions (${selectedFig === 'fig1' ? 'Fig 1' : selectedFig === 'fig2' ? 'Fig 2' : 'Fig 3'})` : `目前選取圖片詳情與處理（${selectedFig === 'fig1' ? '圖一' : selectedFig === 'fig2' ? '圖二' : '圖三'}）`}
            </div>
            ${inspectorHtml}
          </div>

          ${statusBannerHtml}

          <div class="pc-actions">
            ${
              hasApproved || c.misuploaded
                ? `<button class="pixel-btn primary" id="btn-poster-goto-submit" type="button">${isEn ? '📤 Proceed to Online Poster Submission →' : '📤 前往線上提交海報檔案 →'}</button>`
                : ''
            }
            ${
              c.outcome === 'in_progress'
                ? `<button class="pixel-btn ${workingIssues.length === 0 && workingVer.status !== 'pending_review' ? 'primary' : ''}" id="btn-poster-send-review" type="button">${isEn ? `📨 Submit Current Version (${workingVer.id}) to Lead A-Ming for Approval` : `📨 送交目前版本 (${workingVer.id}) 給阿明組長確認`}</button>`
                : ''
            }
          </div>
        `;
      } else {
        // Tab 2: Versions & Upload / Defer
        const chosenVer = window.BS.State.getVersionById(state, selectedUploadId) || workingVer;
        const chosenMeta = window.BS.State.getVersionStatusMeta(chosenVer.status);
        const chosenApproved = chosenVer.status === 'approved';
        const chosenStatusText = window.BS.State.getVersionDisplayStatus(chosenVer.status, isEn);

        tabContentHtml = `
          <div class="pc-card" style="margin-bottom:10px;">
            <h3>${isEn ? '🗂 Select Actual Poster File to Upload to Symposium Organizer' : '🗂 選擇實際要上傳給研討會主辦方的海報檔案'}</h3>
            <p style="margin:0 0 8px; font-size:12.5px; color:#4b576d;">
              ${isEn ? 'Carefully verify <strong>filename, version contents, and approval status</strong>. Even if an approved version exists in folder, picking an old file will cause mis-upload.' : '請仔細核對<strong>檔名、版本內容與確認狀態</strong>。即使資料夾裡已有核准版，選錯舊檔仍會造成誤傳。'}
            </p>
            <div>
              ${c.versions
                .map((v) => {
                  const m = window.BS.State.getVersionStatusMeta(v.status);
                  const isSel = v.id === selectedUploadId;
                  const vDisplayFn = window.BS.State.getVersionDisplayFilename(v, isEn);
                  const vStatusText = window.BS.State.getVersionDisplayStatus(v.status, isEn);
                  const vSummaryText = isEn
                    ? (v.id === 'v1' ? 'Original draft: Fig 2 partner data, Fig 3 patent plan under review.' : v.slots.fig3 === 'removed' && v.slots.fig2 === 'alt' ? 'Alternative Fig 2, Fig 3 removed. Safe version.' : 'Edited version.')
                    : v.summary;
                  return `
                    <label class="version-row ${isSel ? 'active' : ''} ${v.status === 'approved' ? 'approved-row' : ''}">
                      <input type="radio" name="ch2-upload-ver" value="${v.id}" ${isSel ? 'checked' : ''} ${c.outcome !== 'in_progress' ? 'disabled' : ''}>
                      <div style="flex:1; min-width:0;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                          <strong>${vDisplayFn}</strong>
                          <span class="status-badge ${m.badgeCls}">${vStatusText}</span>
                        </div>
                        <div class="version-meta-line">${vSummaryText}</div>
                        ${v.approvedBy ? `<div class="version-meta-line" style="color:#165935; font-weight:700;">✔ ${isEn ? `Approval Record: Team Lead A-Ming approved at ${v.approvedAt} (bound to this version)` : `核准紀錄：${v.approvedBy} 於 ${v.approvedAt} 確認核准（綁定此版本）`}</div>` : ''}
                      </div>
                    </label>
                  `;
                })
                .join('')}
            </div>

            <div class="recipient-preview ${chosenApproved ? 'safe' : 'risky'}">
              ${
                chosenApproved
                  ? (isEn ? `<strong>✅ Pre-upload Verification:</strong> Selected <code>${window.BS.State.getVersionDisplayFilename(chosenVer, true)}</code> approved by Team Lead A-Ming. Fig 2 replaced, Fig 3 removed. Safe to submit!` : `<strong>✅ 上傳前核對：</strong>已選取阿明組長核准的 <code>${chosenVer.filename}</code>，圖二已替換、圖三已移除，可安全提交！`)
                  : (isEn ? `<strong>⚠ Pre-upload Warning:</strong> Currently selected <code>${window.BS.State.getVersionDisplayFilename(chosenVer, true)}</code> is “<strong>${chosenStatusText}</strong>”, not approved by Lead. Uploading now will mis-upload an unconfirmed version!` : `<strong>⚠ 上傳前核對：</strong>目前選取的 <code>${chosenVer.filename}</code> 狀態為「<strong>${chosenMeta.text}</strong>」，尚未取得阿明組長核准。若現在上傳，將會誤傳未確認版本！`)
              }
            </div>
          </div>

          <div class="pc-actions">
            <button class="pixel-btn" id="btn-poster-back-edit" type="button">${isEn ? '← Back to Edit & Compare Poster' : '← 返回編輯與比較海報'}</button>
            ${
              c.outcome === 'in_progress'
                ? `
                  <button class="pixel-btn ${chosenApproved ? 'primary' : 'danger'}" id="btn-poster-upload" type="button">${isEn ? `📤 Submit Selected File (${chosenVer.id})` : `📤 提交選取檔案 (${chosenVer.id})`}</button>
                `
                : `<span class="status-badge ${c.outcome === 'submitted_approved' ? 'ok' : c.outcome === 'deferred' ? 'warn' : 'danger'}">
                    ${c.outcome === 'submitted_approved' ? (isEn ? '✅ Approved version submitted! Return to duty desk for handover' : '✅ 已完成核准版提交，可回值班桌交班') : c.outcome === 'deferred' ? (isEn ? '⏸ Submission deferred! Return to duty desk for handover' : '⏸ 已紀錄暫緩投稿，可回值班桌交班') : (isEn ? '🚨 Remedying mis-upload! Return to duty desk when done' : '🚨 誤傳處理中，完成後可回值班桌交班')}
                  </span>`
            }
          </div>
        `;
      }

      body.innerHTML = `
        ${misuploadBanner}
        <div class="pc-scroll-hint-bar" id="poster-scroll-hint" role="button" tabindex="0">
          <span class="scroll-arrow">⬇</span>
          <span>${isEn ? 'Scroll down below to inspect figures, request review or submit' : '請往下捲動以檢視各圖片細節、送審或提交'}</span>
          <span class="scroll-arrow">⬇</span>
        </div>
        <div class="poster-tabs">
          <button class="poster-tab-btn ${activeTab === 'edit' ? 'active' : ''}" id="tab-poster-edit" type="button">${isEn ? '🎨 Figure Review & Version Diff' : '🎨 海報編輯與版本比較'}</button>
          <button class="poster-tab-btn ${activeTab === 'submit' ? 'active' : ''} ${!hasApproved && !c.misuploaded ? 'disabled' : ''}" id="tab-poster-submit" type="button" ${!hasApproved && !c.misuploaded ? 'style="opacity:0.65;"' : ''}>${isEn ? `📤 Version History & Submission (${c.versions.length} ver)` : `📤 版本紀錄與提交投稿 (${c.versions.length} 版)`}${!hasApproved && !c.misuploaded ? ' 🔒' : ''}</button>
        </div>
        ${tabContentHtml}
      `;

      // Bind remediation buttons
      if ($('btn-ch2-contact-org')) {
        $('btn-ch2-contact-org').onclick = () => {
          window.BS.Audio.confirm();
          callbacks.onContactOrganizer();
          render();
        };
      }
      if ($('btn-ch2-close-remedy')) {
        $('btn-ch2-close-remedy').onclick = () => {
          window.BS.Audio.cancel();
          closeAllModals();
        };
      }

      // Bind tabs
      $('tab-poster-edit').onclick = () => {
        activeTab = 'edit';
        reviewFeedback = null;
        window.BS.Audio.select();
        render();
      };
      $('tab-poster-submit').onclick = () => {
        if (!hasApproved && !c.misuploaded) {
          window.BS.Audio.alert();
          window.BS.UI.showToast(
            isEn
              ? '⚠️ Poster not approved yet! Please edit figures (replace Fig 2, remove Fig 3) and submit to Lead A-Ming for confirmation first.'
              : '⚠️ 海報尚未經阿明組長核准！請先完成圖片整理（替換圖二、移除圖三）並送交組長確認。',
            true,
            4000
          );
          return;
        }
        activeTab = 'submit';
        window.BS.Audio.select();
        render();
      };

      if (activeTab === 'edit') {
        // Draw pixel thumbnails
        drawPosterFigureThumb($('thumb-fig1'), 'fig1', displayVer.slots.fig1);
        drawPosterFigureThumb($('thumb-fig2'), 'fig2', displayVer.slots.fig2);
        drawPosterFigureThumb($('thumb-fig3'), 'fig3', displayVer.slots.fig3);

        $('btn-view-orig').onclick = () => {
          compareView = 'original';
          window.BS.Audio.select();
          render();
        };
        $('btn-view-curr').onclick = () => {
          compareView = 'current';
          window.BS.Audio.select();
          render();
        };

        body.querySelectorAll('.fig-card').forEach((card) => {
          card.onclick = () => {
            selectedFig = card.dataset.fig;
            window.BS.Audio.select();
            render();
          };
        });

        if ($('btn-fig2-replace')) {
          $('btn-fig2-replace').onclick = () => {
            const newVer = callbacks.onEditPoster({ fig2: 'alt' });
            compareView = 'current';
            selectedUploadId = newVer.id;
            reviewFeedback = null;
            window.BS.Audio.confirm();
            render();
          };
        }
        if ($('btn-fig2-restore')) {
          $('btn-fig2-restore').onclick = () => {
            const newVer = callbacks.onEditPoster({ fig2: 'orig' });
            compareView = 'current';
            selectedUploadId = newVer.id;
            reviewFeedback = null;
            window.BS.Audio.select();
            render();
          };
        }
        if ($('btn-fig3-remove')) {
          $('btn-fig3-remove').onclick = () => {
            const newVer = callbacks.onEditPoster({ fig3: 'removed' });
            compareView = 'current';
            selectedUploadId = newVer.id;
            reviewFeedback = null;
            window.BS.Audio.confirm();
            render();
          };
        }
        if ($('btn-fig3-restore')) {
          $('btn-fig3-restore').onclick = () => {
            const newVer = callbacks.onEditPoster({ fig3: 'orig' });
            compareView = 'current';
            selectedUploadId = newVer.id;
            reviewFeedback = null;
            window.BS.Audio.select();
            render();
          };
        }

        if ($('btn-poster-goto-submit')) {
          $('btn-poster-goto-submit').onclick = () => {
            activeTab = 'submit';
            window.BS.Audio.select();
            render();
          };
        }

        if ($('btn-poster-send-review')) {
          $('btn-poster-send-review').onclick = () => {
            const res = callbacks.onSendForReview();
            if (!res.ok) {
              window.BS.Audio.alert();
              reviewFeedback = { ok: false, issues: res.issues };
              render();
            } else if (res.alreadyApproved) {
              window.BS.Audio.select();
              reviewFeedback = { ok: true, message: isEn ? `✅ ${window.BS.State.getVersionDisplayFilename(res.version, true)} is already approved by Team Lead A-Ming. Proceed to "Submission" tab!` : `✅ ${res.version.filename} 已經由阿明組長核准，可直接前往「提交投稿」！` };
              render();
            } else {
              window.BS.Audio.success();
              closeAllModals();
              callbacks.onAfterSendForReview(res.version);
            }
          };
        }
      } else {
        body.querySelectorAll('input[name="ch2-upload-ver"]').forEach((inp) => {
          inp.onchange = () => {
            selectedUploadId = inp.value;
            window.BS.Audio.select();
            render();
          };
        });
        $('btn-poster-back-edit').onclick = () => {
          activeTab = 'edit';
          window.BS.Audio.select();
          render();
        };
        if ($('btn-poster-defer')) {
          $('btn-poster-defer').onclick = () => {
            window.BS.Audio.confirm();
            closeAllModals();
            callbacks.onDeferSubmission();
          };
        }
        if ($('btn-poster-upload')) {
          $('btn-poster-upload').onclick = () => {
            window.BS.Audio.confirm();
            closeAllModals();
            callbacks.onSubmitVersion(selectedUploadId);
          };
        }
      }

      if ($('poster-scroll-hint')) {
        $('poster-scroll-hint').onclick = () => {
          const act = body.querySelector('.pc-actions');
          if (act) act.scrollIntoView({ behavior: 'smooth', block: 'end' });
          else body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
        };
      }

      if (prevScrollTop > 0 && body) {
        body.scrollTop = prevScrollTop;
      }
    }

    render();
  }

  // ===== Chapter 1: Visitor Camera Viewfinder UI =====
  function openCameraModal(state, mode, callbacks) {
    activeModal = 'camera';
    $('camera-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    $('cam-title').textContent =
      mode === 'entrance'
        ? (isEn ? '📷 Camera Viewfinder — Approved Entrance Angle' : '📷 相機取景預覽 — 訪客入口核准角度')
        : (isEn ? '📷 Camera Viewfinder — Lab Area Live Lens' : '📷 相機取景預覽 — 實驗區現場鏡頭');

    const exposed = mode === 'lab' ? window.BS.State.getExposedLabItems(state) : [];
    const exposedEn = exposed.map(window.BS.State.getLabItemEnglishLabel);
    const body = $('cam-body');

    body.innerHTML = `
      <div class="cam-frame-wrap">
        <canvas id="cam-preview-canvas" width="288" height="160"></canvas>
        <div class="cam-hud-tags" id="cam-tags"></div>
      </div>
      <p style="margin:4px 0 8px; font-size:13px;">
        ${
          mode === 'entrance'
            ? (isEn
                ? 'Mr. Chen points his camera at the entrance logo wall. The frame captures only the lab signage and glass partition—zero research data in view.'
                : '陳先生舉起相機對準入口形象牆。畫面只拍到實驗室招牌與玻璃隔間外觀，沒有任何實驗數據入鏡。')
            : exposed.length > 0
            ? (isEn
                ? `<strong>⚠ Notice Background Hazards!</strong> The viewfinder clearly captures <strong>“${exposedEn.join(', ')}”</strong>! Mr. Chen plans to include this photo in an external tour report.`
                : `<strong>⚠ 注意鏡頭背景！</strong>預覽畫面清楚拍到了<strong>「${exposed.join('、')}」</strong>！陳先生打算把這張照片放進對外參訪報告。`)
            : (isEn
                ? 'Great! You have cleared and locked the whiteboard, monitor, and sample labels. The lab viewfinder is clean and professional.'
                : '太好了！你已經把白板、螢幕與樣品標籤都處理完畢，實驗區取景畫面乾淨又專業。')
        }
      </p>
      <div class="cam-actions">
        ${
          mode === 'lab' && exposed.length > 0
            ? `
              <button class="pixel-btn primary" id="cam-pause-fix" type="button">${isEn ? '✋ Pause Shooting, Tidy Up First' : '✋ 暫停拍攝，先去整理現場'}</button>
              <button class="pixel-btn warn" id="cam-switch-entrance" type="button">${isEn ? '↩ Switch Back to Entrance Angle' : '↩ 改回訪客入口指定角度拍'}</button>
              <button class="pixel-btn danger" id="cam-shoot-anyway" type="button">${isEn ? '📷 Shoot Anyway' : '📷 就這樣按下快門'}</button>
            `
            : `
              <button class="pixel-btn" id="cam-cancel" type="button">${isEn ? 'Wait a Moment' : '先等一下'}</button>
              <button class="pixel-btn primary" id="cam-shoot-ok" type="button">${isEn ? '📷 Snap Photo' : '📷 按下快門完成拍攝'}</button>
            `
        }
      </div>
    `;

    drawCameraPreview($('cam-preview-canvas'), state, mode);

    const tagsEl = $('cam-tags');
    if (mode === 'entrance') {
      tagsEl.innerHTML = isEn
        ? '<span class="cam-tag ok">✓ Approved Entrance Angle</span><span class="cam-tag ok">✓ Zero Research Data in Frame</span>'
        : '<span class="cam-tag ok">✓ 訪客入口指定角度</span><span class="cam-tag ok">✓ 無研究資訊入鏡</span>';
    } else {
      tagsEl.innerHTML = [
        state.labItems.whiteboard
          ? (isEn ? '<span class="cam-tag ok">✓ Whiteboard Erased</span>' : '<span class="cam-tag ok">✓ 白板已擦拭遮蔽</span>')
          : (isEn ? '<span class="cam-tag leak">⚠ Whiteboard Formula in Frame</span>' : '<span class="cam-tag leak">⚠ 白板配方參數入鏡</span>'),
        state.labItems.monitor
          ? (isEn ? '<span class="cam-tag ok">✓ Screen Locked</span>' : '<span class="cam-tag ok">✓ 螢幕已鎖定畫面</span>')
          : (isEn ? '<span class="cam-tag leak">⚠ Screen Raw Data in Frame</span>' : '<span class="cam-tag leak">⚠ 螢幕原始量測數據入鏡</span>'),
        state.labItems.samples
          ? (isEn ? '<span class="cam-tag ok">✓ Samples Stored Safely</span>' : '<span class="cam-tag ok">✓ 樣品標籤已收妥</span>')
          : (isEn ? '<span class="cam-tag leak">⚠ Sample Code Labels in Frame</span>' : '<span class="cam-tag leak">⚠ 樣品代碼標籤入鏡</span>')
      ].join('');
    }

    if ($('cam-pause-fix')) {
      $('cam-pause-fix').onclick = () => {
        window.BS.Audio.confirm();
        closeAllModals();
        callbacks.onPauseToFix();
      };
      $('cam-switch-entrance').onclick = () => {
        window.BS.Audio.select();
        closeAllModals();
        callbacks.onSwitchToEntrance();
      };
      $('cam-shoot-anyway').onclick = () => {
        window.BS.Audio.shutter();
        closeAllModals();
        callbacks.onShoot(mode, exposed);
      };
    } else {
      $('cam-cancel').onclick = () => {
        window.BS.Audio.cancel();
        closeAllModals();
      };
      $('cam-shoot-ok').onclick = () => {
        window.BS.Audio.shutter();
        closeAllModals();
        callbacks.onShoot(mode, []);
      };
    }
  }

  function drawCameraPreview(canvas, state, mode) {
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const w = canvas.width;
    const h = canvas.height;
    const px = (x, y, rw, rh, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, rw, rh);
    };

    if (mode === 'entrance') {
      px(ctx, 0, 0, w, 110, '#d8e3e8');
      px(ctx, 0, 110, w, 50, '#c6cdd6');
      px(ctx, 18, 22, 74, 80, '#a6cedb');
      px(ctx, 22, 26, 66, 72, '#c8e6ef');
      px(ctx, 104, 28, 146, 46, '#20594e');
      px(ctx, 108, 32, 138, 38, '#2f7d6d');
      ctx.fillStyle = '#e8fff9';
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(isEn ? 'ACADEMIA SINICA RCCI LAB' : '中研院RCCI實驗室', 177, 50);
      ctx.font = 'bold 8px monospace';
      ctx.fillText('ACADEMIA SINICA RCCI LAB', 177, 63);
      ctx.textAlign = 'left';
      px(ctx, 256, 86, 18, 24, '#a85a3a');
      px(ctx, 250, 62, 30, 26, '#2f7d4f');
      px(ctx, 256, 52, 18, 14, '#47a36b');
    } else {
      px(ctx, 0, 0, w, 102, '#cde0e3');
      px(ctx, 0, 102, w, 58, '#b5cfd1');

      px(ctx, 18, 20, 88, 56, '#5a667a');
      px(ctx, 22, 24, 80, 48, '#f8fafc');
      if (!state.labItems.whiteboard) {
        ctx.fillStyle = '#c53030';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(isEn ? 'Formula Ratio 14.2%' : '配方比例 14.2%', 26, 38);
        ctx.fillStyle = '#2b6cb0';
        ctx.fillText(isEn ? 'Anneal 380°C/4h' : '退火 380°C/4h', 26, 50);
        ctx.fillStyle = '#d97706';
        ctx.fillText(isEn ? 'StarSky B4' : '星空計畫 B4', 26, 62);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(16, 18, 92, 60);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '8px sans-serif';
        ctx.fillText(isEn ? '(Erased & Clean)' : '（已擦拭乾淨）', 36, 50);
      }

      px(ctx, 182, 34, 84, 52, '#273242');
      px(ctx, 186, 38, 76, 40, state.labItems.monitor ? '#1e293b' : '#0f2238');
      px(ctx, 214, 86, 20, 10, '#475569');
      px(ctx, 174, 96, 100, 16, '#8da4b5');
      if (!state.labItems.monitor) {
        px(ctx, 192, 68, 12, 3, '#4ade80');
        px(ctx, 204, 58, 12, 3, '#4ade80');
        px(ctx, 216, 52, 12, 3, '#facc15');
        px(ctx, 228, 46, 14, 3, '#f87171');
        ctx.fillStyle = '#fca5a5';
        ctx.font = '7px monospace';
        ctx.fillText('RAW_DATA.csv', 190, 46);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(180, 32, 88, 56);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '8px sans-serif';
        ctx.fillText(isEn ? '🔒 Screen Locked' : '🔒 畫面已鎖定', 198, 60);
      }

      px(ctx, 102, 114, 86, 34, '#95a8b8');
      if (!state.labItems.samples) {
        px(ctx, 112, 92, 14, 28, '#7dd3fc');
        px(ctx, 136, 92, 14, 28, '#86efac');
        px(ctx, 160, 92, 14, 28, '#fde047');
        px(ctx, 111, 102, 16, 10, '#ffffff');
        px(ctx, 135, 102, 16, 10, '#ffffff');
        px(ctx, 159, 102, 16, 10, '#ffffff');
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 6px monospace';
        ctx.fillText('CS-B4', 112, 109);
        ctx.fillText('CS-B5', 136, 109);
        ctx.fillText('CS-B6', 160, 109);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(106, 88, 76, 38);
      } else {
        px(ctx, 114, 96, 62, 26, '#3b526b');
        px(ctx, 118, 100, 54, 18, '#516c8a');
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '8px sans-serif';
        ctx.fillText(isEn ? 'Shielded & Stored' : '已收妥遮蔽', 125, 112);
      }
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    const m = 8;
    const len = 14;
    ctx.beginPath(); ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w - m - len, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + len); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(m, h - m - len); ctx.lineTo(m, h - m); ctx.lineTo(m + len, h - m); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w - m - len, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - len); ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(14, 10, 82, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('PREVIEW 16:9', 20, 20);
  }

  // ===== Chapter 3: Offboarding Checklist & Access Perspective Preview =====
  // ===== Chapter 5 (Internal 3): Offboarding Handover & Permission 4-Step Wizard =====
  function openOffboardModal(state, callbacks) {
    activeModal = 'offboard';
    $('offboard-modal').classList.remove('hidden');

    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const titleEl = $('offboard-title');
    if (titleEl) {
      titleEl.textContent = isEn
        ? '💻 2F Duty PC — Offboarding Permissions & HR Clearance Wizard'
        : '💻 2F 值班電腦 — 離職權限與交接引導系統';
    }
    const closeEl = $('btn-offboard-close');
    if (closeEl) {
      closeEl.setAttribute('aria-label', isEn ? 'Close offboarding system' : '關閉交接系統');
    }

    function getRecommendedStep() {
      const c = state.ch3;
      const transferred = c.rawLogLocation === 'project';
      const origRevoked = c.awenOrigAccess === 'revoked';
      const pcDone = c.qingHasProjectAccess && origRevoked && c.awenPaperGrant;
      if (c.interruptedByEarlyRevoke && !transferred) return 3;
      if (!c.qingHasProjectAccess) return 1;
      if (c.clues.mingConfirmedScope && !c.awenPaperGrant) return 2;
      if (transferred && c.qingConfirmedOpen && !origRevoked) return 3;
      if (pcDone) return 4;
      if (!transferred || !c.qingConfirmedOpen) return 1;
      return 2;
    }

    let activeStep = getRecommendedStep(); // 1 | 2 | 3 | 4
    let overviewPreviewRole = 'awen';      // 'awen' | 'qing' (in Step 4 optional compare)
    let showOverviewCompare = false;
    let inlineNotice = '';

    function render(resetScroll = false) {
      const c = state.ch3;
      const body = $('offboard-body');
      const prevScrollTop = body ? body.scrollTop : 0;
      const pending = window.BS.State.getCh3PendingItems(state);
      const transferred = c.rawLogLocation === 'project';
      const origRevoked = c.awenOrigAccess === 'revoked';
      const pcDone = c.qingHasProjectAccess && origRevoked && c.awenPaperGrant;

      if (activeStep === 1) c.checkedQingView = true;
      if (activeStep === 3) c.checkedAwenView = true;

      const step1Done = transferred && c.qingHasProjectAccess && c.qingConfirmedOpen;
      const step2Done = Boolean(c.awenPaperGrant);
      const step3Done = origRevoked && (!c.interruptedByEarlyRevoke || transferred);
      const step4Done = pending.length === 0;

      // Footer bar (only show when all 3 PC operations are done)
      $('offboard-footer').classList.toggle('hidden', !pcDone);
      $('offboard-completion-text').textContent = !pcDone ? '' : pending.length === 0
        ? (isEn ? '✅ All offboarding checkpoints complete! Go to 2F Duty Desk to close out.' : '✅ 所有離職關卡已覆核完成！請至 2F 值班桌完成結案。')
        : (isEn ? '✅ Duty PC tasks complete — check Step 4 for remaining floor checkpoints.' : '✅ 電腦權限設定已完成 — 可於步驟 4 檢視剩餘現場關卡。');
      $('btn-offboard-finish').textContent = isEn ? 'Exit Duty PC' : '離開值班電腦';

      const stepBarHtml = `
        <div class="pc-wizard-bar offboard-wizard-bar" role="tablist" aria-label="${isEn ? 'Offboarding PC Steps' : '離職權限辦理步驟'}">
          <button type="button" role="tab" aria-selected="${activeStep === 1}" class="pc-wizard-step ${activeStep === 1 ? 'active' : ''} ${step1Done ? 'done' : ''}" data-ob-step="1">
            <span>${step1Done ? '✓' : '1.'}</span><span>${isEn ? 'Successor' : '接手人權限'}</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeStep === 2}" class="pc-wizard-step ${activeStep === 2 ? 'active' : ''} ${step2Done ? 'done' : ''}" data-ob-step="2">
            <span>${step2Done ? '✓' : '2.'}</span><span>${isEn ? 'Figure A' : '論文用圖 A'}</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeStep === 3}" class="pc-wizard-step ${activeStep === 3 ? 'active' : ''} ${step3Done ? 'done' : ''}" data-ob-step="3">
            <span>${step3Done ? '✓' : '3.'}</span><span>${isEn ? 'Revoke Access' : '終止原權限'}</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeStep === 4}" class="pc-wizard-step ${activeStep === 4 ? 'active' : ''} ${step4Done ? 'done' : ''}" data-ob-step="4">
            <span>${step4Done ? '✓' : '4.'}</span><span>${isEn ? 'HR Clearance' : '離職單總覽'}</span>
          </button>
        </div>
      `;

      let stepContentHtml = '';

      // ===== STEP 1: Transfer Status & Successor (Xiao-Qing) Project Access =====
      if (activeStep === 1) {
        const qingCards = window.BS.State.getCh3AccessPreview(state, 'qing');
        const qingMainCard = qingCards[0];
        let bannerCls = 'inline-warning-box';
        let bannerText = '';
        if (!transferred && origRevoked) {
          bannerCls = 'inline-danger-box';
          bannerText = isEn
            ? '🚨 <strong>Handover Interrupted:</strong> Raw log was not transferred before revocation! Go to <strong>1F Lead A-Ming</strong> for admin single-file transfer.'
            : '🚨 <strong>交接中斷：</strong>檔案尚未移交即提前停權！請下樓找 <strong>1F 阿明組長</strong> 安排管理員單獨移交檔案。';
        } else if (!transferred) {
          bannerText = isEn
            ? '📍 <strong>Step 1 Goal:</strong> Confirm A-Wen transfers his raw log in <strong>2F Lab</strong>, and activate successor <strong>Xiao-Qing\'s</strong> project folder access here.'
            : '📍 <strong>步驟 1 目標：</strong>確認阿文於 <strong>2F 實驗區</strong> 自行移交原始紀錄，並在此為接手人<strong>小晴開通專案資料夾權限</strong>。';
        } else if (!c.qingHasProjectAccess) {
          bannerText = isEn
            ? '📍 <strong>Action Needed Now:</strong> A-Wen has transferred the raw log! Click the button below to grant <strong>Xiao-Qing</strong> access to the project folder.'
            : '📍 <strong>現在要做：</strong>阿文已將原始紀錄移交到位！請點擊下方按鈕為接手人<strong>小晴開通專案資料夾權限</strong>。';
        } else if (!c.qingConfirmedOpen) {
          bannerCls = 'inline-ok-box';
          bannerText = isEn
            ? '✅ <strong>PC Access Ready!</strong> Close the PC and ask <strong>Xiao-Qing in 2F Lab</strong> to test opening the file and sign off.'
            : '✅ <strong>小晴權限已開通！</strong>請關閉電腦，請 <strong>2F 實驗區的小晴</strong> 現場實測開啟並簽認接收。';
        } else {
          bannerCls = 'inline-ok-box';
          bannerText = isEn
            ? '✅ <strong>Step 1 Complete!</strong> File transferred, access granted, and Xiao-Qing verified opening. Proceed to Step 2.'
            : '✅ <strong>步驟 1 完成！</strong>檔案已移交且小晴已實測確認開啟，可進入步驟 2 繼續辦理。';
        }

        stepContentHtml = `
          <div class="${bannerCls} offboard-step-banner">${bannerText}</div>
          ${inlineNotice ? `<div class="inline-ok-box">${inlineNotice}</div>` : ''}

          <div class="pc-card" style="margin-bottom:10px;">
            <h3 style="margin:0 0 8px;">🔑 ${isEn ? 'Step 1: Successor (Xiao-Qing) Project Access' : '步驟一：接手人（小晴）專案資料夾權限'}</h3>

            <div class="offboard-status-row">
              <div class="offboard-status-item">
                <span class="offboard-status-label">${isEn ? 'Raw Log File (A-Wen Transfer)' : '原始量測紀錄（阿文自辦移交）'}</span>
                <div style="margin-top:3px;">
                  <code>${c.rawLogName}</code><br>
                  ${
                    transferred
                      ? `<span class="status-badge ok">${isEn ? '✅ In Project Folder' : '✅ 已移交至專案指定位置'}</span>`
                      : `<span class="status-badge danger">${isEn ? '❌ Still in A-Wen Personal Workspace' : '❌ 尚在阿文個人工作區（請先確認阿文於 2F 移交）'}</span>`
                  }
                </div>
              </div>
              <div class="offboard-status-item">
                <span class="offboard-status-label">${isEn ? 'Successor Access (Xiao-Qing)' : '接手人存取權限（小晴）'}</span>
                <div style="margin-top:5px;">
                  <button class="pixel-btn ${c.qingHasProjectAccess ? '' : 'primary'}" id="btn-ch3-grant-qing" type="button" ${c.qingHasProjectAccess ? 'disabled' : ''} style="width:100%;">
                    ${c.qingHasProjectAccess
                      ? (isEn ? '✅ Project Folder Access Activated' : '✅ 已為小晴開通專案資料夾權限')
                      : (isEn ? '🔑 Grant Xiao-Qing Project Folder Access' : '🔑 為小晴開通星空計畫資料夾權限')}
                  </button>
                </div>
              </div>
            </div>

            <div class="offboard-preview-block">
              <div class="offboard-preview-title">👁 ${isEn ? 'Live Xiao-Qing View (Can she open it now?)' : '小晴即時視角（她現在打得開嗎？）'}</div>
              <div class="access-card ${qingMainCard.cls}" style="margin:0;">
                <div class="access-card-top">
                  <strong>${qingMainCard.title}</strong>
                  <span class="status-badge ${qingMainCard.cls}">${qingMainCard.badge}</span>
                </div>
                <div style="font-size:12.5px; color:#344156;">${qingMainCard.detail}</div>
              </div>
            </div>
          </div>

          <div class="pc-actions offboard-nav-bar">
            ${
              !transferred || (c.qingHasProjectAccess && !c.qingConfirmedOpen)
                ? `<button class="pixel-btn" id="btn-ob-close-go" type="button">🚶 ${!transferred ? (isEn ? 'Close PC → Check A-Wen in 2F Lab' : '關閉電腦 → 至 2F 實驗區確認阿文移交') : (isEn ? 'Close PC → Have Xiao-Qing Test in 2F Lab' : '關閉電腦 → 請 2F 小晴實測開啟')}</button>`
                : '<span></span>'
            }
            <button class="pixel-btn primary" id="btn-ob-next" type="button">${isEn ? 'Next: 2. Share Figure A →' : '下一步：2. 論文用圖 A 共用 →'}</button>
          </div>
        `;
      }

      // ===== STEP 2: Approved Thesis Figure A (Restricted Viewer Sharing) =====
      else if (activeStep === 2) {
        const bannerCls = step2Done ? 'inline-ok-box' : 'inline-warning-box';
        const bannerText = step2Done
          ? (isEn ? '✅ <strong>Step 2 Complete!</strong> Approved Figure A is shared as Restricted / Viewer. Proceed to Step 3 to revoke original access.' : '✅ <strong>步驟 2 完成！</strong>會議用摘要圖 A 已設定為受限制檢視者共用，請前往步驟 3 終止阿文原專案權限。')
          : !c.clues.mingConfirmedScope
          ? (isEn ? '🔒 <strong>Awaiting Supervisor Sign-off:</strong> Go downstairs to <strong>1F Team Lead A-Ming</strong> to confirm the approved scope for A-Wen\'s thesis Figure A first.' : '🔒 <strong>等待主管核簽：</strong>請先下樓找 <strong>1F 負責人阿明組長</strong> 確認阿文改論文用圖 A 的核准範圍與帳號，再回此步驟設定。')
          : (isEn ? '📍 <strong>Action Needed Now:</strong> Supervisor approved Figure A for <code>awen@starsky.example</code>. Configure Figure A below as <strong>Restricted + Viewer</strong>.' : '📍 <strong>現在要做：</strong>阿明組長已核簽僅開放「會議用摘要圖 A」供論文修訂。請於下方設為<strong>「受限制」＋核准帳號＋「檢視者」</strong>。');

        stepContentHtml = `
          <div class="${bannerCls} offboard-step-banner">${bannerText}</div>
          ${inlineNotice ? `<div class="inline-ok-box">${inlineNotice}</div>` : ''}

          <div class="pc-card" id="offboard-share-figures" style="margin-bottom:10px;">
            <h3 style="margin:0 0 6px;">📑 ${isEn ? 'Step 2: Restricted Sharing (Approved Figure A)' : '步驟二：論文用核准圖 A 受限制共用設定'}</h3>
            <p style="margin:0 0 10px; font-size:12.5px; color:#4c586e;">
              ${isEn
                ? `Approved Account: <strong>${c.awenApprovedEmail}</strong> ｜ Approved Purpose: Manuscript Revisions ｜ Role: <strong>Viewer (Restricted)</strong>`
                : `核准帳號：<strong>${c.awenApprovedEmail}</strong> ｜ 核准用途：論文修訂 ｜ 權限：<strong>受限制・檢視者</strong>`}
            </p>

            ${
              c.clues.mingConfirmedScope
                ? `<div class="offboard-fig-list">
                    ${Object.entries(c.awenSharedFigures).map(([figure, shared]) => shared
                      ? `<div class="offboard-fig-card done">
                           <div class="offboard-fig-head">
                             <strong>✅ ${isEn ? 'Meeting Summary Figure ' + figure : '會議用摘要圖 ' + figure}</strong>
                             <span class="status-badge ok">${isEn ? 'Restricted · Viewer' : '已共用（受限制 · 檢視者）'}</span>
                           </div>
                           <div style="font-size:12px; color:#1f5c3e;">${isEn ? 'Shared with' : '授權對象'}：<code>${c.awenApprovedEmail}</code></div>
                         </div>`
                      : `<div class="offboard-fig-card">
                           <details open>
                             <summary class="offboard-fig-summary">📄 ${isEn ? 'Configure Sharing: Figure ' + figure : '設定共用：會議用摘要圖 ' + figure}</summary>
                             <form class="ch3-figure-share-form offboard-fig-form" data-figure="${figure}">
                               <div class="offboard-fig-fields">
                                 <label>
                                   <span>${isEn ? 'General access' : '1. 一般存取權'}</span>
                                   <select name="access" required>
                                     <option value="">${isEn ? 'Choose access...' : '請選擇存取權...'}</option>
                                     <option value="restricted">${isEn ? 'Restricted' : '受限制'}</option>
                                     <option value="anyone">${isEn ? 'Anyone with the link' : '知道連結的任何人'}</option>
                                   </select>
                                 </label>
                                 <label>
                                   <span>${isEn ? 'Approved account' : '2. 新增人員帳號'}</span>
                                   <select name="recipient" required>
                                     <option value="">${isEn ? 'Choose account...' : '請選擇核准帳號...'}</option>
                                     <option value="${c.awenApprovedEmail}">${isEn ? 'A-Wen' : '阿文'} · ${c.awenApprovedEmail}</option>
                                   </select>
                                 </label>
                                 <label>
                                   <span>${isEn ? 'Role' : '3. 存取角色'}</span>
                                   <select name="role" required>
                                     <option value="">${isEn ? 'Choose role...' : '請選擇角色...'}</option>
                                     <option value="viewer">${isEn ? 'Viewer' : '檢視者'}</option>
                                     <option value="editor">${isEn ? 'Editor' : '編輯者'}</option>
                                   </select>
                                 </label>
                               </div>
                               <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; flex-wrap:wrap;">
                                 <p role="status" class="offboard-form-status"></p>
                                 <button class="pixel-btn primary" type="submit">💾 ${isEn ? 'Save Figure ' + figure + ' Sharing' : '儲存圖 ' + figure + ' 共用設定'}</button>
                               </div>
                             </form>
                           </details>
                         </div>`).join('')}
                  </div>`
                : `<div class="access-card warn" style="margin:0;">
                     <div class="access-card-top">
                       <strong>🔒 ${isEn ? 'Supervisor Approval Required Before Sharing' : '尚未取得主管核簽，暫時鎖定設定'}</strong>
                       <span class="status-badge warn">${isEn ? '1F Lobby' : '請往 1F 大廳'}</span>
                     </div>
                     <div style="font-size:12.5px; color:#4c586e;">
                       ${isEn
                         ? 'Per offboarding governance, coordinators may only grant post-departure access after Team Lead A-Ming formally approves the scope on 1F.'
                         : '依離職資安內控原則，權限窗口須先取得 1F 負責人阿明組長正式核簽範圍，方可於系統開放特定檔案檢視權。'}
                     </div>
                   </div>`
            }
          </div>

          <div class="pc-actions offboard-nav-bar">
            <button class="pixel-btn" id="btn-ob-prev" type="button">← ${isEn ? 'Step 1' : '上一步'}</button>
            ${
              !c.clues.mingConfirmedScope
                ? `<button class="pixel-btn primary" id="btn-ob-close-go" type="button">🚶 ${isEn ? 'Close PC → Visit 1F Lead A-Ming' : '關閉電腦 → 下樓找 1F 阿明組長核簽'}</button>`
                : `<button class="pixel-btn primary" id="btn-ob-next" type="button">${isEn ? 'Next: 3. Revoke Original Access →' : '下一步：3. 終止原權限 →'}</button>`
            }
          </div>
        `;
      }

      // ===== STEP 3: Revoke A-Wen's Original Project Access + Live Isolation Preview =====
      else if (activeStep === 3) {
        const awenCards = window.BS.State.getCh3AccessPreview(state, 'awen');
        let bannerCls = 'inline-warning-box';
        let bannerText = '';
        if (c.interruptedByEarlyRevoke && !transferred) {
          bannerCls = 'inline-danger-box';
          bannerText = isEn
            ? '🚨 <strong>Handover Interrupted by Early Revocation:</strong> Do NOT reopen A-Wen\'s full project access! Go to <strong>1F Team Lead A-Ming</strong> for admin single-file transfer.'
            : '🚨 <strong>提早停權導致交接中斷：</strong>切勿重新打開阿文整包原權限！請立刻下樓找 <strong>1F 阿明組長</strong> 安排管理員單獨移交指定檔案。';
        } else if (origRevoked) {
          bannerCls = 'inline-ok-box';
          bannerText = isEn
            ? '✅ <strong>Original Project Access Terminated!</strong> Verify in "A-Wen\'s Live View" below that unrelated secrets are fully isolated.'
            : '✅ <strong>已終止阿文原專案權限！</strong>請從下方「阿文視角即時清單」確認與論文無關的機密資料已完全隔離。';
        } else if (!transferred) {
          bannerText = isEn
            ? '⚠ <strong>Caution Before Revoking:</strong> Raw log is still in A-Wen\'s personal workspace! Recommend completing 2F transfer first (revoking now will trigger an early-revocation interruption).'
            : '⚠ <strong>停權前提醒：</strong>原始紀錄尚在阿文個人工作區！建議先確認阿文完成 2F 移交再停權（若現在提前停權，會導致阿文登不進去而中斷交接）。';
        } else {
          bannerText = isEn
            ? '📍 <strong>Action Needed Now:</strong> Revoke A-Wen\'s original project folder access below and watch his live access view update immediately.'
            : '📍 <strong>現在要做：</strong>點擊下方按鈕<strong>終止阿文原專案資料夾權限</strong>，並從即時清單確認機密資料已確實隔離！';
        }

        stepContentHtml = `
          <div class="${bannerCls} offboard-step-banner">${bannerText}</div>
          ${inlineNotice ? `<div class="inline-ok-box">${inlineNotice}</div>` : ''}

          <div class="pc-card" style="margin-bottom:10px;">
            <h3 style="margin:0 0 8px;">🔒 ${isEn ? 'Step 3: Terminate Original Project Access & Verify Isolation' : '步驟三：終止阿文原專案權限與即時隔離驗證'}</h3>

            <div class="offboard-revoke-actions">
              <button class="pixel-btn ${origRevoked ? '' : 'danger'}" id="btn-ch3-revoke-awen" type="button" ${origRevoked ? 'disabled' : ''} style="flex:1;">
                ${origRevoked
                  ? (isEn ? '✅ Original Project Access Terminated' : '✅ 已終止阿文原專案資料夾權限')
                  : (isEn ? '🔒 Terminate A-Wen\'s Original Project Access Now' : '🔒 立即終止阿文的原專案資料夾權限')}
              </button>
              ${
                !origRevoked && c.awenOrigAccess !== 'kept_explicit'
                  ? `<button class="pixel-btn warn" id="btn-ch3-keep-awen" type="button">${isEn ? '⚠ Keep Open (Test Risk)' : '⚠ 先保留原權限試看風險'}</button>`
                  : ''
              }
            </div>

            <div class="offboard-preview-block">
              <div class="offboard-preview-title">
                👁 ${isEn ? 'A-Wen\'s Live View (What can A-Wen open right now?)' : '阿文即時視角（阿文目前還能點開哪些檔案？）'}
              </div>
              <div class="access-card-list" style="margin-bottom:0;">
                ${awenCards.map((card) => `
                  <div class="access-card ${card.cls}" style="padding:7px 10px;">
                    <div class="access-card-top">
                      <strong style="font-size:12.5px;">${card.title}</strong>
                      <span class="status-badge ${card.cls}">${card.badge}</span>
                    </div>
                    <div style="font-size:12px; color:#344156;">${card.detail}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="pc-actions offboard-nav-bar">
            <button class="pixel-btn" id="btn-ob-prev" type="button">← ${isEn ? 'Step 2' : '上一步'}</button>
            ${
              c.interruptedByEarlyRevoke && !transferred
                ? `<button class="pixel-btn danger" id="btn-ob-close-go" type="button">🚒 ${isEn ? 'Close PC → Ask 1F Lead A-Ming for Admin Transfer' : '關閉電腦 → 找 1F 阿明組長安排管理員補救'}</button>`
                : `<button class="pixel-btn primary" id="btn-ob-next" type="button">${isEn ? 'Next: 4. HR Clearance Overview →' : '下一步：4. 離職手續單總覽 →'}</button>`
            }
          </div>
        `;
      }

      // ===== STEP 4: HR Offboarding Clearance Form Overview + Optional Dual-View Compare =====
      else {
        const checkpoints = [
          {
            done: transferred,
            owner: isEn ? 'A-Wen (2F Lab)' : '阿文自辦 · 2F 實驗區',
            title: isEn ? '1. Raw Measurement Log Transfer' : '1. 原始量測紀錄移交至專案資料夾',
            detail: transferred
              ? (isEn ? `Transferred to ${c.rawLogTargetPath}${c.adminTransferCompleted ? ' (Admin Assisted)' : ''}` : `已移交至 ${c.rawLogTargetPath}${c.adminTransferCompleted ? '（管理員補救移交）' : ''}`)
              : (isEn ? 'Still in A-Wen\'s personal workspace — verify transfer in 2F Lab' : '尚在阿文個人區 — 請至 2F 實驗區確認阿文移交')
          },
          {
            done: c.qingHasProjectAccess && c.qingConfirmedOpen,
            owner: isEn ? 'Xiao-An + Xiao-Qing (2F)' : '小安開通＋小晴驗收 · 2F',
            title: isEn ? '2. Successor Access & Live Verification' : '2. 接手人小晴權限開通與實測開啟',
            detail: c.qingConfirmedOpen
              ? (isEn ? 'Xiao-Qing verified opening and signed off reception' : '小晴已實測開啟檔案並簽認接收')
              : c.qingHasProjectAccess
              ? (isEn ? 'Access granted — ask Xiao-Qing in 2F Lab to test open' : '已開通權限 — 請找 2F 實驗區小晴實測確認')
              : (isEn ? 'Pending activation in Step 1 of this PC' : '尚未開通 — 請至本電腦「步驟 1」開通')
          },
          {
            done: c.clues.mingConfirmedScope && c.ndaRemindedToAwen,
            owner: isEn ? 'Lead A-Ming + A-Wen (1F)' : '阿明組長＋阿文 · 1F 大廳',
            title: isEn ? '3. Exit Interview, NDA Sign-off & Figure A Approval' : '3. 主管離職面談、保密簽署與圖 A 核簽',
            detail: (c.clues.mingConfirmedScope && c.ndaRemindedToAwen)
              ? (isEn ? 'Figure A approved & post-departure confidentiality signed' : '會議用摘要圖 A 核簽與離職保密義務確認均已覆核')
              : !c.clues.mingConfirmedScope
              ? (isEn ? 'Visit 1F Lead A-Ming to verify approval & confidentiality sign-off' : '請下樓找 1F 阿明組長覆核授權與離職面談')
              : (isEn ? 'Figure A approved — audit A-Wen\'s confidentiality sign-off on 1F' : '已核簽圖 A — 請於 1F 覆核阿文保密義務簽署')
          },
          {
            done: origRevoked && c.awenPaperGrant,
            owner: isEn ? 'Xiao-An (2F Duty PC)' : '小安執行 · 2F 值班電腦',
            title: isEn ? '4. Access Isolation (Revoke Original + Share Figure A)' : '4. 電子權限隔離（終止原專案＋圖 A 受限制共用）',
            detail: (origRevoked && c.awenPaperGrant)
              ? (isEn ? 'Original access revoked; Figure A shared Restricted / Viewer' : '原專案權限已終止；會議用摘要圖 A 已設為受限制檢視者')
              : (isEn ? 'Finish Steps 2 & 3 on this Duty PC' : '請於本電腦完成「步驟 2」與「步驟 3」設定')
          },
          {
            done: c.badgeReturned,
            owner: isEn ? 'A-Wen in person + Xiao-An (1F)' : '阿文親繳＋小安覆核 · 1F 櫃台',
            title: isEn ? '5. Personal Physical Badge Return & Deactivation' : '5. 實體門禁卡本人親繳與註銷覆核',
            detail: c.badgeReturned
              ? (isEn ? 'A-Wen returned badge in person at 1F Reception; coordinator verified' : '阿文本人已親繳並註銷，小安已覆核簽章')
              : (isEn ? 'Go to 1F Main Reception to witness A-Wen returning his badge' : '請下樓至 1F 大門櫃台覆核阿文本人親繳門禁卡')
          }
        ];

        const doneCount = checkpoints.filter((cp) => cp.done).length;
        const bannerCls = pending.length === 0 ? 'inline-ok-box' : 'inline-warning-box';
        const bannerText = pending.length === 0
          ? (isEn ? '🎉 <strong>All 5 HR Offboarding Checkpoints Cleared!</strong> Close the PC and head to the adjacent <strong>2F Duty Desk</strong> to file final sign-off.' : '🎉 <strong>5 大離職關卡全數覆核完成！</strong>請關閉電腦，前往旁邊的 <strong>2F 值班桌</strong> 完成最終離職結案！')
          : (isEn ? `📋 <strong>HR Clearance Progress: ${doneCount} / 5 Checkpoints Cleared.</strong> Follow the unchecked items below to complete offboarding.` : `📋 <strong>HR 離職手續單進度：已完成 ${doneCount} / 5 關卡。</strong>請依下方未打勾項目的樓層提示完成覆核。`);

        const compareCards = showOverviewCompare ? window.BS.State.getCh3AccessPreview(state, overviewPreviewRole) : [];

        stepContentHtml = `
          <div class="${bannerCls} offboard-step-banner">${bannerText}</div>

          <div class="pc-card" style="margin-bottom:10px;">
            <h3 style="margin:0 0 8px;">📋 ${isEn ? 'Step 4: HR Offboarding Clearance Form (A-Wen)' : '步驟四：阿文離職手續單總覽（權責分明稽核表）'}</h3>
            <div class="offboard-clearance-list">
              ${checkpoints.map((cp) => `
                <div class="offboard-clearance-item ${cp.done ? 'done' : 'pending'}">
                  <div class="offboard-clearance-head">
                    <strong>${cp.done ? '✅' : '⬜'} ${cp.title}</strong>
                    <span class="status-badge ${cp.done ? 'ok' : 'warn'}">${cp.owner}</span>
                  </div>
                  <div style="font-size:12px; color:#3c4a60;">${cp.detail}</div>
                </div>
              `).join('')}
            </div>

            <div style="margin-top:10px;">
              <button class="pixel-btn" id="btn-ob-toggle-compare" type="button" style="width:100%; font-size:12px;">
                ${showOverviewCompare
                  ? (isEn ? '▲ Hide Dual-Role Access Comparison' : '▲ 收合阿文／小晴完整雙視角比對')
                  : (isEn ? '👁 Expand Dual-Role Access Comparison (A-Wen vs Xiao-Qing)' : '👁 展開阿文／小晴完整雙視角比對')}
              </button>
              ${
                showOverviewCompare
                  ? `<div style="margin-top:8px;">
                       <div class="role-switch-bar">
                         <button class="role-switch-btn ${overviewPreviewRole === 'awen' ? 'active' : ''}" id="btn-role-awen" type="button">${isEn ? '👤 A-Wen View' : '👤 阿文視角（離任）'}</button>
                         <button class="role-switch-btn ${overviewPreviewRole === 'qing' ? 'active' : ''}" id="btn-role-qing" type="button">${isEn ? '👤 Xiao-Qing View' : '👤 小晴視角（接手）'}</button>
                       </div>
                       <div class="access-card-list" style="margin-bottom:0;">
                         ${compareCards.map((card) => `
                           <div class="access-card ${card.cls}" style="padding:7px 10px;">
                             <div class="access-card-top">
                               <strong style="font-size:12.5px;">${card.title}</strong>
                               <span class="status-badge ${card.cls}">${card.badge}</span>
                             </div>
                             <div style="font-size:12px; color:#344156;">${card.detail}</div>
                           </div>
                         `).join('')}
                       </div>
                     </div>`
                  : ''
              }
            </div>
          </div>

          <div class="pc-actions offboard-nav-bar">
            <button class="pixel-btn" id="btn-ob-prev" type="button">← ${isEn ? 'Step 3' : '上一步'}</button>
            <button class="pixel-btn ${pending.length === 0 ? 'primary' : ''}" id="btn-ob-close-go" type="button">
              ${pending.length === 0
                ? (isEn ? '✅ Close PC → 2F Duty Desk' : '✅ 關閉電腦 → 至 2F 值班桌結案')
                : (isEn ? 'Close PC' : '關閉電腦')}
            </button>
          </div>
        `;
      }

      body.innerHTML = `${stepBarHtml}${stepContentHtml}`;

      // Bind top 4-step wizard bar
      body.querySelectorAll('[data-ob-step]').forEach((btn) => {
        btn.onclick = () => {
          const target = Number(btn.getAttribute('data-ob-step'));
          if (!target || target === activeStep) return;
          activeStep = target;
          inlineNotice = '';
          window.BS.Audio.select();
          render(true);
        };
      });

      // Bind navigation buttons
      if ($('btn-ob-prev')) {
        $('btn-ob-prev').onclick = () => {
          activeStep = Math.max(1, activeStep - 1);
          inlineNotice = '';
          window.BS.Audio.select();
          render(true);
        };
      }
      if ($('btn-ob-next')) {
        $('btn-ob-next').onclick = () => {
          activeStep = Math.min(4, activeStep + 1);
          inlineNotice = '';
          window.BS.Audio.select();
          render(true);
        };
      }
      if ($('btn-ob-close-go')) {
        $('btn-ob-close-go').onclick = () => {
          window.BS.Audio.confirm();
          closeAllModals();
        };
      }

      // Bind Step 1 actions
      if ($('btn-ch3-grant-qing')) {
        $('btn-ch3-grant-qing').onclick = () => {
          callbacks.onGrantQing();
          inlineNotice = isEn
            ? (transferred
                ? '✅ Xiao-Qing\'s project access activated! Close PC and ask Xiao-Qing in 2F Lab to test opening the file.'
                : '✅ Xiao-Qing\'s project access activated! Confirm A-Wen transfers the raw log in 2F Lab, then have Xiao-Qing test opening it.')
            : (transferred
                ? '✅ 已開通小晴的專案資料夾權限！請至 2F 實驗區請小晴現場實測開啟並簽認。'
                : '✅ 已開通小晴的專案資料夾權限！請確認阿文於 2F 實驗區移交檔案，再請小晴實測開啟。');
          window.BS.Audio.success();
          render(false);
        };
      }

      // Bind Step 2 figure sharing forms
      body.querySelectorAll('.ch3-figure-share-form').forEach((form) => {
        form.onsubmit = (event) => {
          event.preventDefault();
          const figure = form.dataset.figure;
          const settings = new FormData(form);
          if (!callbacks.onShareAwenFigure(figure, settings.get('access'), settings.get('recipient'), settings.get('role'))) {
            form.querySelector('[role=status]').textContent = isEn
              ? '⚠ Choose Restricted, select the approved account, and set Role to Viewer.'
              : '⚠ 請選擇「受限制」、選取核准帳號，並將角色設為「檢視者」。';
            window.BS.Audio.alert();
            return;
          }
          inlineNotice = isEn ? `✅ Saved Restricted Viewer sharing for Figure ${figure}!` : `✅ 已儲存圖 ${figure} 的受限制檢視者共用設定！`;
          window.BS.Audio.success();
          render(false);
        };
      });

      // Bind Step 3 revoke & keep actions
      if ($('btn-ch3-revoke-awen')) {
        $('btn-ch3-revoke-awen').onclick = () => {
          const early = callbacks.onRevokeAwenOrig();
          if (early) {
            inlineNotice = '';
            window.BS.Audio.alert();
          } else {
            inlineNotice = isEn
              ? '✅ Original project access terminated! Check A-Wen\'s Live View below to verify complete isolation.'
              : '✅ 已終止阿文原專案資料夾權限！下方阿文即時視角已更新，確認機密資料完全隔離。';
            window.BS.Audio.success();
          }
          render(false);
        };
      }
      if ($('btn-ch3-keep-awen')) {
        $('btn-ch3-keep-awen').onclick = () => {
          callbacks.onKeepAwenOrig();
          c.checkedAwenView = true;
          inlineNotice = isEn
            ? '⚠ Original access temporarily kept open—notice the red overbroad-exposure alert in A-Wen\'s Live View below!'
            : '⚠ 已先保留阿文原權限—請直接檢視下方「阿文即時視角」紅框警告：離職後仍看得到無關專案機密！';
          window.BS.Audio.alert();
          render(false);
        };
      }

      // Bind Step 4 optional dual-role compare
      if ($('btn-ob-toggle-compare')) {
        $('btn-ob-toggle-compare').onclick = () => {
          showOverviewCompare = !showOverviewCompare;
          if (showOverviewCompare) {
            if (overviewPreviewRole === 'awen') c.checkedAwenView = true;
            if (overviewPreviewRole === 'qing') c.checkedQingView = true;
          }
          window.BS.Audio.select();
          render(false);
        };
      }
      if ($('btn-role-awen')) {
        $('btn-role-awen').onclick = () => {
          overviewPreviewRole = 'awen';
          c.checkedAwenView = true;
          window.BS.Audio.select();
          render(false);
        };
      }
      if ($('btn-role-qing')) {
        $('btn-role-qing').onclick = () => {
          overviewPreviewRole = 'qing';
          c.checkedQingView = true;
          window.BS.Audio.select();
          render(false);
        };
      }

      if (body) body.scrollTop = resetScroll ? 0 : prevScrollTop;
    }

    render(true);
  }

  // ===== Chapter 4 Helpers: Live Saved Inventory & Lab Notebook Renderers =====
  function renderCh4LabNotebookTable(c, isEn) {
    const fnRaw = isEn ? 'measurement.csv' : '量測.csv';
    const fnM04 = isEn ? 'M-04_raw_readings.csv' : 'M-04_原始讀數.csv';
    const m02File = c && c.m02Linked
      ? (isEn ? `${fnRaw} (14:20, header M-02)` : `${fnRaw}（14:20，檔頭 M-02）`)
      : (isEn ? 'Pending link' : '尚未連結');
    const m03ResultText = c && c.m04Saved
      ? (isEn ? 'Minimal improvement (retained as trial history)' : '改善不明顯（已保留試錯歷程）')
      : (isEn ? 'Minimal improvement' : '改善不明顯');
    const m04Row = c && c.m04Saved
      ? `<tr>
          <td><strong>M-04</strong></td>
          <td>${isEn ? 'Furnace 400 °C, anneal for 40 min' : '爐溫 400 °C，退火 40 分鐘'}</td>
          <td>${isEn ? 'Closest readings among all 4 runs' : '四輪中讀數最接近'}<br><small style="color:#15803d;">📎 ${fnM04} (${isEn ? '15:05' : '15:05'})</small></td>
        </tr>`
      : '';
    return `
      <table class="checklist-table" aria-label="${isEn ? 'Experiment Notebook M-01 to M-04' : '實驗筆記 M-01 至 M-04'}">
        <thead>
          <tr>
            <th>${isEn ? 'ID' : '實驗'}</th>
            <th>${isEn ? 'Condition / Setting' : '本輪條件'}</th>
            <th>${isEn ? 'Result & Raw File' : '觀察結果與原始檔'}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>M-01</strong></td>
            <td>${isEn ? 'Baseline following public tutorial' : '照公開教學做基準量測'}</td>
            <td>${isEn ? '3-reading spread as baseline (Introduction to Metal Oxide Annealing, Sec. 2)' : '以三次讀數的差距作為比較基準（〈金屬氧化物退火入門〉第 2 節）'}</td>
          </tr>
          <tr>
            <td><strong>M-02</strong></td>
            <td>${isEn ? 'Adjusted pre-measurement annealing time only' : '只改退火時間'}</td>
            <td>${isEn ? 'Spread narrowed' : '讀數差距縮小'}<br><small style="color:#1d4ed8;">📎 ${m02File}</small></td>
          </tr>
          <tr>
            <td><strong>M-03</strong></td>
            <td>${isEn ? 'Adjusted furnace temperature only' : '只改爐溫'}</td>
            <td>${m03ResultText}</td>
          </tr>
          ${m04Row}
        </tbody>
      </table>
    `;
  }

  function renderCh4SavedInventoryTable(savedList, isEn) {
    const list = Array.isArray(savedList) ? savedList : [];
    if (list.length === 0) {
      return `<p style="font-size:12px; color:#64748b; margin:4px 0;">${isEn ? 'No records saved yet.' : '尚未儲存任何清單紀錄。'}</p>`;
    }
    const lblScope = isEn ? 'Scope / Status' : '來源、範圍或狀態';
    const lblLoc = isEn ? 'Location' : '存放位置';
    const lblOwner = isEn ? 'Owner' : '負責人';
    return `
      <div style="display:flex; flex-direction:column; gap:7px;" aria-label="${isEn ? 'Saved R&D Records Inventory' : '已整理的研發資料清單'}">
        ${list.map((item, i) => `
          <div class="lookup-step-card ok" style="padding:7px 9px;">
            <div class="access-card-top" style="flex-wrap:wrap; gap:4px; margin-bottom:4px;">
              <strong style="font-size:12.5px;">${i + 1}. ${item.name}</strong>
              <span class="status-badge ${item.badgeCls || 'ok'}" style="white-space:normal; line-height:1.25;">${item.tagLabel}</span>
            </div>
            <div class="rec-field-row"><span class="rec-field-label">${lblScope}</span><span class="rec-field-val">${item.summary}</span></div>
            <div class="rec-field-row"><span class="rec-field-label">${lblLoc}</span><span class="rec-field-val"><code>${item.locationLabel}</code></span></div>
            <div class="rec-field-row"><span class="rec-field-label">${lblOwner}</span><span class="rec-field-val">${item.owner}</span></div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // ===== Chapter 4 (Internal 4): Step 2 — Find M-02 Raw File & Complete M-04 Lab Notebook =====
  function openDataCardsModal(state, callbacks) {
    activeModal = 'lookup';
    $('lookup-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const c = state.ch4;
    const body = $('lookup-body');
    const titleEl = $('lookup-title');
    if (titleEl) {
      titleEl.textContent = isEn
        ? '📓 2F Lab (Optional) — M-01–M-04 Notebook Traceability'
        : '📓 2F 量測實驗區（選做）— M-01～M-04 筆記追溯練習';
    }

    if (c.m02Linked && !c.m04Saved) {
      c.labStep = 1;
    } else if (!c.m02Linked) {
      c.labStep = 0;
    }

    let m02NoteOpen = true;
    let m02FilesOpen = true;
    let m04MemoOpen = true;

    function renderLabStep(resetScroll = false) {
      const prevScrollTop = body ? body.scrollTop : 0;
      const step = c.labStep || 0;

      const pillsHtml = `
        <div class="ch4-step-pills">
          <span class="ch4-step-pill ${c.m02Linked ? 'done' : (step === 0 ? 'active' : '')}">${c.m02Linked ? '✓ ' : ''}1. ${isEn ? 'Find M-02 Raw File' : '找第 02 輪原始檔'}</span>
          <span class="ch4-step-pill ${c.m04Saved ? 'done' : (step === 1 ? 'active' : '')}">${c.m04Saved ? '✓ ' : ''}2. ${isEn ? 'Complete M-04 Notebook' : '補第 04 輪實驗筆記'}</span>
        </div>
      `;

      if (step === 0) {
        const fnNew = isEn ? 'measurement_new.csv' : '量測_新版.csv';
        const fnRaw = isEn ? 'measurement.csv' : '量測.csv';
        const fnChart = isEn ? 'results_summary.xlsx' : '結果整理.xlsx';
        const m02Options = [
          { value: 'new', label: `📄 ${fnNew}` },
          { value: 'raw', label: `📄 ${fnRaw}` },
          { value: 'chart', label: `📊 ${fnChart}` }
        ];

        const feedbackHtml = c.m02Feedback
          ? `<div class="${c.m02FeedbackOk ? 'inline-ok-box' : 'inline-warning-box'}" style="margin:10px 0; font-size:12.5px; line-height:1.55;">
              <strong>${c.m02FeedbackOk ? '✅ ' : '⚠ '}</strong>${c.m02Feedback}
            </div>`
          : '';

        const nextBtnHtml = c.m02Linked
          ? `<div style="margin-top:10px;">
              <button class="pixel-btn primary" id="btn-ch4-to-m04" type="button" style="width:100%; font-weight:700;">
                ${isEn ? 'Next: Review Run 04 Lab Notebook (2 / 2) ▶' : '下一步：確認第 04 輪實驗筆記（2 / 2） ▶'}
              </button>
            </div>`
          : '';

        body.innerHTML = `
          ${pillsHtml}
          <div class="pc-card" style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
              <h3 style="margin:0;">🔍 ${isEn ? 'Step 1: Find Run 02 Raw Readings' : '先找出第 02 輪的原始讀數'}</h3>
              <span class="status-badge ${c.m02Linked ? 'ok' : 'warn'}">1 / 2</span>
            </div>
            <p style="font-size:12.5px; color:#334155; line-height:1.55; margin:0 0 8px;">
              ${isEn
                ? 'Optional practice (earlier StarSky film-thickness batch M-01–M-04, paired with today\'s Z-01–Z-03 annealing series): A-Wen needs Run 02\'s raw readings. Cross-check the notebook and the three candidate files below.'
                : '選做練習（星空計畫早期厚度量測 M-01～M-04，用來練習今天 Z-01～Z-03 退火實驗同樣的編號追溯原則）：阿文想找出第 02 輪「只改退火時間」的原始讀數。請對照筆記與三個候選檔案：'}
            </p>

            <details class="ch4-evidence" id="ch4-ev-m02-note" ${m02NoteOpen ? 'open' : ''}>
              <summary>📓 ${isEn ? 'Open Run 02 Lab Notebook (M-02)' : '翻看第 02 輪實驗筆記'}</summary>
              <div class="ch4-kv-list">
                <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Exp. ID' : '實驗編號'}</span><span class="ch4-kv-val"><strong>M-02</strong></span></div>
                <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Adjustment' : '本輪調整'}</span><span class="ch4-kv-val">${isEn ? 'Adjusted annealing time only' : '只改退火時間'}</span></div>
                <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Export Time' : '儀器匯出'}</span><span class="ch4-kv-val"><strong>14:20</strong></span></div>
                <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Contents' : '檔案內容'}</span><span class="ch4-kv-val">${isEn ? 'Includes every individual thickness reading' : '包括每次量到的厚度'}</span></div>
              </div>
            </details>

            <details class="ch4-evidence" id="ch4-ev-m02-files" ${m02FilesOpen ? 'open' : ''}>
              <summary>📁 ${isEn ? 'Inspect 3 Candidate Files' : '查看三個候選檔案'}</summary>
              <div class="ch4-kv-list">
                <div class="ch4-kv-row"><span class="ch4-kv-key"><code>${fnRaw}</code></span><span class="ch4-kv-val">${isEn ? '14:20 instrument export, file header labeled M-02' : '14:20 儀器匯出，檔頭記為 M-02'}</span></div>
                <div class="ch4-kv-row"><span class="ch4-kv-key"><code>${fnNew}</code></span><span class="ch4-kv-val">${isEn ? '14:43 instrument export, file header labeled M-03' : '14:43 儀器匯出，檔頭記為 M-03'}</span></div>
                <div class="ch4-kv-row"><span class="ch4-kv-key"><code>${fnChart}</code></span><span class="ch4-kv-val">${isEn ? '15:10 created by A-Wen, cross-run comparison charts' : '15:10 由阿文製作，內容是跨輪比較圖'}</span></div>
              </div>
            </details>

            <div class="ch4-field-group">
              <div class="ch4-field-label">${isEn ? 'Which file should be linked back to Run 02 (M-02)?' : '哪個檔案應連回第 02 輪？'}</div>
              <div class="ch4-choice-list">
                ${m02Options.map((opt) => {
                  let cls = 'pixel-btn ch4-choice-btn';
                  if (c.m02Choice === opt.value) {
                    cls += opt.value === 'raw' ? ' primary' : ' danger';
                  }
                  return `<button class="${cls}" data-m02-opt="${opt.value}" type="button" ${c.m02Linked ? 'disabled' : ''}>${opt.label}</button>`;
                }).join('')}
              </div>
            </div>

            ${feedbackHtml}
            ${nextBtnHtml}
          </div>
        `;

        const evNote = $('ch4-ev-m02-note');
        if (evNote) evNote.addEventListener('toggle', () => { m02NoteOpen = evNote.open; });
        const evFiles = $('ch4-ev-m02-files');
        if (evFiles) evFiles.addEventListener('toggle', () => { m02FilesOpen = evFiles.open; });

        body.querySelectorAll('[data-m02-opt]').forEach((btn) => {
          btn.onclick = () => {
            const val = btn.getAttribute('data-m02-opt');
            c.m02Choice = val;
            if (val === 'raw') {
              c.m02Linked = true;
              c.m02FeedbackOk = true;
              c.m02Feedback = isEn
                ? `Linked M-02 to its raw readings (${fnRaw}). Even when viewing summary charts later, the experiment ID traces directly back to this export.`
                : `已將 M-02 與原始讀數（${fnRaw}）連起來。以後看見比較圖，也能用實驗編號追回這筆讀數。`;
              window.BS.Audio.success();
              if (callbacks && callbacks.onProgress) callbacks.onProgress();
            } else if (val === 'new') {
              c.m02Linked = false;
              c.m02FeedbackOk = false;
              c.m02Feedback = isEn
                ? `Check the notebook and file headers again: ${fnNew} was exported at 14:43 with header M-03, not Run 02. Please try again.`
                : `打開筆記和檔案摘要再核對一次：${fnNew} 是 14:43 匯出且檔頭記為 M-03，不是第 02 輪喔！請重選。`;
              window.BS.Audio.alert();
            } else {
              c.m02Linked = false;
              c.m02FeedbackOk = false;
              c.m02Feedback = isEn
                ? `Check file purpose: ${fnChart} is A-Wen's 15:10 comparison chart, not the raw instrument export for M-02. Please try again.`
                : `請核對檔案用途與匯出時間：${fnChart} 是阿文 15:10 做的跨輪比較圖，不是第 02 輪的儀器原始讀數！請重選。`;
              window.BS.Audio.alert();
            }
            renderLabStep(false);
          };
        });

        if ($('btn-ch4-to-m04')) {
          $('btn-ch4-to-m04').onclick = () => {
            window.BS.Audio.select();
            c.labStep = 1;
            renderLabStep(true);
          };
        }
      } else {
        // Step 1 (Option A): Review A-Wen's M-04 draft & decide M-03 retention
        const fnChart = isEn ? 'results_summary.xlsx' : '結果整理.xlsx';
        const fnM04 = isEn ? 'M-04_raw_readings.csv' : 'M-04_原始讀數.csv';
        const writeOpts = [
          {
            value: 'vague',
            label: isEn
              ? `Keep A-Wen's brief draft ("most stable condition" + ${fnChart}) to save time`
              : `照簡略草稿寫——只寫「調整到最穩定條件」＋連結 ${fnChart}`
          },
          {
            value: 'complete',
            label: isEn
              ? `Record concrete values (400 °C, 40 min anneal) and link raw file ${fnM04}`
              : `補寫實際數值（爐溫 400 °C、退火 40 分鐘），並連結儀器原始檔 ${fnM04}`
          },
          {
            value: 'delete_raw',
            label: isEn
              ? `Keep only ${fnChart} charts and delete raw CSV exports to save space`
              : `只保留整理好的 ${fnChart}，把原始 CSV 檔刪掉節省空間`
          }
        ];
        const m03Opts = [
          {
            value: 'delete',
            label: isEn
              ? 'Delete M-03 (minimal improvement) so the lab notebook only shows successful runs'
              : '順手刪掉第 03 輪（M-03），讓實驗筆記只留效果好的紀錄比較乾淨'
          },
          {
            value: 'keep',
            label: isEn
              ? 'Keep M-03 and note "furnace temperature only, minimal improvement" as part of R&D trial history'
              : '保留第 03 輪（M-03），註記「只改爐溫、改善不明顯」留下試錯歷程'
          }
        ];

        const feedbackHtml = c.m04Feedback
          ? `<div class="${c.m04FeedbackOk ? 'inline-ok-box' : 'inline-warning-box'}" style="margin:10px 0; font-size:12.5px; line-height:1.55;">
              <strong>${c.m04FeedbackOk ? '✅ ' : '⚠ '}</strong>${c.m04Feedback}
            </div>`
          : '';

        const actionBtnHtml = c.m04Saved
          ? `<div style="margin-top:10px;">
              <button class="pixel-btn primary" id="btn-ch4-lab-finish" type="button" style="width:100%; font-weight:700;">
                ${isEn ? '✅ Lab Notebook Confirmed — Head to 2F Duty PC ▶' : '✅ 實驗筆記已確認存檔，前往 2F 值班電腦整理資料 ▶'}
              </button>
            </div>`
          : `<div style="margin-top:12px;">
              <button class="pixel-btn primary" id="btn-ch4-save-m04" type="button" style="width:100%; font-weight:700; padding:8px 0;">
                💾 ${isEn ? 'Confirm & Save Run 04 Lab Notebook' : '確認並儲存第 04 輪實驗筆記'}
              </button>
            </div>`;

        body.innerHTML = `
          ${pillsHtml}
          <div class="pc-card" style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
              <h3 style="margin:0;">📝 ${isEn ? 'Step 2: Review A-Wen\'s M-04 Draft & M-03 Trial' : '確認第 04 輪實驗筆記（M-04）與 M-03 留存'}</h3>
              <span class="status-badge ${c.m04Saved ? 'ok' : 'warn'}">2 / 2</span>
            </div>
            <p style="font-size:12.5px; color:#334155; line-height:1.55; margin:0 0 8px;">
              ${isEn
                ? 'A-Wen jotted down a brief draft for Run 04 and asked whether to remove Run 03 (minimal improvement). Help decide how to record both runs clearly for future handover and R&D traceability:'
                : '阿文先草擬了一版簡略的第 04 輪筆記，也順口問第 03 輪改善不明顯要不要刪掉。請協助確認這兩項紀錄該怎麼留，才方便日後交接與說明研發歷程：'}
            </p>

            ${renderCh4LabNotebookTable(c, isEn)}

            <details class="ch4-evidence highlight" id="ch4-ev-m04-memo" ${m04MemoOpen ? 'open' : ''}>
              <summary>📋 ${isEn ? 'Inspect A-Wen\'s Brief M-04 Draft vs. Actual Run' : '查看阿文的 M-04 簡略草稿與實際量測資訊'}</summary>
              <div class="ch4-kv-list">
                <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'A-Wen\'s Draft' : '阿文簡略草稿'}</span><span class="ch4-kv-val" style="color:#b45309;">${isEn ? `Setting: "Adjusted to most stable condition" | File: ${fnChart}` : `設定：「調整到最穩定的條件」｜附件：${fnChart}`}</span></div>
                <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Actual Run' : '實際量測條件'}</span><span class="ch4-kv-val"><strong>${isEn ? 'Furnace 400 °C, anneal for 40 min (closest readings)' : '爐溫 400 °C，退火 40 分鐘（四輪中讀數最接近）'}</strong></span></div>
                <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Raw Export' : '儀器原始檔'}</span><span class="ch4-kv-val"><code>${fnM04} (15:05)</code></span></div>
              </div>
            </details>

            <div class="ch4-field-group">
              <div class="ch4-field-label">1. ${isEn ? 'How should M-04 be logged for clean handover & R&D traceability?' : '第 04 輪（M-04）的筆記怎麼寫，才方便日後交接與回溯研發歷程？'}</div>
              <div class="ch4-choice-list">
                ${writeOpts.map((opt) => `<button class="pixel-btn ch4-choice-btn ${c.m04WriteChoice === opt.value ? 'selected' : ''}" data-m04-field="m04WriteChoice" data-val="${opt.value}" type="button" ${c.m04Saved ? 'disabled' : ''}>${c.m04WriteChoice === opt.value ? '● ' : '○ '}${opt.label}</button>`).join('')}
              </div>
            </div>

            <div class="ch4-field-group">
              <div class="ch4-field-label">2. ${isEn ? 'A-Wen asks: "M-03 (furnace temperature only) barely improved readings—delete it to keep the table clean?"' : '阿文問：「第 03 輪（只改爐溫）改善不明顯，要不要順便從筆記裡刪掉？」'}</div>
              <div class="ch4-choice-list">
                ${m03Opts.map((opt) => `<button class="pixel-btn ch4-choice-btn ${c.m03KeepChoice === opt.value ? 'selected' : ''}" data-m04-field="m03KeepChoice" data-val="${opt.value}" type="button" ${c.m04Saved ? 'disabled' : ''}>${c.m03KeepChoice === opt.value ? '● ' : '○ '}${opt.label}</button>`).join('')}
              </div>
            </div>

            ${feedbackHtml}
            ${actionBtnHtml}
          </div>
        `;

        const evMemo = $('ch4-ev-m04-memo');
        if (evMemo) evMemo.addEventListener('toggle', () => { m04MemoOpen = evMemo.open; });

        body.querySelectorAll('[data-m04-field]').forEach((btn) => {
          btn.onclick = () => {
            const field = btn.getAttribute('data-m04-field');
            const val = btn.getAttribute('data-val');
            c[field] = val;
            window.BS.Audio.select();
            renderLabStep(false);
          };
        });

        if ($('btn-ch4-save-m04')) {
          $('btn-ch4-save-m04').onclick = () => {
            if (!c.m04WriteChoice) {
              c.m04FeedbackOk = false;
              c.m04Feedback = isEn ? 'Please decide how to log M-04 first.' : '請先決定第 1 題「M-03 筆記怎麼寫」。';
              window.BS.Audio.alert();
              renderLabStep(false);
              return;
            }
            if (c.m04WriteChoice === 'vague') {
              c.m04FeedbackOk = false;
              c.m04Feedback = isEn
                ? 'Writing only "most stable condition" and linking a summary chart leaves successors unable to reproduce the run—and leaves no traceable raw record when explaining independent R&D later! Choose concrete values plus the raw export.'
                : '只寫「最穩定條件」與整理圖表，接手同事會不知道實際怎麼設定，日後要回查這組自研條件也缺少原始數據憑證！請改選補寫實際數值並連結儀器原始檔。';
              window.BS.Audio.alert();
              renderLabStep(false);
              return;
            }
            if (c.m04WriteChoice === 'delete_raw') {
              c.m04FeedbackOk = false;
              c.m04Feedback = isEn
                ? 'Deleting raw CSV exports removes the original measurement record! Since trade secrets have no registration certificate, raw instrument exports are key records showing the team actually ran these tests.'
                : '刪掉儀器原始 CSV 檔會讓整理圖表失去原始依據！營業秘密沒有註冊證書，保留儀器匯出的原始檔，日後才能清楚追溯這批數據是團隊親手量測出來的。請重選。';
              window.BS.Audio.alert();
              renderLabStep(false);
              return;
            }
            if (!c.m03KeepChoice) {
              c.m04FeedbackOk = false;
              c.m04Feedback = isEn ? 'Please decide whether to keep or delete M-03.' : '請先決定第 2 題「第 03 輪（M-03）要保留還是刪掉」。';
              window.BS.Audio.alert();
              renderLabStep(false);
              return;
            }
            if (c.m03KeepChoice !== 'keep') {
              c.m04FeedbackOk = false;
              c.m04Feedback = isEn
                ? 'Keeping M-03 avoids two problems: successors won\'t repeat the same dead end, and the trial-and-error log preserves evidence of the team\'s independent R&D effort! Please choose to keep M-03.'
                : '刪掉改善不明顯的紀錄有兩個可惜的地方：① 接手同事可能重複嘗試相同條件；② 逐步試錯、排除無效條件的歷程，也是日後說明團隊獨立研發投入的重要紀錄！請改選保留 M-03。';
              window.BS.Audio.alert();
              renderLabStep(false);
              return;
            }

            c.m04Saved = true;
            c.labRecordsCompleted = true;
            c.stage = 'organize_pc';
            c.m04FeedbackOk = true;
            c.m04Feedback = isEn
              ? 'M-04 saved with concrete values and raw CSV link, and M-03 is preserved! Together they make future handover repeatable and document the team\'s independent R&D trail.'
              : '已補齊 M-04 實際數值與原始檔並保留 M-03！接手同事能據此重現並避免重踩，日後盤點或說明團隊獨立研發歷程也都有明確依據。';
            window.BS.Audio.success();
            if (callbacks && callbacks.onProgress) callbacks.onProgress();
            renderLabStep(false);
          };
        }

        if ($('btn-ch4-lab-finish')) {
          $('btn-ch4-lab-finish').onclick = () => {
            window.BS.Audio.confirm();
            closeAllModals();
            if (callbacks && callbacks.onComplete) callbacks.onComplete();
          };
        }
      }

      if (body) {
        body.scrollTop = resetScroll ? 0 : prevScrollTop;
      }
    }

    renderLabStep(true);
  }

  // ===== Chapter 4 (Internal 4): Step 3 — 2F Duty PC Organize 3 StarSky Records =====
  function openAnnealingFurnace(state, onComplete) {
    activeModal = 'record';
    const modal = $('record-modal');
    const body = $('record-body');
    const isEn = window.BS.I18n.getLang() === "en";
    const c = state.ch4;
    const baseline = c.experimentsCompleted === 0;
    const run = [
      { id: 'Z-01', magnesium: 0, temperature: 400, minutes: 30, rq: 4.8 },
      { id: 'Z-02', magnesium: 1, temperature: 400, minutes: 30, rq: 3.5 },
      { id: 'Z-03', magnesium: 1, temperature: 425, minutes: 40, rq: 2.9 }
    ][c.experimentsCompleted];
    if (!run) return;
    $('record-title').textContent = isEn ? 'Annealing Furnace' : '金屬氧化物退火爐';
    modal.classList.remove('hidden');
    body.innerHTML = `
      <div class="furnace-window" aria-hidden="true"><span></span></div>
      <form class="furnace-form">
        <p><strong>${isEn ? "Trial" : "退火組別"} ${c.experimentsCompleted + 1} / 3</strong> · ${isEn ? "Simulation" : "遊戲模擬"}</p>
        ${baseline ? `
        <details class="ch4-evidence" id="annealing-reference">
          <summary>${isEn ? "Read the public literature card" : "翻閱公開文獻卡"}</summary>
          <p>${isEn ? "Published work uses an undoped ZnO film as a reference for comparison." : "公開研究以未摻雜的氧化鋅薄膜作為對照。先留下基準組的表面粗糙度，後續才能比較。"}</p>
          <p><a href="https://doi.org/10.3390/ma15248883" target="_blank" rel="noopener noreferrer">Deposition of Sol–Gel ZnO:Mg Films (Materials, 2022)</a></p>
        </details>
        ` : `
          <div class="pc-card">
            <h3>${isEn ? "A-Wen’s thoughts" : "阿文心想"}</h3>
            <p>${c.experimentsCompleted === 1 ? (isEn ? "What if adding a little magnesium changes how the film grows? I’ll keep the furnace temperature and time the same and compare the surfaces." : "如果加一點鎂，薄膜表面會不會不一樣？我先維持相同的爐溫和時間，只改組成，再比較表面粗糙度。") : (isEn ? "Our Mg-doped film was smoother. I’ll keep its composition, slightly raise the temperature, and anneal it longer to see how this combination performs." : "上一組摻鎂後表面較平整。這次先維持相同組成，爐溫稍微調高、時間拉長一點，看看這個條件組合有沒有進一步改善。")}</p>
          </div>
        `}
        <p><strong>${run.id}</strong> · ${isEn ? "Mg fraction in precursor metal ions" : "前驅液金屬離子中的鎂莫耳比例"} ${run.magnesium} mol% · ${run.id} · Mg ${run.magnesium} mol% · ${run.temperature} °C · ${run.minutes} ${isEn ? "min" : "分鐘"}</p>
        <p>${baseline ? (isEn ? "Read the literature card, then run the undoped reference." : "閱讀文獻卡後，先做未摻鎂基準組。") : (isEn ? "Compare the new film with the previous run." : "依實驗卡執行，完成後和前一組比較。")}</p>
        <p><button type="submit" class="pixel-btn primary" ${baseline && !c.annealingReferenceRead ? "disabled" : ""}>${isEn ? "Load sample and start" : "放入試片並啟動退火"}</button></p>
        <progress hidden max="100" value="0"></progress>
        <p role="status"></p>
      </form>`;
    body.scrollTop = 0;
    const form = body.querySelector("form");
    const status = form.querySelector("[role=status]");
    const progress = form.querySelector("progress");
    const reference = $("annealing-reference");
    reference?.addEventListener("toggle", () => {
      if (!reference.open) return;
      c.annealingReferenceRead = true;
      if (progress.hidden) form.querySelector("button").disabled = false;
    });
    form.onsubmit = (event) => {
      event.preventDefault();
      const button = form.querySelector("button");
      if (button.disabled || button.type !== "submit") return;
      button.disabled = true;
      const chamber = body.querySelector(".furnace-window");
      chamber.classList.add("heating");
      progress.hidden = false;
      status.textContent = isEn ? "Heating the sample…" : "試片加熱中……";
      window.BS.Audio.confirm();
      const start = performance.now();
      function update(now) {
        if (!form.isConnected || modal.classList.contains("hidden")) return;
        progress.value = Math.min(100, (now - start) / 28);
        if (progress.value < 100) { requestAnimationFrame(update); return; }
        chamber.classList.remove("heating");
        const previous = c.annealingResults[c.annealingResults.length - 1];
        onComplete(run);
        status.textContent = (isEn ? "Simulated AFM roughness (Rq): " : "模擬 AFM 表面粗糙度（Rq）：") + run.rq + " nm. " +
          (!previous
            ? (isEn ? "Undoped reference recorded." : "已建立未摻鎂薄膜的基準。")
            : c.experimentsCompleted === 2
            ? (isEn ? "Only Mg changed. The film was smoother in this run." : "這組只改變鎂比例，模擬結果顯示表面較平整。")
            : (isEn ? "The film is smoother in this simulation. Temperature and time both changed, so their individual effects remain unresolved." : "表面更平整。這組同時改了溫度與時間，還要分開測試才能判斷各自的影響。"));
        button.disabled = false;
        button.type = "button";
        button.textContent = c.experimentsCompleted === 3
          ? (isEn ? "Close and go to Duty PC" : "關閉，前往值班電腦")
          : (isEn ? "Set up next trial" : "設定下一組");
        button.onclick = () => {
          if (c.experimentsCompleted === 3) closeAllModals();
          else openAnnealingFurnace(state, onComplete);
        };
        window.BS.Audio.success();
      }
      requestAnimationFrame(update);
    };
  }

  function openChecklistModal(state, callbacks) {
    activeModal = 'record';
    $('record-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const c = state.ch4;
    const body = $('record-body');
    const titleEl = $('record-title');
    if (titleEl) {
      titleEl.textContent = isEn
        ? '💻 2F Duty PC — Organize R&D Records & Inventory'
        : '💻 2F 值班電腦 — 整理研發資料與清單建檔';
    }

    const routes = {
      reference: isEn ? 'General Lab Logs / Baseline' : '一般實驗紀錄／基準量測',
      optimize: isEn ? 'Controlled Folder / Condition Optimization' : '受控資料夾／退火條件優化',
      application: isEn ? 'Patent Application Request Area / ZnO Annealing Process' : '專利申請申報文件區／ZnO 退火製程',
    };

    const folderOptions = [
      { value: 'optimize', label: routes.optimize },
      { value: 'application', label: routes.application },
      { value: 'reference', label: routes.reference }
    ];

    const studiesConfig = [
      {
        key: 'baseline',
        shortLabel: isEn ? 'Baseline' : '基準量測',
        name: isEn ? 'Baseline Measurement (Public Method)' : '依公開方法重做的基準量測',
        description: isEn
          ? 'A-Wen used the published comparison design as a reference for the simulated undoped ZnO baseline and recorded its AFM roughness.'
          : '阿文參考公開研究的對照設計，先做未摻鎂的 ZnO 薄膜，記下基準 AFM 表面粗糙度。',
        evidenceTitle: isEn ? '📓 Inspect Z-01 Notes & Reference Source' : '📓 查看 Z-01 筆記與參考來源',
        evidenceDefaultOpen: true,
        evidenceHighlight: false,
        evidenceHtml: `
          <div class="ch4-kv-list">
            <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Exp. ID' : '實驗編號'}</span><span class="ch4-kv-val"><strong>Z-01</strong></span></div>
            <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Source' : '參考來源'}</span><span class="ch4-kv-val">${isEn ? 'Deposition of Sol–Gel ZnO:Mg Films (Materials, 2022)' : '公開文獻卡《Deposition of Sol–Gel ZnO:Mg Films》（2022）'}</span></div>
            <div class="ch4-kv-row"><span class="ch4-kv-key">${isEn ? 'Procedure' : '本次操作'}</span><span class="ch4-kv-val">${isEn ? 'Undoped ZnO baseline and simulated AFM surface measurement' : '未摻鎂 ZnO 基準組及模擬 AFM 表面量測'}</span></div>
          </div>
        `,
        tagOptions: [
          { value: 'patent_prep', label: isEn ? 'Materials being prepared for a patent application' : '準備申請專利的資料' },
          { value: 'reproduced', label: isEn ? 'Reproduced from public method' : '依公開方法重做' },
          { value: 'secret', label: isEn ? 'Proprietary R&D, managed as trade secret' : '團隊自研，列為營業秘密管理' }
        ],
        tagAnswer: 'reproduced',
        tagBadgeCls: 'ok',
        folderAnswer: 'reference',
        detailLabel: isEn ? 'Which source info should be recorded?' : '要留下哪項來源資訊？',
        detailOptions: [
          { value: 'project', label: isEn ? 'Project StarSky' : '星空計畫' },
          { value: 'tutorial', label: isEn ? 'Deposition of Sol–Gel ZnO:Mg Films (Materials, 2022) (with ID Z-01)' : '公開文獻卡《Deposition of Sol–Gel ZnO:Mg Films》（2022）（含實驗編號 Z-01）' },
          { value: 'export', label: isEn ? 'Z-03 instrument export timestamp' : 'Z-03 的儀器匯出時間' }
        ],
        detailAnswer: 'tutorial',
        detailHint: isEn
          ? 'Record the published reference A-Wen consulted so successors can verify the steps.'
          : '找出阿文參考的公開文獻（含實驗編號 Z-01），讓接手的人能比對操作步驟。',
        summary: isEn
          ? 'Baseline record based on Deposition of Sol–Gel ZnO:Mg Films (Materials, 2022) (Exp. ID: Z-01)'
          : '依公開文獻卡《Deposition of Sol–Gel ZnO:Mg Films》（2022）重做的一般基準紀錄（實驗編號 Z-01）',
        feedback: isEn
          ? 'Recorded the public tutorial source and baseline ID (Z-01). The reference explains how the baseline was chosen.'
          : '已記下公開教學來源和基準實驗編號（Z-01）。日後可以查到基準組的設計來源。'
      },
      {
        key: 'optimization',
        shortLabel: isEn ? 'Optimization' : '條件優化',
        name: isEn ? 'Annealing Condition Optimization Log' : '退火條件優化紀錄',
        description: isEn
          ? 'The team compared the undoped film with a lightly Mg-doped film and then adjusted the anneal. Full surface roughness records stay within the team.'
          : '團隊以未摻鎂薄膜作對照，再比較少量摻鎂與退火條件調整後的表面粗糙度。完整實驗紀錄只供團隊內部使用。',
        evidenceTitle: isEn ? '📂 Inspect This Trial Batch Summary' : '📂 查看本批實驗紀錄摘要',
        evidenceDefaultOpen: true,
        evidenceHighlight: false,
        evidenceHtml: `
          <p style="margin:0; font-size:12px; line-height:1.55;">
            ${isEn
              ? 'Includes Z-02 and Z-03 settings and raw readings, cross-run comparison charts, and adopted parameters. Links back to Z-01 via experiment ID. Owner: A-Wen; complete parameter values are stored inside the controlled folder.'
              : '內容包含 Z-02、Z-03 的設定與原始讀數、後來做的比較圖，以及測試的條件；透過實驗編號連回 Z-01 基準紀錄。負責人為阿文，完整數值保存在受控資料夾。'}
          </p>
        `,
        tagOptions: [
          { value: 'reproduced', label: isEn ? 'Reproduced from public method' : '依公開方法重做' },
          { value: 'secret', label: isEn ? 'Proprietary R&D, managed as trade secret' : '團隊自研，列為營業秘密管理' },
          { value: 'patent_prep', label: isEn ? 'Materials being prepared for a patent application' : '準備申請專利的資料' }
        ],
        tagAnswer: 'secret',
        tagBadgeCls: 'warn',
        folderAnswer: 'optimize',
        detailLabel: isEn ? 'How should the inventory scope be described?' : '清單上的資料範圍要怎麼寫？',
        detailOptions: [
          { value: 'last', label: isEn ? 'List only the final tested settings' : '只列最後採用的設定' },
          { value: 'parameters', label: isEn ? 'Copy every run\'s exact parameter values into the inventory' : '逐項抄入每輪的實際數值' },
          { value: 'batch', label: isEn ? 'All condition trials, raw readings, comparison charts, and tested settings' : '各輪試驗、原始讀數、比較圖及測試設定' }
        ],
        detailAnswer: 'batch',
        detailHint: isEn
          ? 'This batch includes all tested conditions and raw readings. Summarize the scope in the inventory while keeping full numeric values in the controlled folder.'
          : '同一批資料包含試過的條件和原始讀數。清單填資料範圍摘要、位置及負責人，完整數值留在受控資料夾。',
        summary: isEn
          ? 'All condition trials (Z-02 and Z-03), raw readings, comparison charts, and tested settings (full values in controlled folder)'
          : '各輪試驗（Z-02、Z-03）、原始讀數、比較圖及測試設定（完整數值置於受控資料夾）',
        feedback: isEn
          ? 'Registered this batch as one "Annealing Condition Optimization Log" entry. Full parameter values stay in the controlled folder, while the inventory points to scope, location, and owner (A-Wen).'
          : '已把這批試驗登記成一筆「退火條件優化紀錄」。完整數值留在受控資料夾，從清單能找到範圍、位置和負責人（阿文）。'
      },
      {
        key: 'patent',
        shortLabel: isEn ? 'Patent Request' : '專利申報',
        name: isEn ? 'ZnO Annealing Process — Patent Application Request' : 'ZnO 退火製程專利申請申報資料',
        description: isEn
          ? 'The team believes its process improves a longstanding problem with uneven ZnO films. An initial search of related patents found no identical technical approach, so the team decided to submit a patent application request to the IP Office.'
          : '實驗室同仁認為，自研製程改善了長期困擾團隊的 ZnO 薄膜表面不平整問題。初步檢索相關技術的專利後，暫未找到相同的技術手段，因此決定向智財處申報專利申請。',
        evidenceTitle: isEn ? 'Internal Patent Application Request Checklist' : '專利申請申報資料清單',
        evidenceDefaultOpen: true,
        evidenceHighlight: true,
        evidenceHtml: isEn
          ? '<ul><li>Status: Preparing an internal request; no patent application filed.</li><li>Problem, technical approach, and AFM comparison for Z-01–Z-03.</li><li>Initial patent search notes and comparison with related approaches.</li></ul>'
          : '<ul><li>狀態：準備向智財處提出內部申報，尚未正式送件。</li><li>技術問題、解決手段及 Z-01～Z-03 的 AFM 比較摘要。</li><li>初步專利檢索紀錄及相關技術手段比對。</li></ul>',
        tagOptions: [
          { value: 'reproduced', label: isEn ? 'Reproduced from public method' : '依公開方法重做' },
          { value: 'secret', label: isEn ? 'Internal raw research records' : '內部原始實驗紀錄' },
          { value: 'patent_prep', label: isEn ? 'Preparing internal patent request, not filed' : '準備專利申報，尚未正式送件' }
        ],
        tagAnswer: 'patent_prep',
        tagBadgeCls: 'ok',
        folderAnswer: 'application',
        detailLabel: isEn ? 'What should be included in the internal request?' : '向智財處申報時要整理哪些資料？',
        detailOptions: [
          { value: 'structure', label: isEn ? 'Technical and AFM summaries, plus the patent search comparison' : '技術與 AFM 結果摘要，以及專利檢索比對' },
          { value: 'all', label: isEn ? 'Summaries, complete formulations, and raw AFM files' : '摘要、完整配方與 AFM 原始檔' },
          { value: 'calibration', label: isEn ? 'Raw AFM files only' : '只有 AFM 原始檔' }
        ],
        detailAnswer: 'structure',
        detailHint: isEn ? 'Check the technical results and initial patent search records on the request checklist.' : '核對申報清單中的技術結果與初步專利檢索紀錄。',
        summary: isEn ? 'Internal request in preparation; technical approach, Z-01–Z-03 results, and patent search comparison' : '準備向智財處申報，尚未正式送件。內容包含技術手段、Z-01～Z-03 結果與專利檢索比對。',
        feedback: isEn ? 'The internal request and supporting records are cataloged. The search did not establish patentability. Complete formulations and raw files remain controlled.' : '已登記申報狀態、技術結果與檢索比對。初步檢索僅供後續審查參考。完整配方與原始檔仍置於受控資料夾。'
      }
    ];

    const evidenceOpenState = studiesConfig.map((s) => Boolean(s.evidenceDefaultOpen));

    function syncSavedInventoryEntry(studyCfg, studyState) {
      const tagObj = studyCfg.tagOptions.find((t) => t.value === studyState.tag);
      const entry = {
        key: studyCfg.key,
        name: studyCfg.name,
        tagCode: studyState.tag,
        tagLabel: tagObj ? tagObj.label : '',
        badgeCls: studyCfg.tagBadgeCls,
        summary: studyCfg.summary,
        locationCode: studyState.place,
        locationLabel: routes[studyState.place] || '',
        owner: isEn ? 'A-Wen' : '阿文'
      };
      const existingIdx = c.savedInventory.findIndex((it) => it.key === studyCfg.key);
      if (existingIdx >= 0) {
        c.savedInventory[existingIdx] = entry;
      } else {
        c.savedInventory.push(entry);
      }
    }

    function renderOrganize(resetScroll = false) {
      const prevScrollTop = body ? body.scrollTop : 0;

      // Summary view once all 4 items are organized
      if (c.organizeCompleted) {
        body.innerHTML = `
          <div class="inline-ok-box" style="margin-bottom:10px; font-size:12.5px; line-height:1.55;">
            ✅ <strong>${isEn ? 'StarSky Project R&D Records Inventory (All 3 Records Saved)' : '星空計畫研發資料清單（三份資料皆已整理存檔）'}</strong><br>
            ${isEn
              ? 'Each record notes its classification, source/scope/filing boundary, controlled location, and owner (A-Wen).'
              : '三份資料皆已依來源、範圍、送件界線與存放位置完成登記，負責人為阿文。'}
          </div>

          <div class="pc-card" style="margin-bottom:8px;">
            <h3 style="margin:0 0 6px;">📋 ${isEn ? 'Saved Inventory Records' : '已存檔的清單內容'}</h3>
            ${renderCh4SavedInventoryTable(c.savedInventory, isEn)}
          </div>

          <details class="ch4-evidence">
            <summary>📓 ${isEn ? 'View Lab Notebook (Optional Practice)' : '展開查看：實驗筆記（選做練習）'}</summary>
            ${renderCh4LabNotebookTable(c, isEn)}
          </details>

          <div style="margin-top:12px;">
            <button class="pixel-btn primary" id="btn-ch4-pc-done" type="button" style="width:100%; font-weight:700; padding:8px 0;">
              ${!state.handoverDone
                ? (isEn ? '🏆 Records Organized — Proceed to Handover & Clear ▶' : '🏆 資料整理分類完成，前往交班過關 ▶')
                : (isEn ? 'Close Window ▶' : '關閉視窗 ▶')}
            </button>
          </div>
        `;

        $('btn-ch4-pc-done').onclick = () => {
          window.BS.Audio.confirm();
          closeAllModals();
          if (!state.handoverDone && callbacks && callbacks.onAllSaved) {
            callbacks.onAllSaved();
          }
        };

        if (body) body.scrollTop = resetScroll ? 0 : prevScrollTop;
        return;
      }

      // Active study card (1..4)
      let idx = c.currentStudyIdx || 0;
      if (idx < 0) idx = 0;
      if (idx >= studiesConfig.length) idx = studiesConfig.length - 1;
      const cfg = studiesConfig[idx];
      const st = c.studies[cfg.key];
      const classificationCorrect = st.tag === cfg.tagAnswer;

      const pillsHtml = `
        <div class="ch4-step-pills">
          ${studiesConfig.map((s, i) => {
            const done = c.studies[s.key].saved;
            return `<span class="ch4-step-pill ${done ? 'done' : (i === idx ? 'active' : '')}">${done ? '✓ ' : ''}${i + 1}. ${s.shortLabel}</span>`;
          }).join('')}
        </div>
      `;

      const feedbackHtml = st.feedback
        ? `<div class="${st.isCorrect ? 'inline-ok-box' : 'inline-warning-box'}" style="margin:10px 0; font-size:12.5px; line-height:1.55;">
            <strong>${st.isCorrect ? '✅ ' : '⚠ '}</strong>${st.feedback}
          </div>`
        : '';

      let actionBtnHtml = '';
      if (st.saved) {
        if (idx + 1 < studiesConfig.length) {
          actionBtnHtml = `
            <div style="margin-top:10px;">
              <button class="pixel-btn primary" id="btn-ch4-next-study" type="button" style="width:100%; font-weight:700;">
                ${isEn ? `Next Record (${idx + 2} / ${studiesConfig.length}) ▶` : `下一份資料（${idx + 2} / ${studiesConfig.length}） ▶`}
              </button>
            </div>
          `;
        } else {
          actionBtnHtml = `
            <div style="margin-top:10px;">
              <button class="pixel-btn primary" id="btn-ch4-finish-organize" type="button" style="width:100%; font-weight:700;">
                ${isEn ? '✅ Review Saved 3-Record Inventory ▶' : '✅ 檢視已儲存的 3 筆完整清單 ▶'}
              </button>
            </div>
          `;
        }
      } else {
        actionBtnHtml = `
          <div style="margin-top:12px;">
            <button class="pixel-btn primary" id="btn-ch4-save-study" type="button" style="width:100%; font-weight:700; padding:8px 0;">
              💾 ${isEn ? 'Save This Inventory Entry' : '儲存這筆紀錄'}
            </button>
          </div>
        `;
      }

      body.innerHTML = `
        ${pillsHtml}
        <div class="pc-card" style="margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
            <h3 style="margin:0;">📄 ${cfg.name}</h3>
            <span class="status-badge ${st.saved ? 'ok' : 'warn'}">${isEn ? `Record ${idx + 1}/${studiesConfig.length}` : `資料 ${idx + 1}／${studiesConfig.length}`}</span>
          </div>
          <p style="font-size:12.5px; color:#334155; line-height:1.55; margin:0 0 8px;">${cfg.description}</p>

          <details class="ch4-evidence ${cfg.evidenceHighlight ? 'highlight' : ''}" id="ch4-study-evidence" ${evidenceOpenState[idx] ? 'open' : ''}>
            <summary>${cfg.evidenceTitle}</summary>
            ${cfg.evidenceHtml}
            ${["baseline", "optimization"].includes(cfg.key) ? c.annealingResults
              .filter((run, index) => (index === 0) === (cfg.key === "baseline"))
              .map(run => `<p>${run.id} · Mg ${run.magnesium} mol% · ${run.temperature} °C · ${run.minutes} ${isEn ? "min · simulated AFM Rq" : "分鐘 · 模擬 AFM 粗糙度 Rq"} ${run.rq} nm</p>`).join("") : ""}
          </details>

          <div class="ch4-field-group">
            <div class="ch4-field-label">1. ${isEn ? 'How should this record be classified?' : '這份資料屬於哪一類？'}</div>
            <div class="ch4-choice-list">
              ${cfg.tagOptions.map((opt) => `<button class="pixel-btn ch4-choice-btn ${st.tag === opt.value ? 'selected' : ''}" data-study-field="tag" data-val="${opt.value}" type="button" ${st.saved ? 'disabled' : ''}>${st.tag === opt.value ? '● ' : '○ '}${opt.label}</button>`).join('')}
            </div>
          </div>

          ${classificationCorrect ? `<div class="ch4-field-group">
            <div class="ch4-field-label">2. ${isEn ? 'Where should it be stored?' : '應存放在哪裡？'}</div>
            <div class="ch4-choice-list">
              ${folderOptions.map((opt) => `<button class="pixel-btn ch4-choice-btn ${st.place === opt.value ? 'selected' : ''}" data-study-field="place" data-val="${opt.value}" type="button" ${st.saved ? 'disabled' : ''}>${st.place === opt.value ? '● ' : '○ '}${opt.label}</button>`).join('')}
            </div>
          </div>

          <div class="ch4-field-group">
            <div class="ch4-field-label">3. ${cfg.detailLabel}</div>
            <div class="ch4-choice-list">
              ${cfg.detailOptions.map((opt) => `<button class="pixel-btn ch4-choice-btn ${st.detail === opt.value ? 'selected' : ''}" data-study-field="detail" data-val="${opt.value}" type="button" ${st.saved ? 'disabled' : ''}>${st.detail === opt.value ? '● ' : '○ '}${opt.label}</button>`).join('')}
            </div>
          </div>

          ` : ""}

          ${feedbackHtml}
          ${actionBtnHtml}
        </div>
      `;

      const evEl = $('ch4-study-evidence');
      if (evEl) {
        evEl.addEventListener('toggle', () => {
          evidenceOpenState[idx] = evEl.open;
        });
      }

      body.querySelectorAll('[data-study-field]').forEach((btn) => {
        btn.onclick = () => {
          const field = btn.getAttribute('data-study-field');
          const val = btn.getAttribute('data-val');
          st[field] = val;
          st.feedback = "";
          window.BS.Audio.select();
          renderOrganize(false);
        };
      });

      if ($('btn-ch4-save-study')) {
        $('btn-ch4-save-study').onclick = () => {
          if (!st.tag) {
            st.isCorrect = false;
            st.feedback = isEn ? 'Please select how this record should be classified.' : '請先選擇「這份資料屬於哪一類？」。';
            window.BS.Audio.alert();
            renderOrganize(false);
            return;
          }
          if (st.tag !== cfg.tagAnswer) {
            st.isCorrect = false;
            st.feedback = isEn
              ? 'Inspect the file summary above and check its source, purpose, or patent filing status before choosing.'
              : '先看上方檔案摘要（或打開擬送件清單），再核對它的來源、用途或送件狀態。';
            window.BS.Audio.alert();
            renderOrganize(false);
            return;
          }
          if (!st.place) {
            st.isCorrect = false;
            st.feedback = isEn ? 'Please select where this record should be stored.' : '請先選擇「應存放在哪裡？」。';
            window.BS.Audio.alert();
            renderOrganize(false);
            return;
          }
          if (st.place !== cfg.folderAnswer) {
            st.isCorrect = false;
            st.feedback = isEn
              ? 'Choose the storage area matching this record\'s actual purpose. One project can use distinct folders for general logs, controlled R&D, and patent filings.'
              : '依這份資料的實際用途選位置。同一個專案可以有不同的存放區（一般紀錄、受控資料夾、申請文件區）。';
            window.BS.Audio.alert();
            renderOrganize(false);
            return;
          }
          if (!st.detail) {
            st.isCorrect = false;
            st.feedback = isEn ? `Please answer "${cfg.detailLabel}".` : `請先選擇「${cfg.detailLabel}」。`;
            window.BS.Audio.alert();
            renderOrganize(false);
            return;
          }
          if (st.detail !== cfg.detailAnswer) {
            st.isCorrect = false;
            st.feedback = cfg.detailHint;
            window.BS.Audio.alert();
            renderOrganize(false);
            return;
          }

          st.saved = true;
          st.isCorrect = true;
          st.feedback = cfg.feedback;
          syncSavedInventoryEntry(cfg, st);
          window.BS.Audio.success();
          if (callbacks && callbacks.onUpdate) callbacks.onUpdate();
          renderOrganize(false);
        };
      }

      if ($('btn-ch4-next-study')) {
        $('btn-ch4-next-study').onclick = () => {
          window.BS.Audio.select();
          c.currentStudyIdx = idx + 1;
          renderOrganize(true);
        };
      }

      if ($('btn-ch4-finish-organize')) {
        $('btn-ch4-finish-organize').onclick = () => {
          c.organizeCompleted = true;
          window.BS.Audio.confirm();
          if (callbacks && callbacks.onUpdate) callbacks.onUpdate();
          renderOrganize(true);
        };
      }

      if (body) body.scrollTop = resetScroll ? 0 : prevScrollTop;
    }

    renderOrganize(true);
  }

  // ===== Chapter 4 (Internal 4): Step 4 — Technical Inventory Audit with Xiao-Qing =====
  function openCh4AuditModal(state, callbacks) {
    activeModal = 'lookup';
    $('lookup-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const c = state.ch4;
    const body = $('lookup-body');
    const titleEl = $('lookup-title');
    if (titleEl) {
      titleEl.textContent = isEn
        ? '📋 Later · Technical Audit with Xiao-Qing'
        : '📋 一段時間後 · 與小晴進行技術盤點';
    }

    const baselineName = isEn ? 'Baseline Measurement (Public Method)' : '依公開方法重做的基準量測';
    const optName = isEn ? 'Annealing Condition Optimization Log' : '退火條件優化紀錄';
    const tuningName = isEn ? 'Device Calibration Log' : '裝置調校紀錄';
    const patentName = isEn ? 'Annealing Device Patent Application Data' : '退火裝置專利申請資料';

    const auditQuestions = [
      {
        key: 'q1',
        prompt: isEn
          ? 'Which record was reproduced from a public method, and where is its basis?'
          : '哪份資料是依公開方法重做的？我們要查哪一筆作為依據？',
        options: [
          { value: 'optimization', label: optName },
          { value: 'baseline', label: baselineName },
          { value: 'tuning', label: tuningName }
        ],
        answer: 'baseline',
        highlightDrawer: 'both',
        hint: isEn
          ? 'Open "Your Saved R&D Records Inventory" or "Lab Notebook (M-01)" above, and find the record tagged as reproduced from a public method with tutorial source and ID M-01.'
          : '請展開上方的「你親手整理的研發資料清單」或「實驗筆記（M-01）」，找出標記為「依公開方法重做」、記下公開教學章節與實驗編號 M-01 的那一筆紀錄再重選！',
        success: isEn
          ? 'From M-01 and the saved inventory entry, we can trace the exact public tutorial cited and clearly explain how this run was done.'
          : '從 M-01 與清單紀錄就能追到引用的公開教學來源，盤點時能清楚說出這一輪是怎麼做的。'
      },
      {
        key: 'q2',
        prompt: isEn
          ? 'Which record lets us trace the team\'s unpublished condition optimization trials managed as trade secrets?'
          : '哪份資料可以查到團隊未公開、列為營業秘密管理的各輪條件試驗？',
        options: [
          { value: 'tuning', label: tuningName },
          { value: 'patent', label: patentName },
          { value: 'optimization', label: optName }
        ],
        answer: 'optimization',
        highlightDrawer: 'inv',
        hint: isEn
          ? 'Open "Your Saved R&D Records Inventory" above and look for the trade-secret entry whose scope covers all condition trials (M-02–M-04), raw readings, comparison charts, and adopted settings.'
          : '請展開上方的「你親手整理的研發資料清單」，查看標記為「團隊自研，列為營業秘密管理」且範圍包含「各輪試驗、原始讀數、比較圖及採用設定」的那一筆紀錄！',
        success: isEn
          ? 'From the inventory we can locate the controlled folder and owner A-Wen, and trace every run\'s raw readings via experiment IDs.'
          : '從清單可以找到受控資料夾位置，也能請負責人阿文協助透過實驗編號查每一輪原始讀數。'
      },
      {
        key: 'q3',
        prompt: isEn
          ? 'According to your filing records, what scope was actually submitted for the measurement device patent?'
          : '根據送件紀錄，退火裝置實際送件申請專利的範圍有哪些？',
        options: [
          { value: 'device', label: isEn ? 'Device structure and operating principle' : '裝置結構與運作原理' },
          { value: 'full', label: isEn ? 'Device structure, principle, and internal calibration steps' : '裝置結構、原理與內部校準步驟' },
          { value: 'pending', label: isEn ? 'Not yet filed' : '尚未送件' }
        ],
        answer: 'device',
        highlightDrawer: 'inv',
        hint: isEn
          ? 'Open "Your Saved R&D Records Inventory" above and compare the filed scope of "Annealing Device Patent Application Data" against the separate note on "Device Calibration Log".'
          : '請展開上方的「你親手整理的研發資料清單」，對照「退火裝置專利申請資料」記下的送件範圍，以及「裝置調校紀錄」裡未納入專利申請的註記！',
        success: isEn
          ? 'Verified: device structure and operating principle were filed (not yet published), while internal calibration steps are separately registered and controlled.'
          : '查到裝置結構與運作原理已送件（尚未公開），也確認內部校準步驟另有一筆受控紀錄，保護界線一清二楚。'
      }
    ];

    let invOpen = false;
    let nbOpen = false;
    let highlightTarget = '';

    function renderAudit(resetScroll = false) {
      const prevScrollTop = body ? body.scrollTop : 0;
      let idx = c.currentAuditIdx || 0;
      if (idx < 0) idx = 0;
      if (idx >= auditQuestions.length) idx = auditQuestions.length - 1;
      const q = auditQuestions[idx];
      const ansState = c.auditAnswers[q.key];

      const pillsHtml = `
        <div class="ch4-step-pills">
          ${auditQuestions.map((item, i) => {
            const done = c.auditAnswers[item.key].correct;
            return `<span class="ch4-step-pill ${done ? 'done' : (i === idx ? 'active' : '')}">${done ? '✓ ' : ''}${isEn ? `Audit ${i + 1}` : `盤點 ${i + 1}`}</span>`;
          }).join('')}
        </div>
      `;

      const feedbackHtml = ansState.feedback
        ? `<div class="${ansState.correct ? 'inline-ok-box' : 'inline-warning-box'}" style="margin:10px 0; font-size:12.5px; line-height:1.55;">
            <strong>${ansState.correct ? '✅ ' : '⚠ '}</strong>${ansState.feedback}
          </div>`
        : '';

      let nextBtnHtml = '';
      if (ansState.correct) {
        if (idx + 1 < auditQuestions.length) {
          nextBtnHtml = `
            <div style="margin-top:10px;">
              <button class="pixel-btn primary" id="btn-ch4-audit-next" type="button" style="width:100%; font-weight:700;">
                ${isEn ? `Next Audit Question (${idx + 2} / 3) ▶` : `下一題盤點（${idx + 2} / 3） ▶`}
              </button>
            </div>
          `;
        } else {
          nextBtnHtml = `
            <div style="margin-top:10px;">
              <button class="pixel-btn primary" id="btn-ch4-audit-done" type="button" style="width:100%; font-weight:700;">
                ${isEn ? '✅ Complete Technical Audit with Xiao-Qing ▶' : '✅ 完成技術盤點，聽小晴總結 ▶'}
              </button>
            </div>
          `;
        }
      }

      const invCls = 'ch4-evidence' + ((highlightTarget === 'inv' || highlightTarget === 'both') ? ' highlight' : '');
      const nbCls = 'ch4-evidence' + ((highlightTarget === 'nb' || highlightTarget === 'both') ? ' highlight' : '');

      body.innerHTML = `
        ${pillsHtml}
        <div class="ch4-audit-quote">
          <strong>${isEn ? 'Xiao-Qing:' : '小晴：'}</strong>
          ${isEn
            ? 'I want to verify Project StarSky using the records you organized earlier. Open your saved records below and help me locate the basis!'
            : '我想用你們之前留下的紀錄核對星空計畫。請打開下面親手整理的紀錄，幫我找出對應依據吧！'}
        </div>

        <details class="${invCls}" id="ch4-audit-inv" ${invOpen ? 'open' : ''}>
          <summary>📂 ${isEn ? `Open Your Saved R&D Records Inventory (${c.savedInventory.length} Entries)` : `展開查看：你親手整理的研發資料清單（共 ${c.savedInventory.length} 筆）`}</summary>
          ${renderCh4SavedInventoryTable(c.savedInventory, isEn)}
        </details>

        <details class="${nbCls}" id="ch4-audit-nb" ${nbOpen ? 'open' : ''}>
          <summary>📓 ${isEn ? 'Open Your Completed Lab Notebook (M-01–M-04)' : '展開查看：你補齊的實驗筆記（M-01～M-04）'}</summary>
          ${renderCh4LabNotebookTable(c, isEn)}
        </details>

        <div class="pc-card" style="margin-top:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
            <h3 style="margin:0;">🔍 ${isEn ? `Audit Check ${idx + 1} / 3` : `盤點核對 ${idx + 1}／3`}</h3>
            <span class="status-badge ${ansState.correct ? 'ok' : 'warn'}">${idx + 1} / 3</span>
          </div>
          <div class="ch4-field-label" style="margin-top:4px;">${q.prompt}</div>
          <div class="ch4-choice-list">
            ${q.options.map((opt) => {
              let cls = 'pixel-btn ch4-choice-btn';
              if (ansState.choice === opt.value) {
                cls += opt.value === q.answer ? ' primary' : ' danger';
              }
              return `<button class="${cls}" data-audit-opt="${opt.value}" type="button" ${ansState.correct ? 'disabled' : ''}>${opt.label}</button>`;
            }).join('')}
          </div>
          ${feedbackHtml}
          ${nextBtnHtml}
        </div>
      `;

      const invEl = $('ch4-audit-inv');
      if (invEl) invEl.addEventListener('toggle', () => { invOpen = invEl.open; });
      const nbEl = $('ch4-audit-nb');
      if (nbEl) nbEl.addEventListener('toggle', () => { nbOpen = nbEl.open; });

      body.querySelectorAll('[data-audit-opt]').forEach((btn) => {
        btn.onclick = () => {
          const val = btn.getAttribute('data-audit-opt');
          ansState.choice = val;
          if (val === q.answer) {
            ansState.correct = true;
            ansState.feedback = q.success;
            highlightTarget = '';
            window.BS.Audio.success();
          } else {
            ansState.correct = false;
            ansState.feedback = q.hint;
            highlightTarget = q.highlightDrawer || 'inv';
            window.BS.Audio.alert();
          }
          renderAudit(false);
        };
      });

      if ($('btn-ch4-audit-next')) {
        $('btn-ch4-audit-next').onclick = () => {
          window.BS.Audio.select();
          highlightTarget = '';
          c.currentAuditIdx = idx + 1;
          renderAudit(true);
        };
      }

      if ($('btn-ch4-audit-done')) {
        $('btn-ch4-audit-done').onclick = () => {
          c.auditCompleted = true;
          c.stage = 'audit_done';
          window.BS.Audio.confirm();
          closeAllModals();
          if (callbacks && callbacks.onComplete) callbacks.onComplete();
        };
      }

      if (body) body.scrollTop = resetScroll ? 0 : prevScrollTop;
    }

    renderAudit(true);
  }

  const openRecordModal = openChecklistModal;
  const openLookupModal = openDataCardsModal;

  // ===== Chapter 3 (Internal 5): Document Marking & Layout Preview System =====
  function openMarkingModal(state, callbacks) {
    activeModal = 'marking';
    $('marking-modal').classList.remove('hidden');

    const c = state.ch5;
    let activeDocIdx = c.currentDocIdx || 0;
    let lastRenderedDocIdx = -1;

    function render(forceScrollTop = false) {
      const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
      const body = $('marking-body');
      const isDocChanged = (lastRenderedDocIdx !== activeDocIdx) || forceScrollTop;
      const prevScrollTop = (!isDocChanged && body) ? body.scrollTop : 0;
      lastRenderedDocIdx = activeDocIdx;
      const doc = c.docs[activeDocIdx];
      const allCompleted = c.markingCompleted;

      const title = (isEn && doc.title_en) ? doc.title_en : doc.title;
      const typeTag = (isEn && doc.typeTag_en) ? doc.typeTag_en : doc.typeTag;
      const source = (isEn && doc.source_en) ? doc.source_en : doc.source;
      const content = (isEn && doc.content_en) ? doc.content_en : doc.content;
      const purpose = (isEn && doc.purpose_en) ? doc.purpose_en : doc.purpose;
      const placementHint = (isEn && doc.placementHint_en) ? doc.placementHint_en : doc.placementHint;
      const feedback = (isEn && doc.feedback_en) ? doc.feedback_en : doc.feedback;
      const preview = (isEn && doc.previewDetails_en) ? doc.previewDetails_en : doc.previewDetails;

      const tabsHtml = c.docs
        .map((d, idx) => {
          const isActive = idx === activeDocIdx;
          const statusText = d.isCorrect
            ? (isEn ? '✓ Completed' : '✓ 已完成')
            : d.chosenMarking
            ? (isEn ? '✕ Fix needed' : '✕ 待修正')
            : (isEn ? 'Unlabeled' : '未標示');
          const badgeCls = d.isCorrect ? 'ok' : d.chosenMarking ? 'warn' : '';
          const tabLabel = (isEn && d.title_en) ? d.title_en.split(':')[0] : d.title.split('：')[0];
          return `
            <button class="marking-tab-btn ${isActive ? 'active' : ''}" data-idx="${idx}" type="button">
              <span>${tabLabel}</span>
              <span class="badge-status ${badgeCls}">${statusText}</span>
            </button>
          `;
        })
        .join('');

      // Preview Content Generation
      let previewHtml = '';
      if (doc.id === 'poster') {
        const isConf = doc.chosenMarking === 'confidential';
        previewHtml = `
          <div class="poster-sim-card">
            ${isConf ? `<div class="slide-stamp-tag">⚠ ${isEn ? 'MISMARKED: CONFIDENTIAL' : '誤標機密 CONFIDENTIAL'}</div>` : ''}
            <div class="poster-sim-title">${preview.heading}</div>
            <div class="poster-sim-details">
              ${preview.sub}<br>
              ${isEn ? 'Agenda: R&D Highlights, Technical Discussions, Academic Exchange' : '議程：研發成果分享、專題報告、技術諮詢與產學合作交流'}
            </div>
            <div class="poster-sim-tag">${isConf ? (isEn ? 'Marked Confidential (Cannot be posted publicly)' : '已加上機密標籤（可能無法公開張貼）') : (isEn ? 'Public Promotional Edition' : '公開宣傳版（適合對外張貼與推廣）')}</div>
          </div>
        `;
      } else if (doc.id === 'slides') {
        const isConf = doc.chosenMarking === 'confidential';
        previewHtml = `
          <div class="slide-sim-wrap">
            <div class="slide-card">
              ${isConf ? `<div class="slide-stamp-tag">${isEn ? 'CONFIDENTIAL' : '機密 CONFIDENTIAL'}</div>` : ''}
              <div>
                <div style="font-size:10px; color:#38bdf8; font-weight:700;">${isEn ? '[ Title Cover Slide Preview ]' : '[ 簡報首頁封面預覽 ]'}</div>
                <div class="slide-title-txt">${preview.heading}</div>
                <div class="slide-sub-txt">${preview.sub}</div>
              </div>
              <div style="font-size:10.5px; color:#cbd5e1;">${isEn ? 'Lab Trade Secret Reasonable Safeguards' : '實驗室營業秘密合理保護措施'}</div>
            </div>
            <div class="slide-card">
              <div>
                <div style="font-size:10px; color:#38bdf8; font-weight:700;">${isEn ? '[ Slide Body & Footer Preview ]' : '[ 投影片內頁與頁腳預覽 ]'}</div>
                <div style="font-size:12px; margin-top:8px; color:#e2e8f0; line-height:1.4;">
                  • ${isEn ? 'Temperature compensation curve parameter tuning' : '溫度補償曲線參數調整演算法'}<br>
                  • ${isEn ? 'Key calibration range (undisclosed know-how)' : '關鍵靈敏度校正數值範圍（未公開）'}
                </div>
              </div>
              ${isConf ? `<div class="slide-footer-bar">${preview.footer}</div>` : `<div style="font-size:9.5px; color:#94a3b8; text-align:center;">${isEn ? '(No footer disclaimer)' : '（頁腳未標記警語）'}</div>`}
            </div>
          </div>
        `;
      } else if (doc.id === 'paper') {
        const isConf = doc.chosenMarking === 'confidential';
        previewHtml = `
          <div class="paper-sim-card">
            ${isConf ? `<div class="paper-red-stamp">${preview.stamp}</div>` : `<div style="font-size:11px; color:#71717a; margin-bottom:6px;">${isEn ? '(No Confidential Stamp)' : '（未蓋機密戳印）'}</div>`}
            <div class="paper-heading">${preview.heading}</div>
            <div class="paper-meta-row">${preview.sub}</div>
            <div class="paper-body-sketch">
              ${isEn ? '[ Page 1 / Raw Measurement Log ]' : '[第 1 頁 / 原始圖譜紀錄]'}<br>
              Sample CS-2026-A4: Peak=4.82V, Temp=77K, Baseline Offset=0.12<br>
              ※ ${isEn ? 'Note: Lock in 2F fireproof filing cabinet after use. Maintain clean desk.' : '註記：實體文件閱畢請立即收妥至 2F 防火公文櫃，落實桌面淨空。'}
            </div>
          </div>
        `;
      }

      body.innerHTML = `
        <div class="marking-tabs" id="marking-tabs">${tabsHtml}</div>

        <div class="pc-scroll-hint-bar" id="marking-scroll-hint" role="button" tabindex="0">
          <span class="scroll-arrow">⬇</span>
          <span>${isEn ? 'Scroll down below for labeling decisions and live layout preview' : '請往下捲動進行標示決策與查看即時版面預覽'}</span>
          <span class="scroll-arrow">⬇</span>
        </div>

        <div class="marking-doc-hero">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
            <h3 style="margin:0; font-size:14px; color:#0f172a;">${title}</h3>
            <span class="preview-badge-pill ${doc.isCorrect ? (doc.isConfidential ? 'confidential' : 'public') : ''}">
              ${typeTag}
            </span>
          </div>

          <div class="marking-meta-grid">
            <div class="marking-meta-item">
              <span class="marking-meta-label">${isEn ? 'Document Source' : '文件來源'}</span>
              <span class="marking-meta-val">${source}</span>
            </div>
            <div class="marking-meta-item">
              <span class="marking-meta-label">${isEn ? 'Label Placement' : '標示位置'}</span>
              <span class="marking-meta-val">${doc.isCorrect ? placementHint : (isEn ? 'Revealed after labeling decision' : '完成標示判斷後顯示')}</span>
            </div>
          </div>

          <div>
            <div style="font-size:11.5px; font-weight:700; color:#475569; margin-top:4px;">${isEn ? '📄 Content Review:' : '📄 文件內容檢視：'}</div>
            <div class="marking-text-block">${content}</div>
          </div>

          <div>
            <div style="font-size:11.5px; font-weight:700; color:#475569; margin-top:4px;">${isEn ? '🎯 Intended Purpose:' : '🎯 預計用途：'}</div>
            <div class="marking-text-block" style="background:#f8fafc;">${purpose}</div>
          </div>
        </div>

        <div class="marking-decision-wrap">
          <div class="marking-decision-title">
            <span>${isEn ? '🤔 Decision: Does this document require a "Confidential" label?' : '🤔 決策判斷：這份文件是否需要加上「機密（Confidential）」標示？'}</span>
          </div>

          <div class="marking-btns-row">
            <button class="marking-opt-btn opt-public ${doc.chosenMarking === 'public' ? 'selected' : ''}" id="btn-mark-public" type="button">
              <span>🔘 ${isEn ? 'Mark as 【General / Public】' : '標示為【一般 / 公開 (Public)】'}</span>
              <span class="marking-opt-hint">${isEn ? 'No undisclosed know-how. Keep promotional public layout.' : '無未公開自研 know-how，無須標註機密，維持公開版面'}</span>
            </button>
            <button class="marking-opt-btn opt-confidential ${doc.chosenMarking === 'confidential' ? 'selected' : ''}" id="btn-mark-conf" type="button">
              <span>🔒 ${isEn ? 'Mark as 【Confidential】' : '標示為【機密 (Confidential)】'}</span>
              <span class="marking-opt-hint">${isEn ? 'Contains undisclosed know-how / raw data. Mark conspicuously.' : '含未公開自研技術／原始數據，於顯著位置（封面、頁腳、首頁印記）標密'}</span>
            </button>
          </div>

          ${
            feedback
              ? `
                <div class="marking-feedback-box ${doc.isCorrect ? 'success' : 'error'}">
                  <div>${feedback}</div>
                  ${doc.isCorrect && activeDocIdx < c.docs.length - 1 ? `
                    <div style="margin-top:10px; display:flex; align-items:center; gap:8px;">
                      <button class="pixel-btn primary" id="btn-goto-next-doc" type="button" style="padding:6px 14px; font-size:12px; font-weight:700; cursor:pointer;">
                        👉 ${isEn ? 'Proceed to Next Document' : '前往下一份文件'} (${activeDocIdx + 2}/${c.docs.length}) ▶
                      </button>
                    </div>
                  ` : ''}
                </div>
              `
              : `<div style="font-size:12px; color:#64748b;">${isEn ? 'Select an option above based on content and purpose. Wrong choices receive specific feedback and can be retried immediately!' : '請依內容與用途點選上方選項。若選錯，系統會給予具體回饋並可當場重新選擇！'}</div>`
          }
        </div>

        <div class="preview-box-outer">
          <div class="preview-box-header">
            <span>👁️ ${isEn ? 'Live Layout Preview' : '即時版面預覽效果'}</span>
            <span style="color:#64748b;">${doc.isCorrect ? placementHint : (isEn ? 'Choose a label above to preview' : '請先於上方選擇標示')}</span>
          </div>
          ${previewHtml}
        </div>

        <div class="pc-actions" style="margin-top:14px; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <div style="display:flex; gap:6px;">
            <button class="pixel-btn" id="btn-prev-doc" type="button" ${activeDocIdx === 0 ? 'disabled' : ''}>◀ ${isEn ? 'Prev Doc' : '上一份文件'}</button>
            <button class="pixel-btn" id="btn-next-doc" type="button" ${activeDocIdx === c.docs.length - 1 ? 'disabled' : ''}>${isEn ? 'Next Doc' : '下一份文件'} ▶</button>
          </div>
          <div>
            ${
              allCompleted
                ? `<button class="pixel-btn primary" id="btn-finish-marking" type="button">🎉 ${isEn
                    ? (window.BS.State.isCh5CustodyComplete(state) ? 'All Labeled & Stored! Check In w/ Xiao-Qing ▶' : 'All 3 Labeled! Proceed to Spatial Custody ▶')
                    : (window.BS.State.isCh5CustodyComplete(state) ? '標示與歸位完成！找小晴核對 ▶' : '三份文件標示完成！前往空間歸位保管 ▶')}</button>`
                : `<button class="pixel-btn" id="btn-close-marking-temp" type="button">${isEn ? 'Close Workbench' : '暫時離開工作台'}</button>`
            }
          </div>
        </div>
      `;

      // Event handlers
      Array.from($('marking-tabs').children).forEach((btn) => {
        btn.onclick = () => {
          window.BS.Audio.select();
          activeDocIdx = Number(btn.dataset.idx);
          c.currentDocIdx = activeDocIdx;
          render(true);
        };
      });

      $('btn-mark-public').onclick = () => {
        window.BS.Audio.confirm();
        const res = window.BS.State.setCh5DocMarking(state, activeDocIdx, 'public');
        if (!res.isCorrect) {
          window.BS.Audio.alert();
        }
        if (callbacks && callbacks.onProgress) callbacks.onProgress();
        render(false);
      };

      $('btn-mark-conf').onclick = () => {
        const res = window.BS.State.setCh5DocMarking(state, activeDocIdx, 'confidential');
        if (!res.isCorrect) {
          window.BS.Audio.alert();
        } else if (c.docs[activeDocIdx].id === 'paper') {
          window.BS.Audio.stamp();
        } else {
          window.BS.Audio.confirm();
        }
        if (callbacks && callbacks.onProgress) callbacks.onProgress();
        render(false);
      };

      if ($('btn-goto-next-doc')) {
        $('btn-goto-next-doc').onclick = () => {
          if (activeDocIdx < c.docs.length - 1) {
            window.BS.Audio.select();
            activeDocIdx++;
            c.currentDocIdx = activeDocIdx;
            render(true);
          }
        };
      }

      if ($('btn-prev-doc')) {
        $('btn-prev-doc').onclick = () => {
          if (activeDocIdx > 0) {
            window.BS.Audio.select();
            activeDocIdx--;
            c.currentDocIdx = activeDocIdx;
            render(true);
          }
        };
      }

      if ($('btn-next-doc')) {
        $('btn-next-doc').onclick = () => {
          if (activeDocIdx < c.docs.length - 1) {
            window.BS.Audio.select();
            activeDocIdx++;
            c.currentDocIdx = activeDocIdx;
            render(true);
          }
        };
      }

      if ($('btn-finish-marking')) {
        $('btn-finish-marking').onclick = () => {
          window.BS.Audio.confirm();
          closeAllModals();
          if (callbacks && callbacks.onCompleted) {
            callbacks.onCompleted();
          }
        };
      }

      if ($('btn-close-marking-temp')) {
        $('btn-close-marking-temp').onclick = () => {
          window.BS.Audio.cancel();
          closeAllModals();
        };
      }

      if ($('marking-scroll-hint')) {
        $('marking-scroll-hint').onclick = () => {
          const dec = body.querySelector('.marking-decision-wrap');
          if (dec) dec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          else body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
        };
      }

      if (body) {
        if (isDocChanged) {
          body.scrollTop = 0;
          requestAnimationFrame(() => {
            if (body) body.scrollTop = 0;
          });
        } else if (prevScrollTop > 0) {
          body.scrollTop = prevScrollTop;
        }
      }
    }

    render();

    $('btn-marking-close').onclick = () => {
      window.BS.Audio.cancel();
      closeAllModals();
    };
  }

  // ===== Field Notes / Clues Modal =====
  function openCluesModal(state) {
    activeModal = 'clues';
    $('clues-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';

    if (state.chapter === 5) {
      const c = state.ch5;
      const d = c.docs;
      const cu = c.custody || {};
      $('clues-title').textContent = isEn
        ? '📋 Chapter 3 Notes — How Should This Document Be Labeled?'
        : '📋 第三章筆記 — 這份文件要怎麼標？（SELECT）';
      $('clues-body').innerHTML = `
        <div class="section-card">
          <h3>🏢 ${isEn ? 'Routine Finalization & Custody Roadmap' : '日常定稿標示與空間歸位路線圖'}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${isEn
              ? '<strong>1. Label Upon Finalization (2F Duty PC)</strong>: Classify 3 newly finalized files (poster, tuning deck, paper log) & preview conspicuous labels.'
              : '<strong>1. 定稿即標（2F 值班電腦）</strong>：檢視本週新定稿的三份文件（活動海報、調校簡報、紙本手稿），判定機密等級並預覽封面／頁腳／紅章。'}</li>
            <li>${isEn
              ? '<strong>2. Matching Spatial Custody (3 Locations)</strong>: Store confidential deck in 2F Duty PC encrypted folder; lock & log stamped paper log in 2F Fireproof Cabinet (near Lead Office); post public poster on 1F Lobby Bulletin Board.'
              : '<strong>2. 標管合一空間歸位（3 處地點）</strong>：機密簡報存入 2F 值班電腦加密資料夾、蓋章紙本鎖入 2F 防火公文櫃（組長室旁）、公開海報張貼至 1F 大廳形象區公布欄。'}</li>
            <li>${isEn
              ? '<strong>3. Verify w/ Xiao-Qing & Handover (2F Office)</strong>: Have downstream colleague Xiao-Qing verify placements & sharing rules, then complete Chapter 3 handover.'
              : '<strong>3. 小晴核對與交班（2F 辦公區）</strong>：請後續領用同事小晴實地確認歸位與授權原則（「標示讓接手人知道怎麼處理，分享前仍要確認對象及權限」），即可完成交班。'}</li>
          </ul>
        </div>

        <div class="section-card">
          <h3>🔍 ${isEn ? 'Labeling & Spatial Storage Progress' : '目前標示與空間歸位進度'}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${d[0].isCorrect ? '✅' : '⬜'} <strong>${isEn ? 'Label 1: Public Event Poster' : '標示一：可公開的活動海報'}</strong>：${d[0].isCorrect ? (isEn ? 'Confirmed as [General / Public]' : '已確認標示為【一般／公開】') : (isEn ? 'Pending labeling' : '尚未確認標示')}</li>
            <li>${d[1].isCorrect ? '✅' : '⬜'} <strong>${isEn ? 'Label 2: Tuning Deck' : '標示二：含未公開調校方法的簡報'}</strong>：${d[1].isCorrect ? (isEn ? 'Marked [Confidential] on cover & footers' : '已標註【機密】於封面與每頁頁腳') : (isEn ? 'Pending labeling' : '尚未確認標示')}</li>
            <li>${d[2].isCorrect ? '✅' : '⬜'} <strong>${isEn ? 'Label 3: Paper Log with Raw Data' : '標示三：含原始數據的紙本手稿'}</strong>：${d[2].isCorrect ? (isEn ? 'Stamped [Confidential] with control number on cover' : '已於首頁加蓋【機密】戳印與管制編號') : (isEn ? 'Pending labeling' : '尚未確認標示')}</li>
            <li>${cu.slidesStored ? '✅' : '⬜'} <strong>${isEn ? 'Custody 1: 2F Duty PC Encrypted Folder' : '歸位一：2F 值班電腦加密受控資料夾'}</strong>：${cu.slidesStored ? (isEn ? 'Confidential deck stored securely' : '機密簡報已存入加密受控資料夾') : (isEn ? 'Pending upload to encrypted folder on 2F PC' : '標示完成後請於 2F 值班電腦存入加密資料夾')}</li>
            <li>${cu.paperLocked ? '✅' : '⬜'} <strong>${isEn ? 'Custody 2: 2F Fireproof Filing Cabinet' : '歸位二：2F 防火公文櫃（組長室旁）'}</strong>：${cu.paperLocked ? (isEn ? 'Paper manuscript locked & logged' : '紙本手稿已上鎖並登錄清冊（桌面淨空）') : (isEn ? 'Pending lock-up at 2F Fireproof Cabinet' : '標示完成後請至 2F 公文櫃上鎖登記')}</li>
            <li>${cu.posterPosted ? '✅' : '⬜'} <strong>${isEn ? 'Custody 3: 1F Lobby Bulletin Board' : '歸位三：1F 大廳形象區公布欄'}</strong>：${cu.posterPosted ? (isEn ? 'Public event poster posted' : '公開活動海報已張貼於 1F 大廳') : (isEn ? 'Pending posting at 1F Lobby Bulletin' : '標示完成後請下樓至 1F 大廳張貼海報')}</li>
            <li>${c.verifiedWithQing ? '✅' : '⬜'} <strong>${isEn ? 'Xiao-Qing Verification' : '小晴領用核對確認'}</strong>：${c.verifiedWithQing ? (isEn ? 'Xiao-Qing confirmed custody; ready for handover!' : '小晴已實地確認保管與分享原則，可隨時交班！') : (isEn ? 'Check in with Xiao-Qing at 2F Office after storage' : '歸位完成後請找 2F 辦公區小晴核對')}</li>
          </ul>
        </div>
      `;
      return;
    }

    if (state.chapter === 4) {
      const c = state.ch4;
      const savedCount = Array.isArray(c.savedInventory) ? c.savedInventory.length : 0;
      const expDone = c.experimentsCompleted || 0;
      $('clues-title').textContent = isEn
        ? '📋 Chapter 4 Notes — R&D Records Organization'
        : '📋 第四章筆記 — 研發資料整理（SELECT）';
      $('clues-body').innerHTML = `
        <div class="section-card">
          <h3>🏢 ${isEn ? 'Chapter 4 Workflow & Experiment ID Guide' : '第四章任務動線與實驗編號說明'}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${isEn
              ? '<strong>Main Step 1 — 2F Annealing Furnace (Z-01–Z-03)</strong>: Talk to A-Wen and run the 3 ZnO:Mg surface-roughness experiments (Z-01 public baseline, Z-02 Mg-doped, Z-03 modified anneal).'
              : '<strong>主線 1｜2F 退火爐（Z-01～Z-03）</strong>：先找阿文討論，完成今日 ZnO:Mg 表面粗糙度三組測試（Z-01 基準組、Z-02 少量摻鎂、Z-03 調整退火）。'}</li>
            <li>${isEn
              ? '<strong>Main Step 2 — 2F Duty PC (3 StarSky Records)</strong>: Organize the 3 records (Z-01 public baseline, Z-02/Z-03 controlled optimization batch, and internal patent request materials).'
              : '<strong>主線 2｜2F 辦公區值班電腦（3 份資料建檔）</strong>：將 Z-01 基準量測、Z-02/Z-03 退火條件優化，與專利內部申報資料分類存放與登記界線，即可完成交班！'}</li>
            <li>${isEn
              ? '<strong>Optional Practice — 2F Lab Notebook (M-01–M-04)</strong>: Earlier film-thickness runs kept on the bench to practice linking M-02 to its raw export and retaining M-03 trial history alongside M-04.'
              : '<strong>選做｜2F 實驗台筆記本（M-01～M-04）</strong>：早期薄膜厚度量測紀錄，可練習以編號將 M-02 連回原始檔，並把關 M-04 寫法與保留 M-03 試錯歷程。'}</li>
          </ul>
        </div>

        <div class="section-card">
          <h3>🔍 ${isEn ? 'Current Progress Status' : '目前進度狀態'}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${expDone >= 3 ? '✅' : '⬜'} <strong>${isEn ? 'Run Z-01–Z-03 at Annealing Furnace' : '完成退火爐 Z-01～Z-03 測試'}</strong>：${expDone >= 3 ? (isEn ? 'Completed all 3 ZnO:Mg annealing runs.' : '已完成 3 組 ZnO:Mg 退火實驗。') : (isEn ? `Completed ${expDone} / 3 runs with A-Wen.` : `目前已完成 ${expDone} / 3 組測試。`)}</li>
            <li>${c.organizeCompleted ? '✅' : '⬜'} <strong>${isEn ? 'Organize 3 Records at Duty PC' : '2F 值班電腦整理 3 份資料'}</strong>：${c.organizeCompleted ? (isEn ? 'All 3 records organized and saved! Ready to clear.' : '三份資料皆已分類登記並存檔，可立即交班過關！') : (isEn ? `Saved ${savedCount} / 3 records at 2F Duty PC.` : `目前已完成 ${savedCount} / 3 筆。`)}</li>
            <li>${c.m02Linked ? '✅' : '⬜'} <strong>${isEn ? 'Optional: Link M-02 Raw Readings' : '選做：找 M-02 第 02 輪原始檔'}</strong>：${c.m02Linked ? (isEn ? 'Linked M-02 to measurement.csv.' : '已連結 M-02 與 量測.csv。') : (isEn ? 'Optional practice at the 2F Lab Notebook.' : '可於 2F 實驗台筆記本核對候選檔案。')}</li>
            <li>${c.m04Saved ? '✅' : '⬜'} <strong>${isEn ? 'Optional: Review M-04 Draft & Keep M-03' : '選做：把關 M-04 筆記與保留 M-03'}</strong>：${c.m04Saved ? (isEn ? 'Saved M-04 concrete settings & raw file; retained M-03.' : '已補齊 M-04 具體數值與原始檔，並保留 M-03。') : (isEn ? 'Optional practice at the 2F Lab Notebook.' : '可於 2F 實驗台筆記本把關 M-04 寫法與 M-03 去留。')}</li>
          </ul>
        </div>

        ${savedCount > 0 ? `
        <div class="section-card">
          <h3>📂 ${isEn ? 'Your Saved Inventory So Far' : '你目前已整理的清單'}</h3>
          ${renderCh4SavedInventoryTable(c.savedInventory, isEn)}
        </div>
        ` : ''}
      `;
      return;
    }

    if (state.chapter === 3) {
      const c = state.ch3;
      const pending = window.BS.State.getCh3PendingItems(state);
      $('clues-title').textContent = isEn
        ? '📋 Chapter 5 Notes — A-Wen\'s Last Day'
        : '📋 第五章筆記 — 阿文的最後一天（SELECT）';
      $('clues-body').innerHTML = `
        <div class="section-card">
          <h3>🏢 ${isEn ? 'Dual-Floor HR Clearance Map (Roles & Responsibilities)' : '雙樓層 HR 離職權責分工路線圖'}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${isEn
              ? '<strong>2F Office (Xiao-An: Offboarding & InfoSec Coordinator)</strong>: Duty PC (4-step permission wizard: grant Xiao-Qing → share Figure A → revoke A-Wen → HR clearance overview), Duty Desk (final sign-off).'
              : '<strong>2F 辦公區（小安：離職／資安窗口）</strong>：值班電腦（4 步驟引導式權限系統：開通小晴 → 圖 A 共用 → 終止原權限 → 離職手續單總覽）、值班桌（最終結案）。'}</li>
            <li>${isEn
              ? '<strong>2F Lab</strong>: A-Wen (transfers his own raw log, then goes to 1F himself for exit formalities), Xiao-Qing (tests opening the file & signs off as successor), Lab PC (path cross-check).'
              : '<strong>2F 實驗區</strong>：阿文（自行移交原始紀錄，完成後會自己下樓至 1F 辦手續）、小晴（實測開啟並簽認接收）、實驗紀錄電腦（對照原位置與接手位置）。'}</li>
            <li>${isEn
              ? '<strong>1F Lobby</strong>: Team Lead A-Ming (exit interview, confidentiality sign-off & Figure A approval; or admin single-file transfer if revoked early), 1F Main Reception (A-Wen returns his badge in person; Xiao-An witnesses & verifies).'
              : '<strong>1F 大門大廳</strong>：阿明組長（離職面談、核簽論文用圖 A 與保密簽署；或提前停權時啟動管理員移交）、1F 接待櫃台（阿文本人親繳門禁卡，小安現場覆核註銷）。'}</li>
          </ul>
        </div>

        <div class="section-card">
          <h3>✅ ${isEn ? `Handover Checklist Status (${pending.length} Items Pending)` : `交接清單目前狀態（剩餘 ${pending.length} 項待辦）`}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${c.rawLogLocation === 'project' ? '✅' : '⬜'} <strong>${isEn ? 'Raw Log Transfer' : '原始紀錄移交'}</strong>：<code>${c.rawLogName}</code>（${c.rawLogLocation === 'project' ? (isEn ? 'Transferred to project folder' : '已移交至專案指定位置') : (isEn ? 'Still in A-Wen personal workspace' : '仍在阿文個人工作區')}）</li>
            <li>${c.qingHasProjectAccess ? '✅' : '⬜'} <strong>${isEn ? 'Xiao-Qing Project Access' : '小晴專案存取權限'}</strong>：${c.qingHasProjectAccess ? (isEn ? 'Activated' : '已開通') : (isEn ? 'Pending activation at 2F Duty PC' : '尚未於 2F 值班電腦開通')}</li>
            <li>${c.qingConfirmedOpen ? '✅' : '⬜'} <strong>${isEn ? 'Xiao-Qing Tested Opening' : '小晴親自確認開啟'}</strong>：${c.qingConfirmedOpen ? (isEn ? 'Confirmed' : '小晴已確認接收') : (isEn ? 'Visit 2F Lab to have Xiao-Qing test opening' : '請到 2F 實驗區找小晴實測確認')}</li>
            <li>${c.clues.mingConfirmedScope ? '✅' : '⬜'} <strong>${isEn ? '1F Team Lead Approved Scope' : '1F 阿明組長核定範圍'}</strong>：${c.clues.mingConfirmedScope ? (isEn ? 'Figure A only · approved Viewer · manuscript revisions' : '僅會議用摘要圖 A・指定帳號檢視・論文修訂') : (isEn ? 'Consult 1F Team Lead A-Ming downstairs' : '請下樓找 1F 阿明組長確認')}</li>
            <li>${c.awenOrigAccess === 'revoked' ? '✅' : '⬜'} <strong>${isEn ? 'Terminate A-Wen Original Access' : '終止阿文原專案權限'}</strong>：${c.awenOrigAccess === 'revoked' ? (isEn ? 'Terminated' : '已終止') : (isEn ? '🚨 Still Open!' : '🚨 仍開放中！')}</li>
            <li>${c.awenPaperGrant ? '✅' : '⬜'} <strong>${isEn ? 'Configure Figure A Grant' : '設定圖 A 受限制共用'}</strong>：${c.awenPaperGrant ? (isEn ? 'Figure A shared (Restricted · Viewer)' : '圖 A 已完成受限制共用') : (isEn ? 'Not yet configured' : '尚未設定')}</li>
            <li>${c.badgeReturned ? '✅' : '⬜'} <strong>${isEn ? '1F Badge Return (In Person)' : '1F 實體門禁卡本人親繳覆核'}</strong>：${c.badgeReturned ? (isEn ? 'Witnessed & logged at 1F Desk' : '已於 1F 櫃台見證阿文親繳並覆核') : (isEn ? 'Visit 1F Main Reception Desk downstairs' : '請下樓至 1F 大門接待櫃台覆核')}</li>
            <li>${c.ndaRemindedToAwen ? '✅' : '⬜'} <strong>${isEn ? 'Exit Confidentiality Sign-off' : '離職面談與保密簽署覆核'}</strong>：${c.ndaRemindedToAwen ? (isEn ? 'Verified with A-Ming / A-Wen' : '已覆核阿文離職保密確認簽署') : (isEn ? 'Verify with Lead A-Ming or A-Wen on 1F' : '請於 1F 找阿明組長或阿文覆核')}</li>
          </ul>
        </div>
      `;
      return;
    }

    if (state.chapter === 2) {
      const c = state.ch2;
      const wv = window.BS.State.getWorkingVersion(state);
      const workingName = window.BS.State.getVersionDisplayFilename(wv, isEn);
      const workingStatus = window.BS.State.getVersionDisplayStatus(wv.status, isEn);
      $('clues-title').textContent = isEn ? '📋 Chapter 2 Notes & Poster Progress' : '📋 第二章筆記與海報進度';
      $('clues-body').innerHTML = `
        <div class="section-card">
          <h3>📌 ${isEn ? 'Chapter 2 "Night Before Submission" Tasks' : '第二章「投稿前一晚」待辦'}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${isEn
              ? '<strong>Office PC (Poster Draft)</strong>: Inspect 3 figures, compare version diffs, replace Fig 2 & remove Fig 3, then submit for review.'
              : '<strong>辦公區電腦（海報草稿）</strong>：檢視三張示意圖、完成圖片整理（替換圖二、移除圖三）並送交阿明組長核准後提交。'}</li>
            <li><strong>${isEn ? 'Working Version' : '目前作業版本'}</strong>：<code>${workingName}</code>（${workingStatus}）</li>
            <li><strong>${isEn ? 'Submission Progress' : '投稿進度'}</strong>：${
              c.outcome === 'in_progress'
                ? c.pendingReviewVersionId
                  ? (isEn ? 'Submitted for review; consult Team Lead A-Ming in Office' : '已送審，請找辦公區阿明組長確認核准')
                  : (isEn ? 'Reviewing (Organize figures, replace Fig 2 & remove Fig 3, then send for review)' : '審閱整理中（請替換圖二並移除圖三，送交組長審核）')
                : c.outcome === 'submitted_approved'
                ? (isEn ? '✅ Submitted approved version; return to Duty Desk for handover' : '✅ 已提交核准版本，請回值班桌填寫交班紀錄')
                : c.outcome === 'deferred'
                ? (isEn ? '⏸ Deferred submission; return to Duty Desk for handover' : '⏸ 已決定暫緩投稿，請回值班桌填寫交班紀錄')
                : c.contactedOrganizer && c.reportedToLead
                ? (isEn ? '🚒 Contacted organizer & reported to Team Lead A-Ming; return to Duty Desk for handover' : '🚒 誤傳已聯絡主辦方並回報阿明組長（公開狀態待確認），可回值班桌交班')
                : (isEn ? '🚨 Unconfirmed version uploaded! Return to PC to contact organizer and report to Team Lead A-Ming' : '🚨 誤傳未確認版本！請回電腦聯絡主辦方並找阿明組長回報')
            }</li>
          </ul>
        </div>

        <div class="section-card">
          <h3>🔍 ${isEn ? 'Gathered Clues' : '已掌握的線索'}</h3>
          <ul style="margin:6px 0 0; padding-left:18px;">
            <li>${c.openedPoster ? '✅' : '⬜'} <strong>${isEn ? 'Inspect Poster Draft' : '檢視海報草稿'}</strong>：${c.openedPoster ? (isEn ? 'Inspected 3 figures (Fig 1 public, Fig 2 pending check, Fig 3 involves patent).' : '已檢視三張示意圖（圖一可公開、圖二待確認、圖三涉及專利安排）。') : (isEn ? 'Pending PC inspection of poster draft.' : '尚未開啟辦公區電腦查看海報草稿。')}</li>
            <li>${c.clues.wenExplainedFig2 ? '✅' : '⬜'} <strong>${isEn ? 'A-Wen at Lab' : '實驗區的阿文'}</strong>：${c.clues.wenExplainedFig2 ? (isEn ? 'Fig 2 used in prior collab meeting; replacement figure obtained and unlocked on PC.' : '確認圖二原用於上次合作會議，已取得可送審替代圖（電腦已解鎖替換）。') : (isEn ? 'Ask A-Wen at Lab regarding Fig 2 origin and replacement.' : '尚未找實驗區的阿文詢問圖二來源與替代圖。')}</li>
            <li>${c.clues.mingExplainedRules ? '✅' : '⬜'} <strong>${isEn ? 'Team Lead A-Ming (Public & Patent)' : '辦公區的阿明組長（公開與專利）'}</strong>：${c.clues.mingExplainedRules ? (isEn ? 'Collab meeting figures need public release clearance; Fig 3 patent publication timing pending, remove or defer.' : '確認合作會議圖未確認公開授權不可直接放海報；圖三專利公開時點待確認，可先移除或暫緩投稿。') : (isEn ? 'Ask Team Lead A-Ming: "Which figure can be used now?".' : '尚未詢問辦公區阿明組長「現在哪張圖能用？」。')}</li>
            <li>${c.clues.mingExplainedVersion ? '✅' : '⬜'} <strong>${isEn ? 'Version Approval Procedure' : '版本確認流程'}</strong>：${c.clues.mingExplainedVersion ? (isEn ? 'Approval binds to exact reviewed version; edits require re-review; verify filename before upload.' : '核准綁定當時送審版本，核准後若再編輯須重新確認，上傳前須核對檔名。') : (isEn ? 'Ask Team Lead A-Ming which figures are safe to use.' : '詢問阿明組長「現在哪張圖能用？」時會一併說明。')}</li>
          </ul>
        </div>
      `;
      return;
    }

    $('clues-title').textContent = isEn ? '📋 Chapter 1 Duty Notes & Progress' : '📋 第一章值班筆記與進度';
    const c = state.clues;
    const l = state.labItems;
    const e = state.email;
    const v = state.visitor;

    $('clues-body').innerHTML = `
      <div class="section-card">
        <h3>📌 ${isEn ? 'Today\'s Duty Tasks (Any Order)' : '今日值班待辦（可任意順序處理）'}</h3>
        <ul style="margin:6px 0 0; padding-left:18px;">
          <li><strong>${isEn ? 'Partner Email (Duty PC)' : '合作方來信（辦公區電腦）'}</strong>：${
            e.status === 'unread' ? (isEn ? 'Unread email' : '尚未開信') :
            e.status === 'read' ? (isEn ? 'Read, pending decision on sharing method' : '已讀，待決定分享方式') :
            e.status === 'holding' ? (isEn ? 'Replied holding email; gather info and return to PC to send' : '已回覆確認中，補齊資訊後回電腦寄出') :
            e.misshared && !e.linkRevoked ? (isEn ? '🚨 Public link shared by mistake! Return to PC immediately to revoke and report to Team Lead A-Ming' : '🚨 誤設公開連結！請快回電腦停權並找阿明組長通報') :
            e.misshared && !e.reportedToLead ? (isEn ? '⚠ Link revoked; report incident to Team Lead A-Ming' : '⚠ 連結已停用，請找負責人阿明組長完成通報') :
            (isEn ? '✅ Resolved' : '✅ 已處理完成')
          }</li>
          <li><strong>${isEn ? 'Visitor Photos (1F Reception Desk)' : '訪客拍照（1F 大門櫃台）'}</strong>：${
            v.status === 'waiting' ? (isEn ? 'Mr. Chen waiting at 1F Reception Desk (take stairs/elevator on the left down)' : '陳先生在一樓大門櫃台等候接待（由左側樓梯／電梯下樓）') :
            v.status === 'in_lab' ? (isEn ? 'Accompanied to 2F Lab; clean whiteboard/screen/labels before re-taking photo' : '已陪同上 2F 實驗區，整理完白板／螢幕／標籤後再找陳先生重拍') :
            (isEn ? '✅ Completed reception & photo' : '✅ 已完成接待與拍攝')
          }</li>
          <li><strong>${isEn ? 'Final Handover (2F Office Duty Desk)' : '最後交班（2F 辦公區值班桌）'}</strong>：${isEn ? 'After resolving both tasks, return to 2F Duty Desk to submit handover notes!' : '兩件事處理完後，回 2F 值班桌填寫交班紀錄！'}</li>
        </ul>
      </div>

      <div class="section-card">
        <h3>🔍 ${isEn ? 'Verified Information' : '已掌握的核對資訊'}</h3>
        <ul style="margin:6px 0 0; padding-left:18px;">
          <li>${c.meetingVersion ? '✅' : '⬜'} <strong>${isEn ? 'Approved Meeting Version' : '會議用核准版本'}</strong>：${c.meetingVersion ? (isEn ? 'A-Wen prepared a 2-figure meeting edition (StarSky_Conference_Summary_Fig_v2).' : '阿文已整理只含兩張圖的會議版（StarSky_會議用摘要圖_v2）。') : (isEn ? 'Unconfirmed (ask colleague A-Wen at Lab).' : '尚未確認（可到實驗區問同事阿文）。')}</li>
          <li>${c.ndaScope ? '✅' : '⬜'} <strong>${isEn ? 'Vendor NDA Verification (NDA-CS-2026)' : '廠商 NDA 簽署查核（NDA-CS-2026）'}</strong>：${c.ndaScope ? (isEn ? 'Confirmed StarSea Tech signed valid NDA; covers 2 summary figures for Ms. Su\'s meeting only; excludes raw logs, process notes, and subcontractors.' : '已確認星海科技已簽署有效 NDA（效期內），僅涵蓋兩張摘要圖供蘇小姐開會用，不含原始數據、製程筆記與協力廠商。') : (isEn ? 'Ask Team Lead A-Ming to confirm the NDA sharing scope. The duty PC has the contract registry.' : '請找辦公區阿明組長確認 NDA 分享範圍。值班電腦可查詢合約清單。')}</li>
          <li>${c.visitorLog ? '✅' : '⬜'} <strong>${isEn ? 'Visitor Logbook & Confidentiality Pledge' : '訪客接待登記與保密切結書'}</strong>：${c.visitorLog ? (isEn ? 'Checked logbook: Visitors must first fill out the online Confidentiality Pledge form on the Center website; approved photo at logo wall; entering lab requires full escort and no sensitive data in frame.' : '已核對登記簿：實務上須先提醒訪客上中心官網填寫線上保密切結書表單；核准入口形象牆拍照，若進實驗區須全程陪同且不得拍入敏感資訊。') : (isEn ? 'Unconfirmed (inspect 1F Reception Desk).' : '尚未確認（可調查訪客入口接待處）。')}</li>
          <li>${c.visitorNdaForm ? '✅' : '⬜'} <strong>${isEn ? 'Center Website Confidentiality Pledge Form' : '中心官網線上保密切結書'}</strong>：${c.visitorNdaForm ? (isEn ? 'Reminded Mr. Chen to submit the online Confidentiality Pledge form on the Center website.' : '已提醒陳先生至中心官網完成線上保密切結書表單填報。') : (isEn ? 'Remind Mr. Chen to fill out the online Confidentiality Pledge form on the Center website.' : '實務上請提醒訪客先上中心官網填寫線上保密切結書表單。')}（<a href="https://docs.google.com/forms/d/e/1FAIpQLSeqQxsrliXPTP1qUvnLULPez4yoNFa7eg2I1rKasj5v0de0WA/viewform" target="_blank" rel="noopener noreferrer">${isEn ? 'Open Form Link' : '中心線上表單連結'}</a>）</li>
          <li>${c.visitorPurpose ? '✅' : '⬜'} <strong>${isEn ? 'Photo Purpose' : '訪客拍攝用途'}</strong>：${c.visitorPurpose ? (isEn ? 'Mr. Chen confirmed photos are for a public outreach visit report.' : '陳先生表示照片將放進對外公開的參訪紀錄報告。') : (isEn ? 'Ask visitor Mr. Chen.' : '尚未詢問訪客陳先生。')}</li>
        </ul>
      </div>

      <div class="section-card">
        <h3>🧪 ${isEn ? 'Lab Sensitive Info Check Status' : '實驗區敏感資訊檢查狀態'}</h3>
        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:6px;">
          <span class="cam-tag ${l.whiteboard ? 'ok' : 'leak'}">${l.whiteboard ? (isEn ? '✓ Whiteboard Erased' : '✓ 白板已擦拭') : (isEn ? '⚠ Whiteboard Formula Exposed' : '⚠ 白板有配方參數')}</span>
          <span class="cam-tag ${l.monitor ? 'ok' : 'leak'}">${l.monitor ? (isEn ? '✓ Lab Monitor Locked' : '✓ 實驗螢幕已鎖定') : (isEn ? '⚠ Monitor Displays Raw Data' : '⚠ 實驗螢幕顯示原始數據')}</span>
          <span class="cam-tag ${l.samples ? 'ok' : 'leak'}">${l.samples ? (isEn ? '✓ Sample Labels Shielded' : '✓ 樣品標籤已收妥') : (isEn ? '⚠ Code Labels Exposed on Rack' : '⚠ 樣品架露出代碼標籤')}</span>
        </div>
      </div>
    `;
  }

  // ===== Endings Gallery Modal (Chapter 1) =====
  function inkTurntable(asset, label, isEn) {
    return `
      <figure class="ink-turntable" data-asset="${asset}">
        <img src="assets/inkstudio/frames/${asset}_0.png" width="180" height="210" alt="${label}">
        <div class="ink-turntable-controls">
          <button class="pixel-btn" type="button" data-turn="-1" aria-label="${isEn ? 'Rotate left' : '向左旋轉'}">◀</button>
          <button class="pixel-btn" type="button" data-turn="1" aria-label="${isEn ? 'Rotate right' : '向右旋轉'}">▶</button>
        </div>
      </figure>
    `;
  }

  function bindInkTurntable(container) {
    const turntable = container.querySelector(".ink-turntable");
    if (!turntable) return;
    const img = turntable.querySelector("img");
    let frame = 0;
    turntable.querySelectorAll("[data-turn]").forEach((button) => {
      button.onclick = () => {
        frame = (frame + Number(button.dataset.turn) + 8) % 8;
        img.src = `assets/inkstudio/frames/${turntable.dataset.asset}_${frame}.png`;
        window.BS.Audio.select();
      };
    });
  }

  function openEndingsModal() {
    activeModal = 'endings';
    $('endings-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';
    const unlocked = window.BS.State.loadUnlockedEndings();
    const catalog = window.BS.State.ENDINGS_CATALOG;

    const titleEl = $('endings-title');
    if (titleEl) {
      titleEl.textContent = isEn ? '🏆 Endings Gallery' : '🏆 結局圖鑑';
    }

    $('endings-body').innerHTML = `
      <p style="margin:0 0 10px; font-size:12.5px; color:#4c586e;">
        ${isEn
          ? `Chapter 1 "Before Sending" unlocked <strong>${unlocked.length} / ${catalog.length}</strong> endings. Different choices trigger different outcomes!`
          : `第一章「寄出之前」已解鎖 <strong>${unlocked.length} / ${catalog.length}</strong> 種交班結果。不同選擇會觸發不同劇情，歡迎重玩體驗！`}
      </p>
      <div class="ending-grid">
        ${catalog
          .map((item) => {
            const isOpen = unlocked.includes(item.id);
            const title = (isEn && item.title_en) ? item.title_en : item.title;
            const desc = (isEn && item.desc_en) ? item.desc_en : item.desc;
            const hint = (isEn && item.hint_en) ? item.hint_en : item.hint;
            return `
              <div class="ending-item ${isOpen ? 'unlocked' : 'locked'}">
                ${isOpen && item.id === 'flawless' ? inkTurntable('trophy', title, isEn) : ''}
                <div style="font-weight:800; font-size:13.5px; margin-bottom:3px;">
                  ${isOpen ? `${item.icon} ${title}` : (isEn ? `🔒 ??? (Locked)` : `🔒 ？？？（尚未解鎖）`)}
                </div>
                <div style="font-size:12px;">
                  ${isOpen ? desc : (isEn ? `Hint: ${hint}` : `提示：${hint}`)}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
    bindInkTurntable($('endings-body'));
  }

  // ===== Character Profiles Modal =====
  const CHARACTER_PROFILES = [
    {
      key: 'an',
      spriteKey: 'player',
      name: '小安',
      name_en: 'Xiao-An',
      title: '值班研究助理 · 玩家主角',
      title_en: 'Duty Research Assistant · Player Protagonist',
      chapter: '全章節主角（第 1 ~ 5 章）',
      chapter_en: 'All Chapters (Ch 1–5)',
      badge: '防護先鋒',
      badge_en: 'Protagonist',
      badgeClass: '',
      desc: '中央研究院 RCCI 智慧感知與前瞻運算實驗室研究助理。負責日常值班、實驗室安全規範落實、訪客接待及交接任務。在每一章面對不同情境的營業秘密與智財防護決策。',
      desc_en: 'A research assistant at the RCCI Lab at Academia Sinica. Handles daily duty, lab security procedures, visitor reception, and handovers. Makes decisions about protecting trade secrets and intellectual property in each chapter.',
      keyPoint: '嚴格遵守保密守則，落實訪客 NDA 簽署、清除白板敏感公式、收拾未公開樣品、鎖定值班電腦螢幕，並在交接時核對資產與權限。',
      keyPoint_en: 'Strictly follow confidentiality rules: execute visitor NDAs, clear sensitive whiteboards, store prototypes, lock terminals, and verify handover clearances.'
    },
    {
      key: 'colleague',
      name: '阿文',
      name_en: 'A-Wen',
      title: '資深研發人員',
      title_en: 'Senior Researcher',
      chapter: '登場章節：第 1～5 章（全章節）',
      chapter_en: 'All Chapters (Ch 1–5)',
      badge: '研發主力',
      badge_en: 'Researcher',
      badgeClass: 'colleague',
      desc: '實驗室的資深研發主力，技術能力強且工作投入。曾面臨論文截稿壓力欲攜出未公開數據、離職前夕整理研發成果與移轉清冊，代表研發人員在效率、學術發表與保密界線間的挑戰。',
      desc_en: 'A skilled, dedicated senior researcher at the RCCI Lab. Facing a submission deadline, he considered taking unpublished data off-site. Before leaving the lab, he inventories his research outputs and prepares them for handover.',
      keyPoint: '未公開的核心數據與演算法嚴禁以私人隨身碟或外部雲端攜出；離職前落實研發清單盤點、繳回設備並切斷系統存取權限。',
      keyPoint_en: 'Keep unpublished core data and algorithms off personal USB drives and cloud accounts. Before departure, inventory R&D records, return equipment, and revoke system access.'
    },
    {
      key: 'lead',
      name: '阿明組長',
      name_en: 'Lead A-Ming',
      title: '實驗室負責人 · 計畫主持人',
      title_en: 'Lab Lead · Principal Investigator',
      chapter: '登場章節：第 1～5 章（全章節）',
      chapter_en: 'All Chapters (Ch 1–5)',
      badge: '計畫主持',
      badge_en: 'Lab Lead',
      badgeClass: 'lead',
      desc: 'RCCI 實驗室計畫主持人與法規守門人。負責統籌研發計畫、對外合作審查、保密措施制度化推動，以及產學合作合約與專利申請進度把關。',
      desc_en: 'Principal investigator at the RCCI Lab. Oversees R&D projects, reviews external collaborations, establishes confidentiality procedures, and monitors industry–academia agreements and patent applications.',
      keyPoint: '研發成果發表前必須評估專利申請時程，避免「先公開後申請」喪失新穎性；產學合作時嚴格把關保密條款與授權界線。',
      keyPoint_en: 'Assess patent timing before publishing to protect novelty; strictly enforce NDAs and intellectual property licensing scopes in partnerships.'
    },
    {
      key: 'qing',
      name: '小晴',
      name_en: 'Xiao-Qing',
      title: '接手研究助理 · 成果盤點員',
      title_en: 'Research Assistant Taking Over & Inventory Coordinator',
      chapter: '登場章節：第 3、4、5 章',
      chapter_en: 'Appears in Ch 3, 4, 5',
      badge: '交接盤點',
      badge_en: 'Handover Lead',
      badgeClass: '',
      desc: '細心負責的研究團隊成員，負責研發文件機密等級標示、成果清單盤點與離職人員業務接手。嚴格把關每一份研發紀錄的實質保護措施。',
      desc_en: 'A detail-oriented member of the research team who labels R&D documents, inventories research outputs, and takes over duties from departing staff. She checks that each R&D record is properly protected.',
      keyPoint: '落實「合理保密措施」，明確區分機密／內部／公開文件標示，確保離職交接清單與智財權利移轉文件完整簽署並歸檔。',
      keyPoint_en: 'Apply reasonable confidentiality measures: label documents Confidential, Internal, or Public, and make sure the offboarding checklist and IP transfer documents are fully signed and archived.'
    },
    {
      key: 'visitor',
      name: '陳先生',
      name_en: 'Mr. Chen',
      title: '學術參訪學者 · 外部交流訪客',
      title_en: 'Visiting Scholar',
      chapter: '登場章節：第 1 章',
      chapter_en: 'Appears in Ch 1',
      badge: '外部訪客',
      badge_en: 'Guest',
      badgeClass: 'guest',
      desc: '受邀前來實驗室參觀並進行技術交流的外部訪客。對前瞻實驗器材與進行中的專案高度好奇，考驗實驗室接待流程中的保密界線與動線控管。',
      desc_en: 'External visiting scholar invited for academic exchange. Highly curious about active research setups and instruments, testing the lab\'s physical security and NDA protocols.',
      keyPoint: '外部人士進入核心研發場域前必須換證並簽署保密協定（NDA）；參訪全程專人陪同，管制拍照攝影與未經許可的接觸。',
      keyPoint_en: 'Before entering core R&D areas, visitors must obtain a visitor badge and sign a confidentiality agreement. Escort them throughout the visit and prevent unauthorized photography, filming, or contact with restricted materials.'
    },
    {
      key: 'su',
      name: '蘇小姐',
      name_en: 'Ms. Su',
      title: '星海科技業界窗口 · 專案合作經理',
      title_en: 'Industry Partner Contact · Starlight Tech',
      chapter: '登場章節：第 1 章（合作郵件）',
      chapter_en: 'Appears in Ch 1 (Partner Email)',
      badge: '合作夥伴',
      badge_en: 'Partner',
      badgeClass: 'partner',
      desc: '業界合作夥伴「星海科技」的研發專案經理（已簽署 NDA-CS-2026）。在第一章來信索取星空計畫會議用摘要圖，考驗對外分享時如何核對授權對象、文件範圍與公開連結風險。',
      desc_en: 'R&D Project Manager from industry partner Starlight Tech (covered by NDA-CS-2026). Requests StarSky meeting summary figures via email in Chapter 1, testing external recipient, scope, and sharing-link controls.',
      keyPoint: '對外交付檔案前必須先核對有效 NDA 的收受對象與授權範圍，僅提供核准摘要版本並設定限定對象唯讀權限，嚴禁設成公開連結或任意轉交協力廠商。',
      keyPoint_en: 'Before sharing externally, verify active NDA recipients and scope, send only the approved summary version with restricted read-only access, and avoid public links or subcontractor forwarding.'
    }
  ];

  const CHARACTER_FRAME_ASSETS = {
    an: 'xiaoan',
    colleague: 'awen',
    lead: 'aming',
    qing: 'xiaoqing',
    visitor: 'chen',
    su: 'su'
  };

  function inkAutoPortrait(asset, label) {
    return `<div class="ink-auto-portrait" role="img" aria-label="${label}">
      ${Array.from({ length: 8 }, (_, i) => `<img src="assets/inkstudio/frames/${asset}_${i}.png" width="180" height="210" alt="" ${i ? 'hidden' : ''}>`).join('')}
    </div>`;
  }

  function openCharactersModal() {
    activeModal = 'characters';
    $('characters-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';

    const titleEl = $('characters-title');
    if (titleEl) {
      titleEl.textContent = isEn
        ? '👥 Character Profiles — RCCI Lab Team & External Partners'
        : '👥 登場人物介紹 — RCCI 實驗室團隊與外部夥伴';
    }

    const bodyEl = $('characters-body');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <p style="margin:0 0 12px; font-size:12.5px; color:#4c586e; line-height:1.5;">
          ${isEn
            ? 'Meet the <strong>6 key characters</strong> appearing across the 5 chapters. Learn their roles, lab duties, and essential trade secret protection takeaways:'
            : '本遊戲共收錄 <strong>6 位核心登場人物</strong>。了解他們在各章節的角色定位、研發職責，以及在營業秘密防護情境中的關鍵守則：'}
        </p>
        <div class="character-list">
          ${CHARACTER_PROFILES.map((c) => {
            const title = isEn ? c.title_en : c.title;
            const chapter = isEn ? c.chapter_en : c.chapter;
            const desc = isEn ? c.desc_en : c.desc;
            const badge = isEn ? c.badge_en : c.badge;
            const keyPoint = isEn ? c.keyPoint_en : c.keyPoint;
            const asset = CHARACTER_FRAME_ASSETS[c.key] || 'xiaoan';
            return `
              <div class="character-card">
                ${inkAutoPortrait(asset, isEn ? c.name_en : c.name)}
                <div class="character-info">
                  <div class="character-header-line">
                    <div class="character-name-group">
                      <span class="character-name">${isEn ? c.name_en : c.name}</span>
                      ${isEn ? '' : `<span class="character-name-en">${c.name_en}</span>`}
                    </div>
                    <span class="character-role-badge ${c.badgeClass || ''}">${badge}</span>
                  </div>
                  <div class="character-chapters-tag">${chapter} · ${title}</div>
                  <div class="character-bio">${desc}</div>
                  <div class="character-secret-duty">
                    <span class="duty-label">${isEn ? '🔑 Secret Defense Note: ' : '🔑 營業秘密防護職責：'}</span>${keyPoint}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      const portraitNodes = Array.from(bodyEl.querySelectorAll('.ink-auto-portrait'));
      let frame = 0;
      function rotate() {
        if (!portraitNodes.length || !portraitNodes[0].isConnected || activeModal !== 'characters' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        frame = (frame + 1) % 8;
        portraitNodes.forEach((node) => {
          Array.from(node.children).forEach((img, index) => {
            img.hidden = index !== frame;
          });
        });
        setTimeout(rotate, 320);
      }
      setTimeout(rotate, 320);
    }
  }

  function closeCharactersModal() {
    $('characters-modal').classList.add('hidden');
    if (activeModal === 'characters') activeModal = null;
  }

  // ===== Handover Summary Modal (Ch1, Ch2, Ch3, Ch4 & Ch5) =====
  function openHandoverModal(result, callbacks) {
    activeModal = 'handover';
    $('handover-modal').classList.remove('hidden');
    const isEn = window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en';

    if (result.chapter === 5) {
      const { banner, sections } = result;
      $('handover-title').textContent = isEn
        ? '📑 Chapter 3 Handover Notes — How Should This Document Be Labeled?'
        : '📑 第三章交班紀錄 — 這份文件要怎麼標？';
      $('handover-body').innerHTML = `
        <div class="ending-banner">
          <div class="ending-label">${isEn ? 'Chapter 3 "How Should This Document Be Labeled?" Handover Notes' : '第三章「這份文件要怎麼標？」交班紀錄'}</div>
          <h2>${banner.icon} ${banner.title}</h2>
          <p>${banner.desc}</p>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '1. Document Review & Confidentiality Classification' : '1. 文件內容檢視與機密判定'}</span>
            <span class="status-badge ${sections.doc.badge.cls}">${sections.doc.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.doc.detail}</p>
          <div class="reminder-quote">💡 ${sections.doc.reminder}</div>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '2. Spatial Custody Implementation (Labels + Storage)' : '2. 空間保管歸位落實（標管合一）'}</span>
            <span class="status-badge ${sections.visual.badge.cls}">${sections.visual.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.visual.detail}</p>
          <div class="reminder-quote">💡 ${sections.visual.reminder}</div>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '3. Downstream Usage Check & Sharing Rules' : '3. 後續領用核對與對外分享確認原則'}</span>
            <span class="status-badge ${sections.handover.badge.cls}">${sections.handover.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.handover.detail}</p>
          <div class="reminder-quote">💡 ${sections.handover.reminder}</div>
        </div>

        <div class="section-card">
          <h3>${isEn ? '📘 Scenario vs Lab Trade Secret Self-Assessment Checklist' : '📘 本章情境與實驗室營業秘密自評表對照'}</h3>
          <table class="checklist-table">
            <thead>
              <tr>
                <th>${isEn ? 'Game Scenario' : '遊戲片段'}</th>
                <th>${isEn ? 'Self-Assessment Dimension' : '對應自評表構面'}</th>
                <th>${isEn ? 'Key Practiced Behavior' : '練習的關鍵行為'}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${isEn ? 'Event Poster vs Tuning Slides & Paper Log' : '活動海報 vs 調校簡報與紙本紀錄'}</td>
                <td>${isEn ? 'Document Classification & Access Control' : '文件分級標示與存取管理'}</td>
                <td>${isEn ? 'Accurately determine confidentiality level based on whether undisclosed know-how is present; avoid marking everything confidential or causing leaks due to absent markings.' : '依文件內容是否含未公開自研 know-how 正確判定機密等級，避免不分輕重全數標密或未標密導致外流。'}</td>
              </tr>
              <tr>
                <td>${isEn ? 'Slide Cover/Footers & Paper Cover Stamp' : '簡報封面／頁腳與紙本首頁印記'}</td>
                <td>${isEn ? 'Document Classification & Access Control' : '文件分級標示與存取管理'}</td>
                <td>${isEn ? 'Place Confidentiality Labels conspicuously (electronic slide title cover & body footers, physical paper cover stamp), providing clear visual warnings during reading and presentation.' : '機密標示落實於顯著位置（電子簡報封面與每頁頁腳、紙本首頁加蓋印章），使閱讀與投影時皆能明確警示。'}</td>
              </tr>
              <tr>
                <td>${isEn ? 'Xiao-Qing Custody & Sharing Principle' : '小晴接手保管與分享授權原則'}</td>
                <td>${isEn ? 'Information Security & External Sharing Governance' : '資訊安全與對外分享管理'}</td>
                <td>${isEn ? 'Apply core guideline: "Markings guide custody; verify recipient and rights before sharing", preventing unauthorized re-distribution.' : '落實核心守則：「標示讓接手人知道怎麼處理，分享前仍要確認對象及權限」，防止逕自轉發。'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pc-actions" style="justify-content:center; margin-top:14px;">
          <button class="pixel-btn primary" id="btn-replay-game" type="button">${isEn ? '🔄 Replay Chapter 3' : '🔄 再玩一次第三章'}</button>
          <button class="pixel-btn" id="btn-handover-menu" type="button">${isEn ? '🏠 Return to Chapter Menu' : '🏠 返回章節選單'}</button>
        </div>
      `;

      $('btn-replay-game').onclick = () => {
        window.BS.Audio.confirm();
        closeAllModals();
        callbacks.onReplay();
      };
      $('btn-handover-menu').onclick = () => {
        window.BS.Audio.select();
        closeAllModals();
        callbacks.onReturnMenu();
      };
      return;
    }

    if (result.chapter === 4) {
      const { banner, sections, savedInventory } = result;
      $('handover-title').textContent = isEn
        ? '📑 Chapter 4 Handover Notes — R&D Records Organization'
        : '📑 第四章交班紀錄 — 研發資料整理';
      $('handover-body').innerHTML = `
        <div class="ending-banner">
          <div class="ending-label">${isEn ? 'Chapter 4 "R&D Records Organization" Summary' : '第四章「研發資料整理」交班紀錄'}</div>
          <h2>${banner.icon} ${banner.title}</h2>
          <p>${banner.desc}</p>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '1. Raw File Traceability & Lab Notebook' : '1. 原始檔追溯與實驗筆記補齊'}</span>
            <span class="status-badge ${sections.data.badge.cls}">${sections.data.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.data.detail}</p>
          <div class="reminder-quote">💡 ${sections.data.reminder}</div>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '2. Organizing 3 R&D Records into Inventory' : '2. 三份研發資料整理與受控清單'}</span>
            <span class="status-badge ${sections.correction.badge.cls}">${sections.correction.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.correction.detail}</p>
          <div class="reminder-quote">💡 ${sections.correction.reminder}</div>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '3. Public, Patent & Trade Secret Boundaries' : '3. 公開、專利與營業秘密保護界線'}</span>
            <span class="status-badge ${sections.followup.badge.cls}">${sections.followup.badge.text}</span>
          </h3>
          <ul style="margin:4px 0; padding-left:18px;">
            ${sections.followup.items.map((t) => `<li>${t}</li>`).join('')}
          </ul>
          <div class="reminder-quote">💡 ${sections.followup.reminder}</div>
        </div>

        ${Array.isArray(savedInventory) && savedInventory.length > 0 ? `
        <div class="section-card">
          <h3>📂 ${isEn ? 'Your Saved StarSky Inventory' : '你本次親手整理的星空計畫清單'}</h3>
          ${renderCh4SavedInventoryTable(savedInventory, isEn)}
        </div>
        ` : ''}

        <div class="section-card">
          <h3>${isEn ? '📘 Scenario vs Lab Trade Secret Self-Assessment Checklist' : '📘 本章情境與實驗室營業秘密自評表對照'}</h3>
          <table class="checklist-table">
            <thead>
              <tr>
                <th>${isEn ? 'Game Scenario' : '遊戲片段'}</th>
                <th>${isEn ? 'Self-Assessment Dimension' : '對應自評表構面'}</th>
                <th>${isEn ? 'Key Practiced Behavior' : '練習的關鍵行為'}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${isEn ? 'Annealing Furnace Z-01–Z-03 (Optional: M-01–M-04 Traceability)' : '退火爐測試 Z-01～Z-03（選做：M-01～M-04 筆記追溯）'}</td>
                <td>${isEn ? 'R&D Recordkeeping & Independent Development Proof' : '研發紀錄留存與獨立研發舉證'}</td>
                <td>${isEn ? 'Link raw files via experiment IDs, record concrete parameters, and preserve unsuccessful or baseline trials as evidence of independent R&D.' : '以實驗編號連回原始檔、記下具體設定，並保留基準與試錯紀錄作為獨立研發憑證。'}</td>
              </tr>
              <tr>
                <td>${isEn ? 'Classifying 3 StarSky Records at Duty PC' : '值班電腦分類登記三份資料'}</td>
                <td>${isEn ? 'Document Classification & Access Control' : '文件分級標示與存取管理'}</td>
                <td>${isEn ? 'Separate public-method baseline (Z-01), trade-secret optimization batch (Z-02/Z-03), and pre-filing internal patent request materials; keep full parameters in controlled folders.' : '區分公開方法重做基準（Z-01）、自研營業秘密優化（Z-02/Z-03）與準備內部申報資料；完整參數數值留存受控資料夾。'}</td>
              </tr>
              <tr>
                <td>${isEn ? 'Separating Internal IP Requests & Secret Formulations' : '區分內部專利申報摘要與受控完整配方'}</td>
                <td>${isEn ? 'Patent & Trade Secret Boundary Management' : '專利與營業秘密邊界管理'}</td>
                <td>${isEn ? 'Before a patent application is formally filed, keep formulas and raw data confidential while separating IP-review summaries from controlled lab parameters.' : '在正式送出專利申請前仍須維持受控保密；提交智財處評估時亦區分申報摘要與完整製程配方、原始檔。'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pc-actions" style="justify-content:center; margin-top:14px;">
          <button class="pixel-btn primary" id="btn-replay-game" type="button">${isEn ? '🔄 Replay Chapter 4' : '🔄 再玩一次第四章'}</button>
          <button class="pixel-btn" id="btn-handover-menu" type="button">${isEn ? '🏠 Return to Chapter Menu' : '🏠 返回章節選單'}</button>
        </div>
      `;

      $('btn-replay-game').onclick = () => {
        window.BS.Audio.confirm();
        closeAllModals();
        callbacks.onReplay();
      };
      $('btn-handover-menu').onclick = () => {
        window.BS.Audio.select();
        closeAllModals();
        callbacks.onReturnMenu();
      };
      return;
    }

    if (result.chapter === 3) {
      const { banner, sections } = result;
      $('handover-title').textContent = isEn
        ? '📑 Chapter 5 Handover Notes — A-Wen\'s Last Day'
        : '📑 第五章交班紀錄 — 阿文的最後一天';
      $('handover-body').innerHTML = `
        <div class="ending-banner">
          <div class="ending-label">${isEn ? 'Chapter 5 "A-Wen\'s Last Day" Offboarding Handover Notes' : '第五章「阿文的最後一天」離職交班紀錄'}</div>
          <h2>${banner.icon} ${banner.title}</h2>
          <p>${banner.desc}</p>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '1. Research Data Transfer & Successor Verification' : '1. 研究資料移交與接手人（小晴）確認'}</span>
            <span class="status-badge ${sections.transfer.badge.cls}">${sections.transfer.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.transfer.detail}</p>
          <div class="reminder-quote">💡 ${sections.transfer.reminder}</div>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '2. Original Access Termination & Figure A Restricted Sharing' : '2. 原專案權限終止與會議用摘要圖 A 受限制共用'}</span>
            <span class="status-badge ${sections.access.badge.cls}">${sections.access.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.access.detail}</p>
          <div class="reminder-quote">💡 ${sections.access.reminder}</div>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '3. Physical Badge, Confidentiality Obligations & Pending Items' : '3. 實體門禁、保密提醒與待辦事項'}</span>
            <span class="status-badge ${sections.compliance.badge.cls}">${sections.compliance.badge.text}</span>
          </h3>
          <ul style="margin:4px 0; padding-left:18px;">
            ${sections.compliance.items.map((t) => `<li>${t}</li>`).join('')}
          </ul>
          <div class="reminder-quote">💡 ${sections.compliance.reminder}</div>
        </div>

        <div class="section-card">
          <h3>${isEn ? '📘 Scenario vs Lab Trade Secret Self-Assessment Checklist' : '📘 本章情境與實驗室營業秘密自評表對照'}</h3>
          <table class="checklist-table">
            <thead>
              <tr>
                <th>${isEn ? 'Game Scenario' : '遊戲片段'}</th>
                <th>${isEn ? 'Self-Assessment Dimension' : '對應自評表構面'}</th>
                <th>${isEn ? 'Key Practiced Behavior' : '練習的關鍵行為'}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${isEn ? '2F Record Transfer & Xiao-Qing Verification' : '2F 紀錄移交與小晴實測'}</td>
                <td>${isEn ? 'Offboarding & Access Termination / Document Classification & Access Control' : '離職與權限終止作業／文件分級標示與存取管理'}</td>
                <td>${isEn ? 'Transfer personal data to designated project location before departure; have successor personally verify opening to avoid sole custody by departing staff.' : '離職前將個人區資料移交至專案指定位置，並由接手人實際確認可開啟，避免僅由離任者持有。'}</td>
              </tr>
              <tr>
                <td>${isEn ? 'Perspective Switch, Termination & restricted sharing' : '切換視角、停權與受限制共用'}</td>
                <td>${isEn ? 'Offboarding & Access Termination' : '離職與權限終止作業'}</td>
                <td>${isEn ? 'Terminate original project access on departure date; if ongoing paper collaboration is required, configure an independent grant with only the approved files and Viewer account.' : '離職當日取消原專案權限；仍有合作論文需求者，依核准範圍逐一共用核准檔案並指定檢視者。'}</td>
              </tr>
              <tr>
                <td>${isEn ? '1F Badge Return & Confidentiality Reminder' : '1F 門禁收回與保密提醒'}</td>
                <td>${isEn ? 'Offboarding & Access Termination / Physical & Environmental Security' : '離職與權限終止作業／實體環境與出入控管'}</td>
                <td>${isEn ? 'Govern physical badge return separately from electronic access; reaffirm non-disclosure obligations and data removal restrictions prior to exit.' : '門禁憑證回收與電子權限分別管制登記，離職前再次確認保密約定並提醒攜出限制。'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pc-actions" style="justify-content:center; margin-top:14px;">
          <button class="pixel-btn primary" id="btn-replay-game" type="button">${isEn ? '🔄 Replay Chapter 5' : '🔄 再玩一次第五章'}</button>
          <button class="pixel-btn" id="btn-handover-menu" type="button">${isEn ? '🏠 Return to Chapter Menu' : '🏠 返回章節選單'}</button>
        </div>
      `;

      $('btn-replay-game').onclick = () => {
        window.BS.Audio.confirm();
        closeAllModals();
        callbacks.onReplay();
      };
      $('btn-handover-menu').onclick = () => {
        window.BS.Audio.select();
        closeAllModals();
        callbacks.onReturnMenu();
      };
      return;
    }

    if (result.chapter === 2) {
      const { banner, sections } = result;
      $('handover-title').textContent = isEn
        ? '📑 Chapter 2 Handover Notes — Night Before Submission'
        : '📑 第二章交班紀錄 — 投稿前一晚';
      $('handover-body').innerHTML = `
        <div class="ending-banner">
          <div class="ending-label">${isEn ? 'Chapter 2 "Night Before Submission" Duty Notes' : '第二章「投稿前一晚」值班紀錄'}</div>
          <h2>${banner.icon} ${banner.title}</h2>
          <p>${banner.desc}</p>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '1. Poster Submission & Strategic Decision' : '1. 海報提交與決策結果'}</span>
            <span class="status-badge ${sections.route.badge.cls}">${sections.route.badge.text}</span>
          </h3>
          <p style="margin:4px 0;">${sections.route.detail}</p>
          <div class="reminder-quote">💡 ${sections.route.reminder}</div>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '2. Poster Versioning & Approval Verification Audit' : '2. 本次海報版本與確認狀態紀錄'}</span>
            <span class="status-badge ${sections.versions.badge.cls}">${sections.versions.badge.text}</span>
          </h3>
          <ul style="margin:4px 0; padding-left:18px;">
            ${sections.versions.lines.map((l) => `<li>${l}</li>`).join('')}
          </ul>
        </div>

        <div class="section-card">
          <h3>
            <span>${isEn ? '3. Follow-up Tracking & Action Items' : '3. 後續追蹤與待辦事項'}</span>
            <span class="status-badge ${sections.followup.badge.cls}">${sections.followup.badge.text}</span>
          </h3>
          <ul style="margin:4px 0; padding-left:18px;">
            ${sections.followup.items.map((t) => `<li>${t}</li>`).join('')}
          </ul>
          <div class="reminder-quote">💡 ${sections.followup.reminder}</div>
        </div>

        <div class="section-card">
          <h3>${isEn ? '📘 Scenario vs Lab Trade Secret Management Framework' : '📘 本章情境與實驗室營業秘密管理對照'}</h3>
          <table class="checklist-table">
            <thead>
              <tr>
                <th>${isEn ? 'Game Scenario' : '遊戲片段'}</th>
                <th>${isEn ? 'Governance Dimension' : '對應管理構面'}</th>
                <th>${isEn ? 'Key Practiced Behavior' : '練習的關鍵行為'}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${isEn ? 'Poster 3-Figure Inspection & Replacement' : '海報三圖檢查與換圖'}</td>
                <td>${isEn ? 'Publication & External Collaboration Governance' : '文件發表與外部合作管理'}</td>
                <td>${isEn ? 'Verify public disclosure clearance and patent arrangements prior to external publication; substitute with approved figures or remove sensitive charts.' : '對外公開前確認合作資料公開授權與專利申請安排，必要時改用核准替代圖或移除敏感圖表。'}</td>
              </tr>
              <tr>
                <td>${isEn ? 'Version Comparison & Review Approval' : '版本比較與送審核准'}</td>
                <td>${isEn ? 'Publication Governance / Access Control' : '文件發表與外部合作管理／存取管理'}</td>
                <td>${isEn ? 'Approval binds to exact reviewed version; post-approval edits mandate re-review; verify actual filename and version before uploading.' : '核准狀態綁定送審版本；核准後再修改須重新確認，提交前核對實際檔名與版本。'}</td>
              </tr>
              <tr>
                <td>${isEn ? 'Mis-upload Remediation & Incident Reporting' : '誤傳聯絡主辦方並回報'}</td>
                <td>${isEn ? 'Incident Reporting & Corrective Action Tracking' : '異常通報與改善追蹤'}</td>
                <td>${isEn ? 'Upon mis-uploading an unconfirmed version, immediately request retraction, report to supervisor, and continuously track publication status.' : '發現誤傳未確認版本時立即提出撤換請求、向負責人回報，並持續追蹤公開狀態。'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pc-actions" style="justify-content:center; margin-top:14px;">
          <button class="pixel-btn primary" id="btn-replay-game" type="button">${isEn ? '🔄 Replay Chapter 2 (Try Other Routes)' : '🔄 再玩一次第二章（挑戰其他路線）'}</button>
          <button class="pixel-btn" id="btn-handover-menu" type="button">${isEn ? '🏠 Return to Chapter Menu' : '🏠 返回章節選單'}</button>
        </div>
      `;

      $('btn-replay-game').onclick = () => {
        window.BS.Audio.confirm();
        closeAllModals();
        callbacks.onReplay();
      };
      $('btn-handover-menu').onclick = () => {
        window.BS.Audio.select();
        closeAllModals();
        callbacks.onReturnMenu();
      };
      return;
    }

    // Chapter 1 Handover
    $('handover-title').textContent = isEn
      ? '📑 Chapter 1 Duty Handover Notes — Before Sending'
      : '📑 第一章值班交班紀錄 — 寄出之前';
    const { ending, unlockedCount, totalEndings, sections } = result;

    $('handover-body').innerHTML = `
      <div class="ending-banner">
        <div class="ending-label">${isEn ? `Chapter 1 Duty Complete · Ending Recorded (${unlockedCount}/${totalEndings})` : `第一章值班結束 · 結局已收錄 (${unlockedCount}/${totalEndings})`}</div>
        <h2>${ending.icon} ${ending.title}</h2>
        <p>${ending.desc}</p>
      </div>

      <div class="section-card">
        <h3>
          <span>${isEn ? '1. Whom was the data shared with?' : '1. 資料實際分享給誰？'}</span>
          <span class="status-badge ${sections.email.badge.cls}">${sections.email.badge.text}</span>
        </h3>
        <p style="margin:4px 0;">${sections.email.detail}</p>
        <div class="reminder-quote">💡 ${sections.email.reminder}</div>
      </div>

      <div class="section-card">
        <h3>
          <span>${isEn ? '2. Where did the visitor take photos?' : '2. 訪客在哪裡拍攝？'}</span>
          <span class="status-badge ${sections.visitor.badge.cls}">${sections.visitor.badge.text}</span>
        </h3>
        <p style="margin:4px 0;">${sections.visitor.detail}</p>
        <div class="reminder-quote">💡 ${sections.visitor.reminder}</div>
      </div>

      <div class="section-card">
        <h3>
          <span>${isEn ? '3. Are there follow-up incident tracking items?' : '3. 是否有需要追蹤的事件？'}</span>
          <span class="status-badge ${sections.tracking.badge.cls}">${sections.tracking.badge.text}</span>
        </h3>
        <ul style="margin:4px 0; padding-left:18px;">
          ${sections.tracking.items.map((t) => `<li>${t}</li>`).join('')}
        </ul>
        <div class="reminder-quote">💡 ${sections.tracking.reminder}</div>
      </div>

      <div class="section-card">
        <h3>${isEn ? '📘 Scenario vs Lab Trade Secret Self-Assessment Checklist' : '📘 本次情境與實驗室營業秘密自評表對照'}</h3>
        <table class="checklist-table">
          <thead>
            <tr>
              <th>${isEn ? 'Game Scenario' : '遊戲片段'}</th>
              <th>${isEn ? 'Self-Assessment Dimension' : '對應自評表構面'}</th>
              <th>${isEn ? 'Key Practiced Behavior' : '練習的關鍵行為'}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${isEn ? 'Verify NDA & Reply to Partner Email' : '查核 NDA 並回覆來信'}</td>
              <td>${isEn ? 'Document Classification & Access Control / Publication & External Collaboration' : '文件分級標示與存取管理／文件發表與外部合作管理'}</td>
              <td>${isEn ? 'First verify vendor has signed valid NDA, active term, and authorized personnel; verify recipient, version, and restricted link access; provide only necessary data and log records.' : '先確認廠商是否已簽署有效 NDA、效期與適用對象；再確認收件者、版本與指定收件人唯讀權限，僅提供必要資料並留存紀錄。'}</td>
            </tr>
            <tr>
              <td>${isEn ? 'Visitor Reception & Photography' : '接待與拍照'}</td>
              <td>${isEn ? 'Physical & Environmental Security' : '實體環境與出入控管'}</td>
              <td>${isEn ? 'Remind visitors to submit the Center website <a href="https://docs.google.com/forms/d/e/1FAIpQLSeqQxsrliXPTP1qUvnLULPez4yoNFa7eg2I1rKasj5v0de0WA/viewform" target="_blank" rel="noopener noreferrer">Confidentiality Pledge form</a> first, verify logbook and intended purpose, escort per approved scope, and check whiteboard, screens, and sample tags before taking photos.' : '實務上提醒訪客先至中心官網填寫<a href="https://docs.google.com/forms/d/e/1FAIpQLSeqQxsrliXPTP1qUvnLULPez4yoNFa7eg2I1rKasj5v0de0WA/viewform" target="_blank" rel="noopener noreferrer">線上保密切結書表單</a>，確認登記與用途、依核准範圍陪同；拍照前檢查白板、螢幕與樣品標籤。'}</td>
            </tr>
            <tr>
              <td>${isEn ? 'Restrict Link & Report Incident' : '限制連結並通報'}</td>
              <td>${isEn ? 'Incident Reporting & Corrective Action Tracking' : '異常通報與改善追蹤'}</td>
              <td>${isEn ? 'Upon discovering an accidental public link, immediately revoke access to contain leak and brief Team Lead A-Ming on timestamp, data, systems, and status.' : '發現誤設公開權限時，立即停權止血並向阿明組長說明時間、資料、系統及現況。'}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pc-actions" style="justify-content:center; margin-top:14px;">
        <button class="pixel-btn primary" id="btn-replay-game" type="button">${isEn ? '🔄 Replay Chapter 1' : '🔄 再玩一次第一章'}</button>
        <button class="pixel-btn" id="btn-handover-gallery" type="button">${isEn ? `🏆 Endings Gallery (${unlockedCount}/${totalEndings})` : `🏆 結局圖鑑 (${unlockedCount}/${totalEndings})`}</button>
        <button class="pixel-btn" id="btn-handover-menu" type="button">${isEn ? '🏠 Return to Chapter Menu' : '🏠 返回章節選單'}</button>
      </div>
    `;

    $('btn-replay-game').onclick = () => {
      window.BS.Audio.confirm();
      closeAllModals();
      callbacks.onReplay();
    };
    $('btn-handover-gallery').onclick = () => {
      window.BS.Audio.select();
      closeAllModals();
      openEndingsModal();
    };
    $('btn-handover-menu').onclick = () => {
      window.BS.Audio.select();
      closeAllModals();
      callbacks.onReturnMenu();
    };
  }

  function bindStaticHandlers() {
    $('dialogue-box').addEventListener('click', () => {
      if (currentLine && (!currentLine.choices || currentLine.choices.length === 0 || typingTimer)) {
        advanceDialogue();
      }
    });
    $('btn-pc-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-poster-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-offboard-finish').addEventListener('click', () => $('btn-offboard-close').click());
    $('btn-offboard-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-record-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-lookup-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-cam-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-clues-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-endings-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-characters-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-pause-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
    });
    $('btn-handover-close').addEventListener('click', () => {
      window.BS.Audio.cancel();
      closeAllModals();
      if (lastClearContext) {
        openClearScreen(lastClearContext.result, lastClearContext.callbacks);
      }
    });
  }

  function scrollActiveModal(deltaY) {
    if (!activeModal) return false;
    const bodyMap = {
      pc: $('pc-body'),
      poster: $('poster-body'),
      offboard: $('offboard-body'),
      record: $('record-body'),
      lookup: $('lookup-body'),
      checklist: $('record-body'),
      marking: $('marking-body'),
      clues: $('clues-body'),
      endings: $('endings-body'),
      characters: $('characters-body'),
      handover: $('handover-body'),
      dataCards: $('lookup-body'),
      camera: $('cam-body')
    };
    let target = bodyMap[activeModal];
    if (!target) {
      const activeWin = document.querySelector('.modal-window:not(.hidden), .pixel-window:not(.hidden)');
      if (activeWin) {
        target = activeWin.querySelector('.window-body, .pc-body, .modal-body, .card-grid') || activeWin;
      }
    }
    if (target) {
      target.scrollBy({ top: deltaY, behavior: 'smooth' });
      return true;
    }
    return false;
  }

  window.BS.UI = {
    bindStaticHandlers,
    isOverlayOpen,
    getActiveModal: () => activeModal,
    scrollActiveModal,
    closeDialogue,
    closeAllModals,
    showToast,
    startDialogue,
    advanceDialogue,
    skipDialogueTyping,
    handleDialogueKey,
    setTitleCursor,
    moveTitleCursor,
    confirmTitleCursor,
    openPauseModal,
    movePauseCursor,
    confirmPauseCursor,
    openClearScreen,
    renderClearFx,
    openComputerModal,
    handlePcActionKey: () => (pcActionKeyHandler ? pcActionKeyHandler() : false),
    openPosterModal,
    openOffboardModal,
    openRecordModal,
    openDataCardsModal,
    openAnnealingFurnace,
    openChecklistModal,
    openCh4AuditModal,
    openLookupModal,
    openCameraModal,
    openMarkingModal,
    openCluesModal,
    openEndingsModal,
    openCharactersModal,
    closeCharactersModal,
    openHandoverModal
  };
})();
