/**
 * Device Health Scanner
 * Scans smartphone/device using Web APIs and predicts health score
 */

const SCAN_BTN = document.getElementById('scanBtn');
const SCAN_SECTION = document.getElementById('scanSection');
const RESULTS_SECTION = document.getElementById('resultsSection');
const LOADING_OVERLAY = document.getElementById('loadingOverlay');
const ERROR_MESSAGE = document.getElementById('errorMessage');

// Circumference for score circle (2 * PI * 54)
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * 54;

// Metric icons (inline SVG)
const ICONS = {
  battery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="18" height="11" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/></svg>',
  memory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg>',
  storage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
  cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>',
  screen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
  connection: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1"/></svg>'
};

// Gather all device metrics using Web APIs
async function scanDevice() {
  const metrics = {};
  let hasSecureContext = typeof window !== 'undefined' && window.isSecureContext;

  // Battery
  try {
    if ('getBattery' in navigator) {
      const battery = await navigator.getBattery();
      metrics.battery = {
        level: Math.round(battery.level * 100),
        charging: battery.charging,
        chargingTime: battery.chargingTime,
        dischargingTime: battery.dischargingTime,
        status: battery.charging ? 'Charging' : battery.level > 0.2 ? 'Discharging' : 'Low'
      };
    } else {
      metrics.battery = { level: null, charging: null, status: 'Unavailable' };
    }
  } catch (e) {
    metrics.battery = { level: null, charging: null, status: 'Unavailable' };
  }

  // Device Memory (RAM) - requires secure context
  try {
    if ('deviceMemory' in navigator) {
      metrics.memory = {
        gb: navigator.deviceMemory,
        status: getMemoryStatus(navigator.deviceMemory)
      };
    } else {
      metrics.memory = { gb: null, status: 'Unknown' };
    }
  } catch (e) {
    metrics.memory = { gb: null, status: 'Unknown' };
  }

  // Storage
  try {
    if ('storage' in navigator && navigator.storage.estimate) {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage || 0;
      const quota = estimate.quota || 0;
      const usedGB = (usage / (1024 ** 3)).toFixed(2);
      const totalGB = quota ? (quota / (1024 ** 3)).toFixed(2) : null;
      const percentUsed = quota ? Math.round((usage / quota) * 100) : null;
      metrics.storage = {
        usedGB: parseFloat(usedGB),
        totalGB: totalGB ? parseFloat(totalGB) : null,
        percentUsed,
        status: percentUsed !== null ? getStorageStatus(percentUsed) : 'Unknown'
      };
    } else {
      metrics.storage = { usedGB: null, totalGB: null, percentUsed: null, status: 'Unknown' };
    }
  } catch (e) {
    metrics.storage = { usedGB: null, totalGB: null, percentUsed: null, status: 'Unknown' };
  }

  // CPU Cores
  const cores = navigator.hardwareConcurrency || 0;
  metrics.cpu = {
    cores,
    status: getCpuStatus(cores)
  };

  // Screen
  metrics.screen = {
    width: screen.width,
    height: screen.height,
    pixelRatio: window.devicePixelRatio || 1,
    status: getScreenStatus(screen.width, screen.height, window.devicePixelRatio)
  };

  // Connection
  try {
    if ('connection' in navigator) {
      const conn = navigator.connection;
      metrics.connection = {
        effectiveType: conn.effectiveType || 'unknown',
        downlink: conn.downlink,
        rtt: conn.rtt,
        saveData: conn.saveData,
        status: getConnectionStatus(conn)
      };
    } else {
      metrics.connection = { effectiveType: 'unknown', status: 'Unknown' };
    }
  } catch (e) {
    metrics.connection = { effectiveType: 'unknown', status: 'Unknown' };
  }

  // Platform / device type hint
  const ua = navigator.userAgent;
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  metrics.device = {
    isMobile,
    platform: navigator.platform || 'unknown',
    userAgent: ua
  };

  return metrics;
}

function getMemoryStatus(gb) {
  if (!gb) return 'Unknown';
  if (gb >= 8) return 'Excellent';
  if (gb >= 4) return 'Good';
  if (gb >= 2) return 'Fair';
  return 'Limited';
}

function getStorageStatus(percentUsed) {
  if (percentUsed === null) return 'Unknown';
  if (percentUsed >= 90) return 'Critical';
  if (percentUsed >= 75) return 'Warning';
  if (percentUsed >= 50) return 'Moderate';
  return 'Healthy';
}

function getCpuStatus(cores) {
  if (cores >= 8) return 'Excellent';
  if (cores >= 6) return 'Good';
  if (cores >= 4) return 'Fair';
  if (cores >= 2) return 'Basic';
  return 'Limited';
}

function getScreenStatus(width, height, ratio) {
  const pixels = width * height * (ratio || 1) ** 2;
  if (pixels >= 2_000_000) return 'High';
  if (pixels >= 1_000_000) return 'Good';
  return 'Standard';
}

