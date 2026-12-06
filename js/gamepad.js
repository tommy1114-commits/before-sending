(function () {
  window.BS = window.BS || {};

  const $ = (id) => document.getElementById(id);

  // Xbox / W3C Standard Gamepad button indices
  const BTN = {
    A: 0,      // Bottom (Confirm / Interact)
    B: 1,      // Right  (Back / Cancel)
    X: 2,      // Left   (Toggle Lang on Title / Jump to Primary Button in Modal)
    Y: 3,      // Top    (Quick SELECT / Duty Notes)
    LB: 4,     // Left Bumper  (Modal Page Up / Title Up)
    RB: 5,     // Right Bumper (Modal Page Down / Title Down)
    LT: 6,     // Left Trigger (Modal Smooth Scroll Up)
    RT: 7,     // Right Trigger (Modal Smooth Scroll Down)
    SELECT: 8, // View / Back / Select
    START: 9,  // Menu / Start
    DPAD_UP: 12,
    DPAD_DOWN: 13,
    DPAD_LEFT: 14,
    DPAD_RIGHT: 15
  };

  const STICK_DEADZONE = 0.42;
  const RIGHT_STICK_DEADZONE = 0.25;
  const REPEAT_INITIAL_MS = 320;
  const REPEAT_INTERVAL_MS = 140;

  let hooks = null;
  let connectedIndex = null;
  let connectedId = '';
  let activeGpDir = null; // Direction currently pushed into overworld heldDirs by gamepad
  let prevButtons = {};
  let navRepeatDir = null;
  let navNextRepeatAt = 0;
  let focusedEl = null;
  let lastModalSignature = '';
  let calibration = null;
  let customBindings = null;
  const bindingSteps = ['up', 'down', 'left', 'right', 'A', 'B'];
  const bindingLabels = { up: ['上', 'Up'], down: ['下', 'Down'], left: ['左', 'Left'], right: ['右', 'Right'], A: ['確認', 'Confirm'], B: ['返回', 'Back'] };

  function bindingActive(gp, binding) {
    return binding.kind === 'button' ? isButtonDown(gp, binding.index)
      : ((gp.axes[binding.index] || 0) - binding.rest) * binding.sign > 0.5;
  }

  function buttonFor(gp, name) {
    const binding = customBindings?.[name];
    if (binding) return bindingActive(gp, binding);
    const index = BTN[name];
    if (customBindings && Object.values(customBindings).some(b => b.kind === 'button' && b.index === index)) return false;
    return isButtonDown(gp, index);
  }

  function showCalibrationStep() {
    const step = bindingSteps[calibration.step];
    const label = bindingLabels[step][isEn() ? 1 : 0];
    $('gamepad-calibration-step').textContent = (calibration.step + 1) + ' / 6 · ' +
      (isEn() ? 'Press or tilt for ' + label : '請按下或推動搖桿：' + label);
  }

  function openCalibration() {
    $('gamepad-calibration').showModal();
    updateCalibrationAvailability(getActiveGamepad());
  }

  function updateCalibrationAvailability(gp) {
    const start = $('gamepad-calibration-start');
    const status = $('gamepad-calibration-step');
    start.disabled = !gp;
    const message = gp
      ? (isEn() ? 'Controller detected. Release all controls, then tap Start calibration.' : '已偵測到手把。請鬆開按鍵並讓搖桿回正，再點「開始校正」。')
      : (isEn() ? 'No controller detected. Pair it, then press a controller button while this page is open.' : '瀏覽器尚未偵測到手把。請先配對，再留在此畫面按一下手把按鍵。');
    if (status.textContent !== message) status.textContent = message;
  }

  function startCalibration() {
    const gp = getActiveGamepad();
    if (!gp) return;
    releaseOverworldDir();
    clearVisualDeckState();
    calibration = { step: 0, bindings: {}, rest: Array.from(gp.axes || []), waitFor: null };
    $('gamepad-calibration-start').hidden = true;
    showCalibrationStep();
  }

  function pollCalibration(gp) {
    if (calibration.waitFor) {
      if (bindingActive(gp, calibration.waitFor)) return;
      calibration.waitFor = null;
      if (calibration.step === bindingSteps.length) {
        customBindings = calibration.bindings;
        $('gamepad-calibration').close();
        return;
      }
      showCalibrationStep();
      return;
    }
    const step = bindingSteps[calibration.step];
    const button = Array.from(gp.buttons).findIndex((_, index) => isButtonDown(gp, index));
    const axis = Array.from(gp.axes || []).findIndex((value, index) => Math.abs(value - (calibration.rest[index] || 0)) > 0.65);
    let binding = null;
    if (button >= 0) binding = { kind: 'button', index: button };
    else if (calibration.step < 4 && axis >= 0) {
      const rest = calibration.rest[axis] || 0;
      binding = { kind: 'axis', index: axis, rest, sign: Math.sign(gp.axes[axis] - rest) };
    }
    if (!binding) return;
    if (Object.values(calibration.bindings).some(previous => previous.kind === binding.kind &&
        previous.index === binding.index && previous.sign === binding.sign)) return;
    calibration.bindings[step] = binding;
    calibration.step++;
    calibration.waitFor = binding;
    $('gamepad-calibration-step').textContent = isEn() ? 'Release the control.' : '請鬆開按鍵或讓搖桿回正。';
  }

  function isEn() {
    return !!(window.BS && window.BS.I18n && window.BS.I18n.getLang() === 'en');
  }

  function isLangScreenVisible() {
    const el = $('lang-screen');
    return !!(el && !el.classList.contains('hidden'));
  }

  function isDialogueVisible() {
    const el = $('dialogue-box');
    return !!(el && !el.classList.contains('hidden'));
  }

  function isButtonDown(gp, idx) {
    if (!gp || !gp.buttons || idx >= gp.buttons.length) return false;
    const b = gp.buttons[idx];
    if (!b) return false;
    return !!(b.pressed || (typeof b.value === 'number' && b.value > 0.5));
  }

  function getButtonValue(gp, idx) {
    if (!gp || !gp.buttons || idx >= gp.buttons.length) return 0;
    const b = gp.buttons[idx];
    if (!b) return 0;
    return typeof b.value === 'number' ? b.value : (b.pressed ? 1 : 0);
  }

  function getActiveGamepad() {
    const getGamepads = navigator.getGamepads || navigator.webkitGetGamepads;
    if (typeof getGamepads !== 'function') return null;
    let list;
    try {
      list = getGamepads.call(navigator);
    } catch {
      return null;
    }
    if (!list) return null;

    if (connectedIndex !== null && list[connectedIndex] && list[connectedIndex].connected) {
      return list[connectedIndex];
    }
    for (let i = 0; i < list.length; i++) {
      const gp = list[i];
      if (gp && gp.connected) {
        return gp;
      }
    }
    return null;
  }

  function updateBadgeUI() {
    document.documentElement.classList.toggle('gamepad-connected', connectedIndex !== null);
    $('gamepad-calibration-title').textContent = isEn() ? 'Gamepad setup' : '手把按鍵校正';
    $('gamepad-calibration-cancel').textContent = isEn() ? 'Cancel' : '取消';
    $('gamepad-calibration-start').textContent = isEn() ? 'Start calibration' : '開始校正';
    $('title-gamepad-settings').textContent = isEn() ? '🎮 Gamepad setup' : '🎮 手把設定';
    const badge = $('gamepad-badge');
    if (!badge) return;
    if (connectedIndex !== null) {
      badge.classList.remove('hidden');
      badge.textContent = isEn() ? '🎮 Gamepad setup' : '🎮 手把設定';
    } else {
      badge.classList.add('hidden');
    }
  }

  function markConnected(gp, showNotice) {
    if (!gp) return;
    const wasConnected = connectedIndex !== null;
    const id = gp.id || 'Gamepad';
    if (connectedIndex !== gp.index || connectedId !== id) {
      releaseOverworldDir();
      clearVisualDeckState();
      prevButtons = {};
      navRepeatDir = null;
    }
    connectedIndex = gp.index;
    connectedId = id;
    updateBadgeUI();
    if (!wasConnected && showNotice && window.BS.UI && window.BS.UI.showToast) {
      window.BS.UI.showToast(
        isEn()
          ? '🎮 Gamepad connected · D-pad or left stick to move · Bottom button to confirm'
          : '🎮 藍牙手把已連線 · 方向鍵或左搖桿移動 · 下方按鍵確認',
        false,
        4200
      );
    }
  }

  function markDisconnected() {
    const wasConnected = connectedIndex !== null;
    if (calibration) $('gamepad-calibration').close();
    customBindings = null;
    releaseOverworldDir();
    clearVisualDeckState();
    clearGpFocus();
    connectedIndex = null;
    connectedId = '';
    prevButtons = {};
    navRepeatDir = null;
    updateBadgeUI();
    if (wasConnected && window.BS.UI && window.BS.UI.showToast) {
      window.BS.UI.showToast(
        isEn() ? '🎮 Gamepad disconnected' : '🎮 藍牙手把已中斷連線',
        false,
        2800
      );
    }
  }

  // ===== Virtual GBA Deck Visual Sync =====
  function setDeckButtonPressed(selectorOrId, pressed, isId) {
    const el = isId ? $(selectorOrId) : document.querySelector(selectorOrId);
    if (el) el.classList.toggle('pressed', !!pressed);
  }

  function clearVisualDeckState() {
    ['up', 'down', 'left', 'right'].forEach((d) => {
      setDeckButtonPressed(`.dpad-btn[data-dir="${d}"]`, false, false);
    });
    setDeckButtonPressed('touch-a', false, true);
    setDeckButtonPressed('touch-b', false, true);
    setDeckButtonPressed('btn-start-gba', false, true);
    setDeckButtonPressed('btn-select-gba', false, true);
  }

  function releaseOverworldDir() {
    if (activeGpDir && hooks) {
      setDeckButtonPressed(`.dpad-btn[data-dir="${activeGpDir}"]`, false, false);
      hooks.releaseDir(activeGpDir);
      activeGpDir = null;
    }
  }

  // ===== Modal / Overlay Focus Management =====
  function clearGpFocus() {
    if (focusedEl) {
      focusedEl.classList.remove('gp-focus');
      const wrapLabel = focusedEl.closest && focusedEl.closest('label');
      if (wrapLabel) wrapLabel.classList.remove('gp-focus');
      focusedEl = null;
    }
    document.querySelectorAll('.gp-focus').forEach((el) => el.classList.remove('gp-focus'));
  }

  function setGpFocus(el) {
    clearGpFocus();
    if (!el || !el.isConnected) return;
    focusedEl = el;
    // If focusing a radio/checkbox inside a label, highlight the label for better readability
    const isCheckOrRadio = el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox');
    const wrapLabel = isCheckOrRadio && el.closest ? el.closest('label') : null;
    const highlightTarget = wrapLabel || el;
    highlightTarget.classList.add('gp-focus');
    try {
      highlightTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    } catch {
      try {
        highlightTarget.scrollIntoView(false);
      } catch {}
    }
  }

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    if (el.closest('.hidden')) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getActiveModalContainer() {
    if (isLangScreenVisible()) {
      return $('lang-screen');
    }
    const modal = window.BS.UI && window.BS.UI.getActiveModal ? window.BS.UI.getActiveModal() : null;
    if (!modal || modal === 'pause') return null;
    const map = {
      clear: 'clear-screen',
      pc: 'computer-modal',
      poster: 'poster-modal',
      marking: 'marking-modal',
      record: 'record-modal',
      checklist: 'record-modal',
      lookup: 'lookup-modal',
      dataCards: 'lookup-modal',
      offboard: 'offboard-modal',
      camera: 'camera-modal',
      clues: 'clues-modal',
      endings: 'endings-modal',
      characters: 'characters-modal',
      handover: 'handover-modal'
    };
    const id = map[modal];
    const el = id ? $(id) : document.querySelector('.modal-overlay:not(.hidden)');
    if (!el || el.classList.contains('hidden')) return null;
    return el;
  }

  function getFocusableInModal(container) {
    if (!container) return [];
    const selector = [
      'button:not([disabled]):not(.modal-close)',
      'summary',
      'input[type="radio"]:not([disabled])',
      'input[type="checkbox"]:not([disabled])',
      'select:not([disabled])',
      'a[href]',
      '[role="button"]'
    ].join(', ');

    const raw = Array.from(container.querySelectorAll(selector));
    const result = [];
    for (const el of raw) {
      // Skip elements inside closed <details> (except the <summary> itself)
      const parentDetails = el.closest('details');
      if (parentDetails && !parentDetails.open && el.tagName !== 'SUMMARY') continue;

      if (el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox')) {
        const lbl = el.closest('label');
        if (isElementVisible(el) || (lbl && isElementVisible(lbl))) {
          result.push(el);
        }
        continue;
      }
      if (isElementVisible(el)) {
        result.push(el);
      }
    }
    return result;
  }

  function getScrollTarget(container) {
    if (!container) return null;
    return (
      container.querySelector('.modal-body') ||
      container.querySelector('.clear-card') ||
      container
    );
  }

  function smoothScrollContainer(container, deltaY) {
    const target = getScrollTarget(container);
    if (!target) return false;
    if (target.scrollHeight <= target.clientHeight + 2) return false;
    target.scrollTop += deltaY;
    return true;
  }

  function ensureModalFocusValid() {
    const container = getActiveModalContainer();
    const sig = container ? container.id : '';
    if (sig !== lastModalSignature) {
      clearGpFocus();
      lastModalSignature = sig;
    }
    if (!container) {
      if (focusedEl) clearGpFocus();
      return null;
    }
    const items = getFocusableInModal(container);
    if (focusedEl && !items.includes(focusedEl)) {
      clearGpFocus();
    }
    return { container, items };
  }

  function navigateModal(dir) {
    const ctx = ensureModalFocusValid();
    if (!ctx) return;
    const { container, items } = ctx;

    // If focused on a <select>, Left/Right cycles options directly!
    if (focusedEl && focusedEl.tagName === 'SELECT' && (dir === 'left' || dir === 'right')) {
      const len = focusedEl.options ? focusedEl.options.length : 0;
      if (len > 0) {
        const delta = dir === 'right' ? 1 : -1;
        focusedEl.selectedIndex = (focusedEl.selectedIndex + delta + len) % len;
        focusedEl.dispatchEvent(new Event('input', { bubbles: true }));
        focusedEl.dispatchEvent(new Event('change', { bubbles: true }));
        if (window.BS.Audio) window.BS.Audio.select();
      }
      return;
    }

    // If no interactive items (e.g., Clues, Endings, Characters), Up/Down scrolls smoothly
    if (items.length === 0) {
      if (dir === 'up') window.BS.UI.scrollActiveModal(-100);
      if (dir === 'down') window.BS.UI.scrollActiveModal(100);
      return;
    }

    const step = (dir === 'up' || dir === 'left') ? -1 : 1;
    let curIdx = focusedEl ? items.indexOf(focusedEl) : -1;

    if (curIdx === -1) {
      // On language screen, default to currently active language or index 0
      if (isLangScreenVisible()) {
        const pref = isEn() ? $('btn-lang-en') : $('btn-lang-zh');
        const prefIdx = items.indexOf(pref);
        curIdx = prefIdx >= 0 ? prefIdx : 0;
        setGpFocus(items[curIdx]);
        if (window.BS.Audio) window.BS.Audio.select();
        return;
      }
      const nextIdx = step > 0 ? 0 : items.length - 1;
      setGpFocus(items[nextIdx]);
      if (window.BS.Audio) window.BS.Audio.select();
      return;
    }

    // If modal is scrollable and user presses up at first item or down at last item, scroll first
    const scrollTarget = getScrollTarget(container);
    if (scrollTarget && scrollTarget.scrollHeight > scrollTarget.clientHeight + 4) {
      if (dir === 'up' && curIdx === 0 && scrollTarget.scrollTop > 4) {
        scrollTarget.scrollBy({ top: -100, behavior: 'smooth' });
        return;
      }
      if (
        dir === 'down' &&
        curIdx === items.length - 1 &&
        scrollTarget.scrollTop + scrollTarget.clientHeight < scrollTarget.scrollHeight - 4
      ) {
        scrollTarget.scrollBy({ top: 100, behavior: 'smooth' });
        return;
      }
    }

    const nextIdx = (curIdx + step + items.length) % items.length;
    setGpFocus(items[nextIdx]);
    if (window.BS.Audio) window.BS.Audio.select();
  }

  function activateFocusedInModal() {
    const modal = window.BS.UI && window.BS.UI.getActiveModal ? window.BS.UI.getActiveModal() : null;
    if (modal === 'pc' && window.BS.UI.handlePcActionKey && window.BS.UI.handlePcActionKey()) {
      return true;
    }

    const ctx = ensureModalFocusValid();
    if (!ctx || ctx.items.length === 0) return false;

    let target = focusedEl;
    if (!target || !ctx.items.includes(target)) {
      // Auto-select first focusable item (or preferred language button on lang screen)
      if (isLangScreenVisible()) {
        const pref = isEn() ? $('btn-lang-en') : $('btn-lang-zh');
        target = ctx.items.includes(pref) ? pref : ctx.items[0];
      } else {
        target = ctx.items[0];
      }
      setGpFocus(target);
      if (!isLangScreenVisible()) {
        // First A press highlights the item if nothing was focused yet, so user doesn't click blindly
        if (window.BS.Audio) window.BS.Audio.select();
        return true;
      }
    }

    if (target.tagName === 'SELECT') {
      const len = target.options ? target.options.length : 0;
      if (len > 0) {
        target.selectedIndex = (target.selectedIndex + 1) % len;
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
        if (window.BS.Audio) window.BS.Audio.select();
      }
      return true;
    }

    target.click();
    return true;
  }

  function jumpFocusToPrimaryInModal() {
    const ctx = ensureModalFocusValid();
    if (!ctx || ctx.items.length === 0) return;
    const primary = ctx.items.find((el) => el.classList.contains('primary'));
    if (primary) {
      setGpFocus(primary);
      if (window.BS.Audio) window.BS.Audio.select();
    }
  }

  // ===== Direction Reading (D-Pad + Left Stick + Generic Axis Fallback) =====
  function readPrimaryDir(gp) {
    if (customBindings) return bindingSteps.slice(0, 4).find(dir => bindingActive(gp, customBindings[dir])) || null;
    if (isButtonDown(gp, BTN.DPAD_UP)) return 'up';
    if (isButtonDown(gp, BTN.DPAD_DOWN)) return 'down';
    if (isButtonDown(gp, BTN.DPAD_LEFT)) return 'left';
    if (isButtonDown(gp, BTN.DPAD_RIGHT)) return 'right';

    const axes = gp.axes || [];
    const lx = axes[0] || 0;
    const ly = axes[1] || 0;
    const ax = Math.abs(lx);
    const ay = Math.abs(ly);

    if (ax > STICK_DEADZONE || ay > STICK_DEADZONE) {
      if (ay >= ax) {
        return ly < 0 ? 'up' : 'down';
      }
      return lx < 0 ? 'left' : 'right';
    }

    // Fallback for some generic non-standard Bluetooth controllers that map D-Pad to axes 6/7
    if (gp.mapping !== 'standard' && axes.length >= 8) {
      const hx = axes[6] || 0;
      const hy = axes[7] || 0;
      if (hy < -0.5) return 'up';
      if (hy > 0.5) return 'down';
      if (hx < -0.5) return 'left';
      if (hx > 0.5) return 'right';
    }

    return null;
  }

  function readRightStickY(gp) {
    const axes = gp.axes || [];
    if (axes.length < 4) return 0;
    const ry = axes[3] || 0;
    return Math.abs(ry) > RIGHT_STICK_DEADZONE ? ry : 0;
  }

  // ===== Discrete Menu / Overlay Direction Dispatch =====
  function dispatchMenuDir(dir) {
    if (!dir || !hooks) return;

    if (isLangScreenVisible()) {
      navigateModal(dir);
      return;
    }

    const modal = window.BS.UI.getActiveModal();

    if (hooks.isTitleVisible() && !modal) {
      if (dir === 'up') window.BS.UI.moveTitleCursor(-1);
      if (dir === 'down') window.BS.UI.moveTitleCursor(1);
      return;
    }

    if (modal === 'pause') {
      if (dir === 'up') window.BS.UI.movePauseCursor(-1);
      if (dir === 'down') window.BS.UI.movePauseCursor(1);
      return;
    }

    if (isDialogueVisible() && !modal) {
      if (dir === 'up') window.BS.UI.handleDialogueKey('ArrowUp');
      if (dir === 'down') window.BS.UI.handleDialogueKey('ArrowDown');
      return;
    }

    if (modal) {
      navigateModal(dir);
    }
  }

  // ===== Button Edge Handlers =====
  function handlePressA() {
    if (!hooks || hooks.isFading()) return;
    if (window.BS.Audio && window.BS.Audio.unlockTitleBgmIfNeeded) {
      try {
        window.BS.Audio.unlockTitleBgmIfNeeded();
      } catch {}
    }

    if (isLangScreenVisible()) {
      activateFocusedInModal();
      return;
    }

    const modal = window.BS.UI.getActiveModal();
    if (hooks.isTitleVisible() && !modal) {
      hooks.triggerA();
      return;
    }
    if (modal === 'pause') {
      hooks.triggerA();
      return;
    }
    if (isDialogueVisible() && !modal) {
      hooks.triggerA();
      return;
    }
    if (modal) {
      activateFocusedInModal();
      return;
    }
    hooks.triggerA();
  }

  function handlePressB() {
    if (!hooks || hooks.isFading()) return;
    if (isLangScreenVisible()) return;

    const modal = window.BS.UI.getActiveModal();
    if (isDialogueVisible() && !modal) {
      // Allow B to finish typing animation safely without choosing an option
      if (window.BS.UI.skipDialogueTyping) {
        window.BS.UI.skipDialogueTyping();
      }
      return;
    }
    if (modal) {
      clearGpFocus();
      hooks.triggerB();
    }
  }

  function handlePressStart() {
    if (!hooks || hooks.isFading()) return;
    if (isLangScreenVisible()) {
      activateFocusedInModal();
      return;
    }
    clearGpFocus();
    hooks.togglePauseMenu();
  }

  function handlePressSelect() {
    if (!hooks || hooks.isFading()) return;
    if (isLangScreenVisible()) return;
    clearGpFocus();
    hooks.toggleSelectNotes();
  }

  function handlePressX() {
    if (!hooks || hooks.isFading()) return;
    if (isLangScreenVisible()) return;
    const modal = window.BS.UI.getActiveModal();
    if (hooks.isTitleVisible() && !modal && hooks.toggleLanguage) {
      hooks.toggleLanguage();
      return;
    }
    if (modal && modal !== 'pause') {
      jumpFocusToPrimaryInModal();
    }
  }

  function handlePressBumper(isNext) {
    if (!hooks || hooks.isFading()) return;
    if (isLangScreenVisible()) {
      navigateModal(isNext ? 'down' : 'up');
      return;
    }
    const modal = window.BS.UI.getActiveModal();
    if (hooks.isTitleVisible() && !modal) {
      window.BS.UI.moveTitleCursor(isNext ? 1 : -1);
      return;
    }
    if (modal === 'pause') {
      window.BS.UI.movePauseCursor(isNext ? 1 : -1);
      return;
    }
    if (modal) {
      window.BS.UI.scrollActiveModal(isNext ? 240 : -240);
    }
  }

  // ===== Main Per-Frame Poll (Called from main.js requestAnimationFrame loop) =====
  function poll(now) {
    if (!hooks) return;
    const gp = getActiveGamepad();

    if (!gp) {
      if (connectedIndex !== null) {
        markDisconnected();
      }
      if ($('gamepad-calibration').open) updateCalibrationAvailability(null);
      return;
    }

    if (connectedIndex !== gp.index || connectedId !== (gp.id || 'Gamepad')) {
      markConnected(gp, true);
    }

    if ($('gamepad-calibration').open) {
      if (calibration) pollCalibration(gp);
      else updateCalibrationAvailability(gp);
      return;
    }

    const modal = window.BS.UI.getActiveModal();
    const inOverlayOrMenu =
      isLangScreenVisible() ||
      (hooks.isTitleVisible() && !modal) ||
      window.BS.UI.isOverlayOpen();

    // Keep modal focus clean if modal closed or DOM re-rendered
    ensureModalFocusValid();

    // 1. Directional input (D-Pad + Left Stick)
    const dir = readPrimaryDir(gp);

    if (inOverlayOrMenu) {
      // Stop any overworld movement held by gamepad
      releaseOverworldDir();

      // Update virtual D-Pad pressed highlight
      ['up', 'down', 'left', 'right'].forEach((d) => {
        setDeckButtonPressed(`.dpad-btn[data-dir="${d}"]`, dir === d, false);
      });

      if (dir) {
        if (dir !== navRepeatDir) {
          navRepeatDir = dir;
          navNextRepeatAt = now + REPEAT_INITIAL_MS;
          dispatchMenuDir(dir);
        } else if (now >= navNextRepeatAt) {
          navNextRepeatAt = now + REPEAT_INTERVAL_MS;
          dispatchMenuDir(dir);
        }
      } else {
        navRepeatDir = null;
      }
    } else {
      navRepeatDir = null;
      if (dir !== activeGpDir) {
        if (activeGpDir) {
          setDeckButtonPressed(`.dpad-btn[data-dir="${activeGpDir}"]`, false, false);
          hooks.releaseDir(activeGpDir);
        }
        activeGpDir = dir;
        if (activeGpDir) {
          setDeckButtonPressed(`.dpad-btn[data-dir="${activeGpDir}"]`, true, false);
          hooks.pushDir(activeGpDir);
        }
      }
    }

    // 2. Smooth scrolling in modals with Right Stick or LT/RT
    if (modal && modal !== 'pause') {
      const container = getActiveModalContainer();
      const ry = readRightStickY(gp);
      if (ry !== 0) {
        smoothScrollContainer(container, ry * 14);
      }
      const lt = getButtonValue(gp, BTN.LT);
      const rt = getButtonValue(gp, BTN.RT);
      if (lt > 0.2) smoothScrollContainer(container, -lt * 12);
      if (rt > 0.2) smoothScrollContainer(container, rt * 12);
    } else if (isDialogueVisible() && !modal) {
      const ry = readRightStickY(gp);
      if (ry !== 0) {
        const box = $('dialogue-box');
        if (box) box.scrollTop += ry * 10;
      }
    }

    // 3. Discrete face & system buttons (edge-triggered)
    const curA = buttonFor(gp, 'A');
    const curB = buttonFor(gp, 'B');
    const curX = buttonFor(gp, 'X');
    const curY = buttonFor(gp, 'Y');
    const curLB = buttonFor(gp, 'LB');
    const curRB = buttonFor(gp, 'RB');
    const curSelect = buttonFor(gp, 'SELECT');
    const curStart = buttonFor(gp, 'START');

    // Sync virtual GBA buttons visual pressed state on transitions
    if (curA !== !!prevButtons.A) setDeckButtonPressed('touch-a', curA, true);
    if (curB !== !!prevButtons.B) setDeckButtonPressed('touch-b', curB, true);
    if (curStart !== !!prevButtons.START) setDeckButtonPressed('btn-start-gba', curStart, true);
    const anySelect = curSelect || curY;
    if (anySelect !== !!prevButtons.ANY_SELECT) setDeckButtonPressed('btn-select-gba', anySelect, true);

    if (curA && !prevButtons.A) handlePressA();
    if (curB && !prevButtons.B) handlePressB();
    if (curStart && !prevButtons.START) handlePressStart();
    if ((curSelect && !prevButtons.SELECT) || (curY && !prevButtons.Y)) handlePressSelect();
    if (curX && !prevButtons.X) handlePressX();
    if (curLB && !prevButtons.LB) handlePressBumper(false);
    if (curRB && !prevButtons.RB) handlePressBumper(true);

    prevButtons = {
      A: curA,
      B: curB,
      X: curX,
      Y: curY,
      LB: curLB,
      RB: curRB,
      SELECT: curSelect,
      START: curStart,
      ANY_SELECT: anySelect
    };
  }

  function init(appHooks) {
    hooks = appHooks;
    $('gamepad-badge').addEventListener('click', openCalibration);
    $('title-gamepad-settings').addEventListener('click', openCalibration);
    $('gamepad-calibration-start').addEventListener('click', startCalibration);
    updateBadgeUI();
    $('gamepad-calibration').addEventListener('close', () => {
      calibration = null;
      $('gamepad-calibration-start').hidden = false;
      prevButtons = {};
      clearVisualDeckState();
    });

    window.addEventListener('gamepadconnected', (e) => {
      if (connectedIndex === null && e.gamepad?.connected) {
        markConnected(e.gamepad, true);
      }
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (e && e.gamepad && e.gamepad.index === connectedIndex) {
        const another = getActiveGamepad();
        if (another && another.index !== e.gamepad.index) {
          markConnected(another, false);
        } else {
          markDisconnected();
        }
      }
    });

    // Clear gamepad focus ring if user switches back to mouse/touch
    window.addEventListener('pointerdown', () => {
      if (focusedEl) clearGpFocus();
    }, { passive: true });

    function clearHeldInput() {
      releaseOverworldDir();
      clearVisualDeckState();
      navRepeatDir = null;
    }
    window.addEventListener('blur', clearHeldInput);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearHeldInput();
    });

    if (window.BS.I18n && window.BS.I18n.onLangChange) {
      window.BS.I18n.onLangChange(() => updateBadgeUI());
    }

    // Check if a gamepad is already connected
    const existing = getActiveGamepad();
    if (existing) {
      markConnected(existing, false);
    }
  }

  window.BS.Gamepad = {
    init,
    poll,
    isConnected: () => connectedIndex !== null,
    getConnectedId: () => connectedId,
    updateBadgeUI,
    clearFocus: clearGpFocus
  };
})();
