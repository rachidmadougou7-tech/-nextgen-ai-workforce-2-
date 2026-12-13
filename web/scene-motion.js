const scenes = document.querySelectorAll('.cosmic-stage, .mini-orbit');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
if (!reducedMotion && finePointer) {
  scenes.forEach((scene) => {
    scene.addEventListener('pointermove', (event) => {
      const rect = scene.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      scene.style.setProperty('--pointer-x', (x * 5) + 'deg');
      scene.style.setProperty('--pointer-y', (-y * 5) + 'deg');
    }, { passive: true });
    scene.addEventListener('pointerleave', () => {
      scene.style.removeProperty('--pointer-x');
      scene.style.removeProperty('--pointer-y');
    }, { passive: true });
  });
}