function getConnectionStatus(conn) {
  const type = (conn.effectiveType || '').toLowerCase();
  if (type === '4g') return 'Excellent';
  if (type === '3g') return 'Good';
  if (type === 'slow-2g' || type === '2g') return 'Slow';
  return 'Unknown';
}

// Calculate overall health score (0-100)
function calculateHealthScore(metrics) {
  let score = 0;
  const weights = { battery: 25, memory: 20, storage: 20, cpu: 15, screen: 10, connection: 10 };

  // Battery
  if (metrics.battery?.level !== null) {
    const b = metrics.battery;
    let batteryScore = b.level;
    if (b.charging && b.level < 100) batteryScore = Math.min(100, b.level + 15);
    if (b.level < 20 && !b.charging) batteryScore *= 0.8;
    score += (batteryScore / 100) * weights.battery;
  } else {
    score += weights.battery * 0.5; // partial credit if unavailable
  }

  // Memory
  const memScores = { Excellent: 1, Good: 0.85, Fair: 0.65, Limited: 0.4, Unknown: 0.5 };
  score += (memScores[metrics.memory?.status] ?? 0.5) * weights.memory;

  // Storage
  const pct = metrics.storage?.percentUsed;
  if (pct !== null) {
    const storageScore = pct >= 90 ? 0.2 : pct >= 75 ? 0.5 : pct >= 50 ? 0.8 : 1;
    score += storageScore * weights.storage;
  } else {
    score += weights.storage * 0.6;
  }

  // CPU
  const cpuScores = { Excellent: 1, Good: 0.85, Fair: 0.7, Basic: 0.5, Limited: 0.3 };
  score += (cpuScores[metrics.cpu?.status] ?? 0.5) * weights.cpu;

  // Screen
  const screenScores = { High: 1, Good: 0.85, Standard: 0.7 };
  score += (screenScores[metrics.screen?.status] ?? 0.7) * weights.screen;

  // Connection
  const connScores = { Excellent: 1, Good: 0.8, Slow: 0.4, Unknown: 0.6 };
  score += (connScores[metrics.connection?.status] ?? 0.6) * weights.connection;

  return Math.round(Math.min(100, Math.max(0, score)));
}

function getScoreLabel(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 55) return 'Fair';
  if (score >= 40) return 'Needs Attention';
  return 'Poor';
}

function getPrediction(score, metrics) {
  if (score >= 85) return 'Your device is in great shape. It should perform smoothly for daily use.';
  if (score >= 70) return 'Your device is healthy. Minor optimizations could improve performance.';
  if (score >= 55) return 'Consider freeing up storage and managing background apps to extend lifespan.';
  if (score >= 40) return 'Your device may struggle with demanding tasks. Upgrading may be worthwhile soon.';
  return 'Your device shows signs of aging. Consider backing up data and planning for replacement.';
}

function getRecommendations(metrics, score) {
  const recs = [];

  if (metrics.battery?.level !== null) {
    if (metrics.battery.level < 20 && !metrics.battery.charging) {
      recs.push('Charge your device soon to avoid shutdown.');
    }
    if (metrics.battery.level < 50 && metrics.battery.charging) {
      recs.push('Keep charging to 80–100% for better battery longevity.');
    }
  }

  if (metrics.storage?.percentUsed !== null && metrics.storage.percentUsed >= 75) {
    recs.push('Free up storage by removing unused apps and clearing caches.');
  }

  if (metrics.memory?.gb !== null && metrics.memory.gb < 4) {
    recs.push('Close unused apps to free RAM and improve performance.');
  }

  if (metrics.connection?.saveData) {
    recs.push('Data saver is on. Disable it for faster loading when on Wi‑Fi.');
  }

  if (metrics.connection?.effectiveType === '2g' || metrics.connection?.effectiveType === 'slow-2g') {
    recs.push('Connect to Wi‑Fi or a faster network when possible.');
  }

  if (score >= 70 && recs.length === 0) {
    recs.push('Keep your OS and apps updated for security and performance.');
  }

  if (recs.length === 0 && score < 70) {
    recs.push('Restart your device periodically to clear memory and improve responsiveness.');
  }

  return recs;
}

