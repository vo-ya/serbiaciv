import {drawIcon,hasIcon} from "../../icons.js";
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexScreen(ctx, sx, sy, r) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = ((60 * k - 30) * Math.PI) / 180;
    const x = sx + r * Math.cos(a), y = sy + r * Math.sin(a);
    if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

// A district without an icon in the set (the Encampment): a small tent on a disc in its colour.
function tentMark(ctx, x, y, r) {
  const k = r * 0.5;
  ctx.beginPath();
  ctx.moveTo(x, y - k);
  ctx.lineTo(x + k * 0.95, y + k * 0.7);
  ctx.lineTo(x - k * 0.95, y + k * 0.7);
  ctx.closePath();
  ctx.fillStyle = "#f3e6c4";
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.strokeStyle = "#120d06";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - k * 0.1);
  ctx.lineTo(x + k * 0.32, y + k * 0.7);
  ctx.lineTo(x - k * 0.32, y + k * 0.7);
  ctx.closePath();
  ctx.fillStyle = "#3a2a1a";
  ctx.fill();
}

export const captionFont = '600 11px system-ui, sans-serif';

export function drawPlaque(ctx, d, sx, sy, r, caption, active) {
  if(active){
    ctx.save();
    ctx.shadowBlur=8;ctx.shadowColor='#fff0a9';
    hexScreen(ctx,sx,sy,r+2);ctx.strokeStyle='#ffe69d';ctx.lineWidth=3;ctx.stroke();
    ctx.restore();
  }
  hexScreen(ctx, sx, sy, r);
  const grd = ctx.createLinearGradient(sx, sy - r, sx, sy + r);
  grd.addColorStop(0, d.color);
  grd.addColorStop(1, "rgba(10,14,20,.92)");
  ctx.fillStyle = grd;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(1.5, r * 0.09);
  ctx.strokeStyle = "#120d06";
  ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.strokeStyle = "#e8c77a";
  ctx.stroke();
  const iy = sy;
  if (!(d.icon && hasIcon(d.icon) && drawIcon(ctx, d.icon, sx, iy, r * 1.25, { bg: d.color }))) tentMark(ctx, sx, iy, r);
  if (caption) {
    const {x,y,w,h,text}=caption;
    roundRect(ctx, x, y, w, h, h/2);
    ctx.fillStyle = "rgba(8,12,18,.92)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(232,199,122,.7)";
    ctx.stroke();
    ctx.fillStyle = "#f3e6c4";
    ctx.textAlign = "center";
    ctx.font=captionFont;
    ctx.fillText(text, x+w/2, y+h/2+.5);
  }

}
