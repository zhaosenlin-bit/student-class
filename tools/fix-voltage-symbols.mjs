#!/usr/bin/env node
/*
 * 物理记号统一：电压用 U，V 只作为单位。
 *
 * 早期收录的几门电路/近代物理课件把电压符号写成了 V（「电压 V」「Vc」
 * 「Vr」「V0」），有的还把模板占位符转义成了字面量。这里按课件逐个
 * 修正；已经修过的再跑一遍不会重复改。
 *
 *   node tools/fix-voltage-symbols.mjs --root dist
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const ROOT = path.resolve(arg('root', path.join(HERE, '..', 'dist')));

const JOBS = {
  'lab-course-phyc240-capacitor': [
    ['电容器电压 Vc(t) 和储能 Uc', '电容器电压 U_C(t) 和储能 E_C'],
    ['<label>Vc</label>', '<label>U_C</label>'],
    ['<label>Uc</label>', '<label>E_C</label>'],
    ['<span>电池电压 V₀：</span>', '<span>电池电压 U₀：</span>'],
  ],
  'lab-course-phyc240-resistor-combi3': [
    ['<label class="controlLabel">电压 V</label>', '<label class="controlLabel">电压 U</label>'],
    ['\\${', '${'],
    ['V = ${V[', 'U = ${V['],
  ],
  'lab-course-phyc240-rc-circuit': [
    ['电阻器电压 Vr 的幅值：', '电阻器电压 U_R 的幅值：'],
    ['Vr\\x20vs.\\x20time:', 'U_R\\x20vs.\\x20time:'],
    ['Vs\\x20vs.\\x20time:', 'U_S\\x20vs.\\x20time:'],
    ['电压源 Vs 的电压幅值：', '电压源 U_S 的电压幅值：'],
  ],
  'lab-course-phyc240-rl-circuit': [
    ['电阻器电压 Vr 的幅值：', '电阻器电压 U_R 的幅值：'],
    ['Vr\\x20vs.\\x20time:', 'U_R\\x20vs.\\x20time:'],
    ['Vs\\x20vs.\\x20time:', 'U_S\\x20vs.\\x20time:'],
    ['Vpp\\x20=\\x206\\x20V', 'Upp\\x20=\\x206\\x20V'],
    ['电压源 Vs 的电压幅值：', '电压源 U_S 的电压幅值：'],
  ],
  'lab-course-phyc240-rlc-ac-series': [
    ['电压 Vr、Vl、Vc', '电压 U_R、U_L、U_C'],
    ['Vr/Vl/Vc 图像', 'U_R/U_L/U_C 图像'],
    ['Vr Vl Vc graph', 'U_R U_L U_C graph'],
    ['Vr/Vl/Vc graphs', 'U_R/U_L/U_C graphs'],
    ['Vr/Vl/Vc waveforms', 'U_R/U_L/U_C waveforms'],
    ['"Vr (R)"', '"U_R (R)"'],
    ['"Vl (L)"', '"U_L (L)"'],
    ['"Vc (C)"', '"U_C (C)"'],
  ],
  'lab-course-simulation-franck-hertz-exp': [
    ['<label for="voltageSlider">加速电压 V</label>', '<label for="voltageSlider">加速电压 U</label>'],
    ['<label for="retardSlider">遏止电压 V</label>', '<label for="retardSlider">遏止电压 U</label>'],
    ['\\${', '${'],
  ],
  'lq-341': [
    ['<span class="lbl">加速电压 V</span>', '<span class="lbl">加速电压 U</span>'],
    ['&radic;(2m<sub>e</sub>eV)', '&radic;(2m<sub>e</sub>eU)'],
  ],
};

const LQ341_SCRIPT = `<script>
/* 物理记号统一：电压用 U 表示，V 只作为单位。 */
(function(){
  var fix = function(s){
    return s
      .replace(/电压V/g, '电压 U')
      .replace(/电压 U加速/g, '电压 U 加速')
      .replace(/λ 与 V/g, 'λ 与 U')
      .replace(/1\\/√V/g, '1/√U')
      .replace(/∝ V²/g, '∝ U²')
      .replace(/∝ V/g, '∝ U')
      .replace(/2meeV/g, '2me eU');
  };
  var apply = function(root){
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var n;
    while ((n = walker.nextNode())) {
      var v = n.nodeValue || '';
      var w = fix(v);
      if (w !== v) n.nodeValue = w;
    }
  };
  apply(document.body);
  new MutationObserver(function(list){
    list.forEach(function(m){
      if (m.type === 'characterData') {
        var v = m.target.nodeValue || '';
        var w = fix(v);
        if (w !== v) m.target.nodeValue = w;
      } else if (m.type === 'childList') {
        m.addedNodes.forEach(function(node){
          if (node.nodeType === 3) {
            var v = node.nodeValue || '';
            var w = fix(v);
            if (w !== v) node.nodeValue = w;
          } else if (node.nodeType === 1) apply(node);
        });
      }
    });
  }).observe(document.body, { characterData: true, childList: true, subtree: true });
})();
</script>
`;

let changed = 0;
for (const [id, pairs] of Object.entries(JOBS)) {
  const file = path.join(ROOT, 'courseware', id, 'index.html');
  if (!fs.existsSync(file)) continue;
  let text = fs.readFileSync(file, 'utf8');
  const before = text;
  for (const [from, to] of pairs) text = text.split(from).join(to);
  if (id === 'lq-341' && !text.includes('物理记号统一：电压用 U 表示')) {
    text = text.replace('</body>', `${LQ341_SCRIPT}</body>`);
  }
  if (text !== before) {
    fs.writeFileSync(file, text, 'utf8');
    changed++;
    console.log('修正', id);
  }
}
console.log(changed ? `共修正 ${changed} 门课件` : '没有需要修正的课件');

