const assetCount = document.getElementById("assetCount");
const portfolioCount = document.getElementById("portfolioCount");
const rfRate = document.getElementById("rfRate");

const assetCountValue = document.getElementById("assetCountValue");
const portfolioCountValue = document.getElementById("portfolioCountValue");
const rfRateValue = document.getElementById("rfRateValue");

const returnText = document.getElementById("returnText");
const volText = document.getElementById("volText");
const sharpeText = document.getElementById("sharpeText");
const topAlloc = document.getElementById("topAlloc");

const simulateBtn = document.getElementById("simulateBtn");
const canvas = document.getElementById("frontier");
const ctx = canvas.getContext("2d");

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function randomWeights(n) {
  const vals = Array.from({ length: n }, () => Math.random());
  const sum = vals.reduce((a, b) => a + b, 0);
  return vals.map((v) => v / sum);
}

function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i];
  return sum;
}

function matVec(M, v) {
  const out = Array(v.length).fill(0);
  for (let i = 0; i < M.length; i += 1) {
    for (let j = 0; j < v.length; j += 1) {
      out[i] += M[i][j] * v[j];
    }
  }
  return out;
}

function generateAssetModel(n) {
  const returns = Array.from({ length: n }, () => rand(0.05, 0.22));
  const vols = Array.from({ length: n }, () => rand(0.1, 0.36));

  const corr = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = i; j < n; j += 1) {
      if (i === j) corr[i][j] = 1;
      else {
        const c = rand(0.05, 0.82);
        corr[i][j] = c;
        corr[j][i] = c;
      }
    }
  }

  const cov = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => corr[i][j] * vols[i] * vols[j])
  );

  return { returns, cov };
}

function simulate() {
  const nAssets = Number(assetCount.value);
  const nPorts = Number(portfolioCount.value);
  const rf = Number(rfRate.value);

  const model = generateAssetModel(nAssets);
  const points = [];

  let best = null;

  for (let i = 0; i < nPorts; i += 1) {
    const w = randomWeights(nAssets);
    const expected = dot(w, model.returns);
    const variance = dot(w, matVec(model.cov, w));
    const vol = Math.sqrt(Math.max(variance, 0));
    const sharpe = vol ? (expected - rf) / vol : 0;

    const point = { expected, vol, sharpe, w };
    points.push(point);

    if (!best || point.sharpe > best.sharpe) {
      best = point;
    }
  }

  draw(points, best);
  writeStats(best, model.returns);
}

function writeStats(best, returns) {
  returnText.textContent = `${(best.expected * 100).toFixed(2)}%`;
  volText.textContent = `${(best.vol * 100).toFixed(2)}%`;
  sharpeText.textContent = best.sharpe.toFixed(3);

  let maxI = 0;
  for (let i = 1; i < best.w.length; i += 1) {
    if (best.w[i] > best.w[maxI]) maxI = i;
  }

  topAlloc.textContent = `Asset ${maxI + 1} (${(best.w[maxI] * 100).toFixed(1)}%)`;
}

function draw(points, best) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "#050d17";
  ctx.fillRect(0, 0, w, h);

  const minVol = Math.min(...points.map((p) => p.vol));
  const maxVol = Math.max(...points.map((p) => p.vol));
  const minRet = Math.min(...points.map((p) => p.expected));
  const maxRet = Math.max(...points.map((p) => p.expected));

  const padX = 65;
  const padY = 45;
  const innerW = w - padX * 1.5;
  const innerH = h - padY * 1.7;

  function sx(v) {
    return padX + ((v - minVol) / (maxVol - minVol + 1e-9)) * innerW;
  }
  function sy(v) {
    return h - padY - ((v - minRet) / (maxRet - minRet + 1e-9)) * innerH;
  }

  ctx.strokeStyle = "rgba(170,200,230,0.2)";
  for (let i = 0; i <= 6; i += 1) {
    const x = padX + (i / 6) * innerW;
    ctx.beginPath();
    ctx.moveTo(x, padY / 2);
    ctx.lineTo(x, h - padY);
    ctx.stroke();
  }
  for (let i = 0; i <= 6; i += 1) {
    const y = padY / 2 + (i / 6) * innerH;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(w - padX / 2, y);
    ctx.stroke();
  }

  points.forEach((p) => {
    const x = sx(p.vol);
    const y = sy(p.expected);
    const quality = Math.max(0, Math.min(1, (p.sharpe + 0.2) / 1.8));

    ctx.fillStyle = `rgba(${Math.round(80 + quality * 120)}, ${Math.round(120 + quality * 100)}, 255, 0.58)`;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(sx(best.vol), sy(best.expected), 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#d6e8ff";
  ctx.font = "13px monospace";
  ctx.fillText("Risk (Volatility)", w / 2 - 42, h - 12);
  ctx.save();
  ctx.translate(18, h / 2 + 35);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Expected Return", 0, 0);
  ctx.restore();
}

function syncLabels() {
  assetCountValue.textContent = assetCount.value;
  portfolioCountValue.textContent = portfolioCount.value;
  rfRateValue.textContent = Number(rfRate.value).toFixed(3);
}

[assetCount, portfolioCount, rfRate].forEach((input) => {
  input.addEventListener("input", syncLabels);
});

simulateBtn.addEventListener("click", simulate);

syncLabels();
simulate();
