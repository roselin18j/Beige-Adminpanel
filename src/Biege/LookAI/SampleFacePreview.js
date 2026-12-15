import { useEffect, useRef, useState } from "react";
import samplePortrait from "../../Assets/images/look-preview-face.webp";

const size = 640;

// MediaPipe contours measured once on the bundled 640 × 640 portrait.
const face = "M325 167L366 168L400 174L431 187L451 207L462 232L468 259L470 291L469 322L466 353L461 386L452 420L439 446L425 465L405 481L389 491L372 500L351 506L325 508L299 507L279 500L261 492L243 481L224 466L208 448L195 422L186 387L180 354L177 323L175 293L178 260L184 233L197 208L218 188L250 174L285 168Z";
const leftEye = "M226 280L229 276L233 273L240 269L251 267L263 268L275 272L284 279L289 283L285 284L276 285L265 287L254 288L243 288L235 286L231 283Z";
const rightEye = "M422 280L420 277L416 274L409 270L398 267L386 268L374 273L365 279L361 283L365 284L373 285L384 287L396 288L406 288L413 286L418 284Z";
const outerLip = "M269 419L276 415L284 412L295 407L310 403L326 406L342 403L357 407L368 412L375 416L381 419L376 425L368 431L357 438L342 444L326 445L309 443L295 438L283 430L275 425Z";
const innerLip = "M274 419L283 419L291 420L301 420L313 421L326 421L339 421L351 420L361 420L368 419L376 419L368 420L361 420L351 420L339 421L326 422L312 421L301 420L290 420L283 420Z";
const skin = face + leftEye + rightEye + outerLip;
const leftLash = "M226 280L229 276L233 273L240 269L251 267L263 268L275 272L284 279L289 283";
const rightLash = "M422 280L420 277L416 274L409 270L398 267L386 268L374 273L365 279L361 283";
const lashLine = leftLash + rightLash;

const fills = {
  foundation: { path: skin, blend: "soft-light", opacity: 0.55 },
  lipstick: { path: outerLip + innerLip, blend: "color", opacity: 0.72 },
  eyeshadow: {
    path: leftLash + "L290 274L278 262L264 255L248 253L233 256L224 262L219 270Z"
      + rightLash + "L360 274L372 262L386 255L402 253L416 256L425 263L430 271Z",
    blend: "multiply", opacity: 0.42,
  },
  brows: {
    path: "M199 246L211 232L232 225L260 226L292 231L297 249L262 238L236 236L218 241L206 252ZM450 246L438 232L418 224L391 225L359 230L354 249L388 237L414 235L432 240L444 251Z",
    blend: "color", opacity: 0.54,
  },
};

// Each soft area defines its centre, radii and rotation on the sample portrait.
const accents = {
  concealer: { areas: [[253, 309, 44, 22, 0.1], [395, 309, 44, 22, -0.1]], blend: "soft-light", opacity: 0.52 },
  contour: { areas: [[226, 383, 47, 20, 0.56], [422, 383, 47, 20, -0.56]], blend: "multiply", opacity: 0.45 },
  bronzer: { areas: [[219, 350, 46, 28, 0.3], [429, 350, 46, 28, -0.3]], blend: "multiply", opacity: 0.38 },
  blush: { areas: [[239, 365, 48, 30, 0.28], [409, 365, 48, 30, -0.28]], blend: "color", opacity: 0.6 },
  highlighter: {
    areas: [[236, 327, 32, 12, 0.3], [412, 327, 32, 12, -0.3], [325, 335, 10, 29, 0]],
    blend: "screen", opacity: 0.35,
  },
};

const lines = {
  eyeliner: { path: lashLine, width: 2, opacity: 0.74 },
  mascara: { path: lashLine, width: 3, opacity: 0.55 },
  lip_liner: { path: outerLip, width: 2, opacity: 0.55 },
};

export function canPreviewShade(role) {
  return Object.hasOwn(fills, role) || Object.hasOwn(accents, role) || Object.hasOwn(lines, role);
}

function applyShade(context, role, color) {
  const fill = fills[role];
  const accent = accents[role];
  const line = lines[role];
  context.save();
  if (fill) {
    context.globalCompositeOperation = fill.blend;
    context.globalAlpha = fill.opacity;
    context.fillStyle = color;
    context.fill(new Path2D(fill.path), "evenodd");
  } else if (accent) {
    context.clip(new Path2D(skin), "evenodd");
    context.globalCompositeOperation = accent.blend;
    for (const [x, y, radiusX, radiusY, angle] of accent.areas) {
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.scale(radiusX, radiusY);
      const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + "00");
      context.globalAlpha = accent.opacity;
      context.fillStyle = gradient;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
    }
  } else if (line) {
    context.globalAlpha = line.opacity;
    context.strokeStyle = color;
    context.lineWidth = line.width;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke(new Path2D(line.path));
  }
  context.restore();
}

export default function SampleFacePreview({ shades }) {
  const portraitRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [showMakeup, setShowMakeup] = useState(true);
  const showOverlay = ready && showMakeup && shades.length > 0;

  useEffect(() => {
    if (!showOverlay) return;
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    context.drawImage(portraitRef.current, 0, 0, size, size);
    for (const { role, hex } of shades) applyShade(context, role, hex);
  }, [shades, showOverlay]);

  return <section aria-label="Sample-face AR preview">
    <h3 className="h6">Sample-face AR preview</h3>
    <div className="position-relative rounded overflow-hidden" style={{ width: "100%", maxWidth: 320 }}>
      <img ref={portraitRef} onLoad={() => setReady(true)} src={samplePortrait}
        width={size} height={size} className="w-100 h-auto d-block" alt="Sample portrait without makeup"
        aria-hidden={showOverlay} />
      {showOverlay && <canvas ref={canvasRef} width={size} height={size}
        className="position-absolute top-0 start-0 w-100 h-auto"
        role="img" aria-label="Sample portrait with selected recipe shades" />}
    </div>
    {shades.length > 0 ? <label className="form-check mt-2">
      <input type="checkbox" className="form-check-input" checked={showMakeup}
        onChange={(event) => setShowMakeup(event.target.checked)} />
      Show makeup
    </label> : <p className="small text-muted mb-1">No colour shades are available to preview on this face.</p>}
    <p className="small text-muted mb-0">Colours are approximate on this sample portrait.</p>
  </section>;
}
