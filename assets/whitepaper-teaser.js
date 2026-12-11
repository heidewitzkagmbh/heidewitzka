document.querySelectorAll('.hw-whitepaper-video').forEach(link => {
  const video = link.querySelector('video');
  const fallback = link.querySelector('.hw-whitepaper-fallback');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let started = false;

  function showFallback() {
    video.hidden = true;
    fallback.hidden = false;
  }

  function showFinalFrame() {
    video.pause();
    const seek = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) {
        showFallback();
        return;
      }
      video.currentTime = Math.max(0, video.duration - 0.08);
    };
    if (video.readyState >= 1) seek();
    else {
      video.addEventListener('loadedmetadata', seek, { once: true });
      video.preload = 'metadata';
      if (video.networkState === 0 || video.networkState === 1) video.load();
    }
  }

  function start() {
    if (started || video.hidden) return;
    started = true;
    if (motion.matches) showFinalFrame();
    else {
      video.muted = true;
      video.play().catch(() => {
        if (!motion.matches && !video.hidden) showFinalFrame();
      });
    }
  }

  video.addEventListener('error', showFallback);
  video.querySelector('source:last-of-type')?.addEventListener('error', showFallback);
  motion.addEventListener?.('change', () => {
    if (started && motion.matches && !video.ended && !video.hidden) showFinalFrame();
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      start();
    }, { threshold: 0.2 });
    observer.observe(link);
  } else start();
});
