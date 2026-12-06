import { consentHeadSnippet } from "./consent.js";

export const GTM_ID = "GTM-KTV32RG5";

export function gtmLoaderSnippet() {
  return `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');</script>
<!-- End Google Tag Manager -->`;
}

export function gtmHeadSnippet() {
  return `${consentHeadSnippet()}
${gtmLoaderSnippet()}`;
}

export function gtmNoscript() {
  return `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;
}

export function quoteSubmitEvent(data = {}) {
  return {
    event: "quote_submit",
    collection_postcode: String(data.collectionPostcode || "").trim(),
    delivery_postcode: String(data.deliveryPostcode || "").trim(),
    item_type: String(data.itemType || "").trim(),
    weight_band: String(data.weightBand || "").trim(),
    when_needed: String(data.whenNeeded || "").trim(),
  };
}
