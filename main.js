const pages = Array.from(document.querySelectorAll('[data-page]'));
if (new URLSearchParams(window.location.search).has('motion-review')) document.documentElement.classList.add('motion-review');
const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
const primaryNav = document.querySelector('.primary-nav');
const navDropdown = document.querySelector('.nav-dropdown');
const menuToggle = document.querySelector('.menu-toggle');
const homeProfileVideo = document.getElementById('home-profile-video');
const homePreviewToggle = document.querySelector('.home-preview-toggle');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionPreference.matches;
const playHomePreview = new URLSearchParams(window.location.search).get('play-video') === '1';
const homePreviewStorageKey = 'proofile-home-preview';
let homePreviewChoice;
try {
  homePreviewChoice = sessionStorage.getItem(homePreviewStorageKey);
} catch {
  // Playback is still controllable when storage is unavailable.
}

const allowedPages = ['nccn', 'students', 'campuses', 'outcomes', 'companies', 'events', 'advisors', 'login'];
const anchorPages = new Map([['advisor-board', 'advisors'], ['company-logos', 'companies'], ['student-ai', 'students']]);
const pageTitles = { nccn: 'NCCN', students: 'Students', campuses: 'College Membership', outcomes: 'Colleges', companies: 'Companies', events: 'Host Your Event', advisors: 'About Us', login: 'Login' };
let activePage = 'nccn';
let routeInitialized = false;
let pageIntroTimeline;
let studentIntroTimeline;
let aboutIntroTimeline;
let nccnScrollMedia;
let advisorScrollMedia;
let studentScrollMedia;

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ duration: .62, ease: 'power3.out' });
}

function animatePageIn(page) {
  if (!window.gsap || reducedMotion || !page) return;
  if (page.dataset.page === 'students') {
    animateStudentHero(page);
    return;
  }
  const primary = page.querySelector('.hero-copy, .inner-hero, .event-copy, .login-heading, .advisor-board-heading');
  const supporting = page.querySelector('.home-video-stage, .profile-experience, .membership-grid, .outcome-layout, .company-dashboard, .event-gallery, .login-options, .advisor-signal, .founder-layout, .advisor-list');
  pageIntroTimeline = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => { pageIntroTimeline = null; }
  });
  const sequence = pageIntroTimeline;
  if (primary) {
    const pieces = gsap.utils.toArray(primary.children).filter((node) => !node.matches('.eyebrow'));
    sequence.fromTo(pieces, { autoAlpha: .38, y: 12 }, { autoAlpha: 1, y: 0, duration: .56, stagger: .04, clearProps: 'transform,opacity,visibility' }, 0);
  }
  if (supporting) {
    sequence.fromTo(supporting, { autoAlpha: .46, y: 10, scale: .99 }, { autoAlpha: 1, y: 0, scale: 1, duration: .64, clearProps: 'transform,opacity,visibility' }, .08);
  }
}

function startNccnScroll() {
  if (!window.gsap || !window.ScrollTrigger || nccnScrollMedia) return;
  const home = document.querySelector('.page-home');
  const content = home.querySelector('[data-public-content]');
  nccnScrollMedia = gsap.matchMedia(home);
  nccnScrollMedia.add('(prefers-reduced-motion: no-preference)', context => {
    function reveal(trigger, targets, stagger = .09) {
      gsap.fromTo(targets, { opacity: .65, y: 26 }, {
        opacity: 1,
        y: 0,
        duration: .72,
        stagger,
        ease: 'power3.out',
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger, start: 'clamp(top 92%)', once: true }
      });
    }

    const definition = home.querySelector('.nccn-definition');
    reveal(definition, definition.querySelectorAll('.definition-heading, .definition-grid article'));
    const partners = home.querySelector('.company-loop-heading');
    reveal(partners, partners.children);
    function revealImportedTopics() {
      for (const topic of content.querySelectorAll('.public-content-topic')) {
        reveal(topic, topic.children);
      }
      ScrollTrigger.refresh(true);
    }

    if (content.childElementCount) {
      revealImportedTopics();
      return;
    }
    const observer = new MutationObserver(() => {
      observer.disconnect();
      context.add(revealImportedTopics);
    });
    observer.observe(content, { childList: true });
    return () => observer.disconnect();
  });
}

