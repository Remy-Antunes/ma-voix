/*
 * Caméra frontale -> orientation de la tête.
 * L'analyse se fait dans la tablette : aucune image n'est enregistrée ni envoyée.
 */
export const Camera = (() => {
  const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0';
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
  const DEG = 180 / Math.PI;
  let landmarker = null, stream = null, video = null, timer = 0, wanted = false, failures = 0;
  let onPose = () => {}, onLost = () => {}, onState = () => {};

  // Direction du visage, tirée de la 3e colonne de la matrice de rotation.
  function angles(m) {
    return {
      yaw: Math.atan2(m[8], m[10]) * DEG,
      pitch: Math.asin(Math.max(-1, Math.min(1, -m[9]))) * DEG,
    };
  }

  // Au premier lancement, attend le cache hors connexion pour y ranger la bibliothèque.
  async function waitForCache() {
    const sw = navigator.serviceWorker;
    if (!sw || sw.controller) return;
    await new Promise(r => {
      sw.addEventListener('controllerchange', r, { once: true });
      setTimeout(r, 3000);
    });
  }

  async function load() {
    if (landmarker) return;
    await waitForCache();
    const { FaceLandmarker, FilesetResolver } = await import(LIB + '/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(LIB + '/wasm');
    const create = delegate => FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFacialTransformationMatrixes: true,
    });
    try { landmarker = await create('GPU'); } catch (e) { landmarker = await create('CPU'); }
  }

  function tick() {
    if (!wanted) return;
    const t = performance.now();
    try {
      if (video.readyState >= 2 && !document.hidden) {
        const m = landmarker.detectForVideo(video, t).facialTransformationMatrixes[0];
        if (m) { const a = angles(m.data); onPose(t, a.yaw, a.pitch); } else onLost(t);
      }
      failures = 0;
    } catch (e) {
      console.warn('Analyse du visage', e);
      if (++failures > 20) {
        landmarker = null; // peut-être abîmé (mémoire graphique perdue) : le prochain démarrage en crée un neuf
        failures = 0;
        stop();
        onState('error');
        return;
      }
    }
    // Environ 12 images par seconde, sans saturer une tablette lente.
    timer = setTimeout(tick, Math.max(30, 80 - (performance.now() - t)));
  }

  async function start() {
    if (wanted) return;
    wanted = true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      wanted = false;
      return onState('unavailable');
    }
    onState('loading');
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15 } },
      });
      if (!wanted) { s.getTracks().forEach(x => x.stop()); return; }
      stream = s;
      stream.getVideoTracks()[0].addEventListener('ended', () => { if (wanted) { stop(); onState('error'); } });
      video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      await load();
      if (!wanted) return;
      onState('on');
      tick();
    } catch (e) {
      console.warn('Caméra', e);
      const denied = e && e.name === 'NotAllowedError';
      stop();
      onState(denied ? 'denied' : 'error');
    }
  }

  function stop() {
    wanted = false;
    clearTimeout(timer);
    if (stream) stream.getTracks().forEach(x => x.stop());
    stream = video = null;
    onState('off');
  }

  return {
    start, stop, angles,
    get active() { return wanted; },
    set onPose(f) { onPose = f; },
    set onLost(f) { onLost = f; },
    set onState(f) { onState = f; },
  };
})();
