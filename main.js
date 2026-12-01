const pages = Array.from(document.querySelectorAll('[data-page]'));
if (new URLSearchParams(window.location.search).has('motion-review')) document.documentElement.classList.add('motion-review');
const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
const primaryNav = document.querySelector('.primary-nav');
const navDropdown = document.querySelector('.nav-dropdown');
const menuToggle = document.querySelector('.menu-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const allowedPages = ['nccn', 'students', 'campuses', 'outcomes', 'companies', 'events', 'advisors', 'login'];
const pageTitles = { nccn: 'NCCN', students: 'Students', campuses: 'College Membership', outcomes: 'Colleges', companies: 'Companies', events: 'Host Your Event', advisors: 'About Us', login: 'Login' };
let activePage = 'nccn';
let studentIntroTimeline;
let aboutIntroTimeline;

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ duration: .62, ease: 'power3.out' });
}

function animatePageIn(page) {
  if (!window.gsap || reducedMotion || !page) return;
  if (page.dataset.page === 'advisors') {
    animateAboutHero(page);
    return;
  }
  if (page.dataset.page === 'students') {
    animateStudentHero(page);
    return;
  }
  const primary = page.querySelector('.hero-copy, .inner-hero, .event-copy, .login-heading, .advisor-board-heading');
  const supporting = page.querySelector('.network-stage, .profile-experience, .membership-grid, .outcome-layout, .company-dashboard, .floating-events, .login-options, .advisor-signal, .founder-layout, .advisor-list');
  const sequence = gsap.timeline({ defaults: { ease: 'power3.out' } });
  if (primary) {
    const pieces = gsap.utils.toArray(primary.children).filter((node) => !node.matches('.eyebrow'));
    sequence.fromTo(pieces, { autoAlpha: .38, y: 12 }, { autoAlpha: 1, y: 0, duration: .56, stagger: .04, clearProps: 'transform,opacity,visibility' }, 0);
  }
  if (supporting) {
    sequence.fromTo(supporting, { autoAlpha: .46, y: 10, scale: .99 }, { autoAlpha: 1, y: 0, scale: 1, duration: .64, clearProps: 'transform,opacity,visibility' }, .08);
  }
}

function animateAboutHero(page) {
  const reel = page.querySelector('.about-reel');
  const headingPieces = reel ? Array.from(reel.querySelectorAll('.about-reel-heading > *')) : [];
  const photos = reel ? Array.from(reel.querySelectorAll('.about-photo')) : [];
  const controls = reel?.querySelector('.about-reel-controls');
  if (!reel || !photos.length) return;
  if (aboutIntroTimeline) aboutIntroTimeline.kill();
  requestAnimationFrame(() => moveAboutPhoto(0, false));
  aboutIntroTimeline = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      gsap.set([...headingPieces, ...photos, controls], { clearProps: 'transform,opacity,visibility' });
      aboutIntroTimeline = null;
    }
  });
  aboutIntroTimeline
    .fromTo(headingPieces, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .56, stagger: .06 }, 0)
    .fromTo(photos, { autoAlpha: 0, y: 80, scale: .9 }, { autoAlpha: 1, y: 0, scale: 1, duration: .78, stagger: { each: .07, from: 'center' } }, .18)
    .fromTo(controls, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .42 }, .68);
}

function animateStudentHero(page) {
  const hero = page.querySelector('.student-hero');
  const curtain = hero?.querySelector('.student-intro-curtain');
  const curtainPieces = curtain ? Array.from(curtain.querySelectorAll('.student-intro-mark, i, small')) : [];
  const copyPieces = hero ? Array.from(hero.querySelectorAll('.hero-copy > *')).filter((node) => !node.matches('.eyebrow')) : [];
  const phone = hero?.querySelector('.profile-phone');
  const chips = hero ? Array.from(hero.querySelectorAll('.profile-chip')) : [];
  const phoneChrome = hero?.querySelector('.phone-bar');
  const phoneContent = hero?.querySelector('.profile-track');
  const status = hero?.querySelector('.profile-status');
  if (!hero || !curtain || !phone || !chips.length) return;

  if (studentIntroTimeline) studentIntroTimeline.kill();
  gsap.set(curtain, { autoAlpha: 1, yPercent: 0 });
  studentIntroTimeline = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onStart: () => page.classList.add('student-intro-playing'),
    onComplete: () => {
      page.classList.remove('student-intro-playing');
      gsap.set(curtain, { autoAlpha: 0, yPercent: 0 });
      gsap.set([...copyPieces, phone, ...chips, phoneChrome, phoneContent, status], { clearProps: 'transform,opacity,visibility' });
      studentIntroTimeline = null;
    }
  });

  studentIntroTimeline
    .fromTo(curtainPieces, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .42, stagger: .06 }, 0)
    .to(curtain, { yPercent: -100, duration: .68, ease: 'power4.inOut' }, .48)
    .fromTo(phone, { autoAlpha: 0, y: 120, scale: .86 }, { autoAlpha: 1, y: 0, scale: 1, duration: .92, ease: 'power4.out' }, .66)
    .fromTo(phoneChrome, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: .42 }, .98)
    .fromTo(phoneContent, { autoAlpha: 0, scale: .97 }, { autoAlpha: 1, scale: 1, duration: .56 }, 1.04)
    .fromTo(chips, { autoAlpha: 0, x: (index) => index < 2 ? -56 : 56, y: 16, scale: .96 }, { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: .64, stagger: .09, clearProps: 'transform,opacity,visibility' }, .92)
    .fromTo(copyPieces, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .56, stagger: .05, clearProps: 'transform,opacity,visibility' }, .86)
    .fromTo(status, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .42 }, 1.28);
}

