import "./styles.css";
import {
  env as hfEnv,
  pipeline as hfPipeline,
} from "@huggingface/transformers";
import { env as xenovaEnv } from "@xenova/transformers";

const DICTIONARY_URL = "https://lensisku.lojban.org/api/export/cached/en/json";
const DB_NAME = "EntityDB";
const DB_STORE = "vectors";
const VECTOR_PATH = "embedding";
const EMBEDDING_MODEL = "onnx-community/embeddinggemma-300m-ONNX";
const EMBEDDING_DTYPE = "q4";
const PRIMARY_EMBEDDING_DEVICE = "webgpu";
const FALLBACK_EMBEDDING_DEVICE = "wasm";
const RETRIEVAL_QUERY_PREFIX = "task: search result | query: ";
const RETRIEVAL_DOCUMENT_PREFIX = "title: {title} | text: {text}";
const PAGE_SIZE = 20;
const PRELOAD_PAGES = 3;
const SEARCH_DEBOUNCE_MS = 350;
const IMPORT_META_KEY = "klosis.import.meta.v1";

let EntityDBCtor = null;
let embeddingPipelinePromise = null;

const elements = {
  emptyState: document.getElementById("empty-state"),
  importState: document.getElementById("import-state"),
  searchState: document.getElementById("search-state"),
  downloadButton: document.getElementById("download-button"),
  updateButton: document.getElementById("update-button"),
  queryInput: document.getElementById("query-input"),
  searchMeta: document.getElementById("search-meta"),
  results: document.getElementById("results"),
  sentinel: document.getElementById("results-sentinel"),
  downloadProgress: document.getElementById("download-progress"),
  downloadProgressLabel: document.getElementById("download-progress-label"),
  importProgress: document.getElementById("import-progress"),
  importProgressLabel: document.getElementById("import-progress-label"),
  importStatusText: document.getElementById("import-status-text"),
  errorText: document.getElementById("error-text"),
};

const state = {
  db: null,
  dictionaryCount: 0,
  importInProgress: false,
  searchInProgress: false,
  searchToken: 0,
  currentQuery: "",
  allResults: [],
  renderedResults: 0,
};

const onQueryChanged = debounce(() => {
  void runSearch();
}, SEARCH_DEBOUNCE_MS);

const sentinelObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        continue;
      }
      renderNextResultBatch(PAGE_SIZE);
    }
  },
  { rootMargin: "900px 0px 900px 0px" },
);

void bootstrap();

async function bootstrap() {
  configureTransformers();
  registerServiceWorker();
  bindEvents();
  await ensureDb();
  sentinelObserver.observe(elements.sentinel);
  await refreshDictionaryState();
}

function configureTransformers() {
  // Force model loading from Hugging Face instead of local paths for both stacks:
  // - @huggingface/transformers (our embedding pipeline)
  // - @xenova/transformers (used internally by entity-db)
  hfEnv.allowLocalModels = false;
  hfEnv.allowRemoteModels = true;
  xenovaEnv.allowLocalModels = false;
  xenovaEnv.allowRemoteModels = true;
}

async function embedText(text) {
  if (!embeddingPipelinePromise) {
    embeddingPipelinePromise = createEmbeddingPipeline()
      .catch((error) => {
        embeddingPipelinePromise = null;
        throw error;
      });
  }

  const pipe = await embeddingPipelinePromise;
  const output = await pipe(text, {
    pooling: "mean",
    normalize: true,
  });
  return Array.from(output.data);
}

async function createEmbeddingPipeline() {
  const supportsWebGpu = 
  	false;
  	//typeof navigator !== "undefined" && typeof navigator.gpu !== "undefined";

  if (supportsWebGpu) {
    try {
      return await hfPipeline("feature-extraction", EMBEDDING_MODEL, {
        dtype: EMBEDDING_DTYPE,
        device: PRIMARY_EMBEDDING_DEVICE,
      });
    } catch (error) {
      console.warn(
        `Could not initialize ${PRIMARY_EMBEDDING_DEVICE}, falling back to ${FALLBACK_EMBEDDING_DEVICE}.`,
        error,
      );
    }
  }

  return hfPipeline("feature-extraction", EMBEDDING_MODEL, {
    dtype: EMBEDDING_DTYPE,
    device: FALLBACK_EMBEDDING_DEVICE,
  });
}

