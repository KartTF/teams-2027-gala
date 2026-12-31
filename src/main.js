import './style.css';
import {
  DEFAULT_LEADERSHIP_MESSAGE,
  readLeadershipFromUrl,
  buildTeamsShareUrl,
  parseTeamNames,
  formatTeamNames,
  buildTeamsDeepShareHref,
  buildAdaptiveCardJson,
  initTeamsContext,
  notifyTeamsReady,
  registerTeamsTabConfig,
  shareToMeetingStage,
} from './teamsIntegration.js';
import { initGuide } from './guide.js';
import { startLiveMembers, pickVisible } from './teamsMembers.js';
import { buildKudosWallItems } from './kudosWall.js';
import {
  AVATAR_STYLES,
  OUTFIT_COLORS,
  SKIN_TONES,
  ACCESSORIES,
  loadAvatarPrefs,
  saveAvatarPrefs,
  processAvatarPhotoFile,
} from './avatarPrefs.js';
import { createAtriumAudio } from './audio.js';
import { startLyrics } from './lyrics.js';
import { createAtriumScene } from './scene/atriumScene.js';

const $ = (id) => document.getElementById(id);

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

const initialLeadership = readLeadershipFromUrl();
// A different mix for every visitor, so a big team is not always led by the same few people
for (let i = initialLeadership.team.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [initialLeadership.team[i], initialLeadership.team[j]] = [initialLeadership.team[j], initialLeadership.team[i]];
}
const NEW_YEAR_2027_MS = new Date('2027-01-01T00:00:00+05:30').getTime();
const DEFAULT_PREMIERE_CONFIG = {
  releaseAtMs: NEW_YEAR_2027_MS,
  badgeLabel: '1 Jan 2027',
  subtitle: 'Releasing automatically at midnight · 1 January 2027 (12:00 AM IST)',
  unlockNow: false,
};
let premiereConfig = { ...DEFAULT_PREMIERE_CONFIG };
const state = {
  leadership: initialLeadership,
  avatarName: 'Colleague',
  avatarPrefs: loadAvatarPrefs(),
  cameraMode: 'walk',
  entered: false,
  kudosItems: buildKudosWallItems(initialLeadership),
};
const isVideoUnlocked = () =>
  state.leadership.isPreview || premiereConfig.unlockNow || Date.now() >= premiereConfig.releaseAtMs;

function formatIstDateTime(ms) {
  try {
    const d = new Date(ms);
    const datePart = d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
    const timePart = d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
    return { datePart, timePart };
  } catch {
    return null;
  }
}

