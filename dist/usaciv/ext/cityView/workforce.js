import {esc,int,pct} from "../../format.js";
import {compact} from "./fmt.js";
import {icon} from "../../ui/icon.js";
function lqBadge(lq) {
  if (lq == null) return "";
  const tip = `Location quotient: this share is ${lq.toFixed(2)}× the Serbia share`;
  const cls = lq >= 1.25 ? "hi" : lq <= 0.75 ? "lo" : "mid";
  return `<span class="cv-lq ${cls}" title="${esc(tip)}">×${lq.toFixed(1)}</span>`;
}

function medallion(id, fallback, bg, size = 18) {
  return `<span class="cv-med" style="--bg:${esc(bg)}">${icon(id, fallback, { size })}</span>`;
}

export function workforce(m) {
  const cards = m.inds.map((d) => {
    const spec = d.lq != null && d.lq >= 1.25;
    return `<div class="cv-bld${spec ? " spec" : ""}" title="${esc(d.label)}: ${int(d.jobs)} registered jobs (${pct(d.share)}; Serbia ${pct(d.natShare)})">
      ${medallion(d.icon, "•", d.color, 17)}
      <div class="cv-bld-t"><span class="cv-bld-n">${esc(d.short)}</span>
        <span class="cv-bld-v">${compact(d.jobs)} <small>${pct(d.share, 1)}</small></span></div>
      ${lqBadge(d.lq)}
    </div>`;
  }).join("");
  return `
  <section class="cv-sec" id="cv-workforce" data-sec="workforce" aria-labelledby="cv-h-workforce">
    <h3 id="cv-h-workforce">${icon("y-production", "⚙️", { size: 15 })}Workforce</h3>
    <p class="cv-lead">RZS classifies ${int(m.city.employed)} local jobs by industry. <span class="cv-lq hi">×N</span> compares an industry's share of jobs with its share across Serbia.</p>
    <div class="cv-blds">${cards || `<p class="muted cv-note">No industry data.</p>`}</div>
    <p class="cv-note">${esc(m.nation.vintage)}. Separately registered individual farmers are excluded from the sector shares.</p>
  </section>`;
}