function bindEvents() {
  elements.downloadButton.addEventListener("click", () => {
    void importDictionary();
  });

  elements.updateButton.addEventListener("click", () => {
    if (state.importInProgress) {
      return;
    }
    const shouldContinue = window.confirm(
      "Re-download and rebuild the local dictionary? Existing entries will be replaced.",
    );
    if (!shouldContinue) {
      return;
    }
    void importDictionary();
  });

  elements.queryInput.addEventListener("input", onQueryChanged);
}

async function ensureDb() {
  if (!EntityDBCtor) {
    const module = await import("@babycommando/entity-db");
    EntityDBCtor = module.EntityDB;
  }
  state.db = new EntityDBCtor({
    vectorPath: VECTOR_PATH,
    model: EMBEDDING_MODEL,
  });
  await state.db.dbPromise;
}

async function refreshDictionaryState() {
  state.dictionaryCount = await countStoredEntries();
  toggleButtons();

  if (state.dictionaryCount === 0) {
    setMode("empty");
    elements.searchMeta.textContent =
      "Download the dictionary to start vector search.";
    clearSearchResults();
    return;
  }

  setMode("search");
  showImportSummary();
}

function setMode(mode) {
  elements.emptyState.classList.toggle("hidden", mode !== "empty");
  elements.importState.classList.toggle("hidden", mode !== "import");
  elements.searchState.classList.toggle("hidden", mode !== "search");
  elements.updateButton.classList.toggle("hidden", mode !== "search");
}

function toggleButtons() {
  const disabled = state.importInProgress;
  elements.downloadButton.disabled = disabled;
  elements.updateButton.disabled = disabled;
  elements.queryInput.disabled = disabled;
}

