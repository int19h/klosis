#!/usr/bin/env node

const DEFAULT_MODEL = "onnx-community/embeddinggemma-300m-ONNX";
const DEFAULT_DTYPE = "q4";
const DEFAULT_SAMPLE_SIZE = 100;
const DEFAULT_SEED = 1337;
const DEFAULT_DICTIONARY_URL =
  "https://lensisku.lojban.org/api/export/cached/en/json";
const DOCUMENT_PREFIX = "title: {title} | text: {text}";

const args = parseArgs(process.argv.slice(2));
const model = args.model || DEFAULT_MODEL;
const dtype = args.dtype || DEFAULT_DTYPE;
const sampleSize = toPositiveInt(args.sampleSize, DEFAULT_SAMPLE_SIZE);
const seed = toPositiveInt(args.seed, DEFAULT_SEED);
const dictionaryUrl = args.dictionaryUrl || DEFAULT_DICTIONARY_URL;

const { env, pipeline } = await importTransformers();
env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useFSCache = false;
env.useBrowserCache = false;

console.log(`Model: ${model}`);
console.log(`dtype: ${dtype}`);
console.log(`Sample size: ${sampleSize}`);
console.log(`Seed: ${seed}`);
console.log(`Dictionary URL: ${dictionaryUrl}`);

if (typeof navigator === "undefined" || typeof navigator.gpu === "undefined") {
  throw new Error(
    "WebGPU is not available in this runtime. Use a WebGPU-capable runtime/browser.",
  );
}

console.log("Downloading dictionary...");
const dictionaryResponse = await fetch(dictionaryUrl, { cache: "no-store" });
if (!dictionaryResponse.ok) {
  throw new Error(
    `Failed to download dictionary: HTTP ${dictionaryResponse.status}`,
  );
}
const dictionary = await dictionaryResponse.json();
if (!Array.isArray(dictionary)) {
  throw new Error("Unexpected dictionary payload format.");
}

const candidates = dictionary
  .map((entry) => {
    const text = buildEmbeddingText(entry);
    if (!text) {
      return null;
    }
    return {
      word: normalizeString(entry.word) || "(unknown)",
      input: buildDocumentInput(text, normalizeString(entry.word)),
      preview: text.slice(0, 120),
    };
  })
  .filter(Boolean);

if (candidates.length === 0) {
  throw new Error("No usable dictionary entries for embedding.");
}

const sampled = sampleWithoutReplacement(candidates, sampleSize, seed);

console.log("Initializing pipelines...");
const webgpuPipe = await pipeline("feature-extraction", model, {
  dtype,
  device: "webgpu",
});
const wasmPipe = await pipeline("feature-extraction", model, {
  dtype,
  device: "wasm",
});

console.log("Comparing embeddings...");
const similarities = [];
const rows = [];
for (let i = 0; i < sampled.length; i += 1) {
  const sample = sampled[i];
  const [webgpuVec, wasmVec] = await Promise.all([
    embed(webgpuPipe, sample.input),
    embed(wasmPipe, sample.input),
  ]);
  const similarity = cosineSimilarity(webgpuVec, wasmVec);
  similarities.push(similarity);
  rows.push({
    index: i + 1,
    word: sample.word,
    similarity,
    preview: sample.preview,
  });
  if ((i + 1) % 10 === 0 || i + 1 === sampled.length) {
    console.log(`  compared ${i + 1} / ${sampled.length}`);
  }
}

rows.sort((a, b) => a.similarity - b.similarity);
similarities.sort((a, b) => a - b);

const summary = {
  min: similarities[0],
  p5: percentile(similarities, 0.05),
  p50: percentile(similarities, 0.5),
  p95: percentile(similarities, 0.95),
  max: similarities[similarities.length - 1],
  mean: mean(similarities),
  below99: similarities.filter((x) => x < 0.99).length,
  below95: similarities.filter((x) => x < 0.95).length,
  below90: similarities.filter((x) => x < 0.9).length,
};

console.log("\n=== Similarity Summary (webgpu vs wasm) ===");
console.log(`mean: ${summary.mean.toFixed(6)}`);
console.log(`min:  ${summary.min.toFixed(6)}`);
console.log(`p05:  ${summary.p5.toFixed(6)}`);
console.log(`p50:  ${summary.p50.toFixed(6)}`);
console.log(`p95:  ${summary.p95.toFixed(6)}`);
console.log(`max:  ${summary.max.toFixed(6)}`);
console.log(`<0.99: ${summary.below99}/${similarities.length}`);
console.log(`<0.95: ${summary.below95}/${similarities.length}`);
console.log(`<0.90: ${summary.below90}/${similarities.length}`);

console.log("\n=== 10 Worst Samples ===");
for (const row of rows.slice(0, 10)) {
  console.log(
    `${String(row.index).padStart(3, " ")} | ${row.similarity.toFixed(6)} | ${row.word} | ${row.preview}`,
  );
}

async function importTransformers() {
  if (typeof Deno !== "undefined") {
    const webBundle = new URL(
      "../node_modules/@huggingface/transformers/dist/transformers.web.js",
      import.meta.url,
    );
    return import(webBundle.href);
  }
  return import("@huggingface/transformers");
}

async function embed(pipe, text) {
  const output = await pipe(text, {
    pooling: "mean",
    normalize: true,
  });
  return Array.from(output.data);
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

function mean(values) {
  let total = 0;
  for (const value of values) {
    total += value;
  }
  return total / values.length;
}

function percentile(sortedValues, p) {
  const index = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.floor(p * (sortedValues.length - 1))),
  );
  return sortedValues[index];
}

function sampleWithoutReplacement(values, count, seedValue) {
  const rng = mulberry32(seedValue);
  const data = [...values];
  for (let i = data.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [data[i], data[j]] = [data[j], data[i]];
  }
  return data.slice(0, Math.min(count, data.length));
}

function mulberry32(seedValue) {
  let t = seedValue >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function parseArgs(argv) {
  const parsed = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      continue;
    }
    const key = arg.slice(2);
    const value = argv[i + 1];
    if (!value || value.startsWith("--")) {
      parsed[key] = true;
      continue;
    }
    parsed[key] = value;
    i += 1;
  }
  return {
    model: parsed.model,
    dtype: parsed.dtype,
    sampleSize: parsed["sample-size"],
    seed: parsed.seed,
    dictionaryUrl: parsed["dictionary-url"],
  };
}

function toPositiveInt(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.floor(parsed);
}