function showPage(name, scroll = true) {
  const nextPage = allowedPages.includes(name) ? name : activePage;
  activePage = nextPage;
  pages.forEach((page) => {
    const active = page.dataset.page === nextPage;
    page.hidden = !active;
    page.classList.toggle('is-active', active);
  });
  navLinks.forEach((link) => {
    const active = link.dataset.nav === nextPage;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  primaryNav.classList.remove('is-open');
  if (navDropdown) {
    navDropdown.classList.toggle('is-active', nextPage === 'advisors');
  }
  menuToggle.setAttribute('aria-expanded', 'false');
  document.title = `${pageTitles[nextPage]} · Proofile`;
  animatePageIn(pages.find((page) => page.dataset.page === nextPage));
  if (scroll) window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
}

function syncRoute() {
  const hash = window.location.hash.slice(1);
  const destination = allowedPages.includes(hash) ? hash : (!hash ? 'nccn' : activePage);
  const shouldTransition = destination !== activePage && !reducedMotion && typeof document.startViewTransition === 'function';
  if (shouldTransition) document.startViewTransition(() => showPage(destination));
  else showPage(destination, Boolean(hash));
}

navLinks.forEach((link) => link.addEventListener('click', () => {
  const pageName = link.dataset.nav;
  if (pageName === activePage) showPage(pageName);
}));
window.addEventListener('hashchange', syncRoute);
menuToggle.addEventListener('click', () => {
  const open = !primaryNav.classList.contains('is-open');
  primaryNav.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
});

document.querySelectorAll('.reveal').forEach((node) => node.classList.add('is-visible'));

const networkStories = {
  NCCN: 'A shared national grid connecting institutions, verified talent and corporate opportunity.',
  Students: 'Build a portable, verified career identity with projects, skills and video pitches.',
  Campuses: 'Become active national nodes with greater visibility, collaboration and readiness insight.',
  Industry: 'Reach an efficient cluster of verified campuses and student talent nationwide.'
};
const networkTitle = document.getElementById('network-title');
const networkCopy = document.getElementById('network-copy');
document.querySelectorAll('[data-network]').forEach((node) => {
  node.addEventListener('click', () => {
    document.querySelectorAll('[data-network]').forEach((peer) => peer.classList.toggle('is-active', peer === node));
    networkTitle.textContent = node.dataset.network;
    networkCopy.textContent = networkStories[node.dataset.network];
    if (window.gsap && !reducedMotion) {
      gsap.fromTo('.network-readout', { autoAlpha: .5, y: 8 }, { autoAlpha: 1, y: 0, duration: .35, ease: 'power2.out', clearProps: 'transform,opacity,visibility' });
    }
  });
});

const companyLoop = document.querySelector('.company-loop');
const marqueeToggle = document.querySelector('[data-marquee-toggle]');
if (companyLoop && marqueeToggle) {
  marqueeToggle.addEventListener('click', () => {
    const paused = companyLoop.classList.toggle('is-paused');
    marqueeToggle.setAttribute('aria-pressed', String(paused));
    marqueeToggle.textContent = paused ? 'Resume motion' : 'Pause motion';
  });
  if (window.ScrollTrigger && !reducedMotion) {
    ScrollTrigger.create({
      trigger: companyLoop,
      start: 'top bottom',
      end: 'bottom top',
      onEnter: () => companyLoop.classList.remove('is-offscreen'),
      onEnterBack: () => companyLoop.classList.remove('is-offscreen'),
      onLeave: () => companyLoop.classList.add('is-offscreen'),
      onLeaveBack: () => companyLoop.classList.add('is-offscreen')
    });
  }
}

const aboutReel = document.querySelector('.about-reel');
const aboutViewport = document.querySelector('.about-reel-viewport');
const aboutTrack = document.querySelector('.about-reel-track');
const aboutPhotos = Array.from(document.querySelectorAll('[data-about-photo]'));
const aboutDetail = document.querySelector('.about-photo-detail');
const aboutDetailImage = document.getElementById('about-detail-image');
const aboutDetailTitle = document.getElementById('about-detail-title');
const aboutDetailCopy = document.getElementById('about-detail-copy');
const aboutCount = document.getElementById('about-reel-count');
let aboutIndex = 0;
let aboutTimer;

function moveAboutPhoto(index, animate = true) {
  if (!aboutViewport || !aboutTrack || !aboutPhotos.length) return;
  aboutIndex = (index + aboutPhotos.length) % aboutPhotos.length;
  const activePhoto = aboutPhotos[aboutIndex];
  const targetX = (aboutViewport.clientWidth / 2) - activePhoto.offsetLeft - (activePhoto.offsetWidth / 2);
  aboutPhotos.forEach((photo, photoIndex) => {
    const active = photoIndex === aboutIndex;
    photo.classList.toggle('is-active', active);
    photo.setAttribute('aria-pressed', String(active));
  });
  aboutCount.textContent = String(aboutIndex + 1).padStart(2, '0');
  if (window.gsap && animate && !reducedMotion) gsap.to(aboutTrack, { x: targetX, duration: .72, ease: 'power3.inOut', overwrite: 'auto' });
  else if (window.gsap) gsap.set(aboutTrack, { x: targetX });
  else aboutTrack.style.transform = `translateX(${targetX}px)`;
}

function openAboutDetail(photo) {
  if (!aboutDetail || !photo) return;
  const image = photo.querySelector('img');
  aboutDetailImage.src = image.src;
  aboutDetailImage.alt = image.alt;
  aboutDetailTitle.textContent = photo.dataset.title;
  aboutDetailCopy.textContent = photo.dataset.copy;
  aboutDetail.hidden = false;
  if (!window.gsap || reducedMotion) return;
  const figure = aboutDetail.querySelector('figure');
  const copy = aboutDetail.querySelector('div');
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo(aboutDetail, { autoAlpha: 0 }, { autoAlpha: 1, duration: .25 }, 0)
    .fromTo(figure, { autoAlpha: 0, x: -48, scale: .97 }, { autoAlpha: 1, x: 0, scale: 1, duration: .62 }, .05)
    .fromTo(copy.children, { autoAlpha: 0, x: 32 }, { autoAlpha: 1, x: 0, duration: .5, stagger: .06 }, .18);
}

function closeAboutDetail() {
  if (!aboutDetail || aboutDetail.hidden) return;
  if (!window.gsap || reducedMotion) {
    aboutDetail.hidden = true;
    return;
  }
  gsap.to(aboutDetail, { autoAlpha: 0, duration: .25, ease: 'power2.in', onComplete: () => {
    aboutDetail.hidden = true;
    gsap.set(aboutDetail, { clearProps: 'opacity,visibility' });
  } });
}

aboutPhotos.forEach((photo, index) => photo.addEventListener('click', () => {
  moveAboutPhoto(index);
  openAboutDetail(photo);
}));
document.querySelector('[data-about-prev]')?.addEventListener('click', () => moveAboutPhoto(aboutIndex - 1));
document.querySelector('[data-about-next]')?.addEventListener('click', () => moveAboutPhoto(aboutIndex + 1));
document.querySelector('[data-about-close]')?.addEventListener('click', closeAboutDetail);
window.addEventListener('resize', () => {
  if (activePage === 'advisors') moveAboutPhoto(aboutIndex, false);
});

if (aboutReel && !reducedMotion) {
  aboutTimer = window.setInterval(() => {
    if (activePage !== 'advisors' || document.hidden || !aboutDetail?.hidden || aboutReel.matches(':hover') || aboutReel.matches(':focus-within')) return;
    moveAboutPhoto(aboutIndex + 1);
  }, 3800);
}

const profileLabels = ['Identity', 'Pitch video', 'Proof of work', 'Passions'];
const profileExperience = document.querySelector('.profile-experience');
const profileSlides = Array.from(document.querySelectorAll('.profile-slide'));
const profileButtons = Array.from(document.querySelectorAll('[data-profile-step]'));
const profileLabel = document.getElementById('profile-label');
const profileCount = document.getElementById('profile-count');
const profileVideo = document.querySelector('.video-slide video');
const videoToggle = document.querySelector('.video-toggle');
let profileIndex = 0;

function showProfileStep(index, userTriggered = false) {
  profileIndex = (index + profileLabels.length) % profileLabels.length;
  profileSlides.forEach((slide, slideIndex) => {
    slide.classList.toggle('is-active', slideIndex === profileIndex);
    slide.classList.toggle('is-before', slideIndex < profileIndex);
    slide.classList.toggle('is-after', slideIndex > profileIndex);
    slide.setAttribute('aria-hidden', String(slideIndex !== profileIndex));
    slide.inert = slideIndex !== profileIndex;
  });
  profileButtons.forEach((button) => button.classList.toggle('is-active', Number(button.dataset.profileStep) === profileIndex));
  profileLabel.textContent = profileLabels[profileIndex];
  profileCount.textContent = `${profileIndex + 1} / ${profileLabels.length}`;
  profileExperience.classList.remove('is-playing');
  void profileExperience.offsetWidth;
  if (!reducedMotion) profileExperience.classList.add('is-playing');
  if (profileIndex === 1) profileVideo.play().catch(() => {});
  else profileVideo.pause();
}

profileButtons.forEach((button) => button.addEventListener('click', () => showProfileStep(Number(button.dataset.profileStep), true)));
document.querySelector('.play-demo').addEventListener('click', () => {
  showProfileStep(1, true);
  if (!reducedMotion) animateStudentHero(document.querySelector('[data-page="students"]'));
});
videoToggle.addEventListener('click', () => {
  if (profileVideo.paused) profileVideo.play().catch(() => {});
  else profileVideo.pause();
});
profileVideo.addEventListener('play', () => videoToggle.querySelector('span').textContent = 'Ⅱ');
profileVideo.addEventListener('pause', () => videoToggle.querySelector('span').textContent = '▶');

showProfileStep(0);
if (!reducedMotion) window.setInterval(() => {
  if (activePage === 'students') showProfileStep(profileIndex + 1);
}, 5200);

const questComponents = [
  { key: 'identity', label: 'Identity', icon: 'AJ' },
  { key: 'pitch', label: 'Pitch video', icon: '▶' },
  { key: 'proof', label: 'Proof of work', icon: '✓' },
  { key: 'passions', label: 'Passions', icon: '✦' }
];
const runnerItems = document.getElementById('runner-items');
const runnerAvatar = document.getElementById('runner-avatar');
const runnerOverlay = document.getElementById('runner-overlay');
const questStart = document.getElementById('quest-start');
const questRestart = document.getElementById('quest-restart');
const questStrength = document.getElementById('quest-strength');
const questStreak = document.getElementById('quest-streak');
const runnerStatus = document.getElementById('runner-status');
const questComplete = document.getElementById('quest-complete');
const profileQuest = document.getElementById('profile-quest');
const questCardModal = document.getElementById('quest-card-modal');
const questCardIcon = document.getElementById('quest-card-icon');
const questCardTitle = document.getElementById('quest-card-title');
const questCardContent = document.getElementById('quest-card-content');
const questCardContinue = document.getElementById('quest-card-continue');
const questCardDetails = {
  identity: {
    title: 'Identity', icon: 'AJ', content: `<div class="quest-card-identity"><div class="quest-identity-person"><span>Verified student</span><strong>Andrew Judah</strong><small>Bengaluru, Karnataka</small></div><div class="quest-detail-panel"><div><span>Education</span><strong>B.C.A — Computer Application</strong></div><div><span>Campus</span><strong>Christ University</strong></div><div><span>Graduating class</span><strong>2027</strong></div><div><span>Shareable profile</span><strong>proofile.in/andrew</strong></div></div></div>`
  },
  pitch: {
    title: 'Pitch video', icon: '▶', content: `<video class="quest-card-video" controls muted playsinline src="assets/profile-animation.mp4"></video><p class="quest-card-copy">Andrew’s 48-second introduction brings his voice, confidence and ambition into the profile before the first interview.</p>`
  },
  proof: {
    title: 'Proof of work', icon: '✓', content: `<div class="quest-proof-list"><div class="quest-proof-item"><div><span>Leadership</span><strong>Interface ’26 — Registration & marketing lead</strong></div><b>Verified</b></div><div class="quest-proof-item"><div><span>Published article</span><strong>The Future Belongs to Those Who Build It</strong></div><b>Blog</b></div><div class="quest-proof-item"><div><span>Student initiative</span><strong>Techleons ’25 — Wall of Passion</strong></div><b>Featured</b></div></div>`
  },
  passions: {
    title: 'Passions', icon: '✦', content: `<div class="quest-passion-list"><span>Cricket</span><span>Music</span><span>Hackathons</span><span>Riding</span><span>Gaming</span><span>Community</span></div><div class="quest-card-strength"><div><span>Proofile strength</span><strong>86%</strong></div><i><b></b></i></div>`
  }
};
let questLane = 1;
let questRunning = false;
let questSpawnTimer;
let questSpawnCount = 0;
let questStreakValue = 0;
let unlockedQuest = new Set();
let questResumeAfterCard = false;
let questPreviousFocus;

function openQuestCard(key) {
  const details = questCardDetails[key];
  if (!details || !unlockedQuest.has(key)) return;
  questResumeAfterCard = questRunning && unlockedQuest.size < questComponents.length;
  questRunning = false;
  window.clearInterval(questSpawnTimer);
  questPreviousFocus = document.activeElement;
  questCardIcon.textContent = details.icon;
  questCardTitle.textContent = details.title;
  questCardContent.innerHTML = details.content;
  questCardContinue.textContent = unlockedQuest.size === questComponents.length ? 'View completed profile' : 'Continue the run';
  profileQuest.classList.add('is-card-open');
  questCardModal.hidden = false;
  questCardContinue.focus();
}

function closeQuestCard() {
  const openVideo = questCardContent.querySelector('video');
  if (openVideo) openVideo.pause();
  questCardModal.hidden = true;
  profileQuest.classList.remove('is-card-open');
  if (questResumeAfterCard && activePage === 'students') {
    questRunning = true;
    questSpawnTimer = window.setInterval(spawnRunnerItem, 1700);
  }
  if (questPreviousFocus && typeof questPreviousFocus.focus === 'function') questPreviousFocus.focus();
}

function setQuestLane(nextLane) {
  questLane = Math.max(0, Math.min(2, nextLane));
  runnerAvatar.classList.remove('lane-0', 'lane-1', 'lane-2');
  runnerAvatar.classList.add(`lane-${questLane}`);
  runnerAvatar.setAttribute('aria-label', `Your runner in lane ${questLane + 1}`);
}

function updateQuestPanel() {
  questStrength.textContent = `${unlockedQuest.size * 25}%`;
  questStreak.textContent = String(questStreakValue);
  document.querySelectorAll('[data-quest-slot]').forEach((slot) => {
    const unlocked = unlockedQuest.has(slot.dataset.questSlot);
    slot.classList.toggle('is-unlocked', unlocked);
    slot.tabIndex = unlocked ? 0 : -1;
    slot.setAttribute('aria-label', `${slot.dataset.questSlot} profile card ${unlocked ? 'unlocked' : 'locked'}`);
    slot.querySelector('b').textContent = unlocked ? 'Collected' : 'Locked';
  });
  if (unlockedQuest.size === questComponents.length) {
    questRunning = false;
    window.clearInterval(questSpawnTimer);
    questComplete.hidden = false;
    runnerStatus.textContent = 'Run complete — your whole Proofile is now unlocked.';
  }
}

function flashRunner(className) {
  runnerAvatar.classList.remove('is-hit', 'is-collecting');
  void runnerAvatar.offsetWidth;
  runnerAvatar.classList.add(className);
  window.setTimeout(() => runnerAvatar.classList.remove(className), 420);
}

function resolveRunnerItem(item) {
  if (!questRunning || !item.isConnected) return;
  const itemLane = Number(item.dataset.lane);
  let collectedKey = '';
  if (item.dataset.type === 'token') {
    const component = questComponents.find((entry) => entry.key === item.dataset.component);
    if (itemLane === questLane) {
      unlockedQuest.add(component.key);
      questStreakValue += 1;
      flashRunner('is-collecting');
      runnerStatus.textContent = `${component.label} collected. Keep running.`;
      updateQuestPanel();
      collectedKey = component.key;
    } else {
      runnerStatus.textContent = `${component.label} passed by — it will return.`;
    }
  } else if (itemLane === questLane) {
    questStreakValue = 0;
    flashRunner('is-hit');
    runnerStatus.textContent = 'Distraction hit. Change lanes and rebuild your streak.';
    updateQuestPanel();
  } else {
    questStreakValue += 1;
    runnerStatus.textContent = 'Clean move. Distraction avoided.';
    updateQuestPanel();
  }
  item.remove();
  if (collectedKey) window.setTimeout(() => openQuestCard(collectedKey), 180);
}

function spawnRunnerItem() {
  if (!questRunning || activePage !== 'students') return;
  const locked = questComponents.filter((component) => !unlockedQuest.has(component.key));
  if (!locked.length) return;
  const item = document.createElement('div');
  const lane = Math.floor(Math.random() * 3);
  const isToken = questSpawnCount % 2 === 0;
  item.dataset.lane = String(lane);
  item.style.setProperty('--lane-x', `${[22, 50, 78][lane]}%`);
  item.className = `runner-item ${isToken ? 'runner-token' : 'runner-obstacle'}`;
  if (isToken) {
    const component = locked[questSpawnCount % locked.length];
    item.dataset.type = 'token';
    item.dataset.component = component.key;
    item.innerHTML = `<i>${component.icon}</i><strong>${component.label}</strong>`;
  } else {
    item.dataset.type = 'obstacle';
    item.innerHTML = '<span>!</span>';
    item.setAttribute('aria-label', 'Distraction obstacle');
  }
  questSpawnCount += 1;
  item.addEventListener('animationend', () => resolveRunnerItem(item), { once: true });
  runnerItems.appendChild(item);
}

function startQuest(reset = false) {
  window.clearInterval(questSpawnTimer);
  questCardModal.hidden = true;
  profileQuest.classList.remove('is-card-open');
  runnerItems.replaceChildren();
  if (reset) {
    unlockedQuest = new Set();
    questStreakValue = 0;
    questSpawnCount = 0;
    questComplete.hidden = true;
  }
  setQuestLane(1);
  questRunning = true;
  runnerOverlay.hidden = true;
  runnerStatus.textContent = 'Run started — move into the lane of the next profile card.';
  updateQuestPanel();
  spawnRunnerItem();
  questSpawnTimer = window.setInterval(spawnRunnerItem, 1700);
}

document.querySelectorAll('[data-runner-move]').forEach((button) => button.addEventListener('click', () => {
  if (questRunning) setQuestLane(questLane + Number(button.dataset.runnerMove));
}));
questStart.addEventListener('click', () => startQuest(true));
questRestart.addEventListener('click', () => startQuest(true));
questCardContinue.addEventListener('click', closeQuestCard);
document.querySelectorAll('[data-quest-close]').forEach((button) => button.addEventListener('click', closeQuestCard));
document.querySelectorAll('[data-quest-slot]').forEach((slot) => {
  slot.addEventListener('click', () => openQuestCard(slot.dataset.questSlot));
  slot.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openQuestCard(slot.dataset.questSlot); }
  });
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !questCardModal.hidden) { closeQuestCard(); return; }
  if (!questRunning || activePage !== 'students') return;
  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') { event.preventDefault(); setQuestLane(questLane - 1); }
  if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') { event.preventDefault(); setQuestLane(questLane + 1); }
});

