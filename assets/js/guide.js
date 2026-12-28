import { SPLAT_RULES } from './rules.js';
import { ATTRIBUTE_SCALE, ABILITY_SCALE, FIVE_DOT_NAMES } from './dot-scale.js';

const rows = (list, tag = 'td') => list.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
const items = (list) => list.map(([label, value, note]) =>
  `<li><strong>${label}:</strong> ${value}${note ? `<span class="guide-note">${note}</span>` : ''}</li>`).join('');

/** Renders the Creation & XP guide for one game line from rules.js. */
export function buildSplatGuideHTML(splat) {
  const r = SPLAT_RULES[splat];
  if (!r) return '';
  return `
    <h4>${r.creationTitle}</h4>
    <ul>${items(r.creation)}</ul>
    <h4>Key Traits</h4>
    <ul>${items(r.keyTraits)}</ul>
    <h4>${r.freebieTitle}</h4>
    <table class="guide-cost-grid">
      <thead><tr><th>Trait</th><th>Cost</th></tr></thead>
      <tbody>${rows(r.freebie)}</tbody>
    </table>
    <h4>Experience Costs (XP)</h4>
    <table class="guide-cost-grid">
      <thead><tr><th>Trait</th><th>XP Cost</th></tr></thead>
      <tbody>${rows(r.xp)}</tbody>
    </table>${r.xpNote ? `
    <span class="guide-note">${r.xpNote}</span>` : ''}
    <h4>Specialties</h4>
    <p>${r.specialties}</p>
  `;
}

export const SPLAT_GUIDES = Object.fromEntries(Object.keys(SPLAT_RULES).map(k => [k, buildSplatGuideHTML(k)]));

const step = (s) => (s ? `<span class="guide-scale-rating">${s[0]}</span>${s[1][0].toUpperCase()}${s[1].slice(1)}` : '&ndash;');

export const DOT_SCALE_GUIDE_HTML = `
  <h4>What the dots mean</h4>
  <p class="guide-scale-intro">Most people have 2 in an Attribute, and 0 in most Abilities. A 3 already stands out.</p>
  <table class="guide-scale-table">
    <thead><tr><th>Dots</th><th>Attributes: what you are born with</th><th>Abilities: what you have learned</th></tr></thead>
    <tbody>${ABILITY_SCALE.map((a, n) => `
      <tr><td class="guide-scale-dots">${n}</td><td>${step(ATTRIBUTE_SCALE[n])}</td><td>${step(a)}</td></tr>`).join('')}
    </tbody>
  </table>
  <h4>What 5 dots looks like</h4>
  <p class="guide-scale-intro">Some of the best in history at each one, plus one detective from fiction. Named out of admiration and only to show the scale; none of them has any link to this site.</p>
  <dl class="guide-legends">${Object.entries(FIVE_DOT_NAMES).map(([t, who]) => `<div><dt>${t}</dt><dd>${who}</dd></div>`).join('')}</dl>

  <details id="guideElderScaleDetails" class="guide-elder-details">
    <summary class="guide-elder-summary">
      <span>6–10: Elder &amp; Mythic</span>
      <span id="guideElderBadge" class="guide-elder-badge">10-Dot Mode Off</span>
    </summary>
    <div class="guide-elder-body">
      <p class="guide-scale-intro">Both mortals and standard supernatural characters hard-cap at <strong>5 dots</strong>; ratings from <strong>6–10</strong> only unlock in <strong>10-Dot Mode</strong> for ancient Elders (7th Gen or lower), high-rank shifters, archmages, and mythic beings.</p>
      <table class="guide-scale-table">
        <thead><tr><th>Dots</th><th>Rating &amp; Meaning</th></tr></thead>
        <tbody>
          <tr>
            <td class="guide-scale-dots">6</td>
            <td><span class="guide-scale-rating">Preternatural</span>Visibly surpasses human limits; impossible without ancient blood, deep spiritual might, or Awakened mastery.<span class="guide-scale-example">e.g., A mythic hero bending iron bars barehanded.</span></td>
          </tr>
          <tr>
            <td class="guide-scale-dots">7</td>
            <td><span class="guide-scale-rating">Mythic</span>A force of nature whose feats defy mundane physics or historical records.<span class="guide-scale-example">e.g., Hercules wrestling monstrous beasts.</span></td>
          </tr>
          <tr>
            <td class="guide-scale-dots">8</td>
            <td><span class="guide-scale-rating">Legendary</span>Near-unstoppable within their domain; whispered of across entire factions or centuries.<span class="guide-scale-example">e.g., Achilles turning the tide of an entire war single-handedly.</span></td>
          </tr>
          <tr>
            <td class="guide-scale-dots">9</td>
            <td><span class="guide-scale-rating">Incarnate</span>A walking embodiment of the trait itself; ordinary characters cannot meaningfully contest this rating.<span class="guide-scale-example">e.g., Sun Wukong or mythic Thor shattering mountains.</span></td>
          </tr>
          <tr>
            <td class="guide-scale-dots">10</td>
            <td><span class="guide-scale-rating">Primordial</span>Plot-device tier; reality bends around the sheer weight of this trait.<span class="guide-scale-example">e.g., Odin or Zeus—narrative forces where rolling dice is a formality.</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </details>
`;