async function loadPremiereConfig() {
  try {
    const res = await fetch(`./premiere-config.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { ...DEFAULT_PREMIERE_CONFIG };
    const raw = await res.json();
    const parsedMs = typeof raw?.releaseAt === 'string' ? Date.parse(raw.releaseAt) : NaN;
    const releaseAtMs = Number.isFinite(parsedMs) ? parsedMs : DEFAULT_PREMIERE_CONFIG.releaseAtMs;
    const unlockNow = raw?.unlockNow === true;
    const auto = formatIstDateTime(releaseAtMs);
    const badgeLabel =
      clean(raw?.badgeLabel, 32) ||
      (auto ? auto.datePart.replace(/\b([A-Za-z]{3})[a-z]+\b/, '$1') : DEFAULT_PREMIERE_CONFIG.badgeLabel);
    const subtitle =
      clean(raw?.subtitle, 96) ||
      (auto ? `Releasing automatically · ${auto.datePart} (${auto.timePart} IST)` : DEFAULT_PREMIERE_CONFIG.subtitle);
    return { releaseAtMs, badgeLabel, subtitle, unlockNow };
  } catch {
    // Fail closed to default locked schedule if config cannot be read or has invalid JSON
    return { ...DEFAULT_PREMIERE_CONFIG };
  }
}

function syncTheaterControlsUI() {
  const unlocked = isVideoUnlocked();
  $('video-play-btn').textContent = unlocked ? 'Pause' : `🔒 ${premiereConfig.badgeLabel}`;
  $('video-mute-btn').classList.toggle('hidden', !unlocked);
  $('video-full-btn').classList.toggle('hidden', !unlocked);
}

const audioApi = createAtriumAudio();
// The song's words show on the stage only: not on the welcome page, in the theater or behind an open panel
startLyrics(() => {
  const busy =
    !state.entered ||
    !$('theater-controls').classList.contains('hidden') ||
    document.body.classList.contains('studio-open');
  return busy ? null : audioApi.getSongTime();
});
let sceneApi = null;
let enterTheater = () => {};
let sharedTeamTimer = null;

// Names typed into the share link. Needs no sign-in; live Teams names replace them when configured.
function showSharedTeam() {
  window.clearInterval(sharedTeamTimer);
  const { team } = state.leadership;
  if (!team.length || !sceneApi) return;
  let turn = 0;
  const show = () => {
    const members = team
      .filter((m) => m.name.toLowerCase() !== state.avatarName.toLowerCase())
      .map((m) => ({ id: m.name, name: m.name, status: m.role, rank: 0 }));
    sceneApi.setTeamMembers(pickVisible(members, sceneApi.memberSlots, turn++));
  };
  show();
  sharedTeamTimer = window.setInterval(show, 20000); // a big team all gets a turn within a few minutes
}
let toastTimer = null;

function showToast(text) {
  const toast = $('toast');
  toast.textContent = text;
  toast.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 2600);
}

function syncAudioUI() {
  const muted = audioApi.isMuted();
  const btn = $('toggle-audio-btn');
  btn.classList.toggle('active', !muted);
  btn.setAttribute('aria-pressed', String(!muted));
  $('audio-icon-on').classList.toggle('hidden', muted);
  $('audio-icon-off').classList.toggle('hidden', !muted);
  $('audio-label').textContent = muted ? 'Muted' : 'Song';
  btn.setAttribute('aria-label', 'Turn the song on or off');
}
syncAudioUI();

function updateAvatarName(name) {
  const val = clean(name, 28) || 'Colleague';
  state.avatarName = val;
  $('avatar-pill-name').textContent = val;
  $('entry-avatar-name').value = val === 'Colleague' ? '' : val;
  $('studio-name-input').value = val === 'Colleague' ? '' : val;
  $('studio-photo-initial').textContent = (val[0] || 'C').toUpperCase();
  sceneApi?.setAvatarName(val);
}

function updateAvatarPhotoUI() {
  const url = state.avatarPrefs.photoDataUrl;
  const pillImg = $('avatar-pill-photo');
  const pillDot = $('avatar-pill-dot');
  const stImg = $('studio-photo-img');
  const stInit = $('studio-photo-initial');
  const rm = $('remove-photo-btn');

  if (url) {
    pillImg.src = url;
    pillImg.classList.remove('hidden');
    pillDot.classList.add('hidden');
    stImg.src = url;
    stImg.classList.remove('hidden');
    stInit.classList.add('hidden');
    rm.classList.remove('hidden');
  } else {
    pillImg.classList.add('hidden');
    pillDot.classList.remove('hidden');
    stImg.classList.add('hidden');
    stInit.classList.remove('hidden');
    stInit.textContent = (state.avatarName[0] || 'C').toUpperCase();
    rm.classList.add('hidden');
  }
}

function applyLeadershipUI(d) {
  document.title = `${d.company} — New Year 2027 Virtual Atrium`;
  $('entry-company-badge').textContent = `${d.company} · New Year 2027`;
  $('entry-message').textContent = `"${d.msg}"`;
  $('entry-leader').textContent = `— ${d.leader}, ${d.role}`;
  $('hud-company-name').textContent = d.company;
  $('card-company').textContent = `${d.company} · Leadership`;
  $('card-body').textContent = `"${d.msg}"`;
  $('card-from').textContent = `— ${d.leader}, ${d.role}`;
  $('studio-msg-company').textContent = `${d.company.toUpperCase()} · 2027`;
  $('studio-msg-body').textContent = `"${d.msg}"`;
  $('studio-msg-from').textContent = `— ${d.leader}, ${d.role}`;
  $('fallback-message').textContent = d.msg;
  $('fallback-from').textContent = `— ${d.leader}, ${d.role}`;
}

function showKudosInspector(item) {
  const card = $('kudos-inspector');
  if (!item) {
    card.classList.add('hidden');
    return;
  }
  $('kudos-inspector-badge').textContent = item.isFeatured
    ? `◆ Leadership Message · ${item.company || state.leadership.company}`
    : '◆ Team 2027 Note';
  $('kudos-inspector-body').textContent = `"${item.text}"`;
  $('kudos-inspector-author').textContent = item.role ? `— ${item.author} · ${item.role}` : `— ${item.author}`;
  card.classList.remove('hidden');
}

function applyAvatarPrefsLive(partial) {
  state.avatarPrefs = { ...state.avatarPrefs, ...partial };
  saveAvatarPrefs(state.avatarPrefs);
  updateAvatarPhotoUI();
  renderStudioSelectors();
  sceneApi?.setAvatarPrefs(state.avatarPrefs);
}

function renderStudioSelectors() {
  const mkSeg = (id, list, key) => {
    const el = $(id);
    el.innerHTML = '';
    list.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `seg-btn${state.avatarPrefs[key] === opt.id ? ' active' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => applyAvatarPrefsLive({ [key]: opt.id }));
      el.appendChild(btn);
    });
  };
  const mkSwatch = (id, list, key) => {
    const el = $(id);
    el.innerHTML = '';
    list.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch-btn${state.avatarPrefs[key] === opt.id ? ' active' : ''}`;
      btn.style.background = opt.hex;
      btn.title = opt.label;
      btn.addEventListener('click', () => applyAvatarPrefsLive({ [key]: opt.id }));
      el.appendChild(btn);
    });
  };
  mkSeg('studio-style-options', AVATAR_STYLES, 'style');
  mkSwatch('studio-outfit-options', OUTFIT_COLORS, 'outfit');
  mkSwatch('studio-skin-options', SKIN_TONES, 'skin');
  mkSeg('studio-accessory-options', ACCESSORIES, 'accessory');
}

function openAvatarStudio() {
  if (!state.entered) {
    state.entered = true;
    updateAvatarName($('entry-avatar-name').value || state.avatarName);
    $('entry-overlay').classList.add('hidden');
    $('hud').classList.remove('hidden');
    sceneApi?.playEntrance();
    audioApi.start();
    syncAudioUI();
  }
  renderStudioSelectors();
  updateAvatarPhotoUI();
  document.body.classList.add('studio-open');
  $('avatar-backdrop').classList.remove('hidden');
  $('avatar-message-box').classList.remove('hidden');
  $('avatar-modal').classList.remove('hidden');
  sceneApi?.focusAvatarFront({ sideLayout: window.innerWidth > 780 });
}

function closeAvatarStudio() {
  document.body.classList.remove('studio-open');
  $('avatar-backdrop').classList.add('hidden');
  $('avatar-message-box').classList.add('hidden');
  $('avatar-modal').classList.add('hidden');
  if (state.entered && state.cameraMode === 'walk') sceneApi?.setCameraMode('walk');
}

function getDraftLeadership() {
  return {
    company: clean($('input-company').value, 40),
    leader: clean($('input-leader').value, 40),
    role: clean($('input-role').value, 40),
    msg: clean($('input-msg').value, 240),
    team: parseTeamNames($('input-team').value),
  };
}

function refreshShareDrawer() {
  $('msg-count').textContent = `${$('input-msg').value.length} / 240`;
  const draft = getDraftLeadership();
  const shareUrl = buildTeamsShareUrl(draft);
  $('generated-link').value = shareUrl;
  $('teams-share-link').href = buildTeamsDeepShareHref(draft, shareUrl);
}

function openShareDrawer() {
  if (!$('share-drawer').dataset.init) {
    $('input-company').value = state.leadership.hasCustomCompany ? state.leadership.company : '';
    $('input-leader').value = state.leadership.hasCustomLeader ? state.leadership.leader : '';
    $('input-role').value = state.leadership.hasCustomRole ? state.leadership.role : '';
    $('input-msg').value = state.leadership.hasCustomMsg ? state.leadership.msg : DEFAULT_LEADERSHIP_MESSAGE.msg;
    $('input-team').value = formatTeamNames(state.leadership.team);
    $('share-drawer').dataset.init = '1';
  }
  refreshShareDrawer();
  $('share-backdrop').classList.remove('hidden');
  $('share-drawer').classList.remove('hidden');
}

function closeShareDrawer() {
  $('share-backdrop').classList.add('hidden');
  $('share-drawer').classList.add('hidden');
}

function setupJoystick() {
  const base = $('joystick-base');
  const knob = $('joystick-knob');
  const maxR = 26;
  let pid = null;
  const move = (cx, cy) => {
    const r = base.getBoundingClientRect();
    let dx = cx - (r.left + r.width / 2);
    let dy = cy - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    sceneApi?.setJoystickVector(dx / maxR, -dy / maxR);
  };
  const reset = () => {
    pid = null;
    knob.style.transform = 'translate(-50%, -50%)';
    sceneApi?.setJoystickVector(0, 0);
  };
  base.addEventListener('pointerdown', (e) => {
    pid = e.pointerId;
    base.setPointerCapture?.(e.pointerId);
    move(e.clientX, e.clientY);
  });
  base.addEventListener('pointermove', (e) => {
    if (e.pointerId === pid) move(e.clientX, e.clientY);
  });
  base.addEventListener('pointerup', reset);
  base.addEventListener('pointercancel', reset);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    showToast('Copy failed — select manually');
  }
}

function initEvents() {
  $('entry-customize-btn').addEventListener('click', openAvatarStudio);
  $('enter-btn').addEventListener('click', () => {
    if (state.entered) return;
    state.entered = true;
    updateAvatarName($('entry-avatar-name').value || state.avatarName);
    $('entry-overlay').classList.add('leaving');
    $('hud').classList.remove('hidden');
    showSharedTeam();
    sceneApi?.playEntrance();
    audioApi.start();
    syncAudioUI();
    window.setTimeout(() => $('entry-overlay').classList.add('hidden'), 820);
  });

  $('avatar-pill').addEventListener('click', openAvatarStudio);
  $('close-avatar-btn').addEventListener('click', closeAvatarStudio);
  $('avatar-backdrop').addEventListener('click', closeAvatarStudio);
  $('save-avatar-btn').addEventListener('click', () => {
    closeAvatarStudio();
    showToast('Avatar saved');
  });

  $('studio-name-input').addEventListener('input', () => {
    const val = clean($('studio-name-input').value, 28) || 'Colleague';
    state.avatarName = val;
    $('avatar-pill-name').textContent = val;
    $('studio-photo-initial').textContent = (val[0] || 'C').toUpperCase();
    sceneApi?.setAvatarName(val);
  });

  $('avatar-photo-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await processAvatarPhotoFile(file);
      applyAvatarPrefsLive({ photoDataUrl: dataUrl });
      showToast('Profile photo added');
    } catch (err) {
      showToast(err.message || 'Could not load photo');
    } finally {
      e.target.value = '';
    }
  });
  $('remove-photo-btn').addEventListener('click', () => {
    applyAvatarPrefsLive({ photoDataUrl: '' });
    showToast('Photo removed');
  });

  // Snapshot PNG capture button (3D canvas + crisp Technofocus watermark!)
  $('snapshot-btn').addEventListener('click', () => {
    const rawUrl = sceneApi?.captureSnapshotDataUrl();
    if (!rawUrl) return showToast('Could not capture snapshot');
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      // Subtle bottom-left branded footer badge
      const pad = Math.round(canvas.width * 0.02);
      const badgeW = Math.round(Math.min(420, canvas.width * 0.34));
      const badgeH = 54;
      ctx.fillStyle = 'rgba(13, 17, 36, 0.82)';
      ctx.beginPath();
      ctx.roundRect(pad, canvas.height - badgeH - pad, badgeW, badgeH, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(117, 224, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${state.leadership.company} · 2027`, pad + 18, canvas.height - badgeH / 2 - pad);

      const link = document.createElement('a');
      link.download = 'technofocus-2027-atrium.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      audioApi.playChime();
      showToast('Snapshot saved! Ready to share in Teams');
    };
    img.src = rawUrl;
  });

  // Teams Meeting Side Panel "Present to Meeting Stage" action
  $('share-to-stage-btn').addEventListener('click', async () => {
    const stageUrl = buildTeamsShareUrl({ ...state.leadership, view: 'theater' });
    const ok = await shareToMeetingStage(stageUrl);
    showToast(ok ? 'Shared to Teams Meeting Stage!' : 'Use Share button in Teams to present on Stage');
  });

  $('toggle-audio-btn').addEventListener('click', () => {
    const muted = audioApi.toggleMute();
    syncAudioUI();
    if (!muted) audioApi.playChime();
    showToast(muted ? 'Song muted' : 'Song playing');
  });

  $('toggle-message-btn').addEventListener('click', () => {
    const collapsed = $('message-card').classList.toggle('collapsed');
    $('toggle-message-btn').classList.toggle('active', !collapsed);
  });
  $('close-message-btn').addEventListener('click', () => {
    $('message-card').classList.add('collapsed');
    $('toggle-message-btn').classList.remove('active');
  });

  $('close-kudos-inspector-btn').addEventListener('click', () => {
    showKudosInspector(null);
    sceneApi?.clearActiveKudos();
  });

  $('toggle-mode-btn').addEventListener('click', () => {
    $('theater-controls').classList.add('hidden');
    sceneApi?.pauseVideoAudio();
    audioApi.restorePreference();
    syncAudioUI();
    const next = state.cameraMode === 'walk' ? 'orbit' : 'walk';
    state.cameraMode = next;
    const isWalk = next === 'walk';
    $('toggle-mode-btn').classList.toggle('active', isWalk);
    $('toggle-mode-btn').setAttribute('aria-pressed', String(isWalk));
    $('mode-label').textContent = isWalk ? 'Walk' : 'Orbit';
    $('joystick-zone').classList.toggle('hidden-mode', !isWalk);
    $('controls-hint').style.opacity = isWalk ? '1' : '0';
    sceneApi?.setCameraMode(next);
    showToast(isWalk ? 'Walk mode' : 'Orbit overview mode');
  });

  // Watch TF 2027 Video Theater Controls
  enterTheater = ({ directClick = true } = {}) => {
    $('joystick-zone').classList.add('hidden-mode');
    $('controls-hint').style.opacity = '0';
    $('theater-controls').classList.remove('hidden');
    syncTheaterControlsUI();
    const unlocked = isVideoUnlocked();
    const hadMusicOn = !audioApi.isMuted();
    if (unlocked && directClick && hadMusicOn) {
      audioApi.setMuted(true, { remember: false });
      syncAudioUI();
    }
    if (unlocked) {
      $('video-mute-btn').textContent = directClick ? 'Mute Video' : 'Sound On';
    }
    sceneApi?.enterTheaterMode({
      preferUnmuted: unlocked,
      onAudioState: (muted, fellBack) => {
        $('video-mute-btn').textContent = muted ? 'Sound On' : 'Mute Video';
        if (!muted) {
          audioApi.setMuted(true, { remember: false });
          syncAudioUI();
          if (directClick) {
            showToast('2027 Premiere playing with sound (song paused)');
          }
        } else {
          if (fellBack && hadMusicOn) {
            audioApi.setMuted(false, { remember: false });
            syncAudioUI();
          }
          if (directClick || fellBack) {
            showToast('Autoplay muted by browser — tap Sound On for audio');
          }
        }
      },
    });
    if (!unlocked) {
      showToast(`🔒 ${premiereConfig.subtitle}`);
    }
  };

  ['pointerdown', 'keydown'].forEach((type) =>
    window.addEventListener(type, () => {
      if (state.entered) audioApi.wake();
    })
  );

  $('watch-video-btn').addEventListener('click', () => enterTheater({ directClick: true }));

  // Anyone already seated when the premiere opens gets the film with its sound, and the song pauses
  if (!isVideoUnlocked()) {
    const waitForPremiere = window.setInterval(() => {
      if (!sceneApi?.getVideoState().released) return;
      window.clearInterval(waitForPremiere);
      const seated = !$('theater-controls').classList.contains('hidden') && $('video-modal').classList.contains('hidden');
      if (state.entered && seated) enterTheater({ directClick: true });
    }, 250);
  }

  $('video-play-btn').addEventListener('click', () => {
    if (!isVideoUnlocked()) {
      showToast(`🔒 ${premiereConfig.subtitle}`);
      return;
    }
    const playing = sceneApi?.toggleVideoPlay();
    $('video-play-btn').textContent = playing ? 'Pause' : 'Play';
  });

  $('video-mute-btn').addEventListener('click', () => {
    if (!isVideoUnlocked()) {
      showToast(`🔒 ${premiereConfig.subtitle}`);
      return;
    }
    const muted = sceneApi?.toggleVideoMute();
    $('video-mute-btn').textContent = muted ? 'Sound On' : 'Mute Video';
    if (!muted) {
      audioApi.setMuted(true, { remember: false });
      syncAudioUI();
      showToast('Video sound on (song paused)');
    } else {
      audioApi.setMuted(false, { remember: false });
      syncAudioUI();
      showToast('Video muted (song playing)');
    }
  });

  $('video-cheer-btn').addEventListener('click', () => {
    sceneApi?.triggerTheaterCheer();
    audioApi.playFireworkSound();
    showToast('Standing ovation from the Technofocus team! 🎉');
  });

  $('video-full-btn').addEventListener('click', () => {
    if (!isVideoUnlocked()) {
      showToast(`🔒 ${premiereConfig.subtitle}`);
      return;
    }
    audioApi.setMuted(true, { remember: false });
    syncAudioUI();
    sceneApi?.pauseVideoAudio();
    const modalVideo = $('modal-video-el');
    if (!modalVideo.src) modalVideo.src = './tf-2027.mp4';
    modalVideo.muted = false;
    $('video-modal').classList.remove('hidden');
    modalVideo.play().catch(() => {});
  });

  $('close-video-modal-btn').addEventListener('click', () => {
    const modalVideo = $('modal-video-el');
    modalVideo.pause();
    $('video-modal').classList.add('hidden');
    // Back in the theater seat, the film on the big screen has its sound again
    if (!$('theater-controls').classList.contains('hidden')) enterTheater({ directClick: true });
  });

  $('video-back-btn').addEventListener('click', () => {
    $('theater-controls').classList.add('hidden');
    sceneApi?.pauseVideoAudio();
    audioApi.restorePreference();
    syncAudioUI();
    state.cameraMode = 'orbit';
    $('toggle-mode-btn').classList.remove('active');
    $('toggle-mode-btn').setAttribute('aria-pressed', 'false');
    $('mode-label').textContent = 'Orbit';
    sceneApi?.setCameraMode('orbit');
  });

  $('fireworks-btn').addEventListener('click', () => {
    sceneApi?.launchFireworkShow(5);
    audioApi.playFireworkSound();
    showToast('Fireworks launched');
  });

  // Organiser tools stay out of guests' way: add ?edit=1 to the address to use them
  const isOrganiser = new URLSearchParams(window.location.search).get('edit') === '1';
  $('open-share-btn').classList.toggle('hidden', !isOrganiser);
  $('fallback-share-btn').classList.toggle('hidden', !isOrganiser);
  $('open-share-btn').addEventListener('click', openShareDrawer);
  $('fallback-share-btn').addEventListener('click', openShareDrawer);
  $('close-share-btn').addEventListener('click', closeShareDrawer);
  $('share-backdrop').addEventListener('click', closeShareDrawer);
  ['input-company', 'input-leader', 'input-role', 'input-msg', 'input-team'].forEach((id) => {
    $(id).addEventListener('input', refreshShareDrawer);
  });
  $('copy-link-btn').addEventListener('click', () => copyText($('generated-link').value, 'Teams link copied!'));
  $('copy-adaptive-card-btn').addEventListener('click', () => {
    const json = buildAdaptiveCardJson(getDraftLeadership(), $('generated-link').value);
    copyText(json, 'Adaptive Card JSON copied for Teams!');
  });
  $('preview-here-btn').addEventListener('click', () => {
    const url = buildTeamsShareUrl(getDraftLeadership());
    window.history.replaceState({}, '', url);
    state.leadership = readLeadershipFromUrl(new URL(url).search, new URL(url).hash);
    showSharedTeam();
    applyLeadershipUI(state.leadership);
    state.kudosItems = buildKudosWallItems(state.leadership);
    sceneApi?.setKudosItems(state.kudosItems, { focusId: 'featured-leadership' });
    closeShareDrawer();
    showToast('Previewing updated leadership message');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('video-modal').classList.contains('hidden')) {
        $('modal-video-el').pause();
        $('video-modal').classList.add('hidden');
      }
      if (!$('avatar-modal').classList.contains('hidden')) closeAvatarStudio();
      if (!$('share-drawer').classList.contains('hidden')) closeShareDrawer();
    }
  });

  window.addEventListener(
    'pointerdown',
    () => {
      if (state.entered && !audioApi.isMuted() && audioApi.getState().contextState !== 'running') audioApi.start();
    },
    { passive: true }
  );

  setupJoystick();
}