async function importDictionary() {
  if (state.importInProgress) {
    return;
  }

  state.importInProgress = true;
  toggleButtons();
  clearError();
  setMode("import");
  setDownloadProgress(0, 1);
  setImportProgress(0, 1);
  setImportStatus("Downloading dictionary JSON...");

  try {
    const dictionary = await downloadDictionaryJson(setDownloadProgress);
    if (!Array.isArray(dictionary)) {
      throw new Error("Unexpected dictionary payload format.");
    }

    setImportStatus(
      `Downloaded ${formatNumber(dictionary.length)} entries. Preparing local database...`,
    );

    await resetEntityDb();
    setImportProgress(0, dictionary.length);
    setImportStatus("Generating embeddings and importing entries...");

    let imported = 0;
    let lastUiRefresh = performance.now();
    for (const rawEntry of dictionary) {
      const entry = normalizeDictionaryEntry(rawEntry);
      const embedding = await embedDocumentText(entry.text, entry.word);
      await state.db.insertManualVectors({
        ...entry,
        [VECTOR_PATH]: embedding,
      });
      imported += 1;

      if (
        imported === dictionary.length ||
        imported % 10 === 0 ||
        performance.now() - lastUiRefresh > 100
      ) {
        setImportProgress(imported, dictionary.length);
        setImportStatus(
          `Importing entries: ${formatNumber(imported)} / ${formatNumber(dictionary.length)}`,
        );
        lastUiRefresh = performance.now();
      }

      if (imported % 50 === 0) {
        await delay(0);
      }
    }

    const metadata = {
      importedAt: new Date().toISOString(),
      entryCount: dictionary.length,
      source: DICTIONARY_URL,
    };
    localStorage.setItem(IMPORT_META_KEY, JSON.stringify(metadata));

    state.dictionaryCount = dictionary.length;
    setImportStatus(`Import complete: ${formatNumber(dictionary.length)} entries.`);
    await refreshDictionaryState();

    if (state.currentQuery.trim().length > 0) {
      await runSearch();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await refreshDictionaryState();
    showError(`Import failed: ${message}`);
  } finally {
    state.importInProgress = false;
    toggleButtons();
  }
}

async function resetEntityDb() {
  if (state.db) {
    try {
      const db = await state.db.dbPromise;
      db.close();
    } catch {
      // Ignore close errors; deleteDatabase will surface actionable failures.
    }
  }

  await deleteDatabase(DB_NAME);
  localStorage.removeItem(IMPORT_META_KEY);
  await ensureDb();
}

async function runSearch() {
  if (state.importInProgress || state.dictionaryCount === 0) {
    return;
  }

  const query = elements.queryInput.value.trim();
  state.currentQuery = query;
  clearError();

  if (query.length === 0) {
    clearSearchResults();
    showImportSummary();
    return;
  }

  state.searchInProgress = true;
  const token = ++state.searchToken;
  elements.searchMeta.textContent = `Searching ${formatNumber(state.dictionaryCount)} entries...`;

  try {
    const queryEmbedding = await embedQueryText(query);
    const results = await state.db.queryManualVectors(queryEmbedding, {
      limit: state.dictionaryCount,
    });
    if (token !== state.searchToken) {
      return;
    }

    state.allResults = results;
    state.renderedResults = 0;
    elements.results.innerHTML = "";
    renderNextResultBatch(PAGE_SIZE * PRELOAD_PAGES);
    updateSearchMeta();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    showError(`Search failed: ${message}`);
  } finally {
    if (token === state.searchToken) {
      state.searchInProgress = false;
    }
  }
}

function renderNextResultBatch(batchSize) {
  if (state.allResults.length === 0) {
    return;
  }

  const start = state.renderedResults;
  if (start >= state.allResults.length) {
    return;
  }

  const end = Math.min(start + batchSize, state.allResults.length);
  const fragment = document.createDocumentFragment();

  for (let i = start; i < end; i += 1) {
    const card = buildResultCard(state.allResults[i], i);
    fragment.append(card);
  }

  elements.results.append(fragment);
  state.renderedResults = end;
  updateSearchMeta();
}

function buildResultCard(result, index) {
  const card = document.createElement("article");
  card.className = "result-card";
  card.style.setProperty("--card-delay", `${(index % 8) * 16}ms`);

  const header = document.createElement("header");
  header.className = "result-header";

  const word = document.createElement("h3");
  word.className = "word";
  word.textContent = stringValue(result.word) || "(unknown)";
  header.append(word);

  const tags = document.createElement("div");
  tags.className = "tag-row";
  tags.append(makeTag("type", stringValue(result.wordType) || "unknown"));

  const type = stringValue(result.wordType).toLowerCase();
  const selmaho = stringValue(result.selmaho);
  if (type.includes("cmavo") && selmaho) {
    tags.append(makeTag("selma'o", selmaho));
  }

  const scoreValue = getResultScore(result);
  if (scoreValue !== null) {
    tags.append(makeTag("score", scoreValue.toFixed(4)));
  }
  header.append(tags);
  card.append(header);

  const rafsi = normalizeRafsi(result.rafsi);
  if (rafsi.length > 0) {
    card.append(sectionTitle("Rafsi"));
    const rafsiRow = document.createElement("div");
    rafsiRow.className = "chip-row";
    for (const item of rafsi) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = item;
      rafsiRow.append(chip);
    }
    card.append(rafsiRow);
  }

  const definition = stringValue(result.definition);
  if (definition) {
    card.append(sectionTitle("Definition"));
    const definitionBlock = document.createElement("p");
    definitionBlock.className = "block definition";
    definitionBlock.textContent = definition;
    card.append(definitionBlock);
  }

  const glosses = normalizeGlosses(result.glosses ?? result.gloss_keywords);
  if (glosses.length > 0) {
    card.append(sectionTitle("Glosses"));
    const glossesRow = document.createElement("div");
    glossesRow.className = "chip-row";
    for (const gloss of glosses) {
      const chip = document.createElement("span");
      chip.className = "chip gloss";
      chip.textContent = gloss;
      glossesRow.append(chip);
    }
    card.append(glossesRow);
  }

  const notes = stringValue(result.notes);
  if (notes) {
    card.append(sectionTitle("Notes"));
    const notesBlock = document.createElement("p");
    notesBlock.className = "block notes";
    notesBlock.textContent = notes;
    card.append(notesBlock);
  }

  return card;
}

