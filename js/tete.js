/*
 * Transforme l'orientation de la tête (degrés) en gestes simples.
 *
 * - Tout est relatif à une position de repos qui se réajuste seule : la tête
 *   peut glisser sur l'oreiller sans fausser la détection.
 * - Un geste = dépasser un seuil personnel et tenir un court instant.
 * - Il faut revenir vers le repos avant de pouvoir refaire un geste.
 */
export class HeadTracker {
  constructor({ onGesture, onProgress, onCenter, onHold = () => {} }) {
    this.onGesture = onGesture;   // ('left' | 'right' | 'vert')
    this.onProgress = onProgress; // (direction | null, 0..1)
    this.onCenter = onCenter;     // retour volontaire au repos (durée hors repos)
    this.onHold = onHold;         // tête gardée baissée après un geste (0..1)
    this.cfg = { sign: 1, left: 14, right: 14, vert: 11, dwell: 900, hold: 2500 };
    this.resting = false;
    this.reset();
  }

  reset() {
    this.neutral = null;
    this.f = null;
    this.last = null;
    this.armed = false;
    this.centerSince = null;
    this.offSince = null;
    this.firedAt = null;
    this.holding = false;
    this.cand = null;
    this.candSince = 0;
  }

  cancel() {
    if (this.cand) this.onProgress(null, 0);
    this.cand = null;
  }

  endHold() {
    if (this.holding) this.onHold(0);
    this.holding = false;
  }

  /* À appeler quand aucun visage n'est visible. */
  lost(t) {
    if (this.last !== null && t - this.last > 400) this.cancel();
  }

  pose(t, yaw, pitch) {
    if (this.last !== null && t - this.last > 1500) {
      this.f = null;
      this.cancel();
      this.endHold();
      this.armed = false;
      this.centerSince = this.offSince = this.firedAt = null;
    }
    const dt = this.last === null ? 0 : Math.min(t - this.last, 500);
    this.last = t;

    // Lissage : absorbe les tremblements.
    if (!this.f) this.f = { yaw, pitch };
    const k = 1 - Math.exp(-dt / 150);
    this.f.yaw += (yaw - this.f.yaw) * k;
    this.f.pitch += (pitch - this.f.pitch) * k;
    if (!this.neutral) this.neutral = { ...this.f };

    const c = this.cfg;
    const dy = c.sign * (this.f.yaw - this.neutral.yaw);
    const dp = this.f.pitch - this.neutral.pitch;
    const ratios = { left: dy / c.left, right: -dy / c.right, vert: Math.abs(dp) / c.vert };
    let dir = 'left';
    for (const d in ratios) if (ratios[d] > ratios[dir]) dir = d;
    const best = ratios[dir];

    // La position de repos suit lentement la posture.
    const tau = this.resting ? 8000 : best < 0.5 ? 5000 : best < 1 ? 10000 : 0;
    if (tau) {
      const a = 1 - Math.exp(-dt / tau);
      this.neutral.yaw += (this.f.yaw - this.neutral.yaw) * a;
      this.neutral.pitch += (this.f.pitch - this.neutral.pitch) * a;
    }

    if (best < 0.5) {
      this.cancel();
      this.endHold();
      this.offSince = null;
      if (this.centerSince === null) this.centerSince = t;
      if (!this.armed && t - this.centerSince >= 250) {
        this.armed = true;
        if (this.firedAt !== null) {
          const away = this.centerSince - this.firedAt;
          this.firedAt = null;
          this.onCenter(away);
        }
      }
      return;
    }
    this.centerSince = null;

    if (this.holding) {
      if (dir !== 'vert' || best < 0.7) this.endHold();
      else {
        const h = Math.min(1, (t - this.firedAt) / c.hold);
        this.onHold(h);
        if (h >= 1) this.holding = false;
      }
    }

    if (!this.armed) {
      // Tête restée tournée : c'est une nouvelle posture, pas un geste.
      if (this.offSince === null) this.offSince = t;
      if (t - this.offSince > 5000) {
        this.neutral = { ...this.f };
        this.firedAt = null;
        this.offSince = null;
      }
      return;
    }

    if (best >= 1 && this.cand !== dir) {
      this.cand = dir;
      this.candSince = t;
    } else if (best < 0.8) {
      this.cancel();
    }
    if (!this.cand) return;

    const p = Math.min(1, (t - this.candSince) / c.dwell);
    this.onProgress(this.cand, p);
    if (p >= 1) {
      const fired = this.cand;
      this.armed = false;
      this.firedAt = t;
      this.offSince = t;
      this.cancel();
      this.holding = fired === 'vert';
      this.onGesture(fired);
    }
  }
}