function renderMetrics(metrics) {
  const grid = document.getElementById('metricsGrid');
  grid.innerHTML = '';

  const items = [
    {
      key: 'battery',
      icon: ICONS.battery,
      name: 'Battery',
      value: metrics.battery?.level !== null ? `${metrics.battery.level}%` : 'N/A',
      status: metrics.battery?.level !== null
        ? metrics.battery.level >= 50
          ? 'good'
          : metrics.battery.level >= 20
            ? 'warning'
            : 'poor'
        : null,
      extra: metrics.battery?.charging ? ' (Charging)' : ''
    },
    {
      key: 'memory',
      icon: ICONS.memory,
      name: 'Memory (RAM)',
      value: metrics.memory?.gb ? `${metrics.memory.gb} GB` : 'Unknown',
      status: metrics.memory?.status ? statusToClass(metrics.memory.status) : null
    },
    {
      key: 'storage',
      icon: ICONS.storage,
      name: 'Storage',
      value: metrics.storage?.totalGB && metrics.storage?.usedGB != null
        ? `${metrics.storage.usedGB.toFixed(1)} / ${metrics.storage.totalGB} GB`
        : metrics.storage?.usedGB != null
          ? `${metrics.storage.usedGB.toFixed(1)} GB used`
          : 'Unknown',
      status: metrics.storage?.percentUsed !== null ? storagePercentToClass(metrics.storage.percentUsed) : null
    },
    {
      key: 'cpu',
      icon: ICONS.cpu,
      name: 'CPU Cores',
      value: `${metrics.cpu?.cores || 0} cores`,
      status: metrics.cpu?.status ? statusToClass(metrics.cpu.status) : null
    },
    {
      key: 'screen',
      icon: ICONS.screen,
      name: 'Screen',
      value: `${metrics.screen?.width}×${metrics.screen?.height}`,
      status: metrics.screen?.status ? statusToClass(metrics.screen.status) : null
    },
    {
      key: 'connection',
      icon: ICONS.connection,
      name: 'Connection',
      value: metrics.connection?.effectiveType?.toUpperCase() || 'Unknown',
      status: metrics.connection?.status ? statusToClass(metrics.connection.status) : null
    }
  ];

  items.forEach(({ icon, name, value, status, extra }) => {
    const card = document.createElement('div');
    card.className = 'metric-card';
    card.innerHTML = `
      <div class="metric-info">
        <div class="metric-icon">${icon}</div>
        <div>
          <div class="metric-name">${name}</div>
          <div class="metric-value">${value}${extra || ''}</div>
        </div>
      </div>
      ${status ? `<span class="metric-status ${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>` : ''}
    `;
    grid.appendChild(card);
  });
}

function statusToClass(s) {
  const map = {
    Excellent: 'good', Good: 'good', High: 'good', Healthy: 'good',
    Fair: 'warning', Moderate: 'warning', Basic: 'warning', Standard: 'warning',
    Limited: 'poor', Critical: 'poor', Slow: 'poor', Warning: 'warning', Poor: 'poor'
  };
  return map[s] || 'warning';
}

function storagePercentToClass(pct) {
  if (pct >= 90) return 'poor';
  if (pct >= 75) return 'warning';
  return 'good';
}

function animateScore(element, targetScore) {
  const fill = document.getElementById('scoreFill');
  const offset = CIRCLE_CIRCUMFERENCE - (targetScore / 100) * CIRCLE_CIRCUMFERENCE;
  fill.style.strokeDashoffset = offset;

  // Color based on score
  if (targetScore >= 70) fill.style.stroke = 'var(--success)';
  else if (targetScore >= 50) fill.style.stroke = 'var(--warning)';
  else fill.style.stroke = 'var(--danger)';

  let current = 0;
  const duration = 1200;
  const start = performance.now();

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 2);
    current = Math.round(targetScore * eased);
    element.textContent = current;
    if (progress < 1) requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

// Main scan handler
async function runScan() {
  SCAN_BTN.disabled = true;
  SCAN_SECTION.classList.add('hidden');
  LOADING_OVERLAY.classList.remove('hidden');
  ERROR_MESSAGE.classList.add('hidden');

  try {
    const metrics = await scanDevice();
    const score = calculateHealthScore(metrics);
    const label = getScoreLabel(score);
    const prediction = getPrediction(score, metrics);
    const recommendations = getRecommendations(metrics, score);

    // Show results
    RESULTS_SECTION.classList.remove('hidden');

    document.getElementById('scoreValue').textContent = '0';
    document.getElementById('scoreLabel').textContent = label;
    document.getElementById('scorePrediction').textContent = prediction;

    animateScore(document.getElementById('scoreValue'), score);

    renderMetrics(metrics);

    const recList = document.getElementById('recommendationsList');
    recList.innerHTML = recommendations.map((r) => `<li>${r}</li>`).join('');

    if (!window.isSecureContext) {
      ERROR_MESSAGE.classList.remove('hidden');
    }
  } catch (err) {
    console.error('Scan error:', err);
    ERROR_MESSAGE.classList.remove('hidden');
    ERROR_MESSAGE.querySelector('p').textContent =
      'Unable to complete scan. Try opening this page over HTTPS or check your browser permissions.';
  } finally {
    LOADING_OVERLAY.classList.add('hidden');
    SCAN_BTN.disabled = false;
  }
}

SCAN_BTN.addEventListener('click', runScan);
document.getElementById('scanAgainBtn').addEventListener('click', () => {
  RESULTS_SECTION.classList.add('hidden');
  SCAN_SECTION.classList.remove('hidden');
});