function makeTag(label, value) {
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = `${label}: ${value}`;
  return tag;
}

function sectionTitle(text) {
  const title = document.createElement("h4");
  title.className = "section-title";
  title.textContent = text;
  return title;
}

function clearSearchResults() {
  state.allResults = [];
  state.renderedResults = 0;
  elements.results.innerHTML = "";
}

function updateSearchMeta() {
  const query = state.currentQuery.trim();
  if (query.length === 0) {
    return;
  }

  const total = state.allResults.length;
  const shown = state.renderedResults;
  elements.searchMeta.textContent = `Query "${query}" - showing ${formatNumber(shown)} of ${formatNumber(total)} results.`;
}

function showImportSummary() {
  const metadata = readImportMetadata();
  if (!metadata) {
    elements.searchMeta.textContent = `Dictionary ready with ${formatNumber(state.dictionaryCount)} entries. Enter a query to search.`;
    return;
  }

  const importedAt = new Date(metadata.importedAt);
  const timestamp = Number.isNaN(importedAt.getTime())
    ? "unknown time"
    : new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(importedAt);

  elements.searchMeta.textContent = `Dictionary ready: ${formatNumber(metadata.entryCount ?? state.dictionaryCount)} entries imported on ${timestamp}.`;
}

function readImportMetadata() {
  const raw = localStorage.getItem(IMPORT_META_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setDownloadProgress(downloadedBytes, totalBytes) {
  const total = totalBytes && totalBytes > 0 ? totalBytes : null;
  const percent = total ? (downloadedBytes / total) * 100 : 0;
  elements.downloadProgress.value = Math.min(percent, 100);

  if (total) {
    elements.downloadProgressLabel.textContent = `${percent.toFixed(1)}% (${formatBytes(downloadedBytes)} / ${formatBytes(total)})`;
  } else {
    elements.downloadProgressLabel.textContent = `${formatBytes(downloadedBytes)}`;
  }
}

function setImportProgress(done, total) {
  const safeTotal = Math.max(total, 1);
  const percent = (done / safeTotal) * 100;
  elements.importProgress.value = Math.min(percent, 100);
  elements.importProgressLabel.textContent = `${percent.toFixed(1)}% (${formatNumber(done)} / ${formatNumber(total)})`;
}

function setImportStatus(message) {
  elements.importStatusText.textContent = message;
}

function showError(message) {
  elements.errorText.classList.remove("hidden");
  elements.errorText.textContent = message;
}

function clearError() {
  elements.errorText.classList.add("hidden");
  elements.errorText.textContent = "";
}

async function downloadDictionaryJson(progressCallback) {
  const response = await fetch(DICTIONARY_URL, {
    cache: "no-store",
    mode: "cors",
  });

  if (!response.ok) {
    throw new Error(`Unable to download dictionary (${response.status}).`);
  }

  const totalBytes = Number(response.headers.get("content-length") || 0);
  if (!response.body) {
    const text = await response.text();
    progressCallback(text.length, totalBytes || null);
    return JSON.parse(text);
  }

  const reader = response.body.getReader();
  const chunks = [];
  let receivedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (!value) {
      continue;
    }
    chunks.push(value);
    receivedBytes += value.byteLength;
    progressCallback(receivedBytes, totalBytes || null);
  }

  const buffer = new Uint8Array(receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  progressCallback(receivedBytes, totalBytes || null);

  const text = new TextDecoder().decode(buffer);
  return JSON.parse(text);
}

function normalizeDictionaryEntry(entry) {
  const word = stringValue(entry.word);
  const wordType = stringValue(entry.word_type);
  const selmaho = stringValue(entry.selmaho);
  const definition = stringValue(entry.definition);
  const notes = stringValue(entry.notes);
  const glosses = normalizeGlosses(entry.gloss_keywords);
  const rafsi = normalizeRafsi(entry.rafsi);

  const embeddingParts = [];
  if (definition) {
    embeddingParts.push(definition);
  }
  if (glosses.length > 0) {
    embeddingParts.push(glosses.join("; "));
  }

  return {
    text: embeddingParts.join("\n").trim() || word || "lojban word",
    word,
    wordType,
    selmaho,
    definition,
    notes,
    glosses,
    rafsi,
  };
}

function buildRetrievalQueryInput(content) {
  return `${RETRIEVAL_QUERY_PREFIX}${content}`;
}

function buildRetrievalDocumentInput(content, title) {
  const safeTitle = stringValue(title) || "none";
  return RETRIEVAL_DOCUMENT_PREFIX.replace("{title}", safeTitle).replace(
    "{text}",
    content,
  );
}

function embedQueryText(content) {
  return embedText(buildRetrievalQueryInput(content));
}

function embedDocumentText(content, title) {
  return embedText(buildRetrievalDocumentInput(content, title));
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
    const glossWord = stringValue(item.word);
    const glossMeaning = stringValue(item.meaning);
    if (!glossWord) {
      continue;
    }
    glosses.push(glossMeaning ? `${glossWord} (${glossMeaning})` : glossWord);
  }

  return glosses;
}

function normalizeRafsi(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => stringValue(item))
      .filter((item) => item.length > 0);
  }

  const raw = stringValue(value);
  if (!raw) {
    return [];
  }
  return raw.split(/\s+/).map((item) => item.trim()).filter(Boolean);
}