const copyButton = document.querySelector('[data-copy-link]');
copyButton.addEventListener('click', async () => {
  const status = copyButton.parentElement.querySelector('small');
  try {
    await navigator.clipboard.writeText('https://proofile.in/andrew');
    status.textContent = 'Link copied — ready to share';
  } catch {
    status.textContent = 'proofile.in/andrew';
  }
  window.setTimeout(() => status.textContent = '', 2400);
});

const aiForm = document.querySelector('.ai-form');
const aiInput = document.getElementById('ai-input');
const aiWelcome = document.querySelector('.ai-welcome');
const aiUser = document.querySelector('.ai-user');
const aiAnswer = document.querySelector('.ai-answer');
const aiThinking = document.querySelector('.ai-thinking');

function answerFor(question) {
  const value = question.toLowerCase();
  if (value.includes('leadership')) return 'Andrew’s strongest leadership evidence is his role as Registration & Marketing Lead for Interface ’26. It connects event ownership, communication and execution, supported by a verified achievement in his Proofile.';
  if (value.includes('product') || value.includes('intern') || value.includes('fit')) return 'He shows promising fit for an entry-level product internship. His B.C.A. foundation, interface-focused event work, published thinking and hackathon interests suggest technical fluency, communication and initiative.';
  if (value.includes('best') || value.includes('strength') || value.includes('skill')) return 'Andrew stands out at connecting technology with people. His profile shows technical education, event leadership and clear written communication—evidence that he can explain ideas, coordinate teams and turn plans into visible outcomes.';
  return 'Andrew is a B.C.A. student building evidence across technology, communication and leadership. His strongest signals are verified event work, published thinking and active interest in hackathons and community-led projects.';
}

