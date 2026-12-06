export const CONSENT_COOKIE = "sdc_consent";
export const CONSENT_MAX_AGE_SEC = 60 * 60 * 24 * 182;

export function consentHeadSnippet() {
  return `<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'analytics_storage': 'denied',
  'functionality_storage': 'granted',
  'security_storage': 'granted',
  'wait_for_update': 500
});
(function () {
  var choice = null;
  try {
    var match = document.cookie.match(/(?:^|; )sdc_consent=(granted|denied)/);
    if (match) choice = match[1];
    if (!choice) choice = localStorage.getItem('sdc_consent');
  } catch (e) {}
  if (choice === 'granted' || choice === 'denied') {
    var ads = choice === 'granted' ? 'granted' : 'denied';
    gtag('consent', 'update', {
      'ad_storage': ads,
      'ad_user_data': ads,
      'ad_personalization': ads,
      'analytics_storage': ads
    });
  }
})();
</script>`;
}

export function cookieBannerHtml() {
  return `<div id="cookie-banner" class="cookie-banner" role="dialog" aria-modal="false" aria-labelledby="cookie-banner-title" aria-describedby="cookie-banner-text" hidden>
  <div class="cookie-banner-inner">
    <div class="cookie-copy">
      <p id="cookie-banner-title" class="cookie-title">Cookies on this site</p>
      <p id="cookie-banner-text">We use a first-party cookie to remember this choice. Advertising and analytics cookies (Google Tag Manager and Google Ads) are set only if you accept. You can reject them. Read the <a href="/cookies">cookie policy</a>.</p>
    </div>
    <div class="cookie-actions">
      <button type="button" class="btn cookie-btn" data-cookie-reject>Reject</button>
      <button type="button" class="btn cookie-btn" data-cookie-accept>Accept</button>
    </div>
  </div>
</div>`;
}