function getResultScore(result) {
  if (typeof result.similarity === "number") {
    return result.similarity;
  }
  if (typeof result.score === "number") {
    return result.score;
  }
  return null;
}

function stringValue(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value);
}

function formatBytes(value) {
  const units = ["B", "KB", "MB", "GB"];
  let number = Math.max(0, Number(value) || 0);
  let unit = 0;
  while (number >= 1024 && unit < units.length - 1) {
    number /= 1024;
    unit += 1;
  }
  const digits = unit === 0 ? 0 : 1;
  return `${number.toFixed(digits)} ${units[unit]}`;
}

function debounce(callback, waitMs) {
  let timeoutId = null;
  return (...args) => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    timeoutId = window.setTimeout(() => callback(...args), waitMs);
  };
}

function delay(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function countStoredEntries() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);

    request.onerror = () => {
      reject(request.error ?? new Error("Failed to open IndexedDB."));
    };

    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.close();
        resolve(0);
        return;
      }

      const transaction = db.transaction(DB_STORE, "readonly");
      const store = transaction.objectStore(DB_STORE);
      const countRequest = store.count();

      countRequest.onerror = () => {
        db.close();
        reject(countRequest.error ?? new Error("Failed to count entries."));
      };

      countRequest.onsuccess = () => {
        const count = Number(countRequest.result || 0);
        db.close();
        resolve(count);
      };
    };
  });
}

function deleteDatabase(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);

    request.onerror = () => {
      reject(request.error ?? new Error(`Could not delete ${name}.`));
    };

    request.onblocked = () => {
      reject(
        new Error(
          "Database delete is blocked by another open tab. Close other tabs and retry.",
        ),
      );
    };

    request.onsuccess = () => {
      resolve();
    };
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  if (!import.meta.env.PROD) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      })
      .catch(() => {
        // Ignore cleanup errors in development.
      });
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Service worker registration failed:", error);
    });
  });
}