function askProfile(question) {
  const clean = question.trim();
  if (!clean) return;
  aiWelcome.hidden = true;
  aiUser.hidden = false;
  aiUser.textContent = clean;
  aiAnswer.hidden = true;
  aiThinking.hidden = false;
  aiInput.value = '';
  window.setTimeout(() => {
    aiThinking.hidden = true;
    aiAnswer.textContent = answerFor(clean);
    aiAnswer.hidden = false;
  }, reducedMotion ? 0 : 650);
}

document.querySelectorAll('[data-question]').forEach((button) => button.addEventListener('click', () => askProfile(button.dataset.question)));
aiForm.addEventListener('submit', (event) => {
  event.preventDefault();
  askProfile(aiInput.value);
});

const outcomes = [
  ['01–02', 'Viksit Explore', 'Digital identity, passion profiling and career-interest discovery establish the readiness baseline.', 'Department-level baseline analytics', 'Identity and direction'],
  ['03–04', 'Viksit Discover', 'Skill validation, assessments, masterclasses and community learning turn discovery into evidence.', 'SPARK readiness insights', 'Validated skills and peer learning'],
  ['05–07', 'Viksit Career', 'Verified portfolios, video pitches, internships and national drives prepare talent for placement.', 'Curated talent pools', 'National placement readiness']
];

