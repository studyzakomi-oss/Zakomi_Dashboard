/* هوية zakomi TECH: شعار Z والشخصية. الشخصية تُرسم مرة واحدة لكل وضعية وتبقى ثابتة، كي لا تُثقل الجهاز الضعيف. */
import '../vendor/zkchar.js';

const Z = 'M18.3,15.5L76.0,15.5L81.4,24.6L54.2,67.9L42.8,67.9L69.3,25.5L30.1,25.5L35.9,35.1L30.1,44.4L18.3,25.3ZM81.7,84.5L24.0,84.5L18.6,75.4L45.8,32.1L57.2,32.1L30.7,74.5L69.9,74.5L64.1,64.9L69.9,55.6L81.7,74.7Z';
/** الرمز: مربع كحلي وحرف Z أبيض */
export const logo = '<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="20" fill="#001F55"/><path d="' + Z + '" fill="#fff"/></svg>';

const cache = {};
/** @param pose idle wave point open_arms cheer think shrug hips present oops jump */
export function mascot(pose = 'idle', expr = 'happy') {
  const k = pose + ' ' + expr;
  return cache[k] ||= globalThis.ZK.svg(globalThis.ZK.state(pose, expr), { viewBox: [150, 90, 700, 1190] }).replace(/ width="\d+" height="\d+">/, ' class="zk" aria-hidden="true">').replace(/<g id="\w+"/g, '<g').replace(/(url\(#|clipPath id=")/g, '$1' + k.replace(/\W/g, ''));
}
