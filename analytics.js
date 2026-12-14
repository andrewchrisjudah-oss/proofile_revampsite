(() => {
  const id = document.querySelector('meta[name="gtm-container-id"]')?.content.trim();
  if (!/^GTM-[A-Z0-9]+$/.test(id)) return;

  const storageKey = 'proofile-analytics-consent';
  const settings = document.querySelector('[data-analytics-settings]');
  const notice = document.querySelector('[data-analytics-notice]');
  let consent;
  let initialized = false;
  let previousPage;
  try { consent = localStorage.getItem(storageKey); } catch {}

  function trackPage() {
    if (consent !== 'allow') return;
    const page = document.querySelector('[data-page].is-active')?.dataset.page;
    if (!page || page === previousPage) return;
    const location = new URL('/', window.location.origin);
    location.hash = page;
    window.dataLayer.push({
      event: 'proofile_page_view',
      page_title: document.title,
      page_location: location.href,
      page_referrer: previousPage ? new URL('/#' + previousPage, location).href : ''
    });
    previousPage = page;
  }

  function start() {
    if (!initialized) {
      initialized = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(id);
      document.head.append(script);
    }
    trackPage();
  }

  settings.hidden = false;
  settings.addEventListener('click', () => {
    notice.hidden = false;
    notice.querySelector('button').focus();
  });
  for (const button of notice.querySelectorAll('[data-analytics-choice]')) {
    button.addEventListener('click', () => {
      consent = button.dataset.analyticsChoice;
      try { localStorage.setItem(storageKey, consent); } catch {}
      notice.hidden = true;
      if (consent === 'allow') start();
      else {
        if (initialized) {
          window.gtag('consent', 'update', { analytics_storage: 'denied' });
          window.location.reload();
        }
        previousPage = undefined;
      }
      if (document.activeElement === button) settings.focus({ preventScroll: true });
    });
  }
  if (consent === 'allow') start();
  else if (consent !== 'deny') notice.hidden = false;
  document.addEventListener('proofile:pagechange', trackPage);
})();