function showOutcome(index) {
  const [number, title, description, member, premium] = outcomes[index];
  document.querySelectorAll('[data-outcome]').forEach((button) => button.classList.toggle('is-active', Number(button.dataset.outcome) === index));
  document.getElementById('outcome-number').textContent = number;
  document.getElementById('outcome-title').textContent = title;
  document.getElementById('outcome-description').textContent = description;
  document.getElementById('member-result').textContent = member;
  document.getElementById('premium-result').textContent = premium;
}
document.querySelectorAll('[data-outcome]').forEach((button) => button.addEventListener('click', () => showOutcome(Number(button.dataset.outcome))));

const impactStories = {
  connectivity: {
    institutionTitle: 'Join the national hiring grid',
    institutionCopy: 'Become an active campus node connected to employers and peer institutions across India.',
    studentTitle: 'Go beyond campus walls',
    studentCopy: 'Connect with peers, mentors and recruiters beyond the local campus network.'
  },
  visibility: {
    institutionTitle: 'Put campus talent in national view',
    institutionCopy: 'Showcase verified student talent to corporate acquisition leaders across the network.',
    studentTitle: 'Make verified ability visible',
    studentCopy: 'Present skills, projects and video pitches as credible proof—not just claims.'
  },
  opportunities: {
    institutionTitle: 'Attract shared opportunities',
    institutionCopy: 'Bring multi-campus drives, masterclasses and industry partnerships into the institution.',
    studentTitle: 'Access more ways to begin',
    studentCopy: 'Discover internships, hackathons, fellowships and verified placement opportunities.'
  },
  insights: {
    institutionTitle: 'Act on readiness intelligence',
    institutionCopy: 'Use department-level signals to focus career interventions where they matter most.',
    studentTitle: 'Follow a visible progression path',
    studentCopy: 'Move through a clear roadmap from career discovery to job readiness.'
  }
};