function animateAboutReel(reel) {
  const headingPieces = reel ? Array.from(reel.querySelectorAll('.about-reel-heading > *')) : [];
  const photos = reel ? Array.from(reel.querySelectorAll('.about-photo')) : [];
  const controls = reel?.querySelector('.about-reel-controls');
  if (!reel || !photos.length) return;
  if (aboutIntroTimeline) aboutIntroTimeline.kill();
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

function startAdvisorScroll() {
  if (!window.gsap || !window.ScrollTrigger || advisorScrollMedia) return;
  const gallery = document.querySelector('.advisor-gallery');
  const orbitPlane = gallery.querySelector('.advisor-orbit-plane');
  const portraits = gallery.querySelectorAll('.advisor-portrait');
  const progressBar = gallery.querySelector('.advisor-scroll-progress span');
  const header = document.querySelector('.site-header');
  advisorScrollMedia = gsap.matchMedia(gallery);
  advisorScrollMedia.add({
    wide: '(min-width: 900px) and (min-height: 740px) and (hover: hover)',
    motion: '(prefers-reduced-motion: no-preference)'
  }, ({ conditions }) => {
    if (!conditions.wide || !conditions.motion) return;
    gallery.classList.add('is-scroll-driven');
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        id: 'advisor-scroll',
        trigger: gallery,
        pin: true,
        start: () => {
          const top = gallery.getBoundingClientRect().top + window.scrollY;
          const belowHeader = top - header.offsetHeight - 16;
          // Keep enough room to release the pin before the footer on tall screens.
          return Math.max(0, Math.min(belowHeader, ScrollTrigger.maxScroll(window) - 96));
        },
        end: '+=360',
        scrub: .65,
        snap: {
          snapTo: 'labels',
          inertia: false,
          directional: false,
          duration: { min: .15, max: .32 },
          delay: .18,
          ease: 'power2.inOut'
        }
      }
    });
    timeline
      .addLabel('approach', 0)
      .fromTo(orbitPlane, { rotation: -16, scale: .82, x: -24 }, { rotation: 12, scale: 1.13, x: 16, duration: .52 }, 'approach')
      .fromTo(portraits, { rotation: -2, scale: .93, y: 12 }, { rotation: 1.5, scale: 1.07, y: -8, duration: .52 }, 'approach')
      .addLabel('align', .52)
      .to(orbitPlane, { rotation: 0, scale: 1, x: 0, duration: .48 }, 'align')
      .to(portraits, { rotation: 0, scale: 1, y: 0, duration: .48 }, 'align')
      .fromTo(progressBar, { scaleX: 0 }, { scaleX: 1, duration: 1 }, 'approach')
      .addLabel('settle', 1);
    return () => gallery.classList.remove('is-scroll-driven');
  });
}

function animateStudentHero(page, replay = false) {
  const hero = page.querySelector('.student-hero');
  const curtain = hero.querySelector('.student-intro-curtain');
  const copy = hero.querySelector('.hero-copy');
  const phone = hero.querySelector('.profile-phone');
  const overlay = hero.querySelector('.student-device-overlay');
  const controls = hero.querySelectorAll('.profile-chips, .profile-status');

  studentIntroTimeline?.revert();
  if (replay) page.classList.add('student-intro-playing');
  studentIntroTimeline = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      page.classList.remove('student-intro-playing');
      studentIntroTimeline.revert();
      studentIntroTimeline = null;
    }
  });

  if (replay) {
    studentIntroTimeline
      .set(curtain, { autoAlpha: 1, yPercent: 0 }, 0)
      .to(curtain, { yPercent: -12, autoAlpha: 0, duration: .48, ease: 'power2.inOut' }, .25);
  } else {
    studentIntroTimeline.from(copy, { opacity: .55, y: 14, duration: .45 }, 0);
  }
  studentIntroTimeline
    .from(phone, { opacity: .55, y: 24, duration: .58 }, replay ? .22 : .05)
    .from(overlay, { opacity: 0, y: 10, duration: .42 }, replay ? .5 : .22)
    .from(controls, { opacity: .6, y: 8, duration: .4 }, replay ? .5 : .16);
}

let homeVideoInView = false;
new IntersectionObserver(([entry]) => {
  homeVideoInView = entry.isIntersecting;
  syncHomeProfilePlayback();
}).observe(homeProfileVideo);

function updateHomePreviewToggle() {
  homePreviewToggle.textContent = homeProfileVideo.paused ? 'Play preview' : 'Pause preview';
}

function syncHomeProfilePlayback() {
  const shouldPlay = homePreviewChoice === 'play' ||
    (homePreviewChoice !== 'pause' && (!reducedMotion || playHomePreview));
  if (activePage !== 'nccn' || !homeVideoInView || !shouldPlay || document.hidden) {
    homeProfileVideo.pause();
    return;
  }
  if (homeProfileVideo.paused) homeProfileVideo.play().catch(updateHomePreviewToggle);
}

homePreviewToggle.addEventListener('click', () => {
  homePreviewChoice = homeProfileVideo.paused ? 'play' : 'pause';
  try {
    sessionStorage.setItem(homePreviewStorageKey, homePreviewChoice);
  } catch {
    // Keep the choice in memory for this page.
  }
  if (homePreviewChoice === 'play') {
    homeProfileVideo.play().catch(updateHomePreviewToggle);
  } else {
    homeProfileVideo.pause();
  }
});
homeProfileVideo.addEventListener('play', updateHomePreviewToggle);
homeProfileVideo.addEventListener('pause', updateHomePreviewToggle);
document.addEventListener('visibilitychange', syncHomeProfilePlayback);

