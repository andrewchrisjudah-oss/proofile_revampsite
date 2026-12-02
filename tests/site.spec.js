const { test, expect } = require('@playwright/test');

test.describe('Proofile revamp', () => {
  test('Colleges roadmap opens the matching stage and its tools', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#outcomes');

    await page.locator('.viksit-roadmap').getByRole('button', { name: /Career/ }).click();
    const career = page.locator('[data-outcome="2"]');
    await expect(career).toBeFocused();
    await expect(career).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#outcome-title')).toHaveText('Viksit Career');
    await expect(page.locator('#outcome-tools')).toContainText('Certification and assessment');

    await page.locator('[data-outcome="1"]').click();
    await expect(career).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#outcome-title')).toHaveText('Viksit Discover');
    await expect(page.locator('#outcome-tools')).toContainText('National passion communities');
  });

  test('each page keeps its useful content and removes repeated imports', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    const topics = [
      ['nccn', 'Proof of Proofile', 'Design Your Future.'],
      ['students', 'Every student deserves a dream career.', 'Another Proofile example'],
      ['outcomes', 'Viksit Campus level guide', 'Benefits at every level'],
      ['campuses', 'Register your institution.', 'Tell us about your institution.'],
      ['companies', 'Campus and employer partners', 'ProofiHIRE platform'],
      ['events', 'From idea to a live national event.', 'Event hosting resources']
    ];

    for (const [route, title, removed] of topics) {
      await page.goto(`/#${route}`);
      const banner = page.locator('.reference-campaigns');
      if (route === 'nccn') await expect(banner).toBeVisible();
      else await expect(banner).toBeHidden();
      const active = page.locator('[data-page]:not([hidden])');
      await expect(active.getByRole('heading', { name: title, exact: true })).toBeVisible();
      await expect(active.getByRole('heading', { name: removed, exact: true })).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }

    await expect(page.locator('.page-companies')).not.toContainText('Build the Future Workforce');
    await expect(page.locator('.page-companies')).not.toContainText('Organization Name *');
    await expect(page.locator('.page-events').getByRole('link', { name: 'Host your event now' })).toHaveAttribute('href', 'https://company.proofile.in/');
    await expect(page.locator('.page-campuses').getByRole('link', { name: 'Register your college', includeHidden: true })).toHaveAttribute('href', 'https://www.proofile.in/register?type=college');

    await page.goto('/#outcomes');
    const firstLevel = page.locator('.public-level').first();
    await expect(page.locator('.public-level')).toHaveCount(7);
    await firstLevel.click();
    const levelDetails = page.getByRole('dialog', { name: 'Digital ID & Career Framework' });
    await expect(levelDetails.getByRole('heading', { name: 'For Students' })).toBeVisible();
    await expect(levelDetails.getByRole('heading', { name: 'For Institutions' })).toBeVisible();
    await expect(levelDetails).not.toContainText('Go to level');
    await page.keyboard.press('Escape');
    await expect(firstLevel).toBeFocused();
    await page.keyboard.press('ArrowRight');
    const secondLevel = page.getByRole('button', { name: 'Level 2 Events Connect & Automation Platform', exact: true });
    await expect(secondLevel).toBeFocused();
    await page.keyboard.press('End');
    const lastLevel = page.getByRole('button', { name: 'Level 7 Career Connect Nationwide Opportunities', exact: true });
    await expect(lastLevel).toBeFocused();
    await lastLevel.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Career Connect Nationwide Opportunities' })).toBeVisible();
  });

  test('NCCN testimonials loop and respect pause and reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#nccn');
    const ticker = page.locator('.public-quote-carousel');
    const track = ticker.locator('.public-quote-track');
    const viewport = ticker.getByRole('region', { name: 'Student and college testimonials' });
    await expect(track).toHaveCSS('animation-play-state', 'paused');
    await viewport.scrollIntoViewIfNeeded();
    await expect(track).toHaveCSS('animation-duration', '60s');
    await expect(track).toHaveCSS('animation-play-state', 'running');
    await expect(track.locator('.public-quote-group[aria-hidden="true"]')).toHaveAttribute('inert', '');
    await viewport.hover();
    await expect(track).toHaveCSS('animation-play-state', 'paused');
    await ticker.getByRole('button', { name: 'Pause testimonials' }).click();
    await expect(track).toHaveCSS('animation-play-state', 'paused');
    await ticker.getByRole('button', { name: 'Resume testimonials' }).click();
    await expect(track).toHaveCSS('animation-play-state', 'running');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(track).toHaveCSS('animation-name', 'none');
    await expect(track.locator('.public-quote-group[aria-hidden="true"]')).toBeHidden();
    await expect(viewport).toHaveCSS('overflow-x', 'auto');
  });

  test('featured profiles autoplay, wrap and open their live pages', async ({ page }) => {
    await page.goto('/#companies');
    const carousel = page.getByRole('region', { name: 'Featured student profiles' });
    const viewport = carousel.locator('.profile-snapshot-viewport');
    const current = carousel.locator('.profile-snapshot-slide.is-current');
    const count = carousel.locator('.profile-snapshot-count');
    await viewport.scrollIntoViewIfNeeded();
    await expect(carousel).toHaveClass(/is-playing/);
    await expect(count).toHaveText('Profile 1 of 5');
    await expect.poll(() => current.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    await expect(count).toHaveText('Profile 2 of 5', { timeout: 7500 });
    await expect(current.getByRole('link')).toHaveAttribute('href', 'https://www.proofile.in/Sanjanaa');

    await carousel.getByRole('button', { name: 'Pause profile slideshow' }).click();
    await expect(carousel).not.toHaveClass(/is-playing/);
    const previous = carousel.getByRole('button', { name: 'Previous profile' });
    await previous.click();
    await previous.click();
    await expect(count).toHaveText('Profile 5 of 5');
    await expect(current.getByRole('link')).toHaveAttribute('href', 'https://www.proofile.in/preranaitagi');
    await expect.poll(() => current.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);

    await carousel.getByRole('button', { name: 'Next profile' }).press('ArrowRight');
    await expect(count).toHaveText('Profile 1 of 5');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await carousel.getByRole('button', { name: 'Next profile' }).click();
    await expect(current.getByRole('link')).toHaveAttribute('href', 'https://www.proofile.in/Sanjanaa');
    await expect(carousel.getByRole('button', { name: 'Play profile slideshow' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test('desktop navigation and primary interactions', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('.brand-image img').first()).toBeVisible();
    await expect(page.locator('#home-title')).toBeVisible();
    const homeVideo = page.locator('#home-profile-video');
    await expect(page.locator('.home-video-phone')).toHaveCount(1);
    await expect(homeVideo).toBeVisible();
    await expect(homeVideo).toHaveJSProperty('controls', false);
    await expect(homeVideo).toHaveJSProperty('loop', true);
    await expect(homeVideo).toHaveJSProperty('muted', true);
    await expect.poll(() => homeVideo.evaluate(video => video.videoWidth)).toBe(384);
    await expect(homeVideo).toHaveJSProperty('paused', false);
    await homeVideo.evaluate(video => { video.currentTime = video.duration - .25; });
    await expect.poll(() => homeVideo.evaluate(video => video.currentTime)).toBeLessThan(4);

    const companyLoop = page.locator('.company-loop');
    const companyTrack = page.locator('.company-track');
    await expect(companyLoop).toHaveClass(/is-offscreen/);
    await expect.poll(() => companyTrack.evaluate((node) => getComputedStyle(node).animationPlayState)).toBe('paused');
    await companyLoop.scrollIntoViewIfNeeded();
    await expect(companyLoop).not.toHaveClass(/is-offscreen/);
    await expect.poll(() => companyTrack.evaluate((node) => getComputedStyle(node).animationPlayState)).toBe('running');

    const marqueeToggle = page.locator('[data-marquee-toggle]');
    await marqueeToggle.click();
    await expect(marqueeToggle).toHaveText('Resume motion');
    await expect(marqueeToggle).toHaveAttribute('aria-pressed', 'true');
    await marqueeToggle.click();

    const aboutMenu = page.locator('.nav-dropdown');
    await aboutMenu.getByRole('link', { name: 'About Us', exact: true }).click();
    await expect(page).toHaveURL(/#advisors$/);
    await expect(homeVideo).toHaveJSProperty('paused', true);
    await expect(page.locator('#advisors-title')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Venkatesh S V', exact: true })).toHaveCount(1);
    await expect(page.locator('.advisor-list h3')).toHaveCount(6);
    await expect(page.locator('.page-advisors [data-public-content]')).toHaveCount(0);
    await expect(page.locator('.advisor-list article')).toHaveCount(6);
    await expect(page.locator('[data-about-photo]')).toHaveCount(15);
    await page.locator('[data-about-next]').click();
    await expect(page.locator('#about-reel-count')).toHaveText('02');
    await page.locator('.about-photo.is-active').click();
    await expect(page.locator('.about-photo-detail')).toBeVisible();
    await expect(page.locator('#about-detail-title')).toHaveText('Placement Partnership');
    await page.locator('[data-about-close]').click();
    await expect(page.locator('.about-photo-detail')).toBeHidden();

    const routes = [
      ['Students', 'students', '#student-title'],
      ['Colleges', 'outcomes', '#outcome-page-title'],
      ['Companies', 'companies', '#company-title'],
      ['Host Your Event', 'events', '#event-title'],
      ['Login', 'login', '#login-title'],
      ['Home', 'nccn', '#home-title']
    ];

    for (const [label, route, heading] of routes) {
      await page.getByRole('link', { name: label, exact: true }).first().click();
      await expect(page).toHaveURL(new RegExp(`#${route}$`));
      await expect(page.locator(heading)).toBeVisible();
      await expect(page.locator(`[data-nav="${route}"]`).first()).toHaveAttribute('aria-current', 'page');
    }

    await page.getByRole('link', { name: 'Students', exact: true }).first().click();
    await page.getByRole('button', { name: /Proof of work/i }).first().click();
    await expect(page.locator('#profile-label')).toHaveText('Proof of work');
    await page.getByRole('button', { name: 'Play the walkthrough', exact: true }).click();
    await expect(page.locator('[data-page="students"]')).toHaveClass(/student-intro-playing/);
    await expect(page.locator('.student-intro-curtain')).toBeVisible();
    await expect.poll(() => page.locator('[data-page="students"]').evaluate((node) => node.classList.contains('student-intro-playing')), { timeout: 3000 }).toBe(false);
    await page.getByRole('link', { name: 'Build my Proofile', exact: true }).click();
    await expect(page).toHaveURL(/#student-ai$/);
    await expect(page.locator('#student-ai h2')).toBeFocused();
    await expect(page.locator('#student-ai h2')).toBeInViewport();

    await page.getByRole('link', { name: 'Companies', exact: true }).first().click();
    await expect(page.getByRole('link', { name: 'Company login', exact: true })).toHaveAttribute('href', 'https://company.proofile.in/signin');
    await expect(page.getByRole('link', { name: 'Join the 2026 talent survey', exact: true })).toHaveAttribute('href', 'https://www.proofile.in/survey/company');
    await expect(page.locator('#company-evidence-title')).toBeVisible();
    const secondCandidate = page.locator('[data-candidate]').nth(1);
    const candidateName = await secondCandidate.locator('strong').textContent();
    await secondCandidate.click();
    await expect(page.locator('#candidate-name')).toHaveText(candidateName.trim());

    await page.getByRole('link', { name: 'Host Your Event', exact: true }).first().click();
    await page.locator('[data-event="competitions"]').click();
    await expect(page.locator('#selected-event')).toHaveText('Competitions & Challenges');
    await page.locator('[data-stage="2"]').click();
    await expect(page.locator('#stage-title')).toHaveText('Make the moment effortless.');
    await expect(page.getByRole('button', { name: 'Go live' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.preview-poster')).toHaveCSS('background-color', 'rgb(168, 79, 42)');

    expect(consoleErrors).toEqual([]);
  });

  test('event gallery wraps, responds to swipe and keeps the event preview in sync', async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce'
    });

    try {
      await page.goto('/#events');
      const activeCard = page.locator('#event-cards [aria-pressed="true"]');
      const gallery = page.locator('.event-gallery');
      await gallery.scrollIntoViewIfNeeded();
      await expect(activeCard).toHaveAttribute('data-event', 'learning');
      await expect(activeCard).toHaveCSS('transition-property', 'none');
      await page.getByRole('button', { name: 'Previous event format' }).click();
      await expect(activeCard).toHaveAttribute('data-event', 'volunteering');
      await activeCard.focus();
      await page.keyboard.press('ArrowRight');
      await expect(activeCard).toHaveAttribute('data-event', 'learning');
      await expect(activeCard).toBeFocused();

      const card = await activeCard.boundingBox();
      const session = await page.context().newCDPSession(page);
      const x = Math.round(card.x + card.width / 2);
      const y = Math.round(card.y + card.height / 2);
      for (const [type, touchPoints] of [
        ['touchStart', [{ x, y }]],
        ['touchMove', [{ x: x - 80, y }]],
        ['touchEnd', []]
      ]) {
        await session.send('Input.dispatchTouchEvent', { type, touchPoints });
      }

      await expect(activeCard).toHaveAttribute('data-event', 'competitions');
      await expect(page.locator('#selected-event')).toHaveText('Competitions & Challenges');
      await expect(page.locator('#preview-format')).toHaveText('Hackathons and case challenges');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    } finally {
      await page.close();
    }
  });

  test('mobile menu, viewport fit and touch path', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('#home-title')).toBeVisible();

    const metrics = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width);

    const menu = page.getByRole('button', { name: 'Toggle navigation' });
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('link', { name: 'Students', exact: true }).first().click();
    await expect(page.locator('#student-title')).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');

    await page.locator('[data-profile-step="2"]').click();
    await expect(page.locator('#profile-label')).toHaveText('Pitch video');
    await expect(page.locator('.video-slide video')).toHaveJSProperty('videoHeight', 556);

    await menu.click();
    const aboutMenu = page.locator('.nav-dropdown');
    await aboutMenu.getByRole('link', { name: 'Advisors', exact: true }).click();
    await expect(page).toHaveURL(/#advisor-board$/);
    await expect(page.locator('#board-title')).toBeInViewport();
    await expect(page.locator('#advisor-board .advisor-portrait')).toHaveCount(6);
    const profileControls = page.locator('.advisor-controls');
    await profileControls.getByRole('button', { name: 'Next advisor' }).click();
    await expect(profileControls.getByRole('button', { name: 'Dr. W. Selvamurthy' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.advisor-space').getByRole('heading', { level: 3 })).toHaveText('Dr. W. Selvamurthy');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  test('advisor gallery snaps and releases before the end of the page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 940 });
    await page.goto('/#advisor-board');
    const gallery = page.locator('.advisor-gallery');
    await expect(gallery).toHaveClass(/is-scroll-driven/);
    await page.evaluate(() => {
      const trigger = ScrollTrigger.getById('advisor-scroll');
      window.scrollTo({ top: trigger.start + 155, behavior: 'instant' });
    });
    await expect.poll(() => page.evaluate(() =>
      Math.round(ScrollTrigger.getById('advisor-scroll').animation.progress() * 100)
    )).toBe(52);
    await expect(gallery).toHaveCSS('position', 'fixed');
    await page.evaluate(() => window.scrollTo({
      top: ScrollTrigger.getById('advisor-scroll').end + 80,
      behavior: 'instant'
    }));
    await expect(gallery).not.toHaveCSS('position', 'fixed');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(gallery).not.toHaveClass(/is-scroll-driven/);
    await expect(gallery.locator('.advisor-controls')).toBeVisible();
  });

  test('support chat routes questions to the matching Proofile pages', async ({ page }) => {
    await page.goto('/#companies');
    const launcher = page.getByRole('button', { name: 'Ask Proofile' });
    await launcher.click();
    const chat = page.getByRole('dialog', { name: 'Proofile Support' });
    const input = chat.getByRole('textbox', { name: 'Your question' });
    const questions = [
      ['How do I update my pitch video?', '#students'],
      ['Where can I find an internship?', '#students'],
      ['How do I join NCCN?', 'https://www.proofile.in/register?type=college'],
      ['Where is the Viksit Campus dashboard?', 'https://college.proofile.in/'],
      ['Where is the Karnataka talent survey?', 'https://www.proofile.in/survey/company'],
      ['Can I shortlist student profiles?', '#companies'],
      ['How do I host a hackathon?', '#events'],
      ['Can I register for a workshop?', 'https://company.proofile.in/'],
      ['Can I talk to a human?', 'mailto:support@proofile.in']
    ];
    for (const [question, destination] of questions) {
      await input.fill(question);
      await input.press('Enter');
      await expect(chat.locator('.support-action').last()).toHaveAttribute('href', destination);
    }
    await chat.getByRole('link', { name: 'Explore Students' }).last().click();
    await expect(page).toHaveURL(/#students$/);
    await expect(chat).toBeHidden();
    await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  });

  test('support chat clarifies and offers human help on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto('/');
    const launcher = page.getByRole('button', { name: 'Ask Proofile' });
    await launcher.click();
    const chat = page.getByRole('dialog', { name: 'Proofile Support' });
    const input = chat.getByRole('textbox', { name: 'Your question' });
    await input.fill("I can't log in");
    await input.press('Enter');
    await expect(chat).toContainText('Which account are you trying to access?');
    await chat.getByRole('button', { name: 'College', exact: true }).click();
    await expect(chat.getByRole('link', { name: 'College login' })).toHaveAttribute('href', 'https://college.proofile.in/');

    await input.fill('Event registration');
    await input.press('Enter');
    const choices = chat.getByRole('group', { name: 'Reply options' }).last();
    await expect(choices.getByRole('button', { name: 'Find or register for an event' })).toBeVisible();
    await expect(choices.getByRole('button', { name: 'Host an event' })).toBeVisible();

    await input.fill('something else entirely');
    await input.press('Enter');
    await expect(chat.getByRole('link', { name: 'Email Proofile Support' })).toBeVisible();
    await input.fill('Was my application accepted?');
    await input.press('Enter');
    await expect(chat.locator('.support-message').last()).toContainText('can’t view your personal application');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.keyboard.press('Escape');
    await expect(chat).toBeHidden();
    await expect(launcher).toBeFocused();
  });

  test('reduced motion stops nonessential loops', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    await page.goto('/');
    const playState = await page.locator('.company-track').evaluate((node) => getComputedStyle(node).animationPlayState);
    expect(playState).toBe('paused');
    await expect(page.locator('#home-profile-video')).toHaveJSProperty('paused', true);
    await page.goto('/#students');
    await expect(page.locator('.student-intro-curtain')).toBeHidden();
    await page.goto('/?play-video=1#nccn');
    await expect(page.locator('#home-profile-video')).toHaveJSProperty('paused', false);
    await expect(page.locator('#home-profile-video')).toHaveJSProperty('controls', false);

    await page.goto('/#nccn');
    const video = page.locator('#home-profile-video');
    await expect(video).toHaveJSProperty('paused', true);
    await page.getByRole('button', { name: 'Play preview', exact: true }).click();
    await expect.poll(() => video.evaluate(node => node.currentTime)).toBeGreaterThan(.2);
    await expect(video).toHaveJSProperty('loop', true);
    await page.reload();
    await expect(video).toHaveJSProperty('paused', false);
    await page.getByRole('button', { name: 'Pause preview', exact: true }).click();
    await expect(video).toHaveJSProperty('paused', true);
    await context.close();
  });
});