function showImpact(key) {
  const story = impactStories[key] || impactStories.connectivity;
  document.querySelectorAll('[data-impact]').forEach((button) => button.classList.toggle('is-active', button.dataset.impact === key));
  document.getElementById('impact-institution-title').textContent = story.institutionTitle;
  document.getElementById('impact-institution-copy').textContent = story.institutionCopy;
  document.getElementById('impact-student-title').textContent = story.studentTitle;
  document.getElementById('impact-student-copy').textContent = story.studentCopy;
}

document.querySelectorAll('[data-impact]').forEach((button) => button.addEventListener('click', () => showImpact(button.dataset.impact)));

const candidateProfiles = {
  anaya: {
    name: 'Anaya Mehta',
    campus: 'Illustrative University · Bengaluru',
    role: 'BBA · Product Strategy',
    proof: 'Led a 12-member student product team and validated a campus-service prototype with 180 learners.',
    tags: ['Product', 'Research', 'Leadership']
  },
  rohan: {
    name: 'Rohan Kumar',
    campus: 'Illustrative Institute · Mysuru',
    role: 'B.Tech · Data Science',
    proof: 'Built a Python-based waste audit that helped a student sustainability group identify its three largest waste sources.',
    tags: ['Data', 'Python', 'Sustainability']
  },
  meera: {
    name: 'Meera Shah',
    campus: 'Illustrative College · Pune',
    role: 'B.Com · Marketing',
    proof: 'Grew a campus community newsletter from zero to 1,200 subscribers through interviews, partnerships and editorial planning.',
    tags: ['Marketing', 'Community', 'Writing']
  }
};