function startStudentScroll() {
  if (!window.gsap || !window.ScrollTrigger || studentScrollMedia) return;
  const students = document.querySelector('.page-students');
  studentScrollMedia = gsap.matchMedia(students);
  studentScrollMedia.add('(prefers-reduced-motion: no-preference)', () => {
    const wave = students.querySelector('.student-wave');
    const tiles = Array.from(wave.querySelectorAll('.student-wave-tile'));
    const amplitude = wave.offsetWidth < 450 ? .55 : 1;
    const moves = tiles.map(tile => ({
      shift: gsap.quickTo(tile, 'y', { duration: .38, ease: 'power2.out' }),
      tilt: gsap.quickTo(tile, 'rotationX', { duration: .38, ease: 'power2.out' })
    }));
    const settle = gsap.delayedCall(.14, () => {
      moves.forEach(({ shift, tilt }) => { shift(0); tilt(0); });
    }).pause();

    ScrollTrigger.create({
      trigger: wave,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: trigger => {
        const velocity = gsap.utils.clamp(-1, 1, trigger.getVelocity() / 1150);
        moves.forEach(({ shift, tilt }, index) => {
          const weight = Math.sin((trigger.progress * 2 - index * .32) * Math.PI);
          shift(velocity * weight * 22 * amplitude);
          tilt(velocity * weight * 14 * amplitude);
        });
        settle.restart(true);
      }
    });
  });

  studentScrollMedia.add('(prefers-reduced-motion: no-preference) and (min-width: 901px) and (min-height: 580px)', () => {
    const gallery = students.querySelector('.student-audiences');
    const viewport = gallery.querySelector('.student-audience-viewport');
    const track = gallery.querySelector('.student-audience-track');
    const distance = () => track.scrollWidth - viewport.clientWidth;
    gallery.classList.add('is-scroll-linked');
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        id: 'student-digital-id-gallery',
        trigger: gallery,
        start: () => 'top ' + (document.querySelector('.site-header').offsetHeight + 16),
        end: () => '+=' + distance(),
        pin: true,
        scrub: .35,
        invalidateOnRefresh: true
      }
    });
    return () => gallery.classList.remove('is-scroll-linked');
  });
}

const passport = document.querySelector('.student-barrel');
const passportFeatures = Array.from(passport.querySelectorAll('[data-passport-item]'));
const passportDetail = document.getElementById('passport-feature-detail');
let passportIndex = 0;

function selectPassportFeature(index) {
  const count = passportFeatures.length;
  const half = Math.floor(count / 2);
  passportIndex = (index + count) % count;
  passportFeatures.forEach((feature, position) => {
    const offset = (position - passportIndex + count + half) % count - half;
    feature.style.setProperty('--step', offset);
    feature.dataset.distance = Math.abs(offset);
    feature.setAttribute('aria-pressed', String(offset === 0));
    feature.tabIndex = offset === 0 ? 0 : -1;
  });
  passportDetail.textContent = passportFeatures[passportIndex].dataset.detail;
}

selectPassportFeature(0);
passport.classList.add('is-rotating');
passport.querySelector('.student-barrel-controls').hidden = false;
passportFeatures.forEach((feature, index) => {
  feature.addEventListener('click', () => selectPassportFeature(index));
  feature.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    selectPassportFeature(passportIndex + (event.key === 'ArrowDown' ? 1 : -1));
    passportFeatures[passportIndex].focus({ preventScroll: true });
  });
});
passport.querySelectorAll('[data-passport-step]').forEach(button => {
  button.addEventListener('click', () => {
    selectPassportFeature(passportIndex + Number(button.dataset.passportStep));
  });
});

function showPage(name, scroll = true) {
  const nextPage = allowedPages.includes(name) ? name : activePage;
  pageIntroTimeline?.revert();
  pageIntroTimeline = null;
  if (activePage === 'advisors' && nextPage !== 'advisors') {
    aboutIntroTimeline?.revert();
    aboutIntroTimeline = null;
    aboutReelHasEntered = false;
  }
  if (activePage === 'students' && nextPage !== 'students') {
    stopProfileTour();
    profileVideo.pause();
    studentIntroTimeline?.revert();
    studentIntroTimeline = null;
    document.querySelector('.page-students').classList.remove('student-intro-playing');
    studentScrollMedia?.revert();
    studentScrollMedia = undefined;
  }
  activePage = nextPage;
  if (nextPage !== 'nccn' && nccnScrollMedia) {
    nccnScrollMedia.revert();
    nccnScrollMedia = undefined;
  }
  if (nextPage !== 'advisors' && advisorScrollMedia) {
    advisorScrollMedia.revert();
    advisorScrollMedia = undefined;
  }
  pages.forEach((page) => {
    const active = page.dataset.page === nextPage;
    page.hidden = !active;
    page.classList.toggle('is-active', active);
  });
  syncHomeProfilePlayback();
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
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  animatePageIn(pages.find((page) => page.dataset.page === nextPage));
  if (nextPage === 'nccn') startNccnScroll();
  if (nextPage === 'students') startStudentScroll();
  if (nextPage === 'advisors') {
    startAdvisorScroll();
    moveAboutPhoto(0, false);
  }
}

