(() => {
  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const safeCount = document.querySelector("#safe-count");
  const syncCount = document.querySelector("#sync-count");
  const stableTimeDisplay = document.querySelector("#stable-time");
  const stableTargetDisplay = document.querySelector("#stable-target");
  const timerDisplay = document.querySelector("#timer");
  const targetSpeedDisplay = document.querySelector("#target-speed");
  const phaseDisplay = document.querySelector("#phase-display");
  const targetReadouts = [0, 1, 2].map((index) => document.querySelector(`#target-readout-${index}`));
  const scoreDisplay = document.querySelector("#score");
  const movesLeftDisplay = document.querySelector("#moves-left");
  const moveBudgetDisplay = document.querySelector("#move-budget");
  const levelProgressTrack = document.querySelector("#level-progress-track");
  const levelProgressFill = document.querySelector("#level-progress-fill");
  const levelProgressValue = document.querySelector("#level-progress-value");
  const collisionStatus = document.querySelector("#collision-status");
  const levelObjectiveDisplay = document.querySelector("#level-objective");
  const tutorialGuide = document.querySelector("#tutorial-guide");
  const liveStatus = document.querySelector("#live-status");
  const mouseControls = document.querySelector(".mouse-controls");
  const message = document.querySelector("#screen-message");
  const messageKicker = document.querySelector("#message-kicker");
  const messageTitle = document.querySelector("#message-title");
  const messageCopy = document.querySelector("#message-copy");
  const restartButton = document.querySelector("#restart");
  const restartLabel = document.querySelector("#restart-label");
  const nextLevelButton = document.querySelector("#next-level");
  const nextLevelLabel = document.querySelector("#next-level-label");
  const shiftLabel = document.querySelector("#shift-label");
  const soundToggle = document.querySelector("#sound-toggle");

  const world = { width: 960, height: 540 };
  const safeMinimum = 20;
  const safeMaximum = 80;
  const minResistance = 1;
  const maxResistance = 4;
  const maxConveyorSpeed = 240;
  const maxInflowRate = 12;
  const dust = Array.from({ length: 68 }, (_, index) => ({
    x: (index * 173 + 61) % world.width,
    y: (index * 97 + 23) % world.height,
    size: (index % 3) * 0.45 + 0.5,
    phase: index * 1.41
  }));
  const laneLayout = [
    {
      label: "01", name: "WEST BIN", tierX: 0, tierTop: 348, tierWidth: 320,
      siloX: 160, siloTop: 66, siloBottom: 242, siloWidth: 108, coneBottom: 294, outletY: 307,
      hopperX: 250, hopperTop: 319, panelX: 38, panelY: 389,
      path: [{ x: 160, y: 306 }, { x: 160, y: 323 }, { x: 210, y: 323 }, { x: 244, y: 330 }],
      fill: 58, resistance: 1
    },
    {
      label: "02", name: "MID BIN", tierX: 320, tierTop: 302, tierWidth: 320,
      siloX: 480, siloTop: 37, siloBottom: 207, siloWidth: 108, coneBottom: 258, outletY: 271,
      hopperX: 560, hopperTop: 273, panelX: 358, panelY: 343,
      path: [{ x: 480, y: 270 }, { x: 480, y: 277 }, { x: 520, y: 277 }, { x: 554, y: 284 }],
      fill: 42, resistance: 4
    },
    {
      label: "03", name: "EAST BIN", tierX: 640, tierTop: 256, tierWidth: 320,
      siloX: 800, siloTop: 8, siloBottom: 161, siloWidth: 108, coneBottom: 212, outletY: 225,
      hopperX: 870, hopperTop: 227, panelX: 678, panelY: 297,
      path: [{ x: 800, y: 224 }, { x: 800, y: 231 }, { x: 836, y: 231 }, { x: 864, y: 238 }],
      fill: 53, resistance: 2
    }
  ];
  const transferLayout = [
    { label: "A", name: "WEST / MID", leftLane: 0, rightLane: 1, start: { x: 302, y: 340 }, end: { x: 338, y: 294 }, x: 320, y: 317 },
    { label: "B", name: "MID / EAST", leftLane: 1, rightLane: 2, start: { x: 622, y: 294 }, end: { x: 658, y: 248 }, x: 640, y: 271 }
  ];
  const levelDefinitions = [
    {
      name: "TUTORIAL ROOM",
      objective: "Learn exact rheostat alignment, keep transfer speeds synchronized, and hold safe flow for 15 seconds. No auger clogs in this room.",
      completionText: "All three belts matched 120 px/s and hopper levels stayed safe for 15 seconds. The next level introduces moving auger clogs.",
      victoryTitle: "Tutorial mastered.",
      moveBudgetFailureText: "The 12-move tutorial budget ran out before all belts could be synchronized and held safely.",
      collisionFailureText: "Tutorial flow was lost when transfer {transfer} jammed before the 120 px/s safe-flow hold.",
      targetResistance: 2,
      targetStability: 15,
      moveBudget: 12,
      startupGrace: 20,
      augerRate: 6,
      clogCycleDuration: 6,
      clogMovementIntensity: 1,
      grainPattern: "steady",
      lanes: laneLayout,
      transfers: transferLayout
    },
    {
      name: "HIGH PRESSURE",
      objective: "Synchronize all three belts across both transfers at 80 px/s. Clear two moving augers under a 3-move budget; exact matches refund one. Grain arrives in bursts. Hold safe flow for 20 seconds.",
      completionText: "Both transfers stayed collision-free, both moving augers cleared, all three belts matched 80 px/s, and hopper levels stayed safe for 20 seconds.",
      victoryTitle: "High-pressure shift cleared.",
      moveBudgetFailureText: "The 3-move high-pressure budget ran out before both augers and transfers were secured.",
      collisionFailureText: "High-pressure flow was lost when transfer {transfer} jammed before the 80 px/s hold.",
      targetResistance: 3,
      targetStability: 20,
      moveBudget: 3,
      startupGrace: 5.5,
      augerRate: 4,
      clogCycleDuration: 2.6,
      clogMovementIntensity: 1.65,
      grainPattern: "burst",
      lanes: [
        {
          label: "01", name: "WEST BIN", tierX: 0, tierTop: 354, tierWidth: 300,
          siloX: 140, siloTop: 70, siloBottom: 240, siloWidth: 108, coneBottom: 290, outletY: 303,
          hopperX: 245, hopperTop: 316, panelX: 28, panelY: 395,
          path: [{ x: 140, y: 302 }, { x: 140, y: 319 }, { x: 192, y: 319 }, { x: 238, y: 327 }],
          fill: 58, resistance: 2
        },
        {
          label: "02", name: "MID BIN", tierX: 300, tierTop: 298, tierWidth: 330,
          siloX: 465, siloTop: 38, siloBottom: 207, siloWidth: 108, coneBottom: 258, outletY: 271,
          hopperX: 558, hopperTop: 270, panelX: 355, panelY: 338,
          path: [{ x: 465, y: 270 }, { x: 465, y: 278 }, { x: 516, y: 278 }, { x: 552, y: 285 }],
          fill: 42, resistance: 4, clogged: true
        },
        {
          label: "03", name: "EAST BIN", tierX: 630, tierTop: 240, tierWidth: 330,
          siloX: 820, siloTop: 8, siloBottom: 160, siloWidth: 108, coneBottom: 210, outletY: 223,
          hopperX: 872, hopperTop: 212, panelX: 690, panelY: 280,
          path: [{ x: 820, y: 222 }, { x: 820, y: 230 }, { x: 850, y: 230 }, { x: 866, y: 237 }],
          fill: 53, resistance: 4, clogged: true
        }
      ],
      transfers: [
        { label: "A", name: "WEST / MID", leftLane: 0, rightLane: 1, start: { x: 288, y: 350 }, end: { x: 322, y: 294 }, x: 305, y: 322 },
        { label: "B", name: "MID / EAST", leftLane: 1, rightLane: 2, start: { x: 618, y: 294 }, end: { x: 642, y: 236 }, x: 630, y: 265 }
      ]
    },
    {
      name: "ADVANCED CHAMBER",
      objective: "Survive three changing speed phases (60, 80, then 120 px/s) with 11 adjustments. Refunds require exact target resistance and speed while the adjusted auger is clear, every hopper is safe, and transfers are collision-free. Grain keeps moving during adjustments.",
      completionText: "All three changing speed phases were synchronized, every auger cycle cleared, and both transfers stayed collision-free.",
      victoryTitle: "Advanced chamber mastered.",
      moveBudgetFailureText: "The 11-adjustment chamber budget ran out before all three phases and auger cycles were complete.",
      collisionFailureText: "Advanced phase {phase} was lost when transfer {transfer} caused a collision at {speed} px/s.",
      targetResistance: 4,
      targetSpeed: 60,
      targetStability: 4,
      moveBudget: 11,
      startupGrace: 8,
      augerRate: 3,
      clogCycleDuration: 1.5,
      clogMovementIntensity: 1.8,
      grainPattern: "burst",
      speedPhases: [
        {
          name: "BALANCE",
          targetSpeed: 60,
          holdDuration: 4,
          targetResistances: [2, 3, 4],
          driveRatios: [2, 4 / 3, 1],
          augerRates: [6, 5, 6]
        },
        {
          name: "SURGE",
          targetSpeed: 80,
          holdDuration: 4,
          targetResistances: [1, 2, 3],
          driveRatios: [3, 1.5, 1],
          augerRates: [12, 10, 9]
        },
        {
          name: "REDLINE",
          targetSpeed: 120,
          holdDuration: 4,
          targetResistances: [1, 2, 2],
          driveRatios: [2, 1, 1],
          augerRates: [12, 8, 8]
        }
      ],
      lanes: [
        {
          label: "01", name: "WEST BIN", tierX: 0, tierTop: 350, tierWidth: 340,
          siloX: 170, siloTop: 68, siloBottom: 242, siloWidth: 108, coneBottom: 292, outletY: 305,
          hopperX: 260, hopperTop: 312, panelX: 32, panelY: 392,
          path: [{ x: 170, y: 304 }, { x: 170, y: 322 }, { x: 224, y: 322 }, { x: 254, y: 330 }],
          fill: 58, resistance: 1, targetResistance: 2, driveRatio: 2, augerRate: 6
        },
        {
          label: "02", name: "MID BIN", tierX: 340, tierTop: 286, tierWidth: 300,
          siloX: 485, siloTop: 42, siloBottom: 210, siloWidth: 108, coneBottom: 260, outletY: 274,
          hopperX: 565, hopperTop: 258, panelX: 370, panelY: 326,
          path: [{ x: 485, y: 273 }, { x: 485, y: 281 }, { x: 530, y: 281 }, { x: 560, y: 288 }],
          fill: 42, resistance: 4, targetResistance: 3, driveRatio: 4 / 3, augerRate: 4, clogged: true
        },
        {
          label: "03", name: "EAST BIN", tierX: 640, tierTop: 230, tierWidth: 320,
          siloX: 810, siloTop: 8, siloBottom: 160, siloWidth: 108, coneBottom: 210, outletY: 223,
          hopperX: 870, hopperTop: 202, panelX: 690, panelY: 270,
          path: [{ x: 810, y: 222 }, { x: 810, y: 230 }, { x: 850, y: 230 }, { x: 864, y: 237 }],
          fill: 53, resistance: 4, targetResistance: 4, driveRatio: 1, augerRate: 3, clogged: true
        }
      ],
      transfers: [
        { label: "A", name: "WEST / MID", leftLane: 0, rightLane: 1, start: { x: 328, y: 346 }, end: { x: 356, y: 282 }, x: 342, y: 314 },
        { label: "B", name: "MID / EAST", leftLane: 1, rightLane: 2, start: { x: 628, y: 282 }, end: { x: 652, y: 226 }, x: 640, y: 254 }
      ]
    }
  ];

  let state;
  let currentLevelNumber = 1;
  let unlockedLevelNumber = 1;
  let frameId = 0;
  let previousTime = 0;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  let audioContext = null;
  let soundEnabled = Boolean(AudioContextConstructor);

  const soundCues = {
    match: [
      { frequency: 660, delay: 0, duration: 0.12, type: "sine", volume: 0.055 },
      { frequency: 880, delay: 0.13, duration: 0.16, type: "sine", volume: 0.055 }
    ],
    progress: [
      { frequency: 440, delay: 0, duration: 0.1, type: "sine", volume: 0.035 }
    ],
    incorrect: [
      { frequency: 230, delay: 0, duration: 0.11, type: "triangle", volume: 0.045 },
      { frequency: 170, delay: 0.12, duration: 0.12, type: "triangle", volume: 0.045 }
    ],
    boost: [
      { frequency: 300, delay: 0, duration: 0.1, type: "triangle", volume: 0.04 },
      { frequency: 390, delay: 0.1, duration: 0.12, type: "triangle", volume: 0.04 }
    ],
    blockage: [
      { frequency: 150, delay: 0, duration: 0.18, type: "square", volume: 0.035 }
    ],
    collision: [
      { frequency: 120, delay: 0, duration: 0.2, type: "sawtooth", volume: 0.065 },
      { frequency: 85, delay: 0.18, duration: 0.24, type: "sawtooth", volume: 0.065 }
    ],
    complete: [
      { frequency: 523, delay: 0, duration: 0.12, type: "sine", volume: 0.05 },
      { frequency: 659, delay: 0.12, duration: 0.12, type: "sine", volume: 0.05 },
      { frequency: 784, delay: 0.24, duration: 0.12, type: "sine", volume: 0.05 },
      { frequency: 1047, delay: 0.36, duration: 0.25, type: "sine", volume: 0.055 }
    ]
  };

  function updateSoundToggle() {
    soundToggle.textContent = soundEnabled ? "SFX ON" : "SFX OFF";
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.setAttribute("aria-label", soundEnabled ? "Disable sound effects" : "Enable sound effects");
  }

  function initializeAudio() {
    if (!soundEnabled || !AudioContextConstructor) return;
    if (!audioContext) audioContext = new AudioContextConstructor();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {
        soundEnabled = false;
        updateSoundToggle();
        liveStatus.textContent = "Audio is unavailable in this browser session; visual feedback remains active.";
      });
    }
  }

  function playCue(name) {
    if (!soundEnabled || !audioContext) return;
    const now = audioContext.currentTime;
    for (const note of soundCues[name]) {
      const start = now + note.delay;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = note.type;
      oscillator.frequency.setValueAtTime(note.frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(note.volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + note.duration + 0.02);
    }
  }

  if (!AudioContextConstructor) {
    soundToggle.disabled = true;
    soundToggle.textContent = "SFX N/A";
    soundToggle.setAttribute("aria-label", "Sound effects are unavailable");
    soundToggle.setAttribute("aria-pressed", "false");
  } else {
    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      updateSoundToggle();
      if (soundEnabled) {
        initializeAudio();
        playCue("match");
      }
    });
  }

  function appendPathSegments(route, points, speedLanes, transferLabel = null) {
    for (let index = 1; index < points.length; index += 1) {
      const start = points[index - 1];
      const end = points[index];
      const length = Math.hypot(end.x - start.x, end.y - start.y);
      if (length > 0) route.push({ start, end, length, speedLanes, transferLabel });
    }
  }

  function buildGrainRoutes(lanes, transfers) {
    return lanes.map((sourceLane, sourceIndex) => {
      const route = [];
      appendPathSegments(route, sourceLane.path, [sourceIndex]);
      let currentPoint = sourceLane.path[sourceLane.path.length - 1];

      for (let tierIndex = sourceIndex; tierIndex < lanes.length; tierIndex += 1) {
        const tier = lanes[tierIndex];
        const beltY = tier.tierTop - 4;
        const beltStartX = tierIndex === sourceIndex ? tier.hopperX : tier.tierX + 12;
        const beltEndX = tier.tierX + tier.tierWidth - 12;

        if (tierIndex === sourceIndex) {
          const hopperSegmentStart = route.length;
          appendPathSegments(route, [
            currentPoint,
            { x: tier.hopperX, y: tier.tierTop + 8 },
            { x: tier.hopperX, y: beltY }
          ], [tierIndex]);
          route[hopperSegmentStart].hopperGate = sourceIndex;
        } else {
          appendPathSegments(route, [currentPoint, { x: beltStartX, y: beltY }], [tierIndex]);
        }

        appendPathSegments(route, [
          { x: beltStartX, y: beltY },
          { x: beltEndX, y: beltY }
        ], [tierIndex]);

        if (tierIndex < lanes.length - 1) {
          const transfer = transfers[tierIndex];
          appendPathSegments(route, [
            { x: beltEndX, y: beltY },
            transfer.start
          ], [tierIndex]);
          appendPathSegments(route, [transfer.start, transfer.end], [transfer.leftLane, transfer.rightLane], transfer.label);
          currentPoint = transfer.end;
        }
      }

      return route;
    });
  }

  function createGrainParticles(routes, pattern) {
    const particles = [];
    const offsets = pattern === "burst"
      ? [0, 0.025, 0.05, 0.075, 0.45, 0.475, 0.5, 0.525, 0.9, 0.925, 0.95, 0.975]
      : Array.from({ length: 8 }, (_, index) => index / 8);

    routes.forEach((route, routeIndex) => {
      const routeLength = route.reduce((total, segment) => total + segment.length, 0);
      offsets.forEach((offset, grain) => {
        let distance = routeLength * offset;
        let segmentIndex = 0;
        while (segmentIndex < route.length - 1 && distance >= route[segmentIndex].length) {
          distance -= route[segmentIndex].length;
          segmentIndex += 1;
        }
        particles.push({ routeIndex, segmentIndex, distance, respawn: 0, grainIndex: grain });
      });
    });

    return particles;
  }

  function speedForSegment(segment) {
    return Math.min(...segment.speedLanes.map((laneIndex) => {
      const lane = state.lanes[laneIndex];
      return conveyorSpeedForResistance(lane.resistance, lane.driveRatio);
    }));
  }

  function grainPosition(particle) {
    const segment = state.grainRoutes[particle.routeIndex][particle.segmentIndex];
    const progress = particle.distance / segment.length;
    return {
      segment,
      x: segment.start.x + (segment.end.x - segment.start.x) * progress,
      y: segment.start.y + (segment.end.y - segment.start.y) * progress,
      angle: Math.atan2(segment.end.y - segment.start.y, segment.end.x - segment.start.x)
    };
  }

  function isClogBlockingGate(lane) {
    return lane.clogged && Math.hypot(lane.clogOffsetX, lane.clogOffsetY) <= 12;
  }

  function grainCollidesWithTransfer(particle, zone) {
    if (particle.routeIndex !== zone.leftLane || particle.respawn > 0) return false;
    const position = grainPosition(particle);
    if (position.segment.transferLabel !== zone.label) return false;

    const distance = Math.hypot(position.x - zone.x, position.y - zone.y);
    return distance <= zone.collisionRadius;
  }

  function updateGrainParticles(delta) {
    for (const particle of state.grains) {
      if (particle.respawn > 0) {
        particle.respawn = Math.max(0, particle.respawn - delta);
        continue;
      }
      const route = state.grainRoutes[particle.routeIndex];
      let remainingTime = delta;
      let transitions = 0;

      while (remainingTime > 0 && transitions <= route.length) {
        const segment = route[particle.segmentIndex];
        const speed = speedForSegment(segment);
        const distanceLeft = segment.length - particle.distance;
        const timeToEnd = distanceLeft / speed;

        if (segment.hopperGate === particle.routeIndex && isClogBlockingGate(state.lanes[particle.routeIndex])) {
          particle.distance = Math.min(segment.length, particle.distance + speed * remainingTime);
          break;
        }

        if (remainingTime < timeToEnd) {
          particle.distance += speed * remainingTime;
          break;
        }

        remainingTime -= timeToEnd;
        if (particle.segmentIndex === route.length - 1) {
          particle.segmentIndex = 0;
          particle.respawn = 0.55;
          particle.distance = 0;
          break;
        }
        particle.segmentIndex += 1;
        particle.distance = 0;
        transitions += 1;
      }
    }
  }

  function drawGrainParticles() {
    for (const particle of state.grains) {
      if (particle.respawn > 0) continue;
      const position = grainPosition(particle);
      const heldAtClog = position.segment.hopperGate === particle.routeIndex &&
        isClogBlockingGate(state.lanes[particle.routeIndex]) &&
        particle.distance >= position.segment.length;
      if (heldAtClog) {
        position.x += (particle.grainIndex % 4 - 1.5) * 3;
        position.y -= Math.floor(particle.grainIndex / 4) * 3;
      }
      const collidedTransfer = position.segment.transferLabel &&
        state.transferZones.find((zone) => zone.label === position.segment.transferLabel && zone.active);

      ctx.save();
      ctx.translate(position.x, position.y);
      ctx.rotate(position.angle);
      ctx.shadowColor = "rgba(242, 183, 94, 0.5)";
      ctx.shadowBlur = 4;
      ctx.fillStyle = collidedTransfer ? "#ff7658" : "#b8792f";
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.4, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f1c36d";
      ctx.beginPath();
      ctx.ellipse(-0.9, -0.65, 2, 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(93, 59, 27, 0.75)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-2.2, 0.5);
      ctx.lineTo(2.2, -0.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  function resetGame() {
    const level = levelDefinitions[currentLevelNumber - 1];
    const targetSpeed = level.targetSpeed || conveyorSpeedForResistance(level.targetResistance);
    const lanes = level.lanes.map((lane) => ({
      ...lane,
      clogged: Boolean(lane.clogged),
      targetResistance: lane.targetResistance || level.targetResistance,
      driveRatio: lane.driveRatio || 1,
      augerRate: lane.augerRate || level.augerRate
    }));
    const grainRoutes = buildGrainRoutes(lanes, level.transfers);
    state = {
      mode: "playing",
      elapsed: 0,
      stableFor: 0,
      score: lanes.filter((lane) =>
        lane.resistance === lane.targetResistance &&
        conveyorSpeedForResistance(lane.resistance, lane.driveRatio) === targetSpeed
      ).length * 100,
      movesRemaining: level.moveBudget,
      flowStarted: false,
      selected: 0,
      tutorialSelected: false,
      tutorialAdjusted: false,
      tutorialMatched: false,
      levelNumber: currentLevelNumber,
      levelName: level.name,
      objective: level.objective,
      completionText: level.completionText,
      victoryTitle: level.victoryTitle,
      moveBudgetFailureText: level.moveBudgetFailureText,
      collisionFailureText: level.collisionFailureText,
      targetSpeed,
      targetStability: level.targetStability,
      moveBudget: level.moveBudget,
      startupGrace: level.startupGrace,
      clogCycleDuration: level.clogCycleDuration,
      clogMovementIntensity: level.clogMovementIntensity,
      speedPhases: level.speedPhases || null,
      currentPhaseIndex: 0,
      completedPhases: 0,
      phaseName: "",
      lanes: lanes.map((lane) => ({
        ...lane,
        clogProgress: 0,
        clogOffsetX: 0,
        clogOffsetY: 0,
        clogPatternName: "STATIC",
        matchScoreAwarded: lane.resistance === lane.targetResistance &&
          conveyorSpeedForResistance(lane.resistance, lane.driveRatio) === targetSpeed,
        feedbackKind: "",
        feedbackUntil: 0,
        blockageSoundPlayed: false
      })),
      grainRoutes,
      grains: createGrainParticles(grainRoutes, level.grainPattern),
      transferZones: level.transfers.map((zone) => ({
        ...zone,
        collisionRadius: 16,
        contactFor: 0,
        active: false,
        mismatch: false,
        cascadeRisk: false
      }))
    };
    if (state.speedPhases) applySpeedPhase(0);
    previousTime = 0;
    message.hidden = true;
    liveStatus.textContent = `${level.name}: ${level.objective} Plan within ${level.moveBudget} adjustments.`;
    shiftLabel.textContent = `MILL 04 · LEVEL ${String(currentLevelNumber).padStart(2, "0")} · ${level.name}`;
    updateHud();
  }

  function applySpeedPhase(phaseIndex) {
    const phase = state.speedPhases[phaseIndex];
    state.currentPhaseIndex = phaseIndex;
    state.phaseName = phase.name;
    state.targetSpeed = phase.targetSpeed;
    state.targetStability = phase.holdDuration;
    state.stableFor = 0;

    state.lanes.forEach((lane, index) => {
      lane.targetResistance = phase.targetResistances[index];
      lane.driveRatio = phase.driveRatios[index];
      lane.augerRate = phase.augerRates[index];
      if (phaseIndex > 0 && index > 0) {
        lane.clogged = true;
        lane.clogProgress = 0;
        lane.blockageSoundPlayed = false;
      }
    });
  }

  function formatTime(seconds) {
    const wholeSeconds = Math.floor(seconds);
    return `${String(Math.floor(wholeSeconds / 60)).padStart(2, "0")}:${String(wholeSeconds % 60).padStart(2, "0")}`;
  }

  function isSafe(lane) {
    return lane.fill >= safeMinimum && lane.fill <= safeMaximum;
  }

  function conveyorSpeedForResistance(resistance, driveRatio = 1) {
    return maxConveyorSpeed / (resistance * driveRatio);
  }

  function isAtTargetSpeed(lane) {
    return conveyorSpeedForResistance(lane.resistance, lane.driveRatio) === state.targetSpeed;
  }

  function isExactCalibration(lane) {
    return lane.resistance === lane.targetResistance && isAtTargetSpeed(lane);
  }

  function isFlowUninterrupted(lane) {
    return state.elapsed > 0 &&
      !lane.clogged &&
      state.lanes.every(isSafe) &&
      !state.transferZones.some((zone) =>
        zone.active &&
        (!isAtTargetSpeed(state.lanes[zone.leftLane]) || !isAtTargetSpeed(state.lanes[zone.rightLane]))
      );
  }

  function isShiftReady() {
    return state.lanes.every((lane) => isAtTargetSpeed(lane) && isSafe(lane) && !lane.clogged);
  }

  function tutorialInstruction() {
    if (!state.tutorialSelected) {
      return "STEP 1 · Select a line. − lowers Ω and speeds it up; + raises Ω and slows it down. Target: R 2 Ω / 120 px/s. Start with 12 moves; only exact matches refund one.";
    }
    if (!state.tutorialAdjusted) {
      return "STEP 1 · Use the highlighted + / − controls. Resistance and conveyor speed update immediately.";
    }
    if (!state.tutorialMatched) {
      return "STEP 2 · Tune to exactly R 2 Ω / 120 px/s. An exact match turns green and refunds 1 move; near-matches do not.";
    }
    if (!state.lanes.every(isAtTargetSpeed)) {
      return "STEP 3 · Exact match confirmed: the green indicator and move refund require an exact speed. Match every line; transfer warnings flag belts that could collide.";
    }
    return "STEP 4 · Transfers are synchronized. Keep all hopper levels safe and hold the exact match for 15 seconds. Moving auger clogs begin in Level 2.";
  }

  function inflowRateForResistance(resistance) {
    return maxInflowRate / resistance;
  }

  function updateHopperClogs(delta) {
    for (const lane of state.lanes) {
      if (!lane.clogged) {
        lane.clogOffsetX = 0;
        lane.clogOffsetY = 0;
        lane.clogPatternName = "CLEAR";
        continue;
      }

      if (state.levelNumber >= 2) {
        const patterns = ["SWEEP", "BOB", "ORBIT"];
        const patternDuration = state.clogCycleDuration;
        const cycle = Math.floor(state.elapsed / patternDuration);
        const phase = (state.elapsed % patternDuration) / patternDuration * Math.PI * 2;
        const intensity = state.clogMovementIntensity;
        lane.clogPatternName = patterns[cycle % patterns.length];
        if (lane.clogPatternName === "SWEEP") {
          lane.clogOffsetX = Math.sin(phase) * 15 * intensity;
          lane.clogOffsetY = 0;
        } else if (lane.clogPatternName === "BOB") {
          lane.clogOffsetX = 0;
          lane.clogOffsetY = Math.sin(phase) * 13 * intensity;
        } else {
          lane.clogOffsetX = Math.cos(phase) * 15 * intensity;
          lane.clogOffsetY = Math.sin(phase) * 9 * intensity;
        }
      }

      const speed = conveyorSpeedForResistance(lane.resistance, lane.driveRatio);
      if (speed <= state.targetSpeed) continue;

      lane.clogProgress += delta * (speed / state.targetSpeed - 1);
      if (lane.clogProgress >= 1.25) {
        lane.clogged = false;
        lane.clogProgress = 1.25;
        liveStatus.textContent = `Line ${lane.label} auger cleared. Return its conveyor to exactly ${state.targetSpeed} px/s.`;
      }
    }
  }

  function updateHud() {
    safeCount.textContent = String(state.lanes.filter(isSafe).length);
    syncCount.textContent = String(state.lanes.filter(isAtTargetSpeed).length);
    stableTimeDisplay.textContent = state.stableFor.toFixed(1).padStart(4, "0");
    stableTargetDisplay.textContent = `${state.targetStability}s`;
    timerDisplay.textContent = formatTime(state.elapsed);
    targetSpeedDisplay.textContent = `${state.targetSpeed} px/s`;
    phaseDisplay.hidden = !state.speedPhases;
    if (state.speedPhases) {
      phaseDisplay.textContent = `PHASE ${state.currentPhaseIndex + 1}/${state.speedPhases.length} · ${state.phaseName}`;
    }
    scoreDisplay.textContent = String(Math.floor(state.score));
    movesLeftDisplay.textContent = String(state.movesRemaining);
    moveBudgetDisplay.textContent = String(state.moveBudget);
    levelObjectiveDisplay.textContent = state.speedPhases
      ? `Phase ${state.currentPhaseIndex + 1}/${state.speedPhases.length} · ${state.objective}`
      : state.objective;
    mouseControls.classList.toggle("tutorial-controls", state.levelNumber === 1);
    mouseControls.classList.toggle("pressure-controls", state.levelNumber === 2);
    mouseControls.classList.toggle("advanced-controls", state.levelNumber === 3);
    tutorialGuide.hidden = state.levelNumber !== 1;
    if (!tutorialGuide.hidden) {
      const instruction = tutorialInstruction();
      if (tutorialGuide.textContent !== instruction) tutorialGuide.textContent = instruction;
    }
    canvas.setAttribute(
      "aria-label",
      `${state.levelName}: terraced grain elevator with three silos, chutes, conveyors, rheostat panels, auger hoppers, and two marked collision zones. Target ${state.targetSpeed} pixels per second; ${state.targetStability}-second safe-flow completion hold; ${state.movesRemaining} of ${state.moveBudget} adjustments remain.`
    );
    const progress = state.speedPhases
      ? Math.min(100, Math.floor(
        (state.completedPhases + state.stableFor / state.targetStability) / state.speedPhases.length * 100
      ))
      : Math.min(100, Math.floor(state.stableFor / state.targetStability * 100));
    levelProgressFill.style.width = `${progress}%`;
    levelProgressValue.textContent = `${progress}%`;
    levelProgressTrack.setAttribute("aria-valuenow", String(progress));
    const activeZone = state.transferZones.find((zone) => zone.active);
    const cascadeZone = state.transferZones.find((zone) => zone.cascadeRisk);
    const mismatchedZones = state.transferZones.filter((zone) =>
      !isAtTargetSpeed(state.lanes[zone.leftLane]) || !isAtTargetSpeed(state.lanes[zone.rightLane])
    );
    const collisionMessage = cascadeZone
      ? { state: "danger", text: `CASCADE WARNING · TRANSFER ${cascadeZone.label}` }
      : activeZone
      ? { state: "danger", text: `COLLISION WARNING · TRANSFER ${activeZone.label}` }
      : mismatchedZones.length
        ? { state: "warning", text: `SPEED MISMATCH · TRANSFER ${mismatchedZones.map((zone) => zone.label).join(", ")}` }
        : { state: "clear", text: "TRANSFER COLLISIONS CLEAR" };
    if (collisionStatus.textContent !== collisionMessage.text) collisionStatus.textContent = collisionMessage.text;
    if (collisionStatus.dataset.state !== collisionMessage.state) collisionStatus.dataset.state = collisionMessage.state;
    state.lanes.forEach((lane, index) => {
      const selectButton = document.querySelector(`#select-line-${index}`);
      const resistanceReadout = document.querySelector(`#resistance-readout-${index}`);
      const speedReadout = document.querySelector(`#speed-readout-${index}`);
      selectButton.setAttribute("aria-pressed", String(index === state.selected));
      selectButton.disabled = state.mode !== "playing";
      resistanceReadout.textContent = `R ${lane.resistance} Ω`;
      const speed = Math.round(conveyorSpeedForResistance(lane.resistance, lane.driveRatio));
      speedReadout.textContent = `${speed} px/s`;
      speedReadout.dataset.speedMatch = String(isAtTargetSpeed(lane));
      targetReadouts[index].textContent = `TARGET R ${lane.targetResistance} Ω · ${state.targetSpeed} px/s`;
      mouseControls.querySelector(`[data-lane-adjust="${index}"][data-direction="-1"]`).disabled =
        state.mode !== "playing" || state.movesRemaining === 0 || lane.resistance === minResistance;
      mouseControls.querySelector(`[data-lane-adjust="${index}"][data-direction="1"]`).disabled =
        state.mode !== "playing" || state.movesRemaining === 0 || lane.resistance === maxResistance;
    });
    document.querySelectorAll("[data-level-select]").forEach((button) => {
      const levelNumber = Number(button.dataset.levelSelect);
      button.disabled = levelNumber > unlockedLevelNumber;
      button.setAttribute("aria-pressed", String(levelNumber === state.levelNumber));
      button.setAttribute("aria-label", levelNumber > unlockedLevelNumber
        ? `Level ${levelNumber} locked`
        : `Select Level ${levelNumber}${levelNumber === state.levelNumber ? ", current level" : ""}`);
    });
  }

  function finish(kicker, title, copy, status) {
    state.mode = "finished";
    const completed = kicker === "LEVEL COMPLETE";
    if (completed) {
      unlockedLevelNumber = Math.max(unlockedLevelNumber, Math.min(levelDefinitions.length, state.levelNumber + 1));
    }
    message.dataset.outcome = completed
      ? "success"
      : kicker === "TRANSFER JAM" ? "collision" : "failure";
    messageKicker.textContent = kicker;
    messageTitle.textContent = completed ? state.victoryTitle : title;
    messageCopy.textContent = copy;
    restartLabel.textContent = completed && state.levelNumber === levelDefinitions.length
      ? `Replay Level ${state.levelNumber}`
      : `Retry Level ${state.levelNumber}`;
    nextLevelLabel.textContent = `Continue to Level ${state.levelNumber + 1}`;
    nextLevelButton.hidden = !completed || state.levelNumber >= levelDefinitions.length;
    liveStatus.textContent = status;
    message.hidden = false;
    if (completed) playCue("complete");
    updateHud();
  }

  function selectLane(index) {
    if (state.mode !== "playing" || index < 0 || index >= state.lanes.length) return;
    initializeAudio();
    state.selected = index;
    if (state.levelNumber === 1) state.tutorialSelected = true;
    const lane = state.lanes[index];
    const speed = Math.round(conveyorSpeedForResistance(lane.resistance, lane.driveRatio));
    liveStatus.textContent = `Line ${lane.label} selected · ${lane.name} · R ${lane.resistance} Ω · ${speed} px/s${speed === state.targetSpeed ? " · MATCH" : ` · TARGET ${state.targetSpeed} PX/S`}.`;
    updateHud();
  }

  function adjustResistance(direction) {
    if (state.mode !== "playing") return;
    if (state.movesRemaining === 0) {
      liveStatus.textContent = "No rheostat adjustments remain. Reset to retry this level.";
      return;
    }
    const lane = state.lanes[state.selected];
    const nextResistance = Math.max(minResistance, Math.min(maxResistance, lane.resistance + direction));
    if (nextResistance === lane.resistance) return;
    const previousSpeed = conveyorSpeedForResistance(lane.resistance, lane.driveRatio);
    initializeAudio();
    if (state.levelNumber === 1) {
      state.tutorialSelected = true;
      state.tutorialAdjusted = true;
    }
    lane.resistance = nextResistance;
    state.movesRemaining -= 1;
    state.stableFor = 0;
    const exactMatch = isExactCalibration(lane);
    const moveRefunded = exactMatch &&
      (state.levelNumber !== 3 || isFlowUninterrupted(lane));
    if (exactMatch && state.levelNumber === 1) state.tutorialMatched = true;
    if (moveRefunded) state.movesRemaining = Math.min(state.moveBudget, state.movesRemaining + 1);
    const speed = Math.round(conveyorSpeedForResistance(lane.resistance, lane.driveRatio));
    const feedbackKind = exactMatch
      ? "match"
      : lane.clogged && speed > state.targetSpeed
        ? "boost"
        : Math.abs(speed - state.targetSpeed) < Math.abs(previousSpeed - state.targetSpeed)
          ? "progress"
          : "incorrect";
    lane.feedbackKind = feedbackKind;
    lane.feedbackUntil = state.elapsed + 2.5;
    if (exactMatch && !lane.matchScoreAwarded) {
      state.score += 100;
      lane.matchScoreAwarded = true;
    }
    if (lane.clogged && !lane.blockageSoundPlayed) {
      playCue("blockage");
      lane.blockageSoundPlayed = true;
    } else {
      playCue(feedbackKind);
    }
    const directionText = direction > 0 ? "slowed" : "sped up";
    const clogHint = lane.clogged
      ? speed > state.targetSpeed ? " · CLEARING AUGER" : exactMatch ? " · AUGER STILL CLOGGED" : ` · BOOST ABOVE ${state.targetSpeed} PX/S TO CLEAR AUGER`
      : speed === state.targetSpeed ? " · MATCH" : ` · target is ${state.targetSpeed} px/s`;
    const refundHint = moveRefunded
      ? " · EXACT R + SPEED: MOVE REFUNDED"
      : exactMatch && state.levelNumber === 3 ? " · FLOW NOT CLEAR: NO REFUND" : "";
    const feedbackHint = feedbackKind === "incorrect"
      ? " · OFF TARGET"
      : feedbackKind === "progress" ? " · CLOSER TO TARGET" : feedbackKind === "boost" ? " · AUGER BOOST" : "";
    if (state.movesRemaining === 0) {
      finish(
        "LEVEL FAILED",
        `Level ${state.levelNumber} move budget exhausted.`,
        state.moveBudgetFailureText,
        "Move budget exhausted. Reset and plan your rheostat adjustments."
      );
      return;
    }
    liveStatus.textContent = `Line ${lane.label} resistance ${direction > 0 ? "increased" : "decreased"} to ${lane.resistance} Ω · conveyor ${directionText} to ${speed} px/s${clogHint}${refundHint}${feedbackHint} · ${state.movesRemaining} moves left.`;
    updateHud();
  }

  function update(delta) {
    if (state.mode !== "playing") return;
    state.elapsed += delta;
    updateHopperClogs(delta);
    updateGrainParticles(delta);
    if (state.elapsed < state.startupGrace) {
      updateHud();
      return;
    }
    if (!state.flowStarted) {
      state.flowStarted = true;
      const cloggedLane = state.lanes.find((lane) => lane.clogged);
      liveStatus.textContent = cloggedLane
        ? `Feed is live. Clear line ${cloggedLane.label}'s auger with a brief speed boost, then match every belt to ${state.targetSpeed} px/s.`
        : `Feed is live. Match every conveyor to exactly ${state.targetSpeed} px/s to clear the transfers.`;
    }

    let activeCollision = null;
    for (const zone of state.transferZones) {
      const leftMatches = isAtTargetSpeed(state.lanes[zone.leftLane]);
      const rightMatches = isAtTargetSpeed(state.lanes[zone.rightLane]);
      zone.mismatch = !leftMatches || !rightMatches;
      const upstreamCollision = state.levelNumber === 3 && zone.label === "B" &&
        state.transferZones.some((upstream) => upstream.label === "A" && upstream.active);
      zone.cascadeRisk = Boolean(upstreamCollision && zone.mismatch);

      if (zone.mismatch && !zone.active) {
        const grainCollision = state.grains.some((particle) => grainCollidesWithTransfer(particle, zone));
        if (grainCollision || zone.cascadeRisk) {
          zone.active = true;
          zone.contactFor = 0;
          playCue("collision");
          liveStatus.textContent = zone.cascadeRisk
            ? `Collision at transfer A is cascading into transfer B. Synchronize all three lines immediately.`
            : `Grain collision at transfer ${zone.label}. Match both conveyor speeds to exactly ${state.targetSpeed} px/s.`;
        }
      }

      if (zone.active && zone.mismatch) {
        zone.contactFor += delta;
        activeCollision = zone;
      } else {
        if (zone.active && !zone.mismatch) liveStatus.textContent = `Transfer ${zone.label} cleared. Both belts match ${state.targetSpeed} px/s.`;
        zone.active = false;
        zone.contactFor = 0;
      }
    }

    if (activeCollision) {
      state.stableFor = 0;
      if (activeCollision.contactFor >= 2.5) {
        finish(
          "TRANSFER JAM",
          `Critical grain collision at transfer ${activeCollision.label}.`,
          state.collisionFailureText
            .replace("{transfer}", activeCollision.label)
            .replace("{speed}", String(state.targetSpeed))
            .replace("{phase}", state.phaseName || state.levelName),
          `Transfer ${activeCollision.label} jammed because its conveyor speeds did not match exactly.`
        );
        updateHud();
        return;
      }
    }
    let failedLane = null;

    for (const lane of state.lanes) {
      const rate = inflowRateForResistance(lane.resistance) - (lane.clogged ? 0 : lane.augerRate);
      lane.fill += rate * delta;
      if (lane.fill <= 0 || lane.fill >= 100) {
        lane.fill = Math.max(0, Math.min(100, lane.fill));
        failedLane = lane;
        break;
      }
    }

    if (failedLane) {
      const overflow = failedLane.fill >= 100;
      finish(
        "LEVEL FAILED",
        overflow ? "Hopper overflow." : "Auger starved.",
        `${state.levelName}: line ${failedLane.label} ${overflow ? "overflowed" : "ran dry"}. Keep every hopper in its safe range while completing the level objective.`,
        overflow ? `Line ${failedLane.label} overflowed. Reset and balance the rheostats.` : `Line ${failedLane.label} ran dry. Reset and balance the rheostats.`
      );
      updateHud();
      return;
    }

    const balanced = !activeCollision && isShiftReady();
    if (balanced) {
      state.stableFor += delta;
      state.score += delta * 10;
    } else {
      state.stableFor = 0;
    }
    updateHud();

    if (state.stableFor >= state.targetStability) {
      if (state.speedPhases && state.currentPhaseIndex < state.speedPhases.length - 1) {
        state.completedPhases = state.currentPhaseIndex + 1;
        state.score += 250;
        applySpeedPhase(state.currentPhaseIndex + 1);
        playCue("progress");
        liveStatus.textContent = `Phase ${state.currentPhaseIndex} complete. New requirement: ${state.targetSpeed} px/s. Rebalance every line and clear both augers.`;
        updateHud();
        return;
      }
      if (state.speedPhases) state.completedPhases = state.speedPhases.length;
      state.score += 500;
      finish(
        "LEVEL COMPLETE",
        "Speed synchronized.",
        state.completionText,
        `Level ${state.levelNumber} complete. ${state.completionText}`
      );
    }
  }

  function path(points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      ctx.lineTo(points[index].x, points[index].y);
    }
  }

  function roundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, world.height);
    sky.addColorStop(0, "#1c2a2a");
    sky.addColorStop(0.55, "#374039");
    sky.addColorStop(1, "#202923");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, world.width, world.height);

    const lampGlow = ctx.createRadialGradient(492, 66, 2, 492, 66, 350);
    lampGlow.addColorStop(0, "rgba(255, 214, 137, 0.13)");
    lampGlow.addColorStop(1, "rgba(255, 214, 137, 0)");
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, 0, world.width, 390);

    ctx.fillStyle = "rgba(15, 24, 21, 0.48)";
    ctx.beginPath();
    ctx.moveTo(0, 283);
    ctx.lineTo(0, 218);
    ctx.lineTo(92, 178);
    ctx.lineTo(92, 255);
    ctx.lineTo(275, 255);
    ctx.lineTo(275, 196);
    ctx.lineTo(357, 196);
    ctx.lineTo(357, 230);
    ctx.lineTo(635, 230);
    ctx.lineTo(635, 184);
    ctx.lineTo(708, 184);
    ctx.lineTo(708, 211);
    ctx.lineTo(960, 211);
    ctx.lineTo(960, 306);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(225, 194, 129, 0.2)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 45);
    ctx.lineTo(world.width, 45);
    ctx.moveTo(52, 45);
    ctx.lineTo(52, 146);
    ctx.moveTo(906, 45);
    ctx.lineTo(906, 174);
    ctx.stroke();

    for (const particle of dust) {
      const drift = (time * 0.008 + particle.phase) % 70;
      ctx.globalAlpha = 0.12 + ((Math.sin(time * 0.001 + particle.phase) + 1) * 0.08);
      ctx.fillStyle = "#f4d18e";
      ctx.fillRect(particle.x + drift * 0.16, (particle.y + drift) % world.height, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#171e1a";
    ctx.fillRect(0, 522, world.width, 18);
    ctx.fillStyle = "rgba(216, 180, 112, 0.18)";
    ctx.fillRect(0, 522, world.width, 2);
  }

  function drawTerraces() {
    const tiers = state.lanes.map((lane) => ({
      x: lane.tierX,
      y: lane.tierTop,
      width: lane.tierWidth
    }));

    for (const tier of tiers) {
      const face = ctx.createLinearGradient(0, tier.y, 0, world.height);
      face.addColorStop(0, "#596057");
      face.addColorStop(0.12, "#424a42");
      face.addColorStop(1, "#303831");
      ctx.fillStyle = face;
      ctx.fillRect(tier.x, tier.y, tier.width, world.height - tier.y);

      ctx.fillStyle = "#858672";
      ctx.fillRect(tier.x, tier.y, tier.width, 8);
      ctx.fillStyle = "#b5a579";
      ctx.fillRect(tier.x, tier.y, tier.width, 2);
      ctx.fillStyle = "rgba(11, 17, 14, 0.28)";
      ctx.fillRect(tier.x, tier.y + 11, tier.width, 3);

      for (let x = tier.x + 14; x < tier.x + tier.width; x += 38) {
        ctx.fillStyle = "rgba(15, 23, 18, 0.2)";
        ctx.fillRect(x, tier.y + 20, 1, world.height - tier.y - 20);
      }
      for (let y = tier.y + 22; y < world.height - 10; y += 43) {
        ctx.fillStyle = "rgba(201, 199, 171, 0.08)";
        ctx.fillRect(tier.x + 8, y, tier.width - 16, 1);
      }

      ctx.fillStyle = "rgba(20, 27, 21, 0.46)";
      ctx.fillRect(tier.x + 12, tier.y + 15, 4, world.height - tier.y - 18);
      ctx.fillRect(tier.x + tier.width - 16, tier.y + 15, 4, world.height - tier.y - 18);
    }

    ctx.fillStyle = "#737665";
    ctx.fillRect(0, 519, world.width, 4);
    ctx.fillStyle = "rgba(221, 193, 139, 0.16)";
    for (let x = 14; x < world.width; x += 46) ctx.fillRect(x, 506, 1, 13);
  }

  function drawSilo(lane, time) {
    const left = lane.siloX - lane.siloWidth / 2;
    const top = lane.siloTop;
    const bottom = lane.siloBottom;
    const bodyGradient = ctx.createLinearGradient(left, 0, left + lane.siloWidth, 0);
    bodyGradient.addColorStop(0, "#48585a");
    bodyGradient.addColorStop(0.16, "#9aa49a");
    bodyGradient.addColorStop(0.43, "#6f7a73");
    bodyGradient.addColorStop(0.74, "#4f5c5b");
    bodyGradient.addColorStop(1, "#39494a");

    ctx.fillStyle = "rgba(12, 18, 16, 0.35)";
    ctx.fillRect(left - 8, bottom - 2, lane.siloWidth + 16, 13);

    ctx.fillStyle = bodyGradient;
    ctx.fillRect(left, top + 15, lane.siloWidth, bottom - top - 15);
    ctx.beginPath();
    ctx.ellipse(lane.siloX, top + 15, lane.siloWidth / 2, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(lane.siloX, bottom, lane.siloWidth / 2, 12, 0, 0, Math.PI);
    ctx.fillStyle = "#475553";
    ctx.fill();

    ctx.strokeStyle = "rgba(218, 223, 199, 0.28)";
    ctx.lineWidth = 2;
    for (const rib of [-0.32, 0, 0.32]) {
      ctx.beginPath();
      ctx.moveTo(lane.siloX + lane.siloWidth * rib, top + 17);
      ctx.lineTo(lane.siloX + lane.siloWidth * rib, bottom - 4);
      ctx.stroke();
    }

    for (const y of [top + 46, bottom - 20]) {
      ctx.fillStyle = "#303d3b";
      ctx.fillRect(left - 2, y, lane.siloWidth + 4, 7);
      ctx.fillStyle = "#c0ad7a";
      ctx.fillRect(left - 2, y, lane.siloWidth + 4, 2);
    }

    ctx.fillStyle = "#273331";
    ctx.fillRect(lane.siloX - 29, top + 72, 58, 25);
    ctx.fillStyle = "#e3d2a4";
    ctx.textAlign = "center";
    ctx.font = '600 10px Consolas, "Courier New", monospace';
    ctx.fillText(`BIN ${lane.label}`, lane.siloX, top + 88);

    ctx.fillStyle = "#7a806e";
    ctx.beginPath();
    ctx.moveTo(lane.siloX - 35, bottom - 2);
    ctx.lineTo(lane.siloX + 35, bottom - 2);
    ctx.lineTo(lane.siloX + 17, lane.coneBottom);
    ctx.lineTo(lane.siloX - 17, lane.coneBottom);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c0ad7a";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#4a5751";
    ctx.fillRect(lane.siloX - 9, lane.coneBottom - 1, 18, lane.outletY - lane.coneBottom + 5);
    ctx.fillStyle = "#c0ad7a";
    ctx.fillRect(lane.siloX - 12, lane.outletY, 24, 4);

    ctx.fillStyle = "rgba(244, 183, 94, 0.56)";
    ctx.beginPath();
    ctx.arc(lane.siloX + 37, top + 32, 3 + Math.sin(time * 0.002 + Number(lane.label)) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawConveyor(lane, time) {
    const x = lane.tierX + 12;
    const y = lane.tierTop - 8;
    const width = lane.tierWidth - 24;
    const conveyorSpeed = conveyorSpeedForResistance(lane.resistance, lane.driveRatio);
    ctx.fillStyle = "#202a27";
    ctx.fillRect(x, y, width, 15);
    ctx.fillStyle = "#9c997e";
    ctx.fillRect(x, y, width, 2);
    ctx.fillStyle = "#697166";
    ctx.fillRect(x + 2, y + 3, width - 4, 7);
    ctx.fillStyle = "#232d29";
    ctx.fillRect(x + 4, y + 10, width - 8, 3);

    ctx.strokeStyle = "rgba(214, 194, 146, 0.42)";
    ctx.lineWidth = 1;
    for (let rollerX = x + 12; rollerX < x + width - 5; rollerX += 27) {
      ctx.beginPath();
      ctx.arc(rollerX, y + 14, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#313a34";
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, y + 2, width - 8, 8);
    ctx.clip();
    ctx.strokeStyle = "rgba(227, 210, 160, 0.36)";
    ctx.lineWidth = 1;
    const offset = (time * conveyorSpeed / 1000 * 0.4) % 24;
    for (let stripeX = x - 24 + offset; stripeX < x + width; stripeX += 24) {
      ctx.beginPath();
      ctx.moveTo(stripeX, y + 2);
      ctx.lineTo(stripeX + 8, y + 10);
      ctx.stroke();
    }
    ctx.restore();

  }

  function drawTransferBelt(zone) {
    const points = [zone.start, zone.end];
    path(points);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#202a27";
    ctx.lineWidth = 19;
    ctx.stroke();
    path(points);
    ctx.strokeStyle = "#a19c7d";
    ctx.lineWidth = 14;
    ctx.stroke();
    path(points);
    ctx.strokeStyle = "#3b4740";
    ctx.lineWidth = 9;
    ctx.stroke();
    path(points);
    ctx.strokeStyle = "rgba(227, 210, 160, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const dx = zone.end.x - zone.start.x;
    const dy = zone.end.y - zone.start.y;
    ctx.strokeStyle = "rgba(222, 209, 166, 0.52)";
    ctx.lineWidth = 1;
    for (let roller = 0; roller <= 4; roller += 1) {
      const amount = roller / 4;
      const x = zone.start.x + dx * amount;
      const y = zone.start.y + dy * amount;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#343e37";
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(zone.end.x - 3, zone.end.y + 4);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = "#e7c77f";
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-2, -4);
    ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.lineCap = "butt";
  }

  function drawCollisionZone(zone, time) {
    const color = zone.active ? "#ff7658" : zone.cascadeRisk ? "#ff9878" : zone.mismatch ? "#e4bd70" : "#a4d184";
    const pulse = zone.active ? 2 + Math.sin(time * 0.012) * 2 : 0;

    ctx.save();
    ctx.fillStyle = zone.active
      ? "rgba(255, 91, 61, 0.22)"
      : zone.cascadeRisk ? "rgba(255, 152, 120, 0.2)"
        : zone.mismatch ? "rgba(228, 189, 112, 0.13)" : "rgba(164, 209, 132, 0.1)";
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 15 + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = zone.active ? 2.5 : 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 20 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(19, 26, 21, 0.94)";
    roundedRect(zone.x - 38, zone.y - 34, 76, 11, 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.font = '600 6px Consolas, "Courier New", monospace';
    ctx.fillText(zone.cascadeRisk ? `CASCADE ${zone.label}` : `COLLISION ${zone.label}`, zone.x, zone.y - 26);

    ctx.fillStyle = zone.active ? "#ffd9b1" : "#d7d2bb";
    ctx.font = '500 6px Consolas, "Courier New", monospace';
    ctx.fillText(zone.active ? `JAM ${zone.contactFor.toFixed(1)}s` : zone.cascadeRisk ? "CASCADE" : zone.mismatch ? "ARMED" : "CLEAR", zone.x, zone.y + 2);
    ctx.restore();
  }

  function drawChute(lane) {
    path(lane.path);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#27312e";
    ctx.lineWidth = 18;
    ctx.stroke();
    path(lane.path);
    ctx.strokeStyle = "#9a9b82";
    ctx.lineWidth = 12;
    ctx.stroke();
    path(lane.path);
    ctx.strokeStyle = "#4b5a53";
    ctx.lineWidth = 7;
    ctx.stroke();
    path(lane.path);
    ctx.strokeStyle = "rgba(230, 187, 105, 0.48)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineCap = "butt";

  }

  function drawHopper(lane, time) {
    const topY = lane.hopperTop;
    const bottomY = lane.tierTop - 2;
    const topWidth = 58;
    const bottomWidth = 24;
    const height = bottomY - topY;
    const topLeft = lane.hopperX - topWidth / 2;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(topLeft + 4, topY + 2);
    ctx.lineTo(topLeft + topWidth - 4, topY + 2);
    ctx.lineTo(lane.hopperX + bottomWidth / 2, bottomY - 2);
    ctx.lineTo(lane.hopperX - bottomWidth / 2, bottomY - 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "#34423c";
    ctx.fillRect(topLeft, topY, topWidth, height);
    const fillHeight = Math.max(0, Math.min(height, height * lane.fill / 100));
    const fillTop = bottomY - fillHeight;
    const fillColor = isSafe(lane) ? "#c3974f" : "#d37d49";
    ctx.fillStyle = fillColor;
    ctx.fillRect(topLeft, fillTop, topWidth, fillHeight + 3);
    ctx.fillStyle = "rgba(251, 218, 144, 0.26)";
    for (let grain = 0; grain < 9; grain += 1) {
      const grainX = topLeft + 7 + ((grain * 13 + Math.floor(time * 0.015)) % (topWidth - 14));
      const grainY = fillTop + 4 + (grain * 5) % Math.max(5, fillHeight);
      if (grainY < bottomY - 1) ctx.fillRect(grainX, grainY, 2, 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(topLeft, topY);
    ctx.lineTo(topLeft + topWidth, topY);
    ctx.lineTo(lane.hopperX + bottomWidth / 2, bottomY);
    ctx.lineTo(lane.hopperX - bottomWidth / 2, bottomY);
    ctx.closePath();
    ctx.fillStyle = "rgba(163, 173, 151, 0.15)";
    ctx.fill();
    ctx.strokeStyle = "#c2b58b";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#d2c49b";
    ctx.font = '600 8px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillText(`${Math.round(lane.fill)}%`, lane.hopperX, topY - 5);

    const augerY = lane.tierTop + 8;
    ctx.fillStyle = "#252e29";
    ctx.fillRect(lane.hopperX - 36, augerY - 4, 72, 9);
    ctx.strokeStyle = "#a9aa8e";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lane.hopperX - 31, augerY);
    ctx.lineTo(lane.hopperX + 31, augerY);
    ctx.stroke();
    for (let turn = 0; turn < 6; turn += 1) {
      const spiralX = lane.hopperX - 26 + turn * 10 + Math.sin(time * 0.006 + turn) * 2;
      ctx.beginPath();
      ctx.ellipse(spiralX, augerY, 4.5, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (lane.clogged) {
      const clogX = lane.hopperX + lane.clogOffsetX;
      const clogY = augerY + lane.clogOffsetY;
      ctx.save();
      ctx.translate(clogX, clogY);
      ctx.rotate(Math.sin(time * 0.003) * 0.16);
      ctx.shadowColor = "#ff7658";
      ctx.shadowBlur = 5 + (Math.sin(time * 0.012) + 1) * 3;
      ctx.fillStyle = "#9c4e35";
      roundedRect(-10, -7, 20, 14, 3);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#f0b765";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -3);
      ctx.lineTo(6, 3);
      ctx.moveTo(6, -3);
      ctx.lineTo(-6, 3);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#f0b765";
      ctx.font = '600 6px Consolas, "Courier New", monospace';
      ctx.fillText(`CLEAR ${Math.floor(lane.clogProgress / 1.25 * 100)}%`, lane.hopperX, augerY + 17);
    }
    ctx.fillStyle = "#c2b58b";
    ctx.beginPath();
    ctx.arc(lane.hopperX - 34, augerY, 4, 0, Math.PI * 2);
    ctx.arc(lane.hopperX + 34, augerY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRheostat(lane, index, time) {
    const x = lane.panelX;
    const y = lane.panelY;
    const width = 154;
    const height = 91;
    const selected = index === state.selected;
    const feedbackActive = lane.feedbackUntil > state.elapsed;
    const feedbackColors = {
      match: "#a4d184",
      progress: "#f0c46e",
      incorrect: "#ff7658",
      boost: "#e7a75d"
    };
    const feedbackLabels = {
      match: "SYNC OK",
      progress: "CLOSER",
      incorrect: "OFF TARGET",
      boost: "CLEARING"
    };
    const feedbackColor = feedbackColors[lane.feedbackKind];

    ctx.save();
    roundedRect(x + 3, y + 4, width, height, 5);
    ctx.fillStyle = "rgba(11, 16, 13, 0.42)";
    ctx.fill();
    roundedRect(x, y, width, height, 5);
    ctx.fillStyle = selected ? "#343e33" : "#2b342e";
    ctx.fill();
    ctx.strokeStyle = feedbackActive ? feedbackColor : selected ? "#e5b35e" : "#697264";
    ctx.lineWidth = selected ? 2 : 1;
    ctx.shadowColor = feedbackActive ? feedbackColor : "transparent";
    ctx.shadowBlur = feedbackActive ? 12 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = selected ? "#f1c36d" : "#b5b8a2";
    ctx.textAlign = "left";
    ctx.font = '600 8px Consolas, "Courier New", monospace';
    ctx.fillText(`RHEOSTAT ${lane.label}`, x + 10, y + 14);

    ctx.fillStyle = "#171f1b";
    ctx.fillRect(x + 10, y + 22, 66, 19);
    ctx.fillStyle = "#d4cda9";
    ctx.font = '500 10px Consolas, "Courier New", monospace';
    ctx.fillText(`R ${lane.resistance} Ω`, x + 16, y + 35);

    const ledColor = isAtTargetSpeed(lane) ? "#a4d184" : "#e5a455";
    ctx.fillStyle = "#161d19";
    ctx.beginPath();
    ctx.arc(x + 89, y + 31, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ledColor;
    ctx.shadowColor = ledColor;
    ctx.shadowBlur = selected ? 8 : 3;
    ctx.beginPath();
    ctx.arc(x + 89, y + 31, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    const dialX = x + 77;
    const dialY = y + 66;
    ctx.fillStyle = "#1a211d";
    ctx.beginPath();
    ctx.arc(dialX, dialY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#777b68";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(dialX, dialY, 14, 0, Math.PI * 2);
    ctx.stroke();
    const resistanceIndex = lane.resistance - minResistance;
    for (let mark = 0; mark <= maxResistance - minResistance; mark += 1) {
      const angle = -Math.PI * 0.75 + mark * Math.PI * 0.5;
      ctx.strokeStyle = mark <= resistanceIndex ? "#e1b45f" : "#687064";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dialX + Math.cos(angle) * 20, dialY + Math.sin(angle) * 20);
      ctx.lineTo(dialX + Math.cos(angle) * 23, dialY + Math.sin(angle) * 23);
      ctx.stroke();
    }
    const needleAngle = -Math.PI * 0.75 + resistanceIndex * Math.PI * 0.5;
    ctx.strokeStyle = "#f4c66e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + Math.cos(needleAngle) * 11, dialY + Math.sin(needleAngle) * 11);
    ctx.stroke();
    ctx.fillStyle = "#e9c36e";
    ctx.beginPath();
    ctx.arc(dialX, dialY, 2.5, 0, Math.PI * 2);
    ctx.fill();

    const buttonY = y + 55;
    roundedRect(x + 12, buttonY, 30, 25, 3);
    ctx.fillStyle = "#424b40";
    ctx.fill();
    ctx.strokeStyle = "#818471";
    ctx.stroke();
    ctx.fillStyle = "#f1eee0";
    ctx.textAlign = "center";
    ctx.font = '600 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText("−", x + 27, buttonY + 18);

    roundedRect(x + 112, buttonY, 30, 25, 3);
    ctx.fillStyle = "#424b40";
    ctx.fill();
    ctx.strokeStyle = "#818471";
    ctx.stroke();
    ctx.fillStyle = "#f1eee0";
    ctx.fillText("+", x + 127, buttonY + 18);

    ctx.font = '500 6px Consolas, "Courier New", monospace';
    ctx.fillStyle = feedbackActive
      ? feedbackColor
      : lane.clogged ? "#f0a36a" : "#9da28d";
    ctx.fillText(feedbackActive
      ? feedbackLabels[lane.feedbackKind]
      : lane.clogged
        ? state.levelNumber >= 2 ? `CLOG ${lane.clogPatternName}` : "AUGER CLOG"
        : "AUGER ON", x + 122, y + 14);
    ctx.restore();

    if (selected) {
      ctx.fillStyle = "#e8c071";
      ctx.textAlign = "left";
      ctx.font = '600 8px Consolas, "Courier New", monospace';
      ctx.fillText("ACTIVE", x + 7, y - 5 + Math.sin(time * 0.004) * 0.5);
    }
  }

  function drawWarning(lane, time) {
    if (isSafe(lane)) return;
    const alpha = 0.65 + Math.sin(time * 0.01) * 0.25;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = lane.fill > safeMaximum ? "#ef9b5b" : "#e8c466";
    ctx.textAlign = "center";
    ctx.font = '600 7px Consolas, "Courier New", monospace';
    ctx.fillText(lane.fill > safeMaximum ? "HIGH" : "LOW", lane.hopperX, lane.hopperTop + 10);
    ctx.globalAlpha = 1;
  }

  function drawPause() {
    ctx.fillStyle = "rgba(12, 17, 13, 0.66)";
    ctx.fillRect(0, 0, world.width, world.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f4ebd0";
    ctx.font = '600 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText("LEVEL PAUSED", world.width / 2, world.height / 2);
    ctx.fillStyle = "#d1b878";
    ctx.font = '12px Consolas, "Courier New", monospace';
    ctx.fillText("PRESS SPACE TO RESUME", world.width / 2, world.height / 2 + 25);
  }

  function draw(time) {
    const scale = Math.min(canvas.width / world.width, canvas.height / world.height);
    const offsetX = (canvas.width - world.width * scale) / 2;
    const offsetY = (canvas.height - world.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    drawBackground(time);
    drawTerraces();
    for (const lane of state.lanes) drawSilo(lane, time);
    for (const lane of state.lanes) drawConveyor(lane, time);
    for (const zone of state.transferZones) drawTransferBelt(zone);
    for (const lane of state.lanes) drawChute(lane);
    drawGrainParticles();
    for (const zone of state.transferZones) drawCollisionZone(zone, time);
    for (const lane of state.lanes) drawHopper(lane, time);
    state.lanes.forEach((lane, index) => drawRheostat(lane, index, time));
    for (const lane of state.lanes) drawWarning(lane, time);
    if (state.mode === "paused") drawPause();
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
  }

  function frame(time) {
    const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.04) : 0;
    previousTime = time;
    if (state.mode === "playing") update(delta);
    draw(state.elapsed * 1000);
    frameId = window.requestAnimationFrame(frame);
  }

  function adjustPanelAt(event) {
    if (state.mode !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / world.width, rect.height / world.height);
    const offsetX = (rect.width - world.width * scale) / 2;
    const offsetY = (rect.height - world.height * scale) / 2;
    const x = (event.clientX - rect.left - offsetX) / scale;
    const y = (event.clientY - rect.top - offsetY) / scale;

    const laneIndex = state.lanes.findIndex((lane) =>
      x >= lane.panelX && x <= lane.panelX + 154 && y >= lane.panelY && y <= lane.panelY + 91
    );
    if (laneIndex < 0) return;
    selectLane(laneIndex);
    const lane = state.lanes[laneIndex];
    if (x < lane.panelX + 48) adjustResistance(-1);
    else if (x > lane.panelX + 105) adjustResistance(1);
  }

  function selectLevel(levelNumber) {
    if (levelNumber < 1 || levelNumber > unlockedLevelNumber) return;
    currentLevelNumber = levelNumber;
    resetGame();
  }

  document.querySelectorAll("[data-level-select]").forEach((button) => {
    button.addEventListener("click", () => selectLevel(Number(button.dataset.levelSelect)));
  });

  mouseControls.addEventListener("click", (event) => {
    const selectButton = event.target.closest("[data-lane-select]");
    if (selectButton) {
      selectLane(Number(selectButton.dataset.laneSelect));
      return;
    }

    const adjustButton = event.target.closest("[data-lane-adjust]");
    if (!adjustButton || state.mode !== "playing") return;
    selectLane(Number(adjustButton.dataset.laneAdjust));
    adjustResistance(Number(adjustButton.dataset.direction));
  });

  function togglePause() {
    if (state.mode === "playing") {
      state.mode = "paused";
      liveStatus.textContent = "Level paused. Press Space to resume.";
      updateHud();
    } else if (state.mode === "paused") {
      state.mode = "playing";
      liveStatus.textContent = "Level resumed. Keep the three hoppers in the green.";
      previousTime = 0;
      updateHud();
    }
  }

  window.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
    if (event.code === "KeyR") {
      resetGame();
      return;
    }
    if (event.code === "Space" && !event.repeat) {
      togglePause();
      return;
    }
    if (state.mode !== "playing") return;

    const lineKeys = { Digit1: 0, Numpad1: 0, Digit2: 1, Numpad2: 1, Digit3: 2, Numpad3: 2 };
    if (Object.prototype.hasOwnProperty.call(lineKeys, event.code)) {
      selectLane(lineKeys[event.code]);
      return;
    }

    if (["KeyA", "ArrowLeft", "ArrowDown"].includes(event.code)) adjustResistance(-1);
    if (["KeyD", "ArrowRight", "ArrowUp"].includes(event.code)) adjustResistance(1);
  });

  canvas.addEventListener("pointerdown", adjustPanelAt);
  window.addEventListener("pointerdown", initializeAudio, { once: true });
  window.addEventListener("keydown", initializeAudio, { once: true });
  window.addEventListener("resize", resizeCanvas);
  restartButton.addEventListener("click", resetGame);
  nextLevelButton.addEventListener("click", () => {
    if (
      state.mode !== "finished" ||
      messageKicker.textContent !== "LEVEL COMPLETE" ||
      state.levelNumber >= levelDefinitions.length
    ) return;
    currentLevelNumber = state.levelNumber + 1;
    resetGame();
  });
  window.addEventListener("pagehide", () => window.cancelAnimationFrame(frameId), { once: true });

  resetGame();
  resizeCanvas();
  frameId = window.requestAnimationFrame(frame);
})();
