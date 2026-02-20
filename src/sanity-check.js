import { env, pipeline } from "@huggingface/transformers";

const MODEL = "onnx-community/embeddinggemma-300m-ONNX";
const DICTIONARY_URL = "https://lensisku.lojban.org/api/export/cached/en/json";
const QUERY_PREFIX = "task: search result | query: ";
const DOCUMENT_PREFIX = "title: {title} | text: {text}";

const runtimeEl = document.getElementById("runtime");
const statusEl = document.getElementById("status");
const summaryEl = document.getElementById("summary");
const runButton = document.getElementById("run-button");
const sampleSizeInput = document.getElementById("sample-size");
const seedInput = document.getElementById("seed");
const dtypeSelect = document.getElementById("dtype");
const worstTableBody = document.querySelector("#worst-table tbody");

runtimeEl.textContent = buildRuntimeInfo();

runButton.addEventListener("click", () => {
  void runCheck();
});

function buildRuntimeInfo() {
  const gpuInfo =
    typeof navigator !== "undefined" && typeof navigator.gpu !== "undefined"
      ? "WebGPU API available"
      : "WebGPU API not available";

  return [
    `User agent: ${navigator.userAgent}`,
    `WebGPU: ${gpuInfo}`,
    `Model: ${MODEL}`,
    `Dictionary: ${DICTIONARY_URL}`,
    `Prefixes: query="${QUERY_PREFIX}", document="${DOCUMENT_PREFIX}"`,
  ].join("\n");
}

async function runCheck() {
  clearError();
  clearStatus();
  clearWorstRows();
  summaryEl.textContent = "Running...";

  if (typeof navigator === "undefined" || typeof navigator.gpu === "undefined") {
    showError(
      "WebGPU is not available in this browser context. Check browser/flags first.",
    );
    return;
  }

  const sampleSize = toPositiveInt(sampleSizeInput.value, 100);
  const seed = toPositiveInt(seedInput.value, 1337);
  const dtype = dtypeSelect.value;

  runButton.disabled = true;
  try {
    env.allowLocalModels = false;
    env.allowRemoteModels = true;

    log(`Downloading dictionary...`);
    const dictionary = await fetchDictionary();
    const candidates = buildCandidates(dictionary);
    if (candidates.length === 0) {
      throw new Error("No candidate words available for sampling.");
    }

    const sampled = sampleWithoutReplacement(candidates, sampleSize, seed);
    log(`Sampled ${sampled.length} words.`);

    log("Initializing WebGPU pipeline...");
    const webgpuPipe = await pipeline("feature-extraction", MODEL, {
      dtype,
      device: "webgpu",
    });

    log("Initializing WASM pipeline...");
    const wasmPipe = await pipeline("feature-extraction", MODEL, {
      dtype,
      device: "wasm",
    });

    log("Comparing embeddings...");
    const rows = [];
    for (let i = 0; i < sampled.length; i += 1) {
      const sample = sampled[i];
      const [webgpuResult, wasmResult] = await Promise.all([
        webgpuPipe(sample.input, { pooling: "mean", normalize: true }),
        wasmPipe(sample.input, { pooling: "mean", normalize: true }),
      ]);

      const similarity = cosineSimilarity(
        Array.from(webgpuResult.data),
        Array.from(wasmResult.data),
      );
      rows.push({
        index: i + 1,
        word: sample.word,
        preview: sample.preview,
        similarity,
      });

      if ((i + 1) % 10 === 0 || i + 1 === sampled.length) {
        log(`Compared ${i + 1} / ${sampled.length}`);
      }
    }

    const summary = summarizeRows(rows);
    summaryEl.textContent = JSON.stringify(summary, null, 2);

    rows.sort((a, b) => a.similarity - b.similarity);
    for (const row of rows.slice(0, 10)) {
      addWorstRow(row);
    }

    log("Done.");
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error));
  } finally {
    runButton.disabled = false;
  }
}

async function fetchDictionary() {
  const response = await fetch(DICTIONARY_URL, {
    cache: "no-store",
    mode: "cors",
  });
  if (!response.ok) {
    throw new Error(`Failed to download dictionary: HTTP ${response.status}`);
  }
  const payload = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error("Dictionary payload is not an array.");
  }
  return payload;
}

function buildCandidates(entries) {
  return entries
    .map((entry) => {
      const text = buildEmbeddingText(entry);
      if (!text) {
        return null;
      }
      const word = normalizeString(entry.word) || "(unknown)";
      return {
        word,
        preview: text.slice(0, 120),
        input: buildDocumentInput(text, word),
      };
    })
    .filter(Boolean);
}

function buildEmbeddingText(entry) {
  const definition = normalizeString(entry.definition);
  const glosses = normalizeGlosses(entry.gloss_keywords);
  const parts = [];
  if (definition) {
    parts.push(definition);
  }
  if (glosses.length > 0) {
    parts.push(glosses.join("; "));
  }
  return parts.join("\n").trim();
}

function buildDocumentInput(text, title) {
  const safeTitle = normalizeString(title) || "none";
  return DOCUMENT_PREFIX.replace("{title}", safeTitle).replace("{text}", text);
}

function summarizeRows(rows) {
  const values = rows.map((row) => row.similarity).sort((a, b) => a - b);
  return {
    count: values.length,
    mean: mean(values),
    min: values[0],
    p05: percentile(values, 0.05),
    p50: percentile(values, 0.5),
    p95: percentile(values, 0.95),
    max: values[values.length - 1],
    below99: values.filter((x) => x < 0.99).length,
    below95: values.filter((x) => x < 0.95).length,
    below90: values.filter((x) => x < 0.9).length,
  };
}

function cosineSimilarity(a, b) {
  if (a.length !== b.length) {
    throw new Error(`Vector length mismatch: ${a.length} vs ${b.length}`);
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function percentile(sortedValues, p) {
  const idx = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.floor(p * (sortedValues.length - 1))),
  );
  return sortedValues[idx];
}

function mean(values) {
  return values.reduce((acc, value) => acc + value, 0) / values.length;
}

function normalizeGlosses(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  const glosses = [];
  for (const item of value) {
    if (typeof item === "string") {
      const cleaned = item.trim();
      if (cleaned) {
        glosses.push(cleaned);
      }
      continue;
    }
    if (!item || typeof item !== "object") {
      continue;
    }
    const word = normalizeString(item.word);
    const meaning = normalizeString(item.meaning);
    if (!word) {
      continue;
    }
    glosses.push(meaning ? `${word} (${meaning})` : word);
  }
  return glosses;
}

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function sampleWithoutReplacement(values, count, seed) {
  const rng = mulberry32(seed);
  const data = [...values];
  for (let i = data.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [data[i], data[j]] = [data[j], data[i]];
  }
  return data.slice(0, Math.min(count, data.length));
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function toPositiveInt(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.floor(parsed);
}

function log(message) {
  statusEl.textContent += `${message}\n`;
}

function clearStatus() {
  statusEl.textContent = "";
}

function showError(message) {
  statusEl.classList.add("error");
  statusEl.textContent += `ERROR: ${message}\n`;
}

function clearError() {
  statusEl.classList.remove("error");
}

function clearWorstRows() {
  worstTableBody.innerHTML = "";
}

function addWorstRow(row) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td>${row.index}</td>
    <td>${row.similarity.toFixed(6)}</td>
    <td>${escapeHtml(row.word)}</td>
    <td>${escapeHtml(row.preview)}</td>
  `;
  worstTableBody.append(tr);
}

function escapeHtml(input) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

