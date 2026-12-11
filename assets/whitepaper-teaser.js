document.querySelectorAll('.hw-whitepaper').forEach(section => {
  const frame = section.querySelector('.hw-whitepaper-video');
  const video = frame.querySelector('video');
  const toggle = section.querySelector('.hw-whitepaper-toggle');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let optedOut = false;
  let failed = false;

  function updateButton() {
    toggle.textContent = video.paused ? 'Video abspielen' : 'Video pausieren';
  }
  function play() {
    if (failed) return;
    frame.hidden = false;
    video.muted = true;
    video.play().catch(updateButton);
  }

  toggle.hidden = false;
  frame.hidden = motion.matches;
  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  video.addEventListener('error', () => {
    failed = true;
    frame.hidden = true;
    toggle.hidden = true;
  });
  toggle.addEventListener('click', () => {
    optedOut = !video.paused;
    if (optedOut) video.pause();
    else play();
  });

  function sync() {
    if (motion.matches || optedOut || !visible) video.pause();
    else play();
  }
  motion.addEventListener?.('change', () => {
    frame.hidden = motion.matches || failed;
    sync();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0.2 }).observe(frame);
  } else {
    visible = true;
    sync();
  }
});