function setupScene() {
  try {
    sceneApi = createAtriumScene($('scene-container'), {
      avatarName: state.avatarName,
      avatarPrefs: state.avatarPrefs,
      kudosItems: state.kudosItems,
      releaseAtMs: premiereConfig.releaseAtMs,
      releaseBadgeLabel: premiereConfig.badgeLabel,
      releaseSubtitle: premiereConfig.subtitle,
      allowVideoPreview: state.leadership.isPreview || premiereConfig.unlockNow,
      onNearbyKudos: showKudosInspector,
      onSelectKudos: (item) => {
        showKudosInspector(item);
        audioApi.playChime();
      },
      onFirework: () => audioApi.playFireworkSound(),
      onCelebrate: () => audioApi.playChime(),
      onColleagueGreet: (name, role, msg) => {
        audioApi.playChime();
        showToast(msg ? `${name} (${role}): "${msg}"` : role ? `${name} · ${role}` : name);
      },
      onVideoLockedClick: () => {
        audioApi.playChime();
        showToast(`🔒 ${premiereConfig.subtitle}`);
      },
      onVideoReleased: () => {
        syncTheaterControlsUI();
        audioApi.playChime();
        showToast('🎉 The Technofocus 2027 Premiere Film is now live!');
      },
    });
  } catch (err) {
    console.error('WebGL init failed:', err);
    $('entry-overlay').classList.add('hidden');
    $('hud').classList.add('hidden');
    $('webgl-fallback').classList.remove('hidden');
  }
}