function showCandidate(key) {
  const candidate = candidateProfiles[key] || candidateProfiles.anaya;
  document.querySelectorAll('[data-candidate]').forEach((button) => button.classList.toggle('is-active', button.dataset.candidate === key));
  document.getElementById('candidate-campus').textContent = candidate.campus;
  document.getElementById('candidate-name').textContent = candidate.name;
  document.getElementById('candidate-role').textContent = candidate.role;
  document.getElementById('candidate-proof').textContent = candidate.proof;
  document.getElementById('candidate-tags').replaceChildren(...candidate.tags.map((tag) => {
    const chip = document.createElement('span');
    chip.textContent = tag;
    return chip;
  }));
}

document.querySelectorAll('[data-candidate]').forEach((button) => button.addEventListener('click', () => showCandidate(button.dataset.candidate)));

const eventFormats = {
  hackathon: { word: 'Campus', name: 'Hack the Future', copy: 'Build fast, mentor deeply and spotlight student problem-solvers.', title: 'Hack the<br>Future', date: '18–19 December · Bengaluru' },
  career: { word: 'Career', name: 'Career Connect', copy: 'Bring employers and emerging talent into one focused campus experience.', title: 'Career<br>Connect', date: '24 January · Your campus' },
  showcase: { word: 'Student', name: 'Student Showcase', copy: 'Turn projects, skills and creative work into visible proof.', title: 'Student<br>Showcase', date: '08 February · National stream' },
  masterclass: { word: 'Industry', name: 'Industry Masterclass', copy: 'Create direct learning moments with practitioners and leaders.', title: 'Industry<br>Masterclass', date: '15 February · Hybrid' },
  community: { word: 'Community', name: 'Campus Community', copy: 'Help students find peers, collaborators and shared momentum.', title: 'Campus<br>Community', date: '02 March · Open meetup' }
};
const eventWord = document.getElementById('event-word');

