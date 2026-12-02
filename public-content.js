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
      fragment.append(contentElement(record.type === 'heading' ? 'h4' : 'p', record.text));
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

function renderContentCards(records, startsGroup, photos = {}) {
  const { introduction, groups } = splitContent(records, startsGroup);
  const fragment = renderContentRecords(introduction);
  const grid = contentElement('div', '', 'public-card-grid');
  for (const [heading, ...copy] of groups) {
    const card = contentElement('article', '', 'public-card');
    if (photos[heading.text]) {
      card.classList.add('public-card-with-photo');
      card.append(referenceImage(photos[heading.text], '', 'public-card-photo'));
    }
    card.append(contentElement('h4', heading.text), renderContentRecords(copy));
    grid.append(card);
  }
  fragment.append(grid);
  return fragment;
}

const profileSnapshotDetails = {
  poorvak: ['BBA · Marketing · Christ University', 'Marketing', 'Leadership', 'Writing'],
  sanjanaa: ['Molecular Biology · Jain University', 'Biotech', 'CRISPR', 'Research'],
  tanishsawant: ['BBA · Business Strategy · Jain University', 'Strategy', 'Content', 'Growth'],
  veerasubiksha: ['Biotech student · BMSCE', 'Sustainability', 'Biotech', 'Writing'],
  preranaitagi: ['BBA (Hons) · Finance · RV University', 'Finance', 'Scholarship', 'CSR']
};

function renderProfileSlide(record, index, total) {
  const slug = new URL(record.url).pathname.slice(1).toLowerCase();
  const [name, snapshot = ''] = record.text.split(' Verified ', 2);
  const [education, ...skills] = profileSnapshotDetails[slug] || [];
  const [evidence, signature] = snapshot.split(' Signature ', 2);
  const scores = evidence.match(/SPARK Lv\. (\d+) PAR score (\d+\/100)/);
  const location = evidence.match(/Proof snapshot .* · (.*?) SPARK Lv\./)?.[1];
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
    portrait.src = `./assets/profiles/${slug}.webp`;
    portrait.alt = '';
    portrait.decoding = 'async';
    portrait.loading = 'lazy';
    visual.append(portrait);
    link.append(visual);
  }

  const details = contentElement('div', '', 'profile-snapshot-details');
  const heading = contentElement('h4', name);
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
    if (!autoplay) announcement.textContent = `${incoming.querySelector('h4').textContent}. ${count.textContent}.`;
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
  const grid = contentElement('div', '', 'public-quote-grid');
  for (const [quote, author, ...credit] of groups) {
    const card = contentElement('figure', '', 'public-quote');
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
    card.append(contentElement('blockquote', quote.text), attribution);
    grid.append(card);
  }
  fragment.append(grid);
  if (firstStatIndex >= 0) fragment.append(renderContentRecords(records.slice(firstStatIndex)));
  return fragment;
}

function renderContentMetrics(records) {
  const metrics = contentElement('dl', '', 'public-metrics');
  for (let index = 0; index < records.length; index += 2) {
    const [value, label] = records.slice(index, index + 2);
    const metric = contentElement('div');
    metric.append(contentElement('dt', label.text), contentElement('dd', value.text));
    metrics.append(metric);
  }
  return metrics;
}

function renderPartnerNetwork(records) {
  const logoDomains = {
    DSCE: 'dayanandasagar.edu',
    MIT: 'manipal.edu',
    DSU: 'dsu.edu.in',
    AIT: 'aitckm.in',
    Alorica: 'alorica.com',
    Excelsoft: 'excelsoft.com',
    TCS: 'tcs.com',
    LG: 'lg.com',
    Infosys: 'infosys.com',
    HP: 'hp.com',
    'Tech Mahindra': 'techmahindra.com',
    Collabera: 'collabera.com'
  };
  const names = records.filter(record => record.type === 'text' && record.text !== 'Live from the ledger');
  const employerStart = names.findIndex(record => record.text === 'Alorica');
  const network = contentElement('div', '', 'reference-network');
  for (const [heading, partners] of [['Campus partners', names.slice(0, employerStart)], ['Employer partners', names.slice(employerStart)]]) {
    const group = contentElement('div');
    const list = contentElement('ul');
    for (const { text: name } of partners) {
      const item = contentElement('li');
      const domain = logoDomains[name];
      if (domain) {
        const logo = contentElement('img');
        logo.src = `assets/reference/network/${domain}.png`;
        logo.alt = '';
        logo.loading = 'lazy';
        item.append(logo);
      }
      item.append(contentElement('span', name));
      list.append(item);
    }
    group.append(contentElement('h4', heading), list);
    network.append(group);
  }
  network.append(renderContentRecords(records.filter(record => record.type === 'paragraph')));
  return network;
}

