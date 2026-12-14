const contentMounts = Array.from(document.querySelectorAll('[data-public-content]'));

function contentElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function renderContentRecords(records) {
  const fragment = document.createDocumentFragment();
  let list;
  for (const record of records) {
    if (record.type === 'item') {
      if (!list) {
        list = contentElement('ul');
        fragment.append(list);
      }
      list.append(contentElement('li', record.text));
      continue;
    }
    list = undefined;
    if (record.type === 'link') {
      const link = contentElement('a', record.text);
      link.href = record.url;
      const paragraph = contentElement('p');
      paragraph.append(link);
      fragment.append(paragraph);
    } else {
      fragment.append(contentElement(record.type === 'heading' ? 'h3' : 'p', record.text));
    }
  }
  return fragment;
}

function splitContent(records, startsGroup) {
  const introduction = [];
  const groups = [];
  for (const record of records) {
    if (startsGroup(record)) groups.push([]);
    const group = groups.at(-1) || introduction;
    group.push(record);
  }
  return { introduction, groups };
}

function referenceImage(name, alt = '', className) {
  const image = contentElement('img', '', className);
  image.src = `assets/reference/${name}.webp`;
  image.alt = alt;
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

function renderAudienceDirectory() {
  const audiences = [
    ['Students', 'students', '#students', 'Explore student profiles'],
    ['Colleges', 'campus', '#outcomes', 'Explore Viksit Campus'],
    ['Companies', 'companies', '#companies', 'Explore ProofiHIRE']
  ];
  const grid = contentElement('div', '', 'public-card-grid public-audience-grid');
  for (const [name, image, href, label] of audiences) {
    const card = contentElement('article', '', 'public-card public-card-with-photo');
    card.append(referenceImage(image, '', 'public-card-photo'), contentElement('h3', name));
    const link = contentElement('a', label);
    link.href = href;
    card.append(link);
    grid.append(card);
  }
  return grid;
}

const profileSnapshotDetails = {
  andrew_judah: ['B.C.A. · Computer Applications · Christ University', '.NET', 'Event Ops', 'Cricket'],
  poorvak: ['BBA · Marketing · Christ University', 'Marketing', 'Leadership', 'Writing'],
  sanjanaa: ['Molecular Biology · Jain University', 'Biotech', 'CRISPR', 'Research'],
  tanishsawant: ['BBA · Business Strategy · Jain University', 'Strategy', 'Content', 'Growth'],
  veerasubiksha: ['Biotech student · BMSCE', 'Sustainability', 'Biotech', 'Writing'],
  preranaitagi: ['BBA (Hons) · Finance · RV University', 'Finance', 'Scholarship', 'CSR']
};

const profileSnapshotPortraits = {
  andrew_judah: './assets/profiles/andrew-judah-cricket.jpg'
};

function renderProfileSlide(record, index, total) {
  const slug = new URL(record.url).pathname.slice(1).toLowerCase();
  const [name, snapshot = ''] = record.text.split(' Verified ', 2);
  const [education, ...skills] = profileSnapshotDetails[slug] || [];
  const [evidence, signature] = snapshot.split(' Signature ', 2);
  const scores = evidence.match(/SPARK Lv\. (\d+) PAR score (\d+\/100)/);
  const location = evidence.match(/Proof snapshot .*? · (.*?)(?: SPARK Lv\.|$)/)?.[1];
  const slide = contentElement('div', '', 'profile-snapshot-slide');
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${total}`);

  const link = contentElement('a', '', 'profile-snapshot-card');
  link.href = record.url;
  link.setAttribute('aria-labelledby', `profile-snapshot-name-${slug} profile-snapshot-link-${slug}`);
  if (education) {
    const visual = contentElement('div', '', 'profile-snapshot-portrait');
    const portrait = contentElement('img');
    portrait.src = profileSnapshotPortraits[slug] || `./assets/profiles/${slug}.webp`;
    portrait.alt = '';
    portrait.decoding = 'async';
    portrait.loading = 'lazy';
    visual.append(portrait);
    link.append(visual);
  }

  const details = contentElement('div', '', 'profile-snapshot-details');
  const heading = contentElement('h3', name);
  heading.id = `profile-snapshot-name-${slug}`;
  details.append(contentElement('span', 'Verified Proofile', 'profile-snapshot-label'), heading);
  if (education) {
    const tags = contentElement('ul', '', 'profile-snapshot-skills');
    for (const skill of skills) tags.append(contentElement('li', skill));
    details.append(contentElement('p', education, 'profile-snapshot-education'), tags);
  }
  if (location) details.append(contentElement('p', location, 'profile-snapshot-location'));
  if (signature) details.append(contentElement('p', signature.replace(/ View live Proofile$/, ''), 'profile-snapshot-proof'));
  if (scores) {
    const metrics = contentElement('dl', '', 'profile-snapshot-scores');
    metrics.append(
      contentElement('dt', 'SPARK level'), contentElement('dd', scores[1]),
      contentElement('dt', 'PAR score'), contentElement('dd', scores[2])
    );
    details.append(metrics);
  }
  const callToAction = contentElement('span', 'View live Proofile ↗', 'profile-snapshot-cta');
  callToAction.id = `profile-snapshot-link-${slug}`;
  details.append(callToAction);
  link.append(details);
  slide.append(link);
  return slide;
}

function renderProofileSnapshots(records) {
  const profiles = records.filter(record => record.type === 'link');
  const carousel = contentElement('div', '', 'profile-snapshots');
  const viewport = contentElement('div', '', 'profile-snapshot-viewport');
  const controls = contentElement('div', '', 'profile-snapshot-controls');
  const toolbar = contentElement('div', '', 'profile-snapshot-toolbar');
  const count = contentElement('span', '', 'profile-snapshot-count');
  const announcement = contentElement('span', '', 'sr-only');
  const previous = contentElement('button', '←');
  const next = contentElement('button', '→');
  const playback = contentElement('button', '', 'profile-snapshot-playback');
  const slides = profiles.map((record, index) => renderProfileSlide(record, index, profiles.length));
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slideInterval = 6000;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  let active = 0;
  let autoplay = !motionPreference.matches;
  let inView = false;
  let hovering = false;
  let timer;
  let animations = [];

  carousel.setAttribute('role', 'region');
  carousel.setAttribute('aria-label', 'Featured student profiles');
  carousel.setAttribute('aria-roledescription', 'carousel');
  count.setAttribute('aria-hidden', 'true');
  announcement.setAttribute('role', 'status');
  previous.setAttribute('aria-label', 'Previous profile');
  next.setAttribute('aria-label', 'Next profile');
  for (const button of [previous, next, playback]) button.type = 'button';
  controls.append(playback, previous, next);
  toolbar.append(count, controls);
  viewport.append(...slides);
  carousel.append(
    contentElement('p', 'Explore verified student profiles and the work behind them.'),
    toolbar, viewport, announcement
  );

  if (!slides.length) return carousel;

  function queueAdvance() {
    window.clearTimeout(timer);
    const playing = autoplay && inView && !hovering && !document.hidden;
    carousel.classList.toggle('is-playing', playing);
    playback.textContent = autoplay ? 'Pause' : 'Play';
    playback.setAttribute('aria-label', autoplay ? 'Pause profile slideshow' : 'Play profile slideshow');
    if (playing && slides.length > 1) timer = window.setTimeout(() => advance(1), slideInterval);
  }

  function updateSlides() {
    slides.forEach((slide, index) => {
      const current = index === active;
      slide.classList.toggle('is-current', current);
      slide.setAttribute('aria-hidden', String(!current));
      slide.inert = !current;
    });
    count.textContent = `Profile ${active + 1} of ${slides.length}`;
  }

  function advance(direction) {
    for (const animation of animations) animation.cancel();
    slides.forEach(slide => slide.classList.remove('is-leaving'));
    const outgoing = slides[active];
    active = (active + direction + slides.length) % slides.length;
    const incoming = slides[active];
    if (!motionPreference.matches) outgoing.classList.add('is-leaving');
    updateSlides();
    if (!motionPreference.matches) {
      animations = [
        outgoing.animate([
          { visibility: 'visible', transform: 'translateX(0) scale(1)', opacity: 1 },
          { visibility: 'visible', transform: `translateX(${-direction * 9}%) scale(.98)`, opacity: 0 }
        ], { duration: 550, easing }),
        incoming.animate([
          { transform: `translateX(${direction * 12}%) scale(.98)`, opacity: 0 },
          { transform: 'translateX(0) scale(1)', opacity: 1 }
        ], { duration: 680, easing })
      ];
      const exit = animations[0];
      exit.onfinish = () => outgoing.classList.remove('is-leaving');
    }
    if (!autoplay) announcement.textContent = `${incoming.querySelector('h3').textContent}. ${count.textContent}.`;
    queueAdvance();
  }

  function selectProfile(direction) {
    autoplay = false;
    advance(direction);
  }

  previous.addEventListener('click', () => selectProfile(-1));
  next.addEventListener('click', () => selectProfile(1));
  playback.addEventListener('click', () => {
    autoplay = !autoplay;
    queueAdvance();
  });
  viewport.addEventListener('focusin', () => {
    autoplay = false;
    queueAdvance();
  });
  viewport.addEventListener('pointerenter', event => {
    hovering = event.pointerType !== 'touch';
    queueAdvance();
  });
  viewport.addEventListener('pointerleave', () => {
    hovering = false;
    queueAdvance();
  });
  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (viewport.contains(document.activeElement)) (event.key === 'ArrowLeft' ? previous : next).focus();
    selectProfile(event.key === 'ArrowLeft' ? -1 : 1);
  });
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      autoplay = false;
      for (const animation of animations) animation.cancel();
      slides.forEach(slide => slide.classList.remove('is-leaving'));
    }
    queueAdvance();
  });
  document.addEventListener('visibilitychange', queueAdvance);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .2;
    queueAdvance();
  }, { threshold: .2 }).observe(viewport);
  toolbar.hidden = slides.length < 2;
  updateSlides();
  queueAdvance();
  return carousel;
}

function renderTestimonials(records) {
  const firstStatIndex = records.findIndex(record => record.text === '20+ Colleges Trust Proofile');
  const testimonials = firstStatIndex < 0 ? records : records.slice(0, firstStatIndex);
  const [intro, ...quotes] = testimonials;
  const { groups } = splitContent(
    quotes.filter(record => !['Student Testimonial', 'College Testimonial', 'rating'].includes(record.text)),
    record => record.type === 'paragraph'
  );
  const fragment = renderContentRecords([intro]);
  const carousel = contentElement('div', '', 'public-quote-carousel');
  const viewport = contentElement('div', '', 'public-quote-viewport');
  const track = contentElement('div', '', 'public-quote-track');
  const cards = contentElement('div', '', 'public-quote-group');
  for (const [quote, author, ...credit] of groups) {
    const card = contentElement('figure', '', 'public-quote');
    const isCollege = credit.length > 1;
    card.classList.toggle('is-college-quote', isCollege);
    const label = contentElement('p', isCollege ? 'College testimonial' : 'Student testimonial', 'public-quote-label');
    const mark = contentElement('span', '“', 'public-quote-mark');
    mark.setAttribute('aria-hidden', 'true');
    const attribution = contentElement('figcaption');
    if (author) {
      const name = author.text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
      const portrait = referenceImage(`testimonial-${name}`, '', 'public-quote-portrait');
      portrait.addEventListener('error', () => portrait.remove(), { once: true });
      if (name === 'rithik-ram') portrait.style.objectPosition = '72% 35%';
      const attributionCopy = contentElement('div', '', 'public-quote-credit');
      attributionCopy.append(contentElement('strong', author.text));
      if (credit.length) attributionCopy.append(contentElement('span', credit.map(record => record.text).join(' · ')));
      attribution.append(portrait, attributionCopy);
    }
    card.append(label, mark, contentElement('blockquote', quote.text), attribution);
    cards.append(card);
  }
  const duplicate = cards.cloneNode(true);
  duplicate.setAttribute('aria-hidden', 'true');
  duplicate.inert = true;
  track.append(cards, duplicate);
  viewport.append(track);
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', 'Student and college testimonials');
  const toggle = contentElement('button', 'Pause testimonials', 'public-quote-toggle');
  toggle.type = 'button';
  toggle.addEventListener('click', () => {
    const paused = carousel.classList.toggle('is-paused');
    toggle.textContent = paused ? 'Resume testimonials' : 'Pause testimonials';
  });
  carousel.append(viewport, toggle);
  new IntersectionObserver(([entry]) => {
    carousel.classList.toggle('is-in-view', entry.isIntersecting);
  }).observe(viewport);
  fragment.append(carousel);
  return fragment;
}

const foundingColleges = [
  ['east-west', 'East West'],
  ['st-aloysius', 'St Aloysius (Deemed to be University)'],
  ['rgit', 'Rajiv Gandhi Institute of Technology'],
  ['rv', 'RV Institutions'],
  ['global-academy', 'Global Academy of Technology'],
  ['malnad', 'Malnad College of Engineering'],
  ['t-john', 'T. John Institute of Technology'],
  ['tontadarya', 'Tontadarya College of Engineering'],
  ['ssmrv', 'SSMRV College'],
  ['yenepoya', 'Yenepoya Institute of Technology'],
  ['ssit', 'Sri Siddhartha Institute of Technology'],
  ['st-philomena', 'St. Philomena’s College'],
  ['sksjti', 'Government S.K.S.J.T. Institute']
];

function renderFoundingColleges() {
  const list = contentElement('ul', '', 'founding-college-grid');
  for (const [file, name] of [...foundingColleges, ...additionalCollegeLogos]) {
    const item = contentElement('li');
    item.append(file.startsWith('./') ? collegeLogoImage(file) : referenceImage('founding-colleges/' + file), contentElement('span', name));
    list.append(item);
  }
  return list;
}

const additionalCollegeLogos = [
  ['./assets/reference/college-logos/ATME.png', 'ATME'], ['./assets/reference/college-logos/basaveshwar.png', 'Basaveshwar'], ['./assets/reference/college-logos/bkit.png', 'BKIT'], ['./assets/reference/college-logos/bms.png', 'BMS'],
  ['./assets/reference/college-logos/BNMIT.png', 'BNMIT'], ['./assets/reference/college-logos/gec.png', 'GEC'], ['./assets/reference/college-logos/gitam.png', 'GITAM'], ['./assets/reference/college-logos/iit.png', 'IIT'],
  ['./assets/reference/college-logos/JSS.png', 'JSS'], ['./assets/reference/college-logos/jyothy.png', 'Jyothy'], ['./assets/reference/college-logos/nmkrv.png', 'NMKRV'], ['./assets/reference/college-logos/oxford.png', 'The Oxford'],
  ['./assets/reference/college-logos/rvim.png', 'RVIM'], ['./assets/reference/college-logos/sjcc.png', 'SJCC']
];

function collegeLogoImage(src) {
  const image = contentElement('img');
  image.src = src;
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

const viksitLevelTitles = [
  'Digital ID & Career Framework',
  'Events Connect & Automation Platform',
  'Self to Campus Skill Matrix',
  'Discover Passion & Set Your Direction',
  'SkillUP Masterclass. 8PM',
  'Certification & Assessment Practice',
  'Career Connect Nationwide Opportunities'
];

function renderViksitLevels(sections) {
  const photos = ['students', 'campus', 'intelligence', 'students', 'educators', 'intelligence', 'companies'];
  const levels = viksitLevelTitles.flatMap((title, index) => {
    const records = sections.get(title);
    return records ? [{ title, number: index + 1, photo: photos[index], records }] : [];
  });
  const guide = contentElement('div', '', 'public-viksit-guide');
  if (!levels.length) return guide;

  const stage = contentElement('div', '', 'viksit-level-stage');
  const ring = contentElement('div', '', 'viksit-level-ring');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Viksit Campus photo cards');
  stage.append(ring);

  const controls = contentElement('div', '', 'viksit-level-controls');
  const levelIndex = contentElement('div', '', 'viksit-level-index');
  levelIndex.setAttribute('role', 'group');
  levelIndex.setAttribute('aria-label', 'Choose a Viksit Campus level');
  const status = contentElement('p', '', 'sr-only');
  status.setAttribute('aria-live', 'polite');

  const panel = contentElement('dialog', '', 'viksit-level-dialog');
  panel.setAttribute('aria-labelledby', 'viksit-level-dialog-title');
  const cover = contentElement('div', '', 'viksit-level-cover');
  const header = contentElement('header', '', 'viksit-level-caption');
  const label = contentElement('p');
  const heading = contentElement('h2');
  heading.id = 'viksit-level-dialog-title';
  header.append(label, heading);
  const closeForm = contentElement('form');
  closeForm.method = 'dialog';
  const close = contentElement('button', '×', 'viksit-level-close');
  close.setAttribute('aria-label', 'Close level details');
  close.autofocus = true;
  closeForm.append(close);
  cover.append(header, closeForm);
  const details = contentElement('div', '', 'public-level-benefits');
  panel.append(cover, details);

  let position = 0;
  let active = 0;
  const buttons = [];
  const cards = levels.map((level, index) => {
    const card = contentElement('button', '', 'public-level');
    card.type = 'button';
    card.setAttribute('aria-haspopup', 'dialog');
    const face = contentElement('div', '', 'viksit-level-face');
    const photo = referenceImage(level.photo);
    photo.draggable = false;
    const caption = contentElement('span', '', 'viksit-level-caption');
    caption.append(contentElement('span', 'Level ' + level.number), contentElement('strong', level.title));
    card.append(photo, caption);
    card.addEventListener('click', event => {
      if (dragged && event.detail !== 0) return;
      selectLevel(index);
      const image = referenceImage(level.photo);
      image.loading = 'eager';
      cover.querySelector('img')?.remove();
      cover.prepend(image);
      label.textContent = 'Level ' + level.number;
      heading.textContent = level.title;
      details.replaceChildren(renderContentRecords(level.records.filter(record => record.type !== 'text')));
      panel.showModal();
      panel.scrollTop = 0;
    });
    face.append(card);
    ring.append(face);

    const jump = contentElement('button', String(level.number));
    jump.type = 'button';
    jump.setAttribute('aria-label', 'Show level ' + level.number + ': ' + level.title);
    jump.addEventListener('click', () => selectLevel(index));
    buttons.push(jump);
    levelIndex.append(jump);
    return card;
  });

  function selectLevel(index) {
    const count = levels.length;
    const middle = Math.floor(count / 2);
    position += (index - active + count + middle) % count - middle;
    active = (position % count + count) % count;
    cards.forEach((card, i) => {
      const offset = (i - active + count + middle) % count - middle;
      const face = card.parentElement;
      const previousOffset = Number(face.dataset.offset);
      face.classList.toggle('is-wrapping', Math.abs(previousOffset - offset) > middle);
      face.dataset.offset = offset;
      face.style.setProperty('--level-offset', Math.max(-2, Math.min(2, offset)));
      card.inert = Math.abs(offset) > 1;
      card.tabIndex = offset === 0 ? 0 : -1;
      card.classList.toggle('is-active', offset === 0);
      if (offset === 0) buttons[i].setAttribute('aria-current', 'step');
      else buttons[i].removeAttribute('aria-current');
    });
    status.textContent = 'Level ' + levels[active].number + ' of ' + count + '. ' + levels[active].title;
  }

  const previous = contentElement('button', '←');
  previous.type = 'button';
  previous.setAttribute('aria-label', 'Previous Viksit Campus level');
  previous.addEventListener('click', () => selectLevel(active - 1));
  const next = contentElement('button', '→');
  next.type = 'button';
  next.setAttribute('aria-label', 'Next Viksit Campus level');
  next.addEventListener('click', () => selectLevel(active + 1));
  controls.append(previous, levelIndex, next);

  stage.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const destinations = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: levels.length - 1 };
    selectLevel(destinations[event.key]);
    cards[active].focus({ preventScroll: true });
  });

  let drag;
  let dragged = false;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, step: ring.offsetWidth * .78 };
  });

  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (!dragged) {
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - drag.y)) return;
      dragged = true;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
    }
    if (!motionPreference.matches) {
      const offset = Math.max(-2.25, Math.min(2.25, dx / drag.step));
      ring.style.setProperty('--level-drag', offset * 26 + '%');
    }
  });

  function finishDrag(event) {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const step = drag.step;
    drag = undefined;
    stage.classList.remove('is-dragging');
    ring.style.removeProperty('--level-drag');
    if (dragged && event.type === 'pointerup' && Math.abs(dx) >= 35) {
      const steps = Math.max(1, Math.min(2, Math.round(Math.abs(dx) / step)));
      selectLevel(active - Math.sign(dx) * steps);
    }
  }

  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) finishDrag(event);
  });
  stage.addEventListener('pointerleave', event => {
    if (!dragged && event.pointerId === drag?.id) drag = undefined;
  });

  selectLevel(0);
  guide.append(stage, controls, status, panel);
  return guide;
}

function appendContentSection(fragment, title, content) {
  const section = contentElement('section', '', 'public-content-topic');
  const body = contentElement('div', '', 'public-content-copy');
  body.append(content);
  section.append(contentElement('h2', title), body);
  fragment.append(section);
}

function renderPublicContent(mount, sources) {
  const route = mount.closest('[data-page]').dataset.page;
  const sections = new Map(sources.filter(source => source.route === route).flatMap(source =>
    source.sections.map(section => [section.title, section.records])
  ));
  const fragment = document.createDocumentFragment();
  if (route === 'nccn') {
    const audiences = sections.get('One platform. Four stakeholders.');
    const testimonials = sections.get('Proof of Proofile');
    if (audiences) appendContentSection(fragment, 'Who NCCN serves', renderAudienceDirectory());
    if (testimonials) appendContentSection(fragment, 'Proof of Proofile', renderTestimonials(testimonials));
  } else if (route === 'outcomes') {
    appendContentSection(fragment, 'Viksit Campus level guide', renderViksitLevels(sections));
    appendContentSection(fragment, 'Founding college partners', renderFoundingColleges());
  } else if (route === 'companies') {
    const profiles = sections.get('The people, not the paper.');
    if (profiles) fragment.append(renderProofileSnapshots(profiles));
  }
  mount.replaceChildren(fragment);
}

async function loadPublicContent() {
  try {
    const response = await fetch('./assets/proofile-public-content.json');
    if (!response.ok) throw new Error(`Proofile content returned ${response.status}`);
    const sources = await response.json();
    contentMounts.forEach(mount => renderPublicContent(mount, sources));
    if (location.hash === '#company-profiles') {
      document.getElementById('company-profiles')?.scrollIntoView({ behavior: 'instant' });
    }
  } catch {
    for (const mount of contentMounts) {
      const link = contentElement('a', 'Read the public content on Proofile.in');
      link.href = 'https://www.proofile.in/';
      mount.replaceChildren(link);
    }
  }
}

loadPublicContent();