// Live Countdown Timer to Jan 1, 2027 (local timezone)
let countdownFired = false;
function startCountdown2027() {
  const targetMs = NEW_YEAR_2027_MS;
  const pill = $('countdown-pill');
  const label = $('countdown-label');
  const timeEl = $('countdown-time');

  const tick = () => {
    const diff = targetMs - Date.now();
    if (diff <= 0) {
      pill.classList.add('celebrating');
      label.textContent = '🎉';
      timeEl.textContent = 'HAPPY NEW YEAR 2027!';
      if (!countdownFired && state.entered) {
        countdownFired = true;
        sceneApi?.launchFireworkShow(10);
        audioApi.playChime();
      }
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad2 = (n) => String(n).padStart(2, '0');
    label.textContent = '2027 In';
    timeEl.textContent = `${d}d : ${pad2(h)}h : ${pad2(m)}m : ${pad2(s)}s`;
  };
  tick();
  window.setInterval(tick, 1000);
}

function applyTeamsTheme(theme) {
  const t = theme === 'default' || theme === 'light' ? 'default' : theme === 'contrast' ? 'contrast' : 'dark';
  document.documentElement.setAttribute('data-teams-theme', t);
}

function applyTeamsFrameContext(frameContext) {
  document.body.classList.toggle('teams-meeting-stage', frameContext === 'meetingStage');
  document.body.classList.toggle('teams-side-panel', frameContext === 'sidePanel');
  if (frameContext === 'sidePanel') {
    $('share-to-stage-btn').classList.remove('hidden');
  }
}

// Handle Teams Channel/Meeting Tab Configuration Screen (?configure=1)
if (state.leadership.isConfigure) {
  $('entry-overlay').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('guide').classList.add('hidden');
  $('teams-config-screen').classList.remove('hidden');
  $('cfg-company').value = state.leadership.company;
  $('cfg-leader').value = state.leadership.hasCustomLeader ? state.leadership.leader : 'Akash Jain & Ranjana Jain';
  $('cfg-role').value = state.leadership.hasCustomRole ? state.leadership.role : 'Technofocus Leadership';
  $('cfg-msg').value = state.leadership.msg;
  $('cfg-team').value = formatTeamNames(state.leadership.team);
  initTeamsContext({ onThemeChange: applyTeamsTheme }).then((ctx) => {
    if (ctx?.inTeams) {
      applyTeamsTheme(ctx.theme);
      registerTeamsTabConfig(() => ({
        tabName: $('cfg-tab-name').value.trim() || 'Technofocus 2027',
        company: $('cfg-company').value.trim() || 'Technofocus',
        leader: $('cfg-leader').value.trim() || 'Executive Leadership',
        role: $('cfg-role').value.trim() || 'Technofocus Leadership',
        msg: $('cfg-msg').value.trim() || DEFAULT_LEADERSHIP_MESSAGE.msg,
        view: $('cfg-view').value,
        team: parseTeamNames($('cfg-team').value),
      }));
      notifyTeamsReady();
    }
  });
} else {
  (async () => {
    // Show the guide first, then load the 3D atrium behind it
    let guide = null;
    if (!$('guide').classList.contains('hidden')) {
      guide = initGuide({
        team: state.leadership.team,
        getFilm: () => {
          const at = formatIstDateTime(premiereConfig.releaseAtMs);
          return { open: isVideoUnlocked(), when: at ? `${at.datePart.replace(/ \d{4}$/, '')} at ${at.timePart} IST` : premiereConfig.badgeLabel };
        },
        onContinue: () => $('entry-avatar-name').focus({ preventScroll: true }),
      });
      $('entry-guide-btn').addEventListener('click', guide.open);
      guide.open();
    }
    premiereConfig = await loadPremiereConfig();
    await new Promise((done) => window.setTimeout(done, 30)); // let the guide paint
    applyLeadershipUI(state.leadership);
    updateAvatarPhotoUI();
    syncAudioUI();
    setupScene();
    showSharedTeam();
    initEvents();
    startCountdown2027();

    // Deep link support (?view=theater / ?view=avatar)
    if (state.leadership.view === 'theater') {
      state.entered = true;
      $('entry-overlay').classList.add('hidden');
      $('hud').classList.remove('hidden');
      enterTheater({ directClick: false });
    } else if (state.leadership.view === 'avatar') {
      openAvatarStudio();
    }
    guide?.setReady();

    // Automatically read Teams context, theme, meeting frameContext & notify native splash complete
    initTeamsContext({ onThemeChange: applyTeamsTheme }).then((ctx) => {
      if (ctx?.inTeams) {
        applyTeamsTheme(ctx.theme);
        applyTeamsFrameContext(ctx.frameContext);
        if (ctx.userName) updateAvatarName(ctx.userName);
        if (ctx.teamName && !state.leadership.hasCustomCompany) {
          state.leadership.company = ctx.teamName;
          applyLeadershipUI(state.leadership);
        }
        notifyTeamsReady();
        showToast(`Connected to Microsoft Teams${ctx.teamName ? ` · ${ctx.teamName}` : ''}`);
        if (sceneApi) {
          startLiveMembers(ctx, {
            slots: sceneApi.memberSlots,
            onMembers: (visible) => {
              window.clearInterval(sharedTeamTimer);
              sceneApi.setTeamMembers(visible);
            },
          }).then((status) => {
            if (status === 'live') showToast('Your Teams colleagues are here');
            else if (status === 'failed') showToast('Could not load live Teams names');
          });
        }
      }
    });
  })();
}