function renderContentTopic(title, records) {
  const section = contentElement('section', '', 'public-content-topic');
  const body = contentElement('div', '', 'public-content-copy');
  if (title === 'Proof of Proofile') {
    body.append(renderTestimonials(records));
  } else if (title === 'The people, not the paper.') {
    body.append(renderProofileSnapshots(records));
  } else if (title === 'Signed by campuses, chosen by corporates.') {
    body.append(renderPartnerNetwork(records));
  } else if (title === 'Hosting events on Proofile') {
    const featureIndex = records.findIndex(record => record.text === 'LIVE');
    body.append(renderContentRecords(featureIndex < 0 ? records : records.slice(0, featureIndex)));
    if (featureIndex >= 0) {
      const feature = contentElement('aside', '', 'public-card');
      feature.append(renderContentRecords(records.slice(featureIndex)));
      body.append(feature);
    }
  } else if (title === 'One platform. Four stakeholders.') {
    const audiences = ['Students', 'Colleges', 'Educators', 'Companies'];
    const content = records.filter(record => !/^(Previous|Next|0[1-4])$/.test(record.text));
    body.append(renderContentCards(content, record => audiences.includes(record.text), {
      Students: 'students', Colleges: 'campus', Educators: 'educators', Companies: 'companies'
    }));
  } else if (title === "India's first complete campus transformation digital ecosystem") {
    const photos = [
      ['students', 'Students', 'Students collaborating around a table'],
      ['campus', 'Campus', 'University campus buildings and grounds'],
      ['intelligence', 'Intelligence', 'People working together around a table']
    ];
    const photoLabels = new Set(['Engaged students on campus', 'A modern Indian college campus', 'Dashboard and analytics', ...photos.map(([, label]) => label)]);
    body.append(renderContentRecords(records.filter(record => !photoLabels.has(record.text))));
    const gallery = contentElement('div', '', 'public-campus-gallery');
    for (const [file, label, alt] of photos) {
      const figure = contentElement('figure');
      figure.append(referenceImage(file, alt), contentElement('figcaption', label));
      gallery.append(figure);
    }
    body.append(gallery);
  } else if (title === 'Your Proofile career passport') {
    const figure = contentElement('figure', '', 'public-passport-portrait');
    figure.append(referenceImage('testimonial-lekhaa-balamurugan', 'Lekhaa Balamurugan'), contentElement('figcaption', 'Lekhaa Balamurugan · Christ University'));
    body.append(figure, renderContentRecords(records));
  } else if (title === 'Start now. Grow to Viksit.') {
    body.append(renderContentCards(records, record => ['Entry', 'Professional', 'Flagship'].includes(record.text)));
  } else if (title === 'Viksit Campus.') {
    const [intro, ...details] = records;
    const journeyIndex = details.findIndex(record => record.text === 'The Journey');
    const journey = details.filter(record => record.type === 'item');
    section.classList.add('public-framework-overview');
    body.append(
      renderContentRecords([intro]),
      renderContentMetrics(details.slice(0, journeyIndex)),
      contentElement('h4', 'The journey'),
      renderContentRecords(journey)
    );
  } else if (title === 'The numbers speak.') {
    const quoteIndex = records.findIndex(record => record.text.startsWith('“'));
    body.append(renderContentMetrics(records.slice(0, quoteIndex)), renderContentRecords(records.slice(quoteIndex)));
  } else if (title === 'Advisory Board') {
    const footerIndex = records.findIndex(record => record.type === 'link');
    const profiles = footerIndex === -1 ? records : records.slice(0, footerIndex);
    body.append(renderContentCards(profiles, record => record.type === 'heading'));
    if (footerIndex >= 0) body.append(renderContentRecords(records.slice(footerIndex)));
  } else if (['Why become a Viksit Campus?', 'Skill Transformation at Scale.'].includes(title)) {
    body.append(renderContentCards(records, record => record.type === 'heading'));
  } else {
    body.append(renderContentRecords(records));
  }
  section.append(contentElement('h3', title), body);
  return section;
}

function renderResourceLinks(records, source) {
  const list = contentElement('ul', '', 'public-resource-links');
  const seen = new Set([source, 'https://www.proofile.in/']);
  for (const record of records) {
    if (record.type !== 'link' || seen.has(record.url)) continue;
    seen.add(record.url);
    const link = contentElement('a', record.text);
    link.href = record.url;
    const item = contentElement('li');
    item.append(link);
    list.append(item);
  }
  if (!list.childElementCount) return document.createDocumentFragment();
  const section = contentElement('section', '', 'public-content-topic public-resources');
  section.append(contentElement('h3', 'Official resources'), list);
  return section;
}

function renderPublicContent(mount, sources) {
  const route = mount.closest('[data-page]').dataset.page;
  const documents = sources.filter(source => source.route === route);
  const fragment = document.createDocumentFragment();
  for (const { title, source, sections } of documents) {
    const group = contentElement('section', '', 'public-content-group');
    const heading = contentElement('h2', title);
    const sourcePath = new URL(source).pathname;
    const sourceLabel = {
      '/survey/company': 'Open the official company survey',
      '/viksit': 'View Viksit Campus on Proofile.in',
      '/register': 'Register your college on Proofile.in'
    }[sourcePath] || 'View original page';
    const sourceLink = contentElement('a', sourceLabel, 'public-content-source');
    sourceLink.href = source;
    group.append(heading, sourceLink);
    let overview;
    for (const { title: sectionTitle, records } of sections) {
      if (sectionTitle === 'Page overview and links') {
        overview = records;
        continue;
      }
      group.append(renderContentTopic(sectionTitle, records));
    }
    if (overview) group.append(renderResourceLinks(overview, source));
    fragment.append(group);
  }
  mount.replaceChildren(fragment);
}

async function loadPublicContent() {
  try {
    const response = await fetch('./assets/proofile-public-content.json');
    if (!response.ok) throw new Error(`Proofile content returned ${response.status}`);
    const sources = await response.json();
    contentMounts.forEach(mount => renderPublicContent(mount, sources));
  } catch {
    for (const mount of contentMounts) {
      const link = contentElement('a', 'Read the public content on Proofile.in');
      link.href = 'https://www.proofile.in/';
      mount.replaceChildren(link);
    }
  }
}

loadPublicContent();