function syncRoute() {
  const hash = window.location.hash.slice(1);
  const isInitialRoute = !routeInitialized;
  routeInitialized = true;
  const anchorPage = anchorPages.get(hash);
  if (anchorPage) {
    const section = document.getElementById(hash);
    if (isInitialRoute || activePage !== anchorPage) showPage(anchorPage, false);
    section.querySelector('h2').focus({ preventScroll: true });
    section.scrollIntoView({ behavior: 'instant' });
    return;
  }
  const destination = allowedPages.includes(hash) ? hash : (!hash ? 'nccn' : activePage);
  const shouldTransition = !isInitialRoute && destination !== activePage && !reducedMotion && typeof document.startViewTransition === 'function';
  if (shouldTransition) document.startViewTransition(() => showPage(destination));
  else showPage(destination, Boolean(hash));
}

navLinks.forEach((link) => link.addEventListener('click', () => {
  const pageName = link.dataset.nav;
  if (pageName === activePage && link.hash === window.location.hash) syncRoute();
}));
window.addEventListener('hashchange', syncRoute);
menuToggle.addEventListener('click', () => {
  const open = !primaryNav.classList.contains('is-open');
  primaryNav.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
});

document.querySelectorAll('.reveal').forEach((node) => node.classList.add('is-visible'));

const campaignSection = document.querySelector('.reference-campaigns');
const campaignViewport = campaignSection.querySelector('.reference-campaign-viewport');
const campaignLink = campaignViewport.querySelector('a');
const campaignBanner = campaignLink.querySelector('img');
const campaignCount = campaignSection.querySelector('.reference-campaign-count');
const campaignPlay = campaignSection.querySelector('[data-campaign-play]');
const campaignArtwork = campaignSection.querySelector('dialog');
const campaignImage = campaignArtwork.querySelector('img');
const campaignHover = window.matchMedia('(hover: hover)');
const campaigns = [
  ['design-your-future.webp?v=2', 'Design your future with Proofile', '#students'],
  ['banner-2.jpeg', 'Explore ProofiHIRE for employers', '#companies'],
  ['banner-3-2027.jpeg', 'Explore the 2027 hiring initiative', '#companies'],
  ['banner-4.jpeg', 'Hire beyond the résumé', 'https://www.proofile.in/proofihire#companies'],
  ['banner-5.jpeg', 'Simplify campus hiring', 'https://www.proofile.in/proofihire#companies'],
  ['banner-6.jpeg', 'Build stronger campus placements', 'https://www.proofile.in/proofihire#colleges'],
  ['banner-7.jpeg', 'Connect your campus to employers', 'https://www.proofile.in/proofihire#colleges'],
  ['banner-8.jpeg', 'Host your next campus event', 'https://company.proofile.in/']
];
let campaignIndex = 0;
let campaignPlaying = !motionPreference.matches;
let campaignInView = false;

