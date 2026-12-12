/* global Pose, lucide */
(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const view = $('#view');
  const ctx = view.getContext('2d');
  const referenceCanvas = $('#referenceCanvas');
  const referenceCtx = referenceCanvas.getContext('2d');

  const LM = {
    nose: 0,
    leftShoulder: 11,
    rightShoulder: 12,
    leftElbow: 13,
    rightElbow: 14,
    leftWrist: 15,
    rightWrist: 16,
    leftHip: 23,
    rightHip: 24,
    leftKnee: 25,
    rightKnee: 26,
    leftAnkle: 27,
    rightAnkle: 28,
    leftHeel: 29,
    rightHeel: 30,
    leftFoot: 31,
    rightFoot: 32,
  };

  const CONNECTIONS = [
    [11, 12],
    [11, 13],
    [13, 15],
    [12, 14],
    [14, 16],
    [11, 23],
    [12, 24],
    [23, 24],
    [23, 25],
    [25, 27],
    [24, 26],
    [26, 28],
    [27, 29],
    [29, 31],
    [28, 30],
    [30, 32],
  ];

  const GROUPS = [
    { id: 'warmup', label: '热身激活' },
    { id: 'lower', label: '下肢力量' },
    { id: 'upper', label: '上肢控制' },
  ];

  const EXERCISES = {
    jack: {
      key: 'jack',
      name: '开合跳',
      group: 'warmup',
      target: 10,
      sub: '手脚同步开合',
      camera: '正面全身',
      checks: ['双手举过头顶', '双脚分开够宽', '落地收回并拢'],
      tips: ['双脚并拢、双臂自然下垂开始', '跳起时双脚超过肩宽，双手举过头顶', '落地并拢、手臂放下后计一次'],
      required: [11, 12, 15, 16, 23, 24, 25, 26, 27, 28],
    },
    knee: {
      key: 'knee',
      name: '高抬腿',
      group: 'warmup',
      target: 20,
      sub: '左右交替提膝',
      camera: '正面全身',
      checks: ['膝盖高于髋部', '上身保持直立', '左右腿交替'],
      tips: ['上身直立，目视前方', '膝盖抬到髋部以上', '左右交替，落地轻，手臂自然摆动'],
      required: [11, 12, 23, 24, 25, 26, 27, 28],
    },
    crossKnee: {
      key: 'crossKnee',
      name: '提膝触肘',
      group: 'warmup',
      target: 16,
      sub: '对侧肘膝相碰',
      camera: '正面全身',
      checks: ['膝盖抬过髋部', '对侧手肘靠近膝', '左右交替完成'],
      tips: ['收紧腹部，保持身体稳定', '抬起右膝时转体让左肘靠近', '左右交替，不要用手拉腿'],
      required: [11, 12, 13, 14, 23, 24, 25, 26, 27, 28],
    },
    squat: {
      key: 'squat',
      name: '深蹲',
      group: 'lower',
      target: 12,
      sub: '屈髋屈膝下蹲',
      camera: '正面全身',
      checks: ['下蹲深度足够', '膝盖没有内扣', '躯干保持稳定'],
      tips: ['双脚与肩同宽，脚尖略向外', '髋部向后下方坐，蹲到大腿接近水平', '膝盖朝脚尖方向打开，起身时保持背部稳定'],
      required: [11, 12, 23, 24, 25, 26, 27, 28],
    },
    lunge: {
      key: 'lunge',
      name: '前弓步',
      group: 'lower',
      target: 12,
      sub: '前后腿交替',
      camera: '侧面或斜侧面',
      checks: ['前膝弯曲到位', '髋部明显下沉', '上身保持直立'],
      tips: ['站姿开始，一脚向前迈出', '两膝弯曲，后膝靠近地面', '前膝与脚尖同向，左右交替'],
      required: [11, 12, 23, 24, 25, 26, 27, 28],
    },
    sideLunge: {
      key: 'sideLunge',
      name: '侧弓步',
      group: 'lower',
      target: 12,
      sub: '向两侧移重心',
      camera: '正面全身',
      checks: ['侧向跨步够宽', '屈膝腿方向正确', '重心明显移动'],
      tips: ['双脚并拢开始，向一侧跨出', '屈膝腿臀部向后，另一腿伸直', '左右交替，膝盖与脚尖同向'],
      required: [11, 12, 23, 24, 25, 26, 27, 28],
    },
    pushup: {
      key: 'pushup',
      name: '俯卧撑',
      group: 'lower',
      target: 8,
      sub: '肘关节屈伸',
      camera: '侧面全身',
      checks: ['肘部弯曲到位', '身体保持直线', '撑起时手臂伸直'],
      tips: ['镜头放在身体侧面，完整拍到肩到脚', '肘部弯曲到约 90 度', '头、髋、踝保持一条直线'],
      required: [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28],
    },
    raise: {
      key: 'raise',
      name: '侧平举',
      group: 'upper',
      target: 12,
      sub: '双臂抬到肩高',
      camera: '正面全身',
      checks: ['手臂与肩同高', '肘部保持伸直', '身体没有后仰'],
      tips: ['双臂自然垂在身体两侧', '向两侧抬到与肩同高', '肩部放松，不要耸肩或甩动'],
      required: [11, 12, 13, 14, 15, 16, 23, 24],
    },
    curl: {
      key: 'curl',
      name: '双臂弯举',
      group: 'upper',
      target: 12,
      sub: '屈肘收紧手臂',
      camera: '正面全身',
      checks: ['前臂弯到高点', '上臂靠近身体', '放下后再次弯举'],
      tips: ['双臂垂在身体两侧，肘部贴近躯干', '前臂向上弯到接近肩部', '慢慢放回，肘部不要前后漂移'],
      required: [11, 12, 13, 14, 15, 16, 23, 24],
    },
    press: {
      key: 'press',
      name: '肩部推举',
      group: 'upper',
      target: 10,
      sub: '双手向上推起',
      camera: '正面全身',
      checks: ['双手推过头顶', '手臂伸展充分', '回落低于肩部'],
      tips: ['双手抬到肩旁，肘部弯曲', '向上推起，双手超过头顶', '控制着回到肩部高度再重复'],
      required: [11, 12, 13, 14, 15, 16, 23, 24],
    },
  };

  let W = 0;
  let H = 0;
  let exerciseKey = 'jack';
  let mode = 'idle';
  let running = false;
  let pose = null;
  let video = null;
  let landmarks = null;
  let frameCanvas = null;
  let frameContext = null;
  let frameRequest = 0;
  let poseBusy = false;
  let lastPoseSent = 0;
  let lastFrameAt = 0;
  let fpsWindowAt = 0;
  let fpsFrames = 0;
  let fps = 0;
  let lastFeedbackAt = 0;
  let motion = createMotionState();
  let session = createSession();
  let lastResult = null;

  function createMotionState() {
    return {
      stage: 'idle',
      holdStart: 0,
      cooldownUntil: 0,
      lastSide: '',
      activeSide: '',
      baseHip: null,
      minDrop: 0,
      maxDrop: 0,
      maxStance: 0,
      lowAngle: 999,
      highAngle: 0,
      rearmed: true,
    };
  }

  function createSession() {
    return {
      reps: 0,
      scores: [],
      issues: {},
      done: false,
      startedAt: performance.now(),
    };
  }

  function exercise() {
    return EXERCISES[exerciseKey];
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function point(index) {
    const item = landmarks && landmarks[index];
    if (!item) return null;
    return {
      x: item.x * W,
      y: item.y * H,
      z: item.z || 0,
      v: item.visibility ?? 1,
    };
  }

  function mid(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v ?? 1, b.v ?? 1) };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function angle(a, b, c) {
    const v1 = { x: a.x - b.x, y: a.y - b.y };
    const v2 = { x: c.x - b.x, y: c.y - b.y };
    const dot = v1.x * v2.x + v1.y * v2.y;
    const magnitude = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y) || 1;
    return Math.acos(Math.max(-1, Math.min(1, dot / magnitude))) * 180 / Math.PI;
  }

  function visible(ids, threshold = 0.45) {
    return ids.every((index) => {
      const item = point(index);
      return item && item.v >= threshold;
    });
  }

  function bodyGeometry() {
    const leftShoulder = point(LM.leftShoulder);
    const rightShoulder = point(LM.rightShoulder);
    const leftHip = point(LM.leftHip);
    const rightHip = point(LM.rightHip);
    const shoulder = mid(leftShoulder, rightShoulder);
    const hip = mid(leftHip, rightHip);
    const torso = Math.max(1, distance(shoulder, hip));
    const lean = Math.abs(Math.atan2(shoulder.x - hip.x, hip.y - shoulder.y) * 180 / Math.PI);
    return {
      shoulder,
      hip,
      leftShoulder,
      rightShoulder,
      leftHip,
      rightHip,
      torso,
      height: Math.max(80, torso * 2.2),
      lean,
      shoulderWidth: Math.max(1, distance(leftShoulder, rightShoulder)),
      hipWidth: Math.max(1, distance(leftHip, rightHip)),
      ankleWidth: distance(point(LM.leftAnkle), point(LM.rightAnkle)),
    };
  }

  function countRep({ quality = 100, issues = [], label = '完成一次' }) {
    if (session.done) return;
    let score = Math.round(quality - Math.min(24, issues.length * 4));
    score = Math.max(45, Math.min(100, score));
    session.reps += 1;
    session.scores.push(score);
    for (const issue of issues) {
      session.issues[issue] = (session.issues[issue] || 0) + 1;
    }
    motion.cooldownUntil = performance.now() + 280;
    showFeedback(`${label} · ${score} 分`, score >= 80 ? 'good' : 'warn');
    setPhase(score >= 90 ? '动作标准，继续保持' : score >= 75 ? '动作有效，再稳一点' : '完成了，注意下面的调整提示');
    updateHud();
    if (session.reps >= exercise().target) finishSession();
  }

  function finishSession() {
    running = false;
    session.done = true;
    cancelAnimationFrame(frameRequest);
    setPhase(`训练完成 · 完成 ${session.reps} 次`);
    setControlState('replay');
    const average = averageScore();
    showFeedback(`平均 ${average} 分，训练完成`, average >= 85 ? 'good' : 'warn');
  }

  function averageScore() {
    if (!session.scores.length) return 0;
    return Math.round(session.scores.reduce((sum, value) => sum + value, 0) / session.scores.length);
  }

  function bestScore() {
    return session.scores.length ? Math.max(...session.scores) : 0;
  }

  function evaluateFrame() {
    if (!landmarks || session.done) return null;
    const ex = exercise();
    if (!visible(ex.required)) {
      setPhase('请退后一点，让肩、髋和完整腿部进入画面');
      return null;
    }

    const geometry = bodyGeometry();
    const context = { geometry, now: performance.now(), motion };
    let result = null;

    if (exerciseKey === 'jack') result = evaluateJack(context);
    if (exerciseKey === 'knee') result = evaluateKnee(context);
    if (exerciseKey === 'crossKnee') result = evaluateCrossKnee(context);
    if (exerciseKey === 'squat') result = evaluateSquat(context);
    if (exerciseKey === 'lunge') result = evaluateLunge(context);
    if (exerciseKey === 'sideLunge') result = evaluateSideLunge(context);
    if (exerciseKey === 'pushup') result = evaluatePushup(context);
    if (exerciseKey === 'raise') result = evaluateRaise(context);
    if (exerciseKey === 'curl') result = evaluateCurl(context);
    if (exerciseKey === 'press') result = evaluatePress(context);

    if (result) {
      lastResult = result;
      renderAnalysis(result);
      if (result.feedback) setPhase(result.feedback);
    }
    return result;
  }

  function evaluateJack({ geometry, motion: state }) {
    const leftWrist = point(LM.leftWrist);
    const rightWrist = point(LM.rightWrist);
    const wristTop = Math.min(leftWrist.y, rightWrist.y);
    const wristBottom = Math.max(leftWrist.y, rightWrist.y);
    const armsUp = wristTop < geometry.shoulder.y - geometry.height * 0.17;
    const armsDown = wristBottom > geometry.shoulder.y + geometry.height * 0.15;
    const wide = geometry.ankleWidth > geometry.shoulderWidth * 1.45;
    const together = geometry.ankleWidth < geometry.shoulderWidth * 1.22;
    const now = performance.now();
    const issues = [];

    if (state.stage === 'idle' && armsDown && together) state.stage = 'in';
    if (state.stage === 'in' && armsUp && wide) {
      state.stage = 'out';
      state.holdStart = now;
    }
    if (state.stage === 'out') {
      if (!armsUp) issues.push('双手再举高一点');
      if (!wide) issues.push('双脚再分开一些');
      if (armsDown && together && now > state.cooldownUntil) {
        state.stage = 'in';
        countRep({ quality: 100, issues });
      }
    } else if (state.stage === 'in' && !(armsDown && together)) {
      issues.push('准备时双脚并拢、双手放下');
    }

    return {
      checks: [armsUp, wide, together],
      metrics: [
        ['双脚间距', `${Math.round(geometry.ankleWidth / geometry.shoulderWidth * 100)}% 肩宽`],
        ['手的高度', armsUp ? '已过头顶' : armsDown ? '已放下' : '正在抬起'],
        ['完成阶段', state.stage === 'out' ? '展开' : '准备'],
      ],
      issues,
      feedback: state.stage === 'out' ? '保持展开，随后并拢双脚并放下手臂' : '双脚并拢、双手放下准备',
    };
  }

  function kneeSideState(geometry) {
    const leftLift = geometry.leftHip.y - point(LM.leftKnee).y;
    const rightLift = geometry.rightHip.y - point(LM.rightKnee).y;
    const threshold = geometry.height * 0.035;
    const leftUp = leftLift > threshold;
    const rightUp = rightLift > threshold;
    return {
      leftUp,
      rightUp,
      side: leftUp && !rightUp ? 'L' : rightUp && !leftUp ? 'R' : '',
      lift: Math.max(leftLift, rightLift),
    };
  }

  function evaluateKnee({ geometry, motion: state }) {
    const knee = kneeSideState(geometry);
    const now = performance.now();
    const upright = geometry.lean < 15;
    const alternated = !!knee.side && knee.side !== state.lastSide;
    const issues = [];

    if (knee.side) {
      if (state.stage !== 'up' || state.activeSide !== knee.side) {
        state.stage = 'up';
        state.activeSide = knee.side;
        state.holdStart = now;
      }
      if (now - state.holdStart > 120 && now > state.cooldownUntil && alternated) {
        state.lastSide = knee.side;
        state.stage = 'done';
        countRep({
          quality: upright ? 100 : 80,
          issues: upright ? [] : ['上身别后仰，保持直立'],
        });
      } else if (!alternated) {
        issues.push('换另一条腿，左右交替');
      }
    } else {
      state.stage = 'idle';
      state.activeSide = '';
      issues.push('膝盖再抬高一点，要超过髋部');
    }
    if (!upright) issues.push('上身别后仰，保持直立');

    return {
      checks: [!!knee.side, upright, alternated],
      metrics: [
        ['抬膝高度', knee.side ? `${Math.round(knee.lift / geometry.height * 100)}% 身高` : '尚未抬起'],
        ['当前抬腿', knee.side === 'L' ? '左腿' : knee.side === 'R' ? '右腿' : '未识别'],
        ['上一次', state.lastSide === 'L' ? '左腿' : state.lastSide === 'R' ? '右腿' : '--'],
      ],
      issues,
      feedback: knee.side ? (alternated ? '抬腿保持一下' : '换另一条腿') : '交替提膝，膝盖抬过髋部',
    };
  }

  function evaluateCrossKnee({ geometry, motion: state }) {
    const knee = kneeSideState(geometry);
    const now = performance.now();
    const leftWrist = point(LM.leftWrist);
    const rightWrist = point(LM.rightWrist);
    let cross = false;
    let side = knee.side;
    if (knee.side === 'L') {
      const kneePoint = point(LM.leftKnee);
      cross = distance(rightWrist, kneePoint) < geometry.height * 0.28 || distance(rightWrist, leftWrist) < 1;
    } else if (knee.side === 'R') {
      const kneePoint = point(LM.rightKnee);
      cross = distance(leftWrist, kneePoint) < geometry.height * 0.28;
    }
    const upright = geometry.lean < 18;
    const alternated = !!side && side !== state.lastSide;
    const issues = [];

    if (side) {
      if (state.stage !== 'cross' || state.activeSide !== side) {
        state.stage = 'cross';
        state.activeSide = side;
        state.holdStart = now;
      }
      if (cross && now - state.holdStart > 90 && now > state.cooldownUntil && alternated) {
        state.lastSide = side;
        state.stage = 'done';
        countRep({
          quality: upright ? 100 : 82,
          issues: upright ? [] : ['身体保持稳定，减少前后晃动'],
        });
      } else if (!cross) {
        issues.push('对侧手肘再靠近膝盖');
      } else if (!alternated) {
        issues.push('换另一侧，左右交替');
      }
    } else {
      state.stage = 'idle';
      state.activeSide = '';
      issues.push('把一侧膝盖抬过髋部');
    }

    return {
      checks: [!!side, cross, alternated],
      metrics: [
        ['抬膝高度', side ? `${Math.round(knee.lift / geometry.height * 100)}% 身高` : '尚未抬起'],
        ['肘膝距离', side ? (cross ? '已靠近' : '仍然较远') : '--'],
        ['当前方向', side === 'L' ? '右肘触左膝' : side === 'R' ? '左肘触右膝' : '等待抬膝'],
      ],
      issues,
      feedback: cross ? '保持转体，再换另一侧' : '抬起膝盖，用对侧手肘靠近',
    };
  }

  function evaluateSquat({ geometry, motion: state }) {
    const leftKnee = point(LM.leftKnee);
    const rightKnee = point(LM.rightKnee);
    const kneeOut = leftKnee.x < point(LM.leftHip).x - geometry.height * 0.012
      && rightKnee.x > point(LM.rightHip).x + geometry.height * 0.012;
    if (state.baseHip == null || state.stage === 'up') {
      state.baseHip = state.baseHip == null ? geometry.hip.y : Math.min(state.baseHip, geometry.hip.y);
    }
    const drop = Math.max(0, (geometry.hip.y - state.baseHip) / geometry.height);
    const deepEnough = drop >= 0.105;
    const stable = geometry.lean < 32;
    const issues = [];

    if (state.stage === 'idle') state.stage = 'up';
    if (state.stage === 'up' && drop > 0.12) {
      state.stage = 'down';
      state.minDrop = drop;
    }
    if (state.stage === 'down') {
      state.minDrop = Math.max(state.minDrop, drop);
      if (!kneeOut) issues.push('膝盖别内扣，朝脚尖方向打开');
      if (!stable) issues.push('背部别弯，保持躯干稳定');
      if (drop < 0.055) {
        if (state.minDrop < 0.09) issues.push('蹲得再深一点，大腿接近水平');
        state.stage = 'up';
        state.baseHip = geometry.hip.y;
        countRep({
          quality: state.minDrop >= 0.16 && kneeOut && stable ? 100 : 82,
          issues,
        });
      }
    } else if (drop < 0.05) {
      issues.push('慢慢下蹲，髋部向后下方坐');
    }

    return {
      checks: [deepEnough, kneeOut, stable],
      metrics: [
        ['下蹲深度', `${Math.round(drop * 100)}% 身高`],
        ['本次最深', `${Math.round(state.minDrop * 100)}% 身高`],
        ['躯干倾斜', `${Math.round(geometry.lean)}°`],
      ],
      issues,
      feedback: state.stage === 'down' ? '继续下蹲，再平稳起身' : '双脚站稳，髋部向后下方坐',
    };
  }

  function evaluateLunge({ geometry, motion: state }) {
    const leftKneeAngle = angle(point(LM.leftHip), point(LM.leftKnee), point(LM.leftAnkle));
    const rightKneeAngle = angle(point(LM.rightHip), point(LM.rightKnee), point(LM.rightAnkle));
    const leftKnee = leftKneeAngle < rightKneeAngle ? leftKneeAngle : 999;
    const rightKnee = rightKneeAngle < leftKneeAngle ? rightKneeAngle : 999;
    const side = leftKnee < rightKnee ? 'L' : rightKnee < leftKnee ? 'R' : '';
    const bentEnough = Math.min(leftKneeAngle, rightKneeAngle) < 145;
    const stanceEnough = geometry.ankleWidth > geometry.shoulderWidth * 1.15;
    const stable = geometry.lean < 28;
    if (state.baseHip == null || state.stage === 'up') {
      state.baseHip = state.baseHip == null ? geometry.hip.y : Math.min(state.baseHip, geometry.hip.y);
    }
    const drop = Math.max(0, (geometry.hip.y - state.baseHip) / geometry.height);
    const issues = [];

    if (state.stage === 'idle') state.stage = 'up';
    if (state.stage === 'up' && bentEnough && stanceEnough && drop > 0.055) {
      state.stage = 'down';
      state.activeSide = side;
      state.minDrop = drop;
    }
    if (state.stage === 'down') {
      state.minDrop = Math.max(state.minDrop, drop);
      if (!stable) issues.push('上身保持直立，不要向前趴');
      if (!stanceEnough) issues.push('前后脚再分开一点');
      if (drop < 0.035) {
        const alternated = state.activeSide !== state.lastSide;
        if (!alternated) issues.push('换另一条腿完成弓步');
        if (state.minDrop < 0.055) issues.push('髋部再下沉一点');
        state.lastSide = state.activeSide;
        state.stage = 'up';
        state.baseHip = geometry.hip.y;
        countRep({
          quality: bentEnough && stable ? 100 : 80,
          issues,
        });
      }
    }

    return {
      checks: [bentEnough, drop >= 0.05, stable],
      metrics: [
        ['前膝角度', `${Math.round(Math.min(leftKneeAngle, rightKneeAngle))}°`],
        ['髋部下沉', `${Math.round(drop * 100)}% 身高`],
        ['当前方向', state.activeSide === 'L' ? '左腿在前' : state.activeSide === 'R' ? '右腿在前' : '等待迈步'],
      ],
      issues,
      feedback: state.stage === 'down' ? '前膝保持方向，收回站直' : '向前迈步，两膝弯曲下沉',
    };
  }

  function evaluateSideLunge({ geometry, motion: state }) {
    const leftKneeAngle = angle(point(LM.leftHip), point(LM.leftKnee), point(LM.leftAnkle));
    const rightKneeAngle = angle(point(LM.rightHip), point(LM.rightKnee), point(LM.rightAnkle));
    const side = leftKneeAngle < rightKneeAngle - 8 ? 'L' : rightKneeAngle < leftKneeAngle - 8 ? 'R' : '';
    const stanceRatio = geometry.ankleWidth / geometry.shoulderWidth;
    const wideEnough = stanceRatio > 1.75;
    const bentEnough = Math.min(leftKneeAngle, rightKneeAngle) < 156;
    const hipShift = side === 'L'
      ? geometry.hip.x < mid(point(LM.leftAnkle), point(LM.rightAnkle)).x
      : geometry.hip.x > mid(point(LM.leftAnkle), point(LM.rightAnkle)).x;
    const issues = [];

    if (state.stage === 'idle') state.stage = 'together';
    if (state.stage === 'together' && wideEnough && bentEnough) {
      state.stage = 'wide';
      state.activeSide = side;
      state.maxStance = stanceRatio;
    }
    if (state.stage === 'wide') {
      state.maxStance = Math.max(state.maxStance, stanceRatio);
      if (!hipShift) issues.push('臀部向屈膝一侧移动');
      if (!bentEnough) issues.push('屈膝腿再弯一点');
      if (stanceRatio < 1.25) {
        if (state.maxStance < 1.65) issues.push('向侧面跨得再宽一点');
        const alternated = state.activeSide !== state.lastSide;
        if (!alternated) issues.push('换另一侧完成动作');
        state.lastSide = state.activeSide;
        state.stage = 'together';
        countRep({
          quality: state.maxStance >= 2.0 && hipShift ? 100 : 82,
          issues,
        });
      }
    } else if (!wideEnough) {
      issues.push('向侧面跨出，双脚距离超过肩宽');
    }

    return {
      checks: [wideEnough, bentEnough && hipShift, state.maxStance >= 1.65],
      metrics: [
        ['跨步宽度', `${stanceRatio.toFixed(1)} 倍肩宽`],
        ['屈膝角度', `${Math.round(Math.min(leftKneeAngle, rightKneeAngle))}°`],
        ['当前方向', state.activeSide === 'L' ? '左侧' : state.activeSide === 'R' ? '右侧' : '居中'],
      ],
      issues,
      feedback: state.stage === 'wide' ? '保持重心，再收腿站直' : '向一侧跨步，屈膝移动重心',
    };
  }

  function pushupLineAngle(geometry) {
    const ankle = mid(point(LM.leftAnkle), point(LM.rightAnkle));
    return angle(geometry.shoulder, geometry.hip, ankle);
  }

  function evaluatePushup({ geometry, motion: state }) {
    const leftElbowAngle = angle(point(LM.leftShoulder), point(LM.leftElbow), point(LM.leftWrist));
    const rightElbowAngle = angle(point(LM.rightShoulder), point(LM.rightElbow), point(LM.rightWrist));
    const elbowAngle = (leftElbowAngle + rightElbowAngle) / 2;
    const lineAngle = pushupLineAngle(geometry);
    const bodyStraight = lineAngle > 148;
    const lowEnough = elbowAngle < 112;
    const highEnough = elbowAngle > 148;
    const issues = [];

    if (state.stage === 'idle') state.stage = 'high';
    if (state.stage === 'high' && elbowAngle < 126) {
      state.stage = 'low';
      state.lowAngle = elbowAngle;
    }
    if (state.stage === 'low') {
      state.lowAngle = Math.min(state.lowAngle, elbowAngle);
      if (!bodyStraight) issues.push('头、髋、踝保持一条直线，不要塌腰');
      if (highEnough && performance.now() > state.cooldownUntil) {
        if (state.lowAngle > 118) issues.push('肘部再弯深一点');
        state.stage = 'high';
        countRep({
          quality: state.lowAngle < 105 && bodyStraight ? 100 : 80,
          issues,
        });
      }
    }
    if (state.stage === 'high' && !highEnough) {
      issues.push('撑起时手臂伸直');
    }

    return {
      checks: [lowEnough, bodyStraight, highEnough],
      metrics: [
        ['肘部角度', `${Math.round(elbowAngle)}°`],
        ['身体直线', `${Math.round(lineAngle)}°`],
        ['本次最低', `${Math.round(state.lowAngle)}°`],
        ['建议机位', '身体侧面'],
      ],
      issues,
      feedback: state.stage === 'low' ? '保持身体直线，把身体撑起' : '肘部弯曲，身体下降',
    };
  }

  function evaluateRaise({ geometry, motion: state }) {
    const leftWrist = point(LM.leftWrist);
    const rightWrist = point(LM.rightWrist);
    const leftShoulder = point(LM.leftShoulder);
    const rightShoulder = point(LM.rightShoulder);
    const leftElbow = point(LM.leftElbow);
    const rightElbow = point(LM.rightElbow);
    const leftStraight = angle(leftShoulder, leftElbow, leftWrist) > 150;
    const rightStraight = angle(rightShoulder, rightElbow, rightWrist) > 150;
    const shouldersLevel = Math.abs(leftWrist.y - leftShoulder.y) < geometry.height * 0.09
      && Math.abs(rightWrist.y - rightShoulder.y) < geometry.height * 0.09;
    const outward = leftWrist.x < leftShoulder.x - geometry.height * 0.12
      && rightWrist.x > rightShoulder.x + geometry.height * 0.12;
    const armsUp = shouldersLevel && outward && leftStraight && rightStraight;
    const armsDown = leftWrist.y > geometry.shoulder.y + geometry.height * 0.17
      && rightWrist.y > geometry.shoulder.y + geometry.height * 0.17;
    const stable = geometry.lean < 20;
    const now = performance.now();
    const issues = [];

    if (armsDown && state.stage !== 'up') state.stage = 'ready';
    if (state.stage === 'ready' && armsUp) {
      state.stage = 'up';
      state.holdStart = now;
    }
    if (state.stage === 'up') {
      if (!leftStraight || !rightStraight) issues.push('手臂伸直，肘部别弯');
      if (!stable) issues.push('身体保持直立，不要后仰');
      if (armsDown && now - state.holdStart > 260) {
        state.stage = 'ready';
        countRep({
          quality: shouldersLevel && outward && stable ? 100 : 78,
          issues,
        });
      }
    } else if (!armsUp) {
      issues.push('双臂向两侧抬到与肩同高');
    }

    return {
      checks: [armsUp, leftStraight && rightStraight, stable],
      metrics: [
        ['手臂高度', armsUp ? '与肩同高' : armsDown ? '自然下垂' : '正在抬起'],
        ['肘部角度', `${Math.round(Math.min(angle(leftShoulder, leftElbow, leftWrist), angle(rightShoulder, rightElbow, rightWrist)))}°`],
        ['躯干倾斜', `${Math.round(geometry.lean)}°`],
      ],
      issues,
      feedback: state.stage === 'up' ? '停一下，再控制着放下' : '双臂从体侧抬到肩高',
    };
  }

  function evaluateCurl({ geometry, motion: state }) {
    const leftShoulder = point(LM.leftShoulder);
    const rightShoulder = point(LM.rightShoulder);
    const leftElbow = point(LM.leftElbow);
    const rightElbow = point(LM.rightElbow);
    const leftWrist = point(LM.leftWrist);
    const rightWrist = point(LM.rightWrist);
    const leftAngle = angle(leftShoulder, leftElbow, leftWrist);
    const rightAngle = angle(rightShoulder, rightElbow, rightWrist);
    const elbowAngle = (leftAngle + rightAngle) / 2;
    const upperArmClose = Math.abs(leftElbow.x - geometry.shoulder.x) < geometry.height * 0.25
      && Math.abs(rightElbow.x - geometry.shoulder.x) < geometry.height * 0.25;
    const curled = elbowAngle < 92;
    const lowered = elbowAngle > 142;
    const stable = geometry.lean < 18;
    const issues = [];

    if (state.stage === 'idle' && lowered) state.stage = 'down';
    if (state.stage === 'down' && curled) {
      state.stage = 'up';
      state.holdStart = performance.now();
    }
    if (state.stage === 'up') {
      if (!upperArmClose) issues.push('肘部贴近身体，不要向前漂');
      if (!stable) issues.push('身体保持直立，不要借力后仰');
      if (lowered && performance.now() - state.holdStart > 120 && performance.now() > state.cooldownUntil) {
        state.stage = 'down';
        countRep({
          quality: upperArmClose && stable ? 100 : 78,
          issues,
        });
      }
    } else {
      issues.push('前臂向上弯到接近肩部');
    }

    return {
      checks: [curled || state.stage === 'up', upperArmClose, stable],
      metrics: [
        ['肘部角度', `${Math.round(elbowAngle)}°`],
        ['上臂位置', upperArmClose ? '贴近身体' : '有前后漂移'],
        ['动作阶段', state.stage === 'up' ? '弯举' : '放下'],
      ],
      issues,
      feedback: state.stage === 'up' ? '慢慢放下，保持肘部固定' : '前臂向上弯举',
    };
  }

  function evaluatePress({ geometry, motion: state }) {
    const leftShoulder = point(LM.leftShoulder);
    const rightShoulder = point(LM.rightShoulder);
    const leftElbow = point(LM.leftElbow);
    const rightElbow = point(LM.rightElbow);
    const leftWrist = point(LM.leftWrist);
    const rightWrist = point(LM.rightWrist);
    const elbowsStraight = angle(leftShoulder, leftElbow, leftWrist) > 145
      && angle(rightShoulder, rightElbow, rightWrist) > 145;
    const wristsHigh = leftWrist.y < leftShoulder.y - geometry.height * 0.12
      && rightWrist.y < rightShoulder.y - geometry.height * 0.12;
    const wristsLow = leftWrist.y > leftShoulder.y - geometry.height * 0.03
      && rightWrist.y > rightShoulder.y - geometry.height * 0.03;
    const stable = geometry.lean < 20;
    const issues = [];

    if (state.stage === 'idle' && wristsLow) state.stage = 'low';
    if (state.stage === 'low' && wristsHigh && elbowsStraight) {
      state.stage = 'high';
      state.holdStart = performance.now();
    }
    if (state.stage === 'high') {
      if (!elbowsStraight) issues.push('推到顶点时手肘伸直');
      if (!stable) issues.push('身体保持直立，不要过度后仰');
      if (wristsLow && performance.now() - state.holdStart > 150 && performance.now() > state.cooldownUntil) {
        state.stage = 'low';
        countRep({
          quality: elbowsStraight && stable ? 100 : 80,
          issues,
        });
      }
    } else {
      issues.push('双手推起，越过头部');
    }

    return {
      checks: [wristsHigh, elbowsStraight, wristsLow],
      metrics: [
        ['手的位置', wristsHigh ? '头顶上方' : wristsLow ? '肩部附近' : '正在移动'],
        ['手臂伸展', elbowsStraight ? '充分' : '仍有弯曲'],
        ['躯干倾斜', `${Math.round(geometry.lean)}°`],
      ],
      issues,
      feedback: state.stage === 'high' ? '控制着回到肩部高度' : '双手向上推起',
    };
  }

  function setPhase(text) {
    $('#phaseText').textContent = text;
  }

  function showFeedback(text, kind = '') {
    const now = performance.now();
    if (now - lastFeedbackAt < 180 && kind !== 'good') return;
    lastFeedbackAt = now;
    const element = $('#feedback');
    element.textContent = text;
    element.className = `feedback-toast show ${kind}`.trim();
    clearTimeout(element.feedbackTimer);
    element.feedbackTimer = setTimeout(() => element.classList.remove('show'), 1700);
  }

  function renderAnalysis(result) {
    const ex = exercise();
    $('#checkList').innerHTML = ex.checks.map((label, index) => {
      const ok = !!result.checks[index];
      return `<div class="check-row ${ok ? 'ok' : 'bad'}"><i>${ok ? '✓' : '!'}</i><span>${label}</span><em>${ok ? '到位' : '调整'}</em></div>`;
    }).join('');
    $('#metricList').innerHTML = result.metrics.map(([label, value]) =>
      `<div class="metric-row"><span>${label}</span><strong>${value}</strong></div>`
    ).join('');
    const issues = [...new Set(result.issues)].filter(Boolean);
    $('#issuesCount').textContent = String(issues.length);
    $('#issueList').innerHTML = issues.length
      ? issues.map((issue) => `<div class="issue-item">${issue}</div>`).join('')
      : '<p>当前动作符合要点</p>';
    $('#referencePhase').textContent = result.checks.every(Boolean) ? '动作到位' : '调整中';
  }

  function renderExerciseList() {
    const indexById = Object.fromEntries(Object.keys(EXERCISES).map((key, index) => [key, index + 1]));
    $('#exerciseList').innerHTML = GROUPS.map((group) => {
      const buttons = Object.values(EXERCISES)
        .filter((item) => item.group === group.id)
        .map((item) => `
          <button class="exercise-button ${item.key === exerciseKey ? 'active' : ''}" type="button" data-exercise="${item.key}">
            <span class="exercise-index">${String(indexById[item.key]).padStart(2, '0')}</span>
            <span class="exercise-copy"><strong>${item.name}</strong><small>${item.sub} · ${item.camera}</small></span>
            <span class="exercise-goal">${item.target} 次</span>
          </button>
        `).join('');
      return `<div class="exercise-group"><div class="group-label">${group.label}</div>${buttons}</div>`;
    }).join('');
    document.querySelectorAll('[data-exercise]').forEach((button) => {
      button.addEventListener('click', () => selectExercise(button.dataset.exercise));
    });
  }

  function renderTips() {
    $('#exerciseTips').innerHTML = exercise().tips
      .map((tip, index) => `<div class="tip-item"><span>${String(index + 1).padStart(2, '0')}</span><span>${tip}</span></div>`)
      .join('');
  }

  function renderMobileOptions() {
    const select = $('#mobileExercise');
    select.innerHTML = GROUPS.map((group) => {
      const options = Object.values(EXERCISES)
        .filter((item) => item.group === group.id)
        .map((item) => `<option value="${item.key}">${group.label} · ${item.name}</option>`)
        .join('');
      return `<optgroup label="${group.label}">${options}</optgroup>`;
    }).join('');
    select.value = exerciseKey;
  }

  function selectExercise(key) {
    if (!EXERCISES[key]) return;
    exerciseKey = key;
    const ex = exercise();
    $('#exerciseName').textContent = ex.name;
    $('#exerciseCategory').textContent = GROUPS.find((group) => group.id === ex.group)?.label || '';
    $('#hudTarget').textContent = ex.target;
    $('#mobileExercise').value = key;
    renderExerciseList();
    renderTips();
    resetSession(false);
    drawReference();
    if (mode !== 'idle') {
      setPhase(`切换到${ex.name}，准备开始`);
      if (!running) begin();
    } else {
      setPhase('站到画面里，让全身进入镜头');
    }
  }

  function resetSession(stop = true) {
    session = createSession();
    motion = createMotionState();
    lastResult = null;
    updateHud();
    $('#checkList').innerHTML = exercise().checks
      .map((label) => `<div class="check-row"><i>·</i><span>${label}</span><em>等待</em></div>`)
      .join('');
    $('#metricList').innerHTML = '<div class="metric-row"><span>动作状态</span><strong>等待开始</strong></div>';
    $('#issueList').innerHTML = '<p>开始动作后显示提示</p>';
    $('#issuesCount').textContent = '0';
    $('#referencePhase').textContent = '准备';
    setControlState('start');
    if (stop) setPhase('站到画面里，让全身进入镜头');
  }

  function updateHud() {
    const average = averageScore();
    const best = bestScore();
    const target = exercise().target;
    const progress = Math.min(100, Math.round(session.reps / target * 100));
    $('#hudReps').textContent = session.reps;
    $('#hudRepsSmall').textContent = session.reps;
    $('#hudTarget').textContent = target;
    $('#hudScore').textContent = session.scores.length ? session.scores[session.scores.length - 1] : '--';
    $('#ringScore').textContent = session.scores.length ? average : '--';
    $('#bestScore').textContent = session.scores.length ? best : '--';
    $('#totalReps').textContent = session.reps;
    $('#progressText').textContent = `${progress}%`;
    $('#mobileReps').textContent = session.reps;
    $('#mobileScore').textContent = session.scores.length ? average : '--';
    const ring = $('#scoreRing');
    const circumference = 389.6;
    ring.style.strokeDashoffset = String(circumference * (1 - average / 100));
    ring.style.stroke = average >= 85 ? 'var(--lime)' : average >= 70 ? 'var(--amber)' : 'var(--coral)';
  }

  function setControlState(state) {
    const main = $('#ctrlMain');
    const mobile = $('#mobileMain');
    const config = state === 'pause'
      ? ['pause', '暂停']
      : state === 'resume'
        ? ['play', '继续']
        : state === 'replay'
          ? ['rotate-ccw', '再来一组']
          : ['play', '开始'];
    main.innerHTML = `<i data-lucide="${config[0]}"></i><span>${config[1]}</span>`;
    mobile.innerHTML = `<i data-lucide="${config[0]}"></i><span>${config[1]}</span>`;
    refreshIcons();
  }

  function resize() {
    const rect = view.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    view.width = Math.max(1, Math.round(rect.width * dpr));
    view.height = Math.max(1, Math.round(rect.height * dpr));
    W = rect.width;
    H = rect.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFrame();
  }

  function drawFrame() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (mode === 'camera' && video && video.readyState >= 2) {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const scale = Math.max(W / vw, H / vh);
      const drawWidth = vw * scale;
      const drawHeight = vh * scale;
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, (W - drawWidth) / 2, (H - drawHeight) / 2, drawWidth, drawHeight);
      ctx.restore();
      ctx.fillStyle = 'rgba(5, 8, 6, 0.13)';
      ctx.fillRect(0, 0, W, H);
    } else if (mode === 'demo') {
      drawDemoBackground();
    } else {
      ctx.fillStyle = '#060907';
      ctx.fillRect(0, 0, W, H);
    }

    if (landmarks && mode !== 'idle') {
      drawSkeleton(ctx, W, H, mode === 'camera');
    }
  }

  function drawDemoBackground() {
    const gradient = ctx.createRadialGradient(W * 0.5, H * 0.4, 20, W * 0.5, H * 0.45, W * 0.72);
    gradient.addColorStop(0, '#17231b');
    gradient.addColorStop(0.6, '#0b110d');
    gradient.addColorStop(1, '#050806');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(184, 243, 106, 0.055)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 54) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 54) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    const floor = ctx.createLinearGradient(0, H * 0.82, 0, H);
    floor.addColorStop(0, 'rgba(184, 243, 106, 0)');
    floor.addColorStop(1, 'rgba(184, 243, 106, 0.07)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, H * 0.78, W, H * 0.22);
  }

  function drawSkeleton(targetContext, width, height, mirrored) {
    const drawPoint = (index) => {
      const item = landmarks[index];
      if (!item) return null;
      return {
        x: (mirrored ? 1 - item.x : item.x) * width,
        y: item.y * height,
        v: item.visibility ?? 1,
      };
    };

    targetContext.lineCap = 'round';
    targetContext.lineJoin = 'round';
    for (const [start, end] of CONNECTIONS) {
      const a = drawPoint(start);
      const b = drawPoint(end);
      if (!a || !b || a.v < 0.35 || b.v < 0.35) continue;
      targetContext.strokeStyle = 'rgba(184, 243, 106, 0.86)';
      targetContext.lineWidth = Math.max(3, width / 320);
      targetContext.beginPath();
      targetContext.moveTo(a.x, a.y);
      targetContext.lineTo(b.x, b.y);
      targetContext.stroke();
    }
    for (let index = 0; index < 33; index += 1) {
      const item = drawPoint(index);
      if (!item || item.v < 0.35) continue;
      targetContext.fillStyle = index % 3 === 0 ? '#ff7d62' : index % 2 ? '#5ed8da' : '#b8f36a';
      targetContext.beginPath();
      targetContext.arc(item.x, item.y, Math.max(2.5, width / 420), 0, Math.PI * 2);
      targetContext.fill();
    }
  }

  function drawReference() {
    const rect = referenceCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    referenceCanvas.width = Math.round(rect.width * dpr);
    referenceCanvas.height = Math.round(rect.height * dpr);
    referenceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    referenceCtx.clearRect(0, 0, rect.width, rect.height);
    const savedLandmarks = landmarks;
    landmarks = demoLandmarks(performance.now() / 1000, exerciseKey);
    drawSkeleton(referenceCtx, rect.width, rect.height, false);
    landmarks = savedLandmarks;
  }

  function frameLoop(now) {
    if (!running) return;
    const delta = now - lastFrameAt;
    lastFrameAt = now;
    fpsFrames += 1;
    if (!fpsWindowAt) fpsWindowAt = now;
    if (now - fpsWindowAt >= 1000) {
      fps = Math.round(fpsFrames * 1000 / (now - fpsWindowAt));
      fpsFrames = 0;
      fpsWindowAt = now;
      $('#fpsPill').innerHTML = `<span>${fps} FPS</span>`;
    }

    if (mode === 'demo') {
      landmarks = demoLandmarks(Math.max(0, (now - session.startedAt) / 1000), exerciseKey);
      evaluateFrame();
    }
    if (mode === 'camera' && pose && video && video.readyState >= 2 && !poseBusy && now - lastPoseSent > 66) {
      lastPoseSent = now;
      sendPoseFrame();
    }
    drawFrame();
    frameRequest = requestAnimationFrame(frameLoop);
  }

  async function sendPoseFrame() {
    if (!video || !frameCanvas || poseBusy) return;
    poseBusy = true;
    frameContext.drawImage(video, 0, 0, frameCanvas.width, frameCanvas.height);
    try {
      await pose.send({ image: frameCanvas });
      window.__poseErr = '';
    } catch (error) {
      window.__poseErr = String(error?.message || error);
      console.warn(error);
    } finally {
      poseBusy = false;
    }
  }

  function onPoseResults(results) {
    window.__poseFrames = (window.__poseFrames || 0) + 1;
    landmarks = results.poseLandmarks || null;
    if (!landmarks) {
      $('#frameGuide').classList.add('visible');
      setPhase('没有检测到人，请站到画面中间');
      return;
    }
    $('#frameGuide').classList.remove('visible');
    evaluateFrame();
  }

  function begin() {
    $('#startScreen').classList.add('hidden');
    $('#camDiag').hidden = true;
    session.done = false;
    running = true;
    lastFrameAt = performance.now();
    lastPoseSent = 0;
    fpsWindowAt = lastFrameAt;
    fpsFrames = 0;
    $('#modePill').textContent = mode === 'demo' ? '演示模式' : '摄像头识别';
    setControlState('pause');
    setPhase('准备动作，保持全身可见');
    cancelAnimationFrame(frameRequest);
    frameRequest = requestAnimationFrame(frameLoop);
  }

  function pause() {
    running = false;
    cancelAnimationFrame(frameRequest);
    setControlState('resume');
    setPhase('已暂停');
  }

  function resume() {
    if (!mode || mode === 'idle') {
      startDemo();
      return;
    }
    running = true;
    lastFrameAt = performance.now();
    fpsWindowAt = lastFrameAt;
    fpsFrames = 0;
    setControlState('pause');
    setPhase('继续训练');
    cancelAnimationFrame(frameRequest);
    frameRequest = requestAnimationFrame(frameLoop);
  }

  function toggleMain() {
    if (session.done) {
      resetSession(false);
      begin();
      return;
    }
    if (running) pause();
    else resume();
  }

  function startDemo() {
    mode = 'demo';
    $('#startScreen').classList.add('hidden');
    $('#frameGuide').classList.remove('visible');
    resetSession(false);
    begin();
  }

  async function startCamera() {
    const hint = $('#camHint');
    const say = (text, good = false) => {
      hint.textContent = text;
      hint.style.color = good ? 'var(--lime)' : 'var(--amber)';
    };

    if (window.self !== window.top) {
      openDirect();
      return;
    }
    if (!window.isSecureContext) {
      say('摄像头需要 HTTPS 或 localhost 才能打开');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      say('当前浏览器不支持摄像头接口，请使用最新版 Chrome 或 Edge');
      return;
    }

    say('正在请求摄像头权限...');
    $('#camRetry').hidden = true;
    try {
      video = video || document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: false,
        });
      } catch (firstError) {
        if (firstError?.name === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw firstError;
        }
      }
      video.srcObject = stream;
      await video.play();

      if (!pose) {
        pose = new Pose({ locateFile: (file) => `./vendor/pose/${file}` });
        pose.setOptions({
          modelComplexity: 0,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        pose.onResults(onPoseResults);
      }

      frameCanvas = document.createElement('canvas');
      frameCanvas.width = 640;
      frameCanvas.height = 480;
      frameContext = frameCanvas.getContext('2d', { alpha: false });
      mode = 'camera';
      setCameraPill('摄像头已连接', true, 'video');
      say('摄像头已连接，站远一点让全身进入画面', true);
      $('#frameGuide').classList.add('visible');
      resetSession(false);
      begin();
    } catch (error) {
      const name = error?.name;
      const labels = {
        NotAllowedError: '摄像头被拒绝',
        NotFoundError: '没检测到摄像头',
        NotReadableError: '摄像头被占用',
        SecurityError: '安全策略已拦截',
      };
      setCameraPill(labels[name] || '摄像头不可用', false, 'video-off');
      $('#camRetry').hidden = false;
      const messages = {
        NotAllowedError: '摄像头权限被拒绝：点击地址栏右侧的摄像头图标，选择“允许”后重试',
        NotFoundError: '没有检测到摄像头设备，请检查摄像头是否接好',
        NotReadableError: '摄像头被其他程序占用，先关掉会议软件或相机应用再重试',
        SecurityError: '浏览器安全策略拦截了摄像头，请在新窗口打开本课件',
        AbortError: '摄像头启动被中断，请重试',
      };
      say(messages[name] || `无法打开摄像头：${error?.message || name || '未知错误'}`);
      await showCameraDiagnostics(name);
    }
  }

  function setCameraPill(text, on, icon) {
    $('#camPill').innerHTML = `<i data-lucide="${icon}"></i><span>${text}</span>`;
    $('#camPill').classList.toggle('on', on);
    refreshIcons();
  }

  async function cameraFacts() {
    const facts = [];
    facts.push(`安全连接：${window.isSecureContext ? '正常' : '不是 HTTPS（必须用 https 打开）'}`);
    facts.push(`摄像头接口：${navigator.mediaDevices?.getUserMedia ? '支持' : '浏览器不支持'}`);
    let permission = 'unknown';
    try {
      const status = await navigator.permissions.query({ name: 'camera' });
      permission = status.state;
    } catch {
      // Some browsers do not expose the camera permission query.
    }
    const permissionLabels = { granted: '已允许', denied: '已被拒绝', prompt: '还没授权' };
    facts.push(`浏览器权限：${permissionLabels[permission] || '无法查询'}`);
    let cameras = null;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      cameras = devices.filter((device) => device.kind === 'videoinput').length;
    } catch {
      cameras = null;
    }
    facts.push(`检测到摄像头：${cameras == null ? '无法读取设备列表' : `${cameras} 个`}`);
    return facts;
  }

  async function showCameraDiagnostics(errorName = '') {
    const box = $('#camDiag');
    const facts = await cameraFacts();
    const tips = {
      NotAllowedError: '打开浏览器地址栏的摄像头权限，允许本页访问；也可以在系统隐私设置中允许桌面应用访问摄像头。',
      NotFoundError: '检查摄像头是否接好，再重新检测。',
      NotReadableError: '关闭正在使用摄像头的软件，再重新检测。',
      SecurityError: '请在独立的新标签页或安装版中打开。',
    };
    box.hidden = !errorName;
    box.innerHTML = facts.map((fact) => `· ${fact}`).join('<br>')
      + (errorName ? `<br><br>最近错误：<strong>${errorName}</strong>` : '')
      + (tips[errorName] ? `<br>${tips[errorName]}` : '');
  }

  function openDirect() {
    const url = new URL(location.href);
    url.searchParams.set('direct', String(Date.now()));
    const opened = window.open(url.href, '_blank');
    const hint = $('#camHint');
    if (opened) {
      try {
        opened.opener = null;
      } catch {
        // Ignore cross-window restrictions.
      }
      hint.textContent = '已在新窗口打开摄像头版，请在新窗口里允许摄像头。';
      hint.style.color = 'var(--lime)';
    } else {
      hint.textContent = '浏览器拦截了新窗口，请复制课件地址到新标签页打开。';
      hint.style.color = 'var(--amber)';
    }
  }

  function demoLandmarks(time, key) {
    const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
    const put = (index, x, y) => {
      points[index] = { x, y, z: 0, visibility: 1 };
    };
    const cycle = (time % 2.4) / 2.4;
    const pulse = (1 - Math.cos(cycle * Math.PI * 2)) / 2;
    const pulseDown = 1 - pulse;

    put(0, 0.5, 0.23);
    put(11, 0.44, 0.31);
    put(12, 0.56, 0.31);
    put(23, 0.46, 0.54);
    put(24, 0.54, 0.54);
    put(25, 0.46, 0.73);
    put(26, 0.54, 0.73);
    put(27, 0.46, 0.9);
    put(28, 0.54, 0.9);
    put(29, 0.46, 0.93);
    put(30, 0.54, 0.93);
    put(31, 0.43, 0.93);
    put(32, 0.57, 0.93);
    put(13, 0.38, 0.43);
    put(14, 0.62, 0.43);
    put(15, 0.36, 0.56);
    put(16, 0.64, 0.56);

    if (key === 'jack') {
      put(13, 0.38 - 0.035 * pulse, 0.43 - 0.1 * pulse);
      put(14, 0.62 + 0.035 * pulse, 0.43 - 0.1 * pulse);
      put(15, 0.34 - 0.09 * pulse, 0.56 - 0.36 * pulse);
      put(16, 0.66 + 0.09 * pulse, 0.56 - 0.36 * pulse);
      put(25, 0.46 - 0.04 * pulse, 0.73);
      put(26, 0.54 + 0.04 * pulse, 0.73);
      put(27, 0.46 - 0.13 * pulse, 0.9);
      put(28, 0.54 + 0.13 * pulse, 0.9);
    }

    if (key === 'knee' || key === 'crossKnee') {
      const phase = (time % 2.4) / 1.2;
      const side = Math.floor(phase) % 2 === 0 ? 'L' : 'R';
      const lift = Math.sin((phase % 1) * Math.PI);
      if (side === 'L') {
        put(25, 0.43, 0.73 - 0.22 * lift);
        put(27, 0.42, 0.9 - 0.1 * lift);
      } else {
        put(26, 0.57, 0.73 - 0.22 * lift);
        put(28, 0.58, 0.9 - 0.1 * lift);
      }
      if (key === 'crossKnee') {
        if (side === 'L') {
          put(14, 0.56 - 0.04 * lift, 0.43 - 0.06 * lift);
          put(16, 0.48 - 0.02 * lift, 0.55 - 0.1 * lift);
        } else {
          put(13, 0.44 + 0.04 * lift, 0.43 - 0.06 * lift);
          put(15, 0.52 + 0.02 * lift, 0.55 - 0.1 * lift);
        }
      }
    }

    if (key === 'squat') {
      const drop = 0.105 * pulse;
      put(11, 0.44, 0.31 + drop);
      put(12, 0.56, 0.31 + drop);
      put(13, 0.38, 0.43 + drop);
      put(14, 0.62, 0.43 + drop);
      put(15, 0.36, 0.56 + drop);
      put(16, 0.64, 0.56 + drop);
      put(23, 0.46, 0.54 + drop);
      put(24, 0.54, 0.54 + drop);
      put(25, 0.45 - 0.035 * pulse, 0.73);
      put(26, 0.55 + 0.035 * pulse, 0.73);
    }

    if (key === 'lunge') {
      const phase = (time % 2.4) / 1.2;
      const side = Math.floor(phase) % 2 === 0 ? 'L' : 'R';
      const down = Math.sin((phase % 1) * Math.PI);
      put(23, 0.46, 0.54 + 0.055 * down);
      put(24, 0.54, 0.54 + 0.055 * down);
      put(11, 0.44, 0.31 + 0.055 * down);
      put(12, 0.56, 0.31 + 0.055 * down);
      put(13, 0.38, 0.43 + 0.055 * down);
      put(14, 0.62, 0.43 + 0.055 * down);
      put(15, 0.36, 0.56 + 0.055 * down);
      put(16, 0.64, 0.56 + 0.055 * down);
      if (side === 'L') {
        put(25, 0.38, 0.74);
        put(27, 0.37, 0.9);
        put(26, 0.56, 0.73 + 0.04 * down);
        put(28, 0.62, 0.9);
      } else {
        put(26, 0.62, 0.74);
        put(28, 0.63, 0.9);
        put(25, 0.44, 0.73 + 0.04 * down);
        put(27, 0.38, 0.9);
      }
    }

    if (key === 'sideLunge') {
      const phase = (time % 2.4) / 1.2;
      const side = Math.floor(phase) % 2 === 0 ? 'L' : 'R';
      const down = Math.sin((phase % 1) * Math.PI);
      const shift = 0.06 * down * (side === 'L' ? -1 : 1);
      put(23, 0.46 + shift, 0.54 + 0.045 * down);
      put(24, 0.54 + shift, 0.54 + 0.045 * down);
      put(11, 0.44 + shift, 0.31 + 0.045 * down);
      put(12, 0.56 + shift, 0.31 + 0.045 * down);
      put(13, 0.38 + shift, 0.43 + 0.045 * down);
      put(14, 0.62 + shift, 0.43 + 0.045 * down);
      put(15, 0.36 + shift, 0.56 + 0.045 * down);
      put(16, 0.64 + shift, 0.56 + 0.045 * down);
      if (side === 'L') {
        put(25, 0.46 - 0.14 * down, 0.73);
        put(27, 0.46 - 0.16 * down, 0.9);
        put(26, 0.54 + 0.01 * down, 0.73);
        put(28, 0.54 + 0.1 * down, 0.9);
      } else {
        put(26, 0.54 + 0.14 * down, 0.73);
        put(28, 0.54 + 0.16 * down, 0.9);
        put(25, 0.46 - 0.01 * down, 0.73);
        put(27, 0.46 - 0.1 * down, 0.9);
      }
    }

    if (key === 'pushup') {
      const down = pulse;
      put(0, 0.78, 0.46);
      put(11, 0.68, 0.5 + 0.04 * down);
      put(12, 0.68, 0.54 + 0.04 * down);
      put(13, 0.68 - 0.13 * down, 0.61 + 0.02 * down);
      put(14, 0.68 - 0.13 * down, 0.65 + 0.02 * down);
      put(15, 0.68, 0.72);
      put(16, 0.68, 0.76);
      put(23, 0.44, 0.56);
      put(24, 0.44, 0.6);
      put(25, 0.3, 0.58);
      put(26, 0.3, 0.62);
      put(27, 0.16, 0.6);
      put(28, 0.16, 0.64);
      put(29, 0.13, 0.62);
      put(30, 0.13, 0.66);
      put(31, 0.1, 0.62);
      put(32, 0.1, 0.66);
    }

    if (key === 'raise') {
      put(13, 0.38 - 0.02 * pulse, 0.43 - 0.12 * pulse);
      put(14, 0.62 + 0.02 * pulse, 0.43 - 0.12 * pulse);
      put(15, 0.34 - 0.05 * pulse, 0.56 - 0.25 * pulse);
      put(16, 0.66 + 0.05 * pulse, 0.56 - 0.25 * pulse);
    }

    if (key === 'curl') {
      const curl = 0.27 * pulse;
      put(15, 0.37 + 0.015 * pulse, 0.56 - curl);
      put(16, 0.63 - 0.015 * pulse, 0.56 - curl);
    }

    if (key === 'press') {
      put(13, 0.38 + 0.05 * pulse, 0.43 - 0.145 * pulse);
      put(14, 0.62 - 0.05 * pulse, 0.43 - 0.145 * pulse);
      put(15, 0.37 + 0.05 * pulse, 0.5 - 0.28 * pulse);
      put(16, 0.63 - 0.05 * pulse, 0.5 - 0.28 * pulse);
    }

    return points;
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
      return;
    }
    document.documentElement.requestFullscreen?.().catch(() => {});
  }

  function bindEvents() {
    $('#startCam').addEventListener('click', startCamera);
    $('#startDemo').addEventListener('click', startDemo);
    $('#camRetry').addEventListener('click', async () => {
      $('#camRetry').hidden = true;
      await showCameraDiagnostics('');
      await startCamera();
    });
    $('#ctrlMain').addEventListener('click', toggleMain);
    $('#mobileMain').addEventListener('click', toggleMain);
    $('#ctrlReset').addEventListener('click', () => resetSession());
    $('#mobileExercise').addEventListener('change', (event) => selectExercise(event.target.value));
    $('#fullscreenButton').addEventListener('click', toggleFullscreen);
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        resize();
        drawReference();
      }).observe(view);
    }
  }

  function initialize() {
    refreshIcons();
    renderExerciseList();
    renderTips();
    renderMobileOptions();
    bindEvents();
    selectExercise('jack');
    resize();
    drawReference();
    setInterval(() => {
      if (!running) drawFrame();
      drawReference();
    }, 120);

    if (window.self === window.top) showCameraDiagnostics('');
    if (window.self !== window.top) {
      $('#startCam').innerHTML = '<i data-lucide="external-link"></i><span>在新窗口打开摄像头版</span>';
      $('#camHint').textContent = '当前在课件库预览框里，浏览器会拦截摄像头。点击上面的按钮在新窗口打开。';
      $('#camHint').style.color = 'var(--amber)';
      refreshIcons();
    }
    if (new URLSearchParams(location.search).has('direct')) {
      setTimeout(startCamera, 350);
    }

    window.selectExercise = selectExercise;
    window.startDemo = startDemo;
    window.startCamera = startCamera;
    window.toggleMain = toggleMain;
    window.resetSession = resetSession;
    window.getPoseState = () => ({
      mode,
      running,
      poseReady: !!pose,
      frameCount: window.__poseFrames || 0,
      poseError: window.__poseErr || '',
      session,
      motion: { ...motion },
      lastResult,
      landmarks,
    });
  }

  initialize();
})();
