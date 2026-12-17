
import test from 'node:test'; import assert from 'node:assert/strict';
import {assessBankAjo,cleanFixture} from '../src/engine.mjs';
const codes=r=>r.findings.map(f=>f.code);
test('clean bank campaign journey custom action waterfall is ready',()=>{const r=assessBankAjo(cleanFixture());assert.equal(r.verdict,'READY');assert.equal(r.score,100);assert.equal(r.waterfall.held,200);});
test('empty inventory holds',()=>{assert.ok(codes(assessBankAjo({})).includes('empty-inventory'));});
test('campaign without audience holds',()=>{const f=cleanFixture();delete f.campaigns[0].audience;assert.ok(codes(assessBankAjo(f)).includes('campaign-without-audience'));});
test('entry-only consent holds',()=>{const f=cleanFixture();f.campaigns[0].consentCheckedAt='entry';const r=assessBankAjo(f);assert.equal(r.verdict,'HOLD');assert.ok(codes(r).includes('consent-not-rechecked-at-send'));});
test('missing cap and quiet hours are conditional',()=>{const f=cleanFixture();delete f.campaigns[0].frequencyCap;delete f.campaigns[0].quietHours;const r=assessBankAjo(f);assert.ok(codes(r).includes('campaign-without-cap'));assert.ok(codes(r).includes('campaign-without-quiet-hours'));assert.equal(r.verdict,'CONDITIONAL');});
test('personalization without fallback is conditional',()=>{const f=cleanFixture();f.campaigns[0].fallbackFields=['firstName'];assert.ok(codes(assessBankAjo(f)).includes('personalization-without-fallback'));});
test('journey without entry or exit holds',()=>{const f=cleanFixture();delete f.journeys[0].entry;delete f.journeys[0].exit;const r=assessBankAjo(f);assert.ok(codes(r).includes('journey-without-entry'));assert.ok(codes(r).includes('journey-without-exit'));});
test('wait without consent recheck holds',()=>{const f=cleanFixture();f.journeys[0].consentRecheckAfterWait=false;assert.ok(codes(assessBankAjo(f)).includes('wait-without-consent-recheck'));});
test('custom action retry without idempotency holds twice-named',()=>{const f=cleanFixture();delete f.customActions[0].idempotencyKey;const r=assessBankAjo(f);assert.ok(codes(r).includes('custom-action-without-idempotency'));assert.ok(codes(r).includes('unsafe-custom-action-retry'));});
test('custom action without error path holds',()=>{const f=cleanFixture();delete f.customActions[0].errorPath;assert.ok(codes(assessBankAjo(f)).includes('custom-action-without-error-path'));});
test('sensitive payload field holds',()=>{const f=cleanFixture();f.customActions[0].payloadFields.push('accountNumber');assert.ok(codes(assessBankAjo(f)).includes('sensitive-field-in-payload'));});
test('waterfall qualified exceeding entered holds',()=>{const f=cleanFixture();f.waterfall.qualified=12000;assert.ok(codes(assessBankAjo(f)).includes('waterfall-qualified-exceeds-entered'));});
test('waterfall send plus suppressed exceeding qualified holds',()=>{const f=cleanFixture();f.waterfall.sent=8000;assert.ok(codes(assessBankAjo(f)).includes('waterfall-send-suppress-exceeds-qualified'));});
test('waterfall delivery feedback and denominator truth are proved',()=>{const f=cleanFixture();f.waterfall.delivered=7300;delete f.waterfall.denominator;f.waterfall.countBasis='event';const r=assessBankAjo(f);assert.ok(codes(r).includes('waterfall-delivery-exceeds-sent'));assert.ok(codes(r).includes('waterfall-denominator-unnamed'));assert.ok(codes(r).includes('waterfall-not-person-based'));});