function showCampaign(offset) {
  campaignIndex = (campaignIndex + offset + campaigns.length) % campaigns.length;
  const [file, title, destination] = campaigns[campaignIndex];
  campaignViewport.dataset.campaign = campaignIndex;
  campaignBanner.src = `assets/reference/banners/${file}`;
  campaignBanner.alt = title;
  campaignLink.href = destination;
  campaignCount.textContent = `${campaignIndex + 1} / ${campaigns.length}`;
  if (!motionPreference.matches) campaignViewport.animate([{ opacity: .5 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
}

function setCampaignPlaying(playing) {
  campaignPlaying = playing;
  campaignPlay.dataset.playing = String(playing);
  campaignPlay.setAttribute('aria-label', playing ? 'Pause campaign banners' : 'Play campaign banners');
  campaignViewport.setAttribute('aria-live', playing ? 'off' : 'polite');
}
setCampaignPlaying(campaignPlaying);
campaignPlay.addEventListener('click', () => setCampaignPlaying(!campaignPlaying));
motionPreference.addEventListener('change', () => {
  if (motionPreference.matches) {
    campaignViewport.getAnimations().forEach(animation => animation.cancel());
    setCampaignPlaying(false);
  }
});
campaignSection.querySelector('[data-campaign-artwork]').addEventListener('click', () => {
  campaignImage.src = campaignBanner.getAttribute('src');
  campaignImage.alt = campaignBanner.alt;
  campaignArtwork.showModal();
});
campaignSection.querySelector('[data-campaign-prev]').addEventListener('click', () => {
  setCampaignPlaying(false);
  showCampaign(-1);
});
campaignSection.querySelector('[data-campaign-next]').addEventListener('click', () => {
  setCampaignPlaying(false);
  showCampaign(1);
});
new IntersectionObserver(([entry]) => { campaignInView = entry.isIntersecting; }).observe(campaignViewport);
window.setInterval(() => {
  const readingCampaign = campaignViewport.matches(':focus-within') || (campaignHover.matches && campaignViewport.matches(':hover'));
  if (activePage === 'nccn' && campaignPlaying && campaignInView && !document.hidden && !campaignArtwork.open && !readingCampaign) showCampaign(1);
}, 4500);

const companyLoop = document.querySelector('.company-loop');
const companyGroup = companyLoop.querySelector('.company-group');
const featuredLogos = [...document.querySelectorAll('[data-featured-logo]')]
  .sort((first, second) => Number(first.dataset.featuredLogo) - Number(second.dataset.featuredLogo));
for (const company of featuredLogos) {
  const item = document.createElement('li');
  item.className = 'company-card';
  const logo = company.querySelector('img').cloneNode(false);
  logo.alt = company.querySelector('span').textContent;
  item.append(logo);
  companyGroup.append(item);
}
const repeatedGroup = companyGroup.cloneNode(true);
repeatedGroup.setAttribute('aria-hidden', 'true');
companyGroup.after(repeatedGroup);
const marqueeToggle = document.querySelector('[data-marquee-toggle]');
if (companyLoop && marqueeToggle) {
  marqueeToggle.addEventListener('click', () => {
    const paused = companyLoop.classList.toggle('is-paused');
    marqueeToggle.setAttribute('aria-pressed', String(paused));
    marqueeToggle.textContent = paused ? 'Resume motion' : 'Pause motion';
  });
  new IntersectionObserver(([entry]) => {
    companyLoop.classList.toggle('is-offscreen', !entry.isIntersecting);
  }).observe(companyLoop);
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
let aboutReelInView = false;
let aboutReelHasEntered = false;

function moveAboutPhoto(index, animate = true) {
  if (!aboutViewport || !aboutTrack || !aboutPhotos.length) return;
  aboutIndex = (index + aboutPhotos.length) % aboutPhotos.length;
  const activePhoto = aboutPhotos[aboutIndex];
  const viewportWidth = aboutViewport.clientWidth;
  const centeredX = (viewportWidth - activePhoto.offsetWidth) / 2 - activePhoto.offsetLeft;
  const lastX = Math.min(0, viewportWidth - aboutTrack.offsetWidth);
  const targetX = Math.max(lastX, Math.min(0, centeredX));
  aboutPhotos.forEach((photo, photoIndex) => {
    const active = photoIndex === aboutIndex;
    photo.classList.toggle('is-active', active);
    photo.setAttribute('aria-pressed', String(active));
    photo.tabIndex = active ? 0 : -1;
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
  aboutDetailImage.alt = `${photo.dataset.title} · ${photo.dataset.copy}`;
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

new IntersectionObserver(([entry]) => {
  aboutReelInView = entry.intersectionRatio >= .15;
  if (aboutReelInView && !aboutReelHasEntered && !reducedMotion && activePage === 'advisors' && window.gsap) {
    aboutReelHasEntered = true;
    animateAboutReel(aboutReel);
  }
}, { threshold: .15 }).observe(aboutViewport);

window.setInterval(() => {
  if (reducedMotion || activePage !== 'advisors' || !aboutReelInView || document.hidden || !aboutDetail.hidden || aboutReel.matches(':hover, :focus-within')) return;
  moveAboutPhoto(aboutIndex + 1);
}, 3800);

const advisorBoard = document.getElementById('advisor-board');
const advisorSpace = advisorBoard.querySelector('[data-advisor-space]');
const advisorProfiles = advisorSpace.querySelector('.advisor-list');
const advisorCards = Array.from(advisorProfiles.children);
const advisorControls = advisorBoard.querySelector('.advisor-controls');
const advisorSelectors = advisorControls.querySelector('.advisor-selectors');
const advisorCount = advisorControls.querySelector('.advisor-count');
const advisorAnnouncement = advisorControls.querySelector('.advisor-announcement');
const advisorMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const advisorNames = advisorCards.map(card => card.querySelector('h3').textContent);
let currentAdvisor = -1;
let advisorTransition;

const advisorButtons = advisorCards.map((card, index) => {
  const button = document.createElement('button');
  const portrait = card.querySelector('img').cloneNode(false);
  portrait.className = 'advisor-thumbnail';
  button.type = 'button';
  button.setAttribute('aria-label', advisorNames[index]);
  button.setAttribute('aria-controls', advisorProfiles.id);
  button.title = advisorNames[index];
  button.append(portrait);
  button.addEventListener('click', () => showAdvisor(index, index < currentAdvisor ? -1 : 1));
  advisorSelectors.append(button);
  return button;
});

function showAdvisor(index, direction = 1, announce = true) {
  const next = (index + advisorCards.length) % advisorCards.length;
  if (next === currentAdvisor) return;
  const previous = advisorCards[currentAdvisor];
  if (advisorTransition) {
    advisorTransition.revert();
    advisorTransition = undefined;
  }
  currentAdvisor = next;
  advisorCards.forEach((card, cardIndex) => {
    const active = cardIndex === next;
    card.classList.toggle('is-current', active);
    card.inert = !active;
    advisorButtons[cardIndex].setAttribute('aria-pressed', String(active));
  });
  advisorCount.textContent = `${next + 1} / ${advisorCards.length}`;
  if (announce) advisorAnnouncement.textContent = `${advisorNames[next]}, ${next + 1} of ${advisorCards.length}`;

  if (previous && advisorMotion.matches && window.gsap) {
    advisorTransition = gsap.fromTo(advisorCards[next], {
      x: 34 * direction, z: -70, rotationY: -9 * direction, opacity: .12
    }, {
      x: 0, z: 0, rotationY: 0, opacity: 1, duration: .62,
      ease: 'power3.out', clearProps: 'transform,opacity'
    });
  }
}

advisorSpace.classList.add('is-spatial');
advisorControls.hidden = false;
showAdvisor(0, 1, false);
advisorControls.querySelectorAll('[data-advisor-step]').forEach(button => {
  const direction = Number(button.dataset.advisorStep);
  button.addEventListener('click', () => showAdvisor(currentAdvisor + direction, direction));
});
advisorControls.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const direction = event.key === 'ArrowLeft' ? -1 : 1;
  showAdvisor(currentAdvisor + direction, direction);
  if (advisorSelectors.contains(event.target)) advisorButtons[currentAdvisor].focus();
});

let advisorTouch;
advisorSpace.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  advisorTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
advisorSpace.addEventListener('pointerup', event => {
  if (advisorTouch?.id !== event.pointerId) return;
  const x = event.clientX - advisorTouch.x;
  const y = event.clientY - advisorTouch.y;
  advisorTouch = undefined;
  if (Math.abs(x) < 48 || Math.abs(x) < Math.abs(y) * 1.5) return;
  const direction = x < 0 ? 1 : -1;
  showAdvisor(currentAdvisor + direction, direction);
});
advisorSpace.addEventListener('pointercancel', () => { advisorTouch = undefined; });

if (window.gsap) {
  const orbits = advisorSpace.querySelector('.advisor-orbits');
  const rings = orbits.querySelectorAll('i');
  let orbitEntrance;
  const advisorSceneObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    advisorSceneObserver.disconnect();
    if (advisorMotion.matches) {
      orbitEntrance = gsap.fromTo(rings, { opacity: 0, scale: .84 }, {
        opacity: .38, scale: 1, duration: 1.05, stagger: .12,
        ease: 'power2.out', clearProps: 'opacity,transform'
      });
    }
  }, { threshold: .25 });
  advisorSceneObserver.observe(advisorSpace);
  const tiltX = gsap.quickTo(orbits, 'rotationX', { duration: .45, ease: 'power3.out' });
  const tiltY = gsap.quickTo(orbits, 'rotationY', { duration: .45, ease: 'power3.out' });
  const driftX = gsap.quickTo(advisorProfiles, 'x', { duration: .45, ease: 'power3.out' });
  const driftY = gsap.quickTo(advisorProfiles, 'y', { duration: .45, ease: 'power3.out' });
  advisorSpace.addEventListener('pointermove', event => {
    if (!advisorMotion.matches || event.pointerType !== 'mouse') return;
    const bounds = advisorSpace.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    tiltX(-y * 24);
    tiltY(x * 28);
    driftX(x * 14);
    driftY(y * 10);
  });
  const resetAdvisorDepth = () => {
    tiltX(0);
    tiltY(0);
    driftX(0);
    driftY(0);
  };
  advisorSpace.addEventListener('pointerleave', resetAdvisorDepth);
  advisorMotion.addEventListener('change', () => {
    advisorTransition?.revert();
    orbitEntrance?.revert();
    resetAdvisorDepth();
  });
}

const profileLabels = ['Identity', 'Proof of work', 'Pitch video', 'Passion'];
const profileSlides = Array.from(document.querySelectorAll('.profile-slide'));
const profileButtons = Array.from(document.querySelectorAll('[data-profile-step]'));
const deviceProfileLabel = document.querySelector('[data-device-profile-label]');
const profileLabel = document.getElementById('profile-label');
const profileCount = document.getElementById('profile-count');
const profileVideo = document.querySelector('.video-slide video');
let profileIndex = 0;
let profileTourActive = false;
let profileTourTimer;

function stopProfileTour() {
  profileTourActive = false;
  window.clearTimeout(profileTourTimer);
}

function showProfileStep(index) {
  window.clearTimeout(profileTourTimer);
  profileIndex = (index + profileLabels.length) % profileLabels.length;
  profileSlides.forEach((slide, slideIndex) => {
    slide.classList.toggle('is-active', slideIndex === profileIndex);
    slide.classList.toggle('is-before', slideIndex < profileIndex);
    slide.classList.toggle('is-after', slideIndex > profileIndex);
    slide.setAttribute('aria-hidden', String(slideIndex !== profileIndex));
    slide.inert = slideIndex !== profileIndex;
  });
  profileButtons.forEach((button) => {
    const selected = Number(button.dataset.profileStep) === profileIndex;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  profileLabel.textContent = profileLabels[profileIndex];
  deviceProfileLabel.textContent = profileLabels[profileIndex];
  profileCount.textContent = `${profileIndex + 1} / ${profileLabels.length}`;
  if (profileSlides[profileIndex].contains(profileVideo)) {
    if (profileVideo.ended) profileVideo.currentTime = 0;
    profileVideo.play().catch(() => {});
    return;
  }
  profileVideo.pause();
  if (profileTourActive) {
    if (profileIndex < profileLabels.length - 1) profileTourTimer = window.setTimeout(() => showProfileStep(profileIndex + 1), 5200);
    else stopProfileTour();
  }
}

profileButtons.forEach((button) => button.addEventListener('click', () => {
  stopProfileTour();
  showProfileStep(Number(button.dataset.profileStep));
}));
document.querySelector('.play-demo').addEventListener('click', () => {
  profileTourActive = true;
  profileVideo.currentTime = 0;
  showProfileStep(0);
  if (!reducedMotion && window.gsap) animateStudentHero(document.querySelector('[data-page="students"]'), true);
});
profileVideo.addEventListener('ended', () => {
  if (profileTourActive && activePage === 'students') showProfileStep(profileIndex + 1);
});

showProfileStep(0);
const shareStatus = document.querySelector('.share-demo [aria-live]');
let shareStatusTimer;
document.querySelectorAll('[data-copy-link]').forEach((button) => {
  button.addEventListener('click', async () => {
    const previewUrl = new URL('#students', window.location.href).href;
    try {
      await navigator.clipboard.writeText(previewUrl);
      shareStatus.textContent = 'Preview link copied';
    } catch {
      shareStatus.textContent = previewUrl;
    }
    window.clearTimeout(shareStatusTimer);
    shareStatusTimer = window.setTimeout(() => { shareStatus.textContent = ''; }, 2400);
  });
});

const aiForm = document.querySelector('.ai-form');
const aiInput = document.getElementById('ai-input');
const aiWelcome = document.querySelector('.ai-welcome');
const aiUser = document.querySelector('.ai-user');
const aiAnswer = document.querySelector('.ai-answer');
const aiThinking = document.querySelector('.ai-thinking');

function answerFor(question) {
  const value = question.toLowerCase();
  if (value.includes('leadership') || value.includes('media')) return 'Lekhaa’s profile lists her role as Media Head of Live Illusion Productions at Christ University. It also records a first-place finish in the Judach 2024 reel-making event.';
  if (value.includes('passion') || value.includes('interest') || value.includes('hobb')) return 'Lekhaa lists her work with Parinaam Foundation, which supports rural communities. She also describes networking and meeting new people as a hobby.';
  return 'Lekhaa is a BBA student at Christ University. Her profile highlights her work as Media Head, a reel-making award, and a blog post titled “Who are you when the world goes quiet?”';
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
  ['01–02', 'Viksit Explore', 'Start with a verified digital identity for students and a shared way to run campus events.', 'Department event channels and participation records', 'A shareable profile and access to campus events', ['Smart Digital ID with QR', 'Event registration and certification']],
  ['03–04', 'Viksit Discover', 'Use campus-wide skill data and passion communities to help students choose where to grow.', 'Skill Matrix, PAR analytics and NAAC/NBA reporting', 'Skill insights and communities matched to interests', ['Campus and department skill views', 'National passion communities']],
  ['05–07', 'Viksit Career', 'Build on the earlier levels with live learning, certifications, and access to nationwide roles.', 'Campus intelligence and access to the national hiring network', 'Evidence of learning and access to internships and jobs', ['Live SkillUP masterclasses', 'Certification and assessment', 'Career Connect']]
];

function showOutcome(index) {
  const [number, title, description, member, premium, tools] = outcomes[index];
  document.querySelectorAll('[data-outcome]').forEach((button) => {
    const active = Number(button.dataset.outcome) === index;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.getElementById('outcome-number').textContent = `Levels ${number}`;
  document.getElementById('outcome-title').textContent = title;
  document.getElementById('outcome-description').textContent = description;
  document.getElementById('member-result').textContent = member;
  document.getElementById('premium-result').textContent = premium;
  document.getElementById('outcome-tools').replaceChildren(...tools.map((tool) => {
    const item = document.createElement('li');
    item.textContent = tool;
    return item;
  }));
}
document.querySelectorAll('[data-outcome]').forEach((button) => button.addEventListener('click', () => showOutcome(Number(button.dataset.outcome))));
document.querySelectorAll('[data-viksit-jump]').forEach((button) => button.addEventListener('click', () => {
  const stage = Number(button.dataset.viksitJump);
  showOutcome(stage);
  document.querySelector(`[data-outcome="${stage}"]`).focus({ preventScroll: true });
  document.getElementById('viksit-roadmap-detail').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
}));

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
  learning: { word: 'Learning', copy: 'Host workshops, masterclasses and hands-on sessions that help students build practical skills.', example: 'Workshops and masterclasses' },
  competitions: { word: 'Campus', copy: 'Give students a chance to tackle problems, test their skills and present their work.', example: 'Hackathons and case challenges' },
  networking: { word: 'Community', copy: 'Bring students, alumni, mentors and campus communities together to meet and collaborate.', example: 'Meetups and panel discussions' },
  institutional: { word: 'Campus', copy: 'Bring your institution together for festivals, conferences and department-led events.', example: 'Campus festivals and conferences' },
  volunteering: { word: 'Volunteering', copy: 'Organize service projects and volunteering opportunities that support your community.', example: 'Service projects and volunteering drives' }
};
const eventWord = document.getElementById('event-word');
const eventTrack = document.getElementById('event-cards');
const eventCards = Array.from(eventTrack.querySelectorAll('[data-event]'));
const eventCount = document.getElementById('event-gallery-count');
let selectedEventIndex = 0;

function showEventFormat(key) {
  const selected = eventFormats[key];
  const count = eventCards.length;
  const half = Math.floor(count / 2);
  selectedEventIndex = eventCards.findIndex((card) => card.dataset.event === key);
  eventCards.forEach((card, index) => {
    const offset = (index - selectedEventIndex + count + half) % count - half;
    const isActive = offset === 0;
    // Move a wrapping card behind the deck without animating it through the center.
    card.classList.toggle('is-wrapping', Math.abs(offset - Number(card.dataset.offset)) > half);
    card.dataset.offset = offset;
    card.classList.toggle('is-active', isActive);
    card.setAttribute('aria-pressed', String(isActive));
    card.tabIndex = isActive ? 0 : -1;
  });
  eventCount.textContent = (selectedEventIndex + 1) + ' / ' + count;
  eventWord.textContent = selected.word;
  eventWord.classList.remove('word-animate');
  void eventWord.offsetWidth;
  eventWord.classList.add('word-animate');
  const name = eventCards[selectedEventIndex].textContent;
  document.getElementById('selected-event').textContent = name;
  document.getElementById('selected-event-copy').textContent = selected.copy;
  document.getElementById('preview-title').textContent = name;
  document.getElementById('preview-format').textContent = selected.example;
}
function stepEventGallery(direction) {
  const count = eventCards.length;
  const index = (selectedEventIndex + direction + count) % count;
  showEventFormat(eventCards[index].dataset.event);
}

document.querySelectorAll('[data-event-step]').forEach((button) => {
  button.addEventListener('click', () => stepEventGallery(Number(button.dataset.eventStep)));
});

let swipeStart;
let didSwipe = false;
eventTrack.addEventListener('pointerdown', (event) => {
  didSwipe = false;
  if (event.pointerType === 'touch' && event.isPrimary) {
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
});
eventTrack.addEventListener('pointercancel', () => { swipeStart = undefined; });
eventTrack.addEventListener('pointerup', (event) => {
  if (swipeStart?.id !== event.pointerId) return;
  const horizontal = event.clientX - swipeStart.x;
  const vertical = event.clientY - swipeStart.y;
  swipeStart = undefined;
  didSwipe = Math.abs(horizontal) >= 36 && Math.abs(horizontal) > Math.abs(vertical);
  if (didSwipe) stepEventGallery(horizontal > 0 ? -1 : 1);
});
eventTrack.addEventListener('click', (event) => {
  const card = event.target.closest('[data-event]');
  if (!card || (didSwipe && event.detail !== 0)) return;
  showEventFormat(card.dataset.event);
});
eventTrack.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  stepEventGallery(event.key === 'ArrowRight' ? 1 : -1);
  eventCards[selectedEventIndex].focus({ preventScroll: true });
});

const eventWords = ['Campus', 'Learning', 'Community', 'Student'];
let eventWordIndex = 0;
window.setInterval(() => {
  if (reducedMotion || activePage !== 'events' || document.hidden) return;
  eventWordIndex = (eventWordIndex + 1) % eventWords.length;
  eventWord.textContent = eventWords[eventWordIndex];
  eventWord.classList.remove('word-animate');
  void eventWord.offsetWidth;
  eventWord.classList.add('word-animate');
}, 3800);

const flowStages = [
  ['01 / Plan', 'Shape the experience.', 'Choose a format, date and audience. Start with a clean event page that feels unmistakably yours.', ['Flexible event formats', 'Campus-branded page', 'Simple registration rules'], 'Registration page', 'Ready to customize'],
  ['02 / Invite', 'Reach the right people.', 'Share one clear destination across student communities, partner campuses and industry networks.', ['Audience segments', 'Shareable event link', 'Registration visibility'], 'Audience reach', 'Invitations ready'],
  ['03 / Go live', 'Make the moment effortless.', 'Keep the event moving with a clear attendee journey, check-in flow and live updates.', ['Fast attendee check-in', 'Live agenda clarity', 'Host controls'], 'Live event', 'Doors open'],
  ['04 / Measure', 'Turn activity into proof.', 'See participation, collaboration and outcomes—then carry that evidence into the wider NCCN story.', ['Participation overview', 'Outcome signals', 'Shareable event proof'], 'Event outcome', 'Report generated']
];

function showStage(index) {
  const [number, title, copy, list, label, status] = flowStages[index];
  document.querySelector('.flow-detail').dataset.flowStage = index;
  document.querySelectorAll('[data-stage]').forEach((button) => {
    const active = Number(button.dataset.stage) === index;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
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
showEventFormat(eventCards[0].dataset.event);
showStage(0);
motionPreference.addEventListener('change', event => {
  reducedMotion = event.matches;
  syncHomeProfilePlayback();
  if (!reducedMotion) return;
  pageIntroTimeline?.revert();
  studentIntroTimeline?.revert();
  aboutIntroTimeline?.revert();
  pageIntroTimeline = null;
  studentIntroTimeline = null;
  aboutIntroTimeline = null;
  document.querySelector('.page-students').classList.remove('student-intro-playing');
  if (activePage === 'advisors') moveAboutPhoto(aboutIndex, false);
});

syncRoute();
