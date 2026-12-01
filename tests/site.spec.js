const { test, expect } = require('@playwright/test');

test.describe('Proofile revamp', () => {
  test('desktop navigation and primary interactions', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('.brand-image img').first()).toBeVisible();
    await expect(page.locator('#home-title')).toBeVisible();
    await expect(page.locator('.network-stage')).toBeVisible();

    const companyLoop = page.locator('.company-loop');
    const companyTrack = page.locator('.company-track');
    await expect(companyLoop).toHaveClass(/is-offscreen/);
    await expect.poll(() => companyTrack.evaluate((node) => getComputedStyle(node).animationPlayState)).toBe('paused');
    await companyLoop.scrollIntoViewIfNeeded();
    await expect(companyLoop).not.toHaveClass(/is-offscreen/);
    await expect.poll(() => companyTrack.evaluate((node) => getComputedStyle(node).animationPlayState)).toBe('running');

    await page.getByRole('button', { name: /Students Develop potential/i }).click();
    await expect(page.locator('#network-title')).toHaveText('Students');

    const marqueeToggle = page.locator('[data-marquee-toggle]');
    await marqueeToggle.click();
    await expect(marqueeToggle).toHaveText('Resume motion');
    await expect(marqueeToggle).toHaveAttribute('aria-pressed', 'true');
    await marqueeToggle.click();

    const aboutMenu = page.locator('.nav-dropdown');
    await aboutMenu.getByRole('link', { name: 'About Us', exact: true }).click();
    await expect(page).toHaveURL(/#advisors$/);
    await expect(page.locator('#advisors-title')).toBeVisible();
    await expect(page.locator('.advisor-list article')).toHaveCount(6);
    await expect(page.locator('[data-about-photo]')).toHaveCount(6);
    await page.locator('[data-about-next]').click();
    await expect(page.locator('#about-reel-count')).toHaveText('02');
    await page.locator('.about-photo.is-active').click();
    await expect(page.locator('.about-photo-detail')).toBeVisible();
    await expect(page.locator('#about-detail-title')).toHaveText('Direction');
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

    await page.getByRole('link', { name: 'Companies', exact: true }).first().click();
    await expect(page.getByRole('link', { name: 'Company login', exact: true })).toHaveAttribute('href', 'https://company.proofile.in/signin');
    await expect(page.getByRole('link', { name: 'Join the 2026 talent survey', exact: true })).toHaveAttribute('href', 'https://www.proofile.in/survey/company');
    await expect(page.locator('#company-evidence-title')).toBeVisible();
    const secondCandidate = page.locator('[data-candidate]').nth(1);
    const candidateName = await secondCandidate.locator('strong').textContent();
    await secondCandidate.click();
    await expect(page.locator('#candidate-name')).toHaveText(candidateName.trim());

    await page.getByRole('link', { name: 'Host Your Event', exact: true }).first().click();
    await page.locator('[data-event="career"]').click();
    await expect(page.locator('#selected-event')).toHaveText('Career Connect');
    await page.locator('[data-stage="2"]').click();
    await expect(page.locator('#stage-title')).toHaveText('Make the moment effortless.');

    expect(consoleErrors).toEqual([]);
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

    await page.locator('[data-profile-step="1"]').click();
    await expect(page.locator('#profile-label')).toHaveText('Pitch video');

    await menu.click();
    const aboutMenu = page.locator('.nav-dropdown');
    await aboutMenu.getByRole('link', { name: 'Advisors', exact: true }).click();
    await expect(page.locator('#advisors-title')).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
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
    await page.goto('/#students');
    await expect(page.locator('.student-intro-curtain')).toBeHidden();
    await context.close();
  });
});

