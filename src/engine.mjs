// Credit One Bank AJO campaign/journey/custom-action/waterfall proof (synthetic only).
// Pattern: initial-days bank project work (Aug 2024-Nov 2026 context) where
// campaigns and event/audience-qualification journeys, custom actions, and
// CJA waterfall reporting had to agree before volume. No bank/client name,
// no client data, no platform calls, no measured production metrics.
const norm=v=>v==null?"":String(v).trim().toLowerCase();
const num=v=>Number.isFinite(Number(v))?Number(v):0;
export function assessBankAjo({campaigns=[],journeys=[],customActions=[],waterfall={}}={}){
  const findings=[]; const add=(severity,code,subject,detail,fix)=>findings.push({severity,code,subject,detail,fix});
  if(!campaigns.length&&!journeys.length) add("hold","empty-inventory","inventory","No campaign or journey inventory supplied; entry, suppression and measurement cannot be scoped","Inventory every campaign, journey, custom action and waterfall stage first");
  for(const c of campaigns){
    const name=c.name||"unnamed-campaign";
    if(!c.audience) add("hold","campaign-without-audience",name,"Campaign has no named AEP audience/qualification rule; eligibility is a spreadsheet claim, not a system rule","Name the audience, qualification timing and refresh behaviour");
    if(c.consentCheckedAt!=="send") add("hold","consent-not-rechecked-at-send",name,"Consent/suppression is checked only at entry; permission can change before send","Re-check consent and suppression at send time, by channel and identity scope");
    if(!c.frequencyCap) add("conditional","campaign-without-cap",name,"No frequency/fatigue cap is named; overlapping bank campaigns can over-contact the same customer","Name the cap, window and which campaigns share it");
    if(!c.quietHours) add("conditional","campaign-without-quiet-hours",name,"No quiet-hours/time-zone rule is named for a bank send","Name send windows by customer time zone with an explicit exception path");
    if((c.personalizationFields||[]).some(f=>!(c.fallbackFields||[]).includes(f))) add("conditional","personalization-without-fallback",name,"Personalization fields have no fallback; missing profile data renders blank or wrong in a bank message","Map every field to a profile attribute with a safe fallback and proof test");
  }
  for(const j of journeys){
    const name=j.name||"unnamed-journey";
    if(!j.entry) add("hold","journey-without-entry",name,"Journey entry (event or audience qualification) is not named; re-entry and timing cannot be proved","Name entry type, event schema/audience and qualification timing");
    if(!j.exit) add("hold","journey-without-exit",name,"No exit criteria; customers who convert, opt out or become ineligible keep travelling","Define exit on conversion, opt-out, ineligibility and completion");
    if(!j.reentry) add("conditional","journey-without-reentry-policy",name,"Re-entrance policy is unnamed; duplicate events can restart the same customer","Name re-entry window, dedupe key and in-journey duplicate handling");
    if(j.hasWait&&j.consentRecheckAfterWait!==true) add("hold","wait-without-consent-recheck",name,"Journey waits, then sends on entry-time permission; consent changed during the wait is ignored","Re-check consent/suppression after every wait and before every send");
    if(j.branchOnProfile&&!j.staleProfileGuard) add("conditional","branch-on-stale-profile",name,"Branch reads profile state with no freshness guard; a stale merge winner decides eligibility","Guard branch attributes by source/freshness and test the stale-winner case");
  }
  for(const a of customActions){
    const name=a.name||"unnamed-custom-action";
    if(!a.idempotencyKey) add("hold","custom-action-without-idempotency",name,"Custom action has no idempotency key; a timeout-after-accept retry can double-send or double-post","Send a stable idempotency key and prove duplicate delivery is a no-op");
    if(a.retries&&!a.idempotencyKey) add("hold","unsafe-custom-action-retry",name,"Retries are enabled without idempotency; the failure mode is a second real send","Disable blind retries or make the endpoint idempotent first");
    if(!a.errorPath) add("hold","custom-action-without-error-path",name,"No timeout/error path; a failed call silently drops or strands the customer","Define timeout, error branch, fallback channel/hold and alert owner");
    if(!a.responseMapping) add("conditional","custom-action-response-unmapped",name,"Custom-action response is not mapped back to journey/profile state; downstream steps guess","Map success/failure response fields to journey variables with defaults");
    if((a.payloadFields||[]).some(f=>["ssn","accountnumber","cardnumber","password","secret"].includes(norm(f).replace(/[^a-z]/g,"")))) add("hold","sensitive-field-in-payload",name,"Payload carries a sensitive bank field that a journey call does not need","Remove sensitive fields; send a token/reference and resolve server-side");
    if(!a.rateLimit) add("conditional","custom-action-without-rate-limit",name,"No endpoint rate/concurrency limit is named; journey volume can saturate the receiving system","Name throughput, concurrency, backoff and saturation behaviour");
  }
  const stages=["entered","qualified","suppressed","sent","delivered","bounced","opened","clicked","converted"];
  const w={}; for(const s of stages) w[s]=num(waterfall[s]);
  if(Object.keys(waterfall).length){
    if(!waterfall.denominator) add("conditional","waterfall-denominator-unnamed","waterfall","Waterfall rates have no named denominator (entered vs qualified vs sent vs delivered); every team reports a different truth","Name one denominator per rate and publish the definition with the report");
    if(waterfall.countBasis!=="person") add("conditional","waterfall-not-person-based","waterfall","Waterfall counts events, not deduplicated persons; retries and multi-device activity inflate the funnel","Report person-based stages with the identity key named; keep event counts separate");
    if(w.qualified>w.entered) add("hold","waterfall-qualified-exceeds-entered","waterfall",`Qualified (${w.qualified}) exceeds entered (${w.entered}); stages are not one cohort`,"Rebuild the waterfall on one entered cohort with stage timestamps");
    if(w.sent+w.suppressed>w.qualified) add("hold","waterfall-send-suppress-exceeds-qualified","waterfall",`Sent + suppressed (${w.sent+w.suppressed}) exceeds qualified (${w.qualified}); suppression or send is double-counted`,"Reconcile qualified = sent + suppressed + held, by reason");
    if(w.delivered+w.bounced>w.sent) add("hold","waterfall-delivery-exceeds-sent","waterfall",`Delivered + bounced (${w.delivered+w.bounced}) exceeds sent (${w.sent}); feedback is duplicated or from another send`,"Dedupe message feedback by message ID and reconcile to the send cohort");
    if(w.opened>w.delivered||w.clicked>w.delivered||w.converted>w.entered) add("hold","waterfall-stage-exceeds-parent","waterfall","A downstream stage exceeds its parent stage; the waterfall cannot be trusted for decisions","Reconcile each stage to its parent cohort before reporting rates");
    if(!waterfall.lateFeedbackWindow) add("conditional","waterfall-late-feedback-unnamed","waterfall","No late-feedback/attribution window; bounces and conversions arriving late silently restate history","Name feedback and attribution windows and when a report is final");
  } else add("conditional","waterfall-missing","waterfall","No CJA waterfall supplied; campaign/journey proof stops at send","Report entered → qualified → suppressed/sent → delivered/bounced → engaged → converted on one cohort");
  const holds=findings.filter(f=>f.severity==="hold").length;
  const conditionals=findings.filter(f=>f.severity==="conditional").length;
  const verdict=holds?"HOLD":conditionals?"CONDITIONAL":"READY";
  const score=Math.max(0,100-holds*18-conditionals*6);
  const rates={qualificationRate:w.entered?+(100*w.qualified/w.entered).toFixed(1):null,suppressionRate:w.qualified?+(100*w.suppressed/w.qualified).toFixed(1):null,deliveryRate:w.sent?+(100*w.delivered/w.sent).toFixed(1):null,conversionRate:w.entered?+(100*w.converted/w.entered).toFixed(1):null};
  return {verdict,score,summary:{campaigns:campaigns.length,journeys:journeys.length,customActions:customActions.length,holds,conditionals,findings:findings.length},waterfall:{...w,...rates,held:Math.max(0,w.qualified-w.sent-w.suppressed)},findings};
}
export const cleanFixture=()=>({campaigns:[{name:"card-activation-campaign",audience:"new-cardholders-qualified",consentCheckedAt:"send",frequencyCap:"2-per-7-days-shared",quietHours:"customer-local-8-21",personalizationFields:["firstName","cardLast4Token"],fallbackFields:["firstName","cardLast4Token"]}],journeys:[{name:"application-to-activation-journey",entry:"audience-qualification",exit:"activated-or-optout-or-ineligible",reentry:"once-per-application-dedupe-key",hasWait:true,consentRecheckAfterWait:true,branchOnProfile:true,staleProfileGuard:true}],customActions:[{name:"secure-message-handoff",idempotencyKey:"journey-instance+step",retries:true,errorPath:"hold-and-alert-owner",responseMapping:"status-to-journey-variable",payloadFields:["customerToken","campaignId","locale"],rateLimit:"named-throughput-and-backoff"}],waterfall:{entered:10000,qualified:8200,suppressed:700,sent:7300,delivered:7050,bounced:180,opened:2900,clicked:640,converted:410,denominator:"entered-for-conversion-delivered-for-engagement",countBasis:"person",lateFeedbackWindow:"72h-feedback-14d-attribution"}});