function showEventFormat(key) {
  const selected = eventFormats[key] || eventFormats.hackathon;
  document.querySelectorAll('[data-event]').forEach((button) => button.classList.toggle('is-active', button.dataset.event === key));
  eventWord.textContent = selected.word;
  eventWord.classList.remove('word-animate');
  void eventWord.offsetWidth;
  eventWord.classList.add('word-animate');
  document.getElementById('selected-event').textContent = selected.name;
  document.getElementById('selected-event-copy').textContent = selected.copy;
  document.getElementById('preview-title').innerHTML = selected.title;
  document.getElementById('preview-date').textContent = selected.date;
}
document.querySelectorAll('[data-event]').forEach((button) => button.addEventListener('click', () => showEventFormat(button.dataset.event)));

const eventWords = ['Campus', 'Career', 'Student', 'National'];
let eventWordIndex = 0;
if (!reducedMotion) {
  window.setInterval(() => {
    if (activePage !== 'events') return;
    eventWordIndex = (eventWordIndex + 1) % eventWords.length;
    eventWord.textContent = eventWords[eventWordIndex];
    eventWord.classList.remove('word-animate');
    void eventWord.offsetWidth;
    eventWord.classList.add('word-animate');
  }, 3800);
}

const flowStages = [
  ['01 / Plan', 'Shape the experience.', 'Choose a format, date and audience. Start with a clean event page that feels unmistakably yours.', ['Flexible event formats', 'Campus-branded page', 'Simple registration rules'], 'Registration page', 'Ready to customize'],
  ['02 / Invite', 'Reach the right people.', 'Share one clear destination across student communities, partner campuses and industry networks.', ['Audience segments', 'Shareable event link', 'Registration visibility'], 'Audience reach', 'Invitations ready'],
  ['03 / Go live', 'Make the moment effortless.', 'Keep the event moving with a clear attendee journey, check-in flow and live updates.', ['Fast attendee check-in', 'Live agenda clarity', 'Host controls'], 'Live event', 'Doors open'],
  ['04 / Measure', 'Turn activity into proof.', 'See participation, collaboration and outcomes—then carry that evidence into the wider NCCN story.', ['Participation overview', 'Outcome signals', 'Shareable event proof'], 'Event outcome', 'Report generated']
];

function showStage(index) {
  const [number, title, copy, list, label, status] = flowStages[index];
  document.querySelectorAll('[data-stage]').forEach((button) => button.classList.toggle('is-active', Number(button.dataset.stage) === index));
  document.getElementById('stage-number').textContent = number;
  document.getElementById('stage-title').textContent = title;
  document.getElementById('stage-copy').textContent = copy;
  document.getElementById('stage-list').innerHTML = list.map((item) => `<li>${item}</li>`).join('');
  document.getElementById('preview-label').textContent = label;
  document.getElementById('preview-status').textContent = status;
}
document.querySelectorAll('[data-stage]').forEach((button) => button.addEventListener('click', () => showStage(Number(button.dataset.stage))));
document.querySelectorAll('[data-scroll-flow]').forEach((button) => button.addEventListener('click', () => document.getElementById('event-flow').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })));

showProfileStep(0);
showOutcome(0);
showEventFormat('hackathon');
showStage(0);
syncRoute();
