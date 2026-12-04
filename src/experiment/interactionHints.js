import './interactionHints.css';

// This read-only hint never blocks the bell or magnifier gestures.
export function installInteractionHints(host) {
 const hint = document.createElement('p');
 hint.className = 'interaction-hints';
 hint.setAttribute('role', 'status');
 hint.textContent = '右键开启放大镜 · 双击编钟放大查看';
 host.append(hint);
 let frame;
 const tick = () => {
  const bells = window.__EXP_B?.bells || [];
  const shown = bells.some(b => b.shown);
  const zoomed = !!window.__EXP_B?.state().zoom;
  hint.classList.toggle('is-visible', shown);
  const message = zoomed ? '双击编钟还原 · 右键开启放大镜' : '右键开启放大镜 · 双击编钟放大查看';
  if (hint.textContent !== message) hint.textContent = message;
  frame = requestAnimationFrame(tick);
 };
 frame = requestAnimationFrame(tick);
 return () => { cancelAnimationFrame(frame); hint.remove(); };
}
