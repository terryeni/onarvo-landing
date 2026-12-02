export function quoteFormHtml() {
  return `<div class="card quote-card" id="quote">
  <form id="quote-form" action="/api/quote" method="post" novalidate>
    <p class="progress-label" id="quote-progress">Step 1 of 3: from and to</p>
    <ol class="progress" aria-hidden="true">
      <li data-progress="1" class="is-current"><span>1</span> From and to</li>
      <li data-progress="2"><span>2</span> What and when</li>
      <li data-progress="3"><span>3</span> Your details</li>
    </ol>
    <div class="hp" aria-hidden="true">
      <label for="website">Website</label>
      <input type="text" id="website" name="website" tabindex="-1" autocomplete="off">
    </div>
    <div class="form-step" data-step="1">
      <h2 class="step-title">Where from, and where to?</h2>
      <div class="grid-2">
        <div>
          <label for="collectionPostcode">Collection postcode <span class="req">*</span></label>
          <input id="collectionPostcode" name="collectionPostcode" autocomplete="postal-code" required>
          <p class="field-error" data-error-for="collectionPostcode"></p>
        </div>
        <div>
          <label for="deliveryPostcode">Delivery postcode <span class="req">*</span></label>
          <input id="deliveryPostcode" name="deliveryPostcode" autocomplete="postal-code" required>
          <p class="field-error" data-error-for="deliveryPostcode"></p>
        </div>
      </div>
      <button class="btn btn-primary btn-block btn-next" type="button" data-next>Continue</button>
    </div>
    <div class="form-step" data-step="2" hidden>
      <h2 class="step-title">What is it, and when?</h2>
      <div class="grid-2">
        <div>
          <label for="itemType">Item type / size <span class="req">*</span></label>
          <select id="itemType" name="itemType" required>
            <option value="">Choose one</option>
            <option value="documents">Documents</option>
            <option value="small_parcel">Small parcel</option>
            <option value="large_parcel">Large parcel</option>
            <option value="pallet">Pallet</option>
            <option value="house_item">House item / furniture</option>
            <option value="other">Other</option>
          </select>
          <p class="field-error" data-error-for="itemType"></p>
        </div>
        <div>
          <label for="weightBand">Weight band <span class="req">*</span></label>
          <select id="weightBand" name="weightBand" required>
            <option value="">Choose one</option>
            <option value="up_to_10">Up to 10 kg</option>
            <option value="10_25">10 to 25 kg</option>
            <option value="25_50">25 to 50 kg</option>
            <option value="50_100">50 to 100 kg</option>
            <option value="over_100">Over 100 kg or a pallet</option>
          </select>
          <p class="field-error" data-error-for="weightBand"></p>
        </div>
      </div>
      <fieldset>
        <legend>When needed <span class="req">*</span></legend>
        <div class="radios">
          <label class="radio"><input type="radio" name="whenNeeded" value="asap" required> ASAP</label>
          <label class="radio"><input type="radio" name="whenNeeded" value="today_by"> Today by a time</label>
          <label class="radio"><input type="radio" name="whenNeeded" value="scheduled"> Scheduled</label>
        </div>
        <p class="field-error" data-error-for="whenNeeded"></p>
      </fieldset>
      <div id="when-time-field" hidden>
        <label for="whenTime">Time</label>
        <input id="whenTime" name="whenTime" type="time">
        <p class="field-error" data-error-for="whenTime"></p>
      </div>
      <div id="when-date-field" hidden>
        <label for="whenDate">Date</label>
        <input id="whenDate" name="whenDate" type="date">
        <p class="field-error" data-error-for="whenDate"></p>
      </div>
      <div class="form-nav">
        <button class="btn btn-secondary" type="button" data-back>Back</button>
        <button class="btn btn-primary" type="button" data-next>Continue</button>
      </div>
    </div>
    <div class="form-step" data-step="3" hidden>
      <h2 class="step-title">How should we reply?</h2>
      <label for="name">Name <span class="req">*</span></label>
      <input id="name" name="name" autocomplete="name" required>
      <p class="field-error" data-error-for="name"></p>
      <div class="grid-2">
        <div>
          <label for="email">Email <span class="req">*</span></label>
          <input id="email" name="email" type="email" autocomplete="email" required>
          <p class="field-error" data-error-for="email"></p>
        </div>
        <div>
          <label for="phone">Phone <span class="req">*</span></label>
          <input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required>
          <p class="field-error" data-error-for="phone"></p>
        </div>
      </div>
      <label for="notes">Notes</label>
      <textarea id="notes" name="notes" maxlength="2000" placeholder="Access, waiting time, fragile items, vehicle preference"></textarea>
      <p class="field-error" data-error-for="notes"></p>
      <div class="form-nav">
        <button class="btn btn-secondary" type="button" data-back>Back</button>
        <button class="btn btn-primary btn-submit" type="submit">Send quote request</button>
      </div>
      <p class="fineprint">We use these details to quote you. See our <a href="/privacy">privacy notice</a>.</p>
    </div>
    <p id="form-status" class="form-status" role="status" aria-live="polite"></p>
  </form>
  <div id="quote-success" class="success-panel" hidden tabindex="-1">
    <h2>Request sent</h2>
    <p>Thanks. We have the job details and will reply by email with a quote, or tell you if we cannot do it today. You are not booked until you accept.</p>
  </div>
</div>`;
}
