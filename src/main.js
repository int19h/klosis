import "./styles.css";
import {
  env as hfEnv,
  pipeline as hfPipeline,
} from "@huggingface/transformers";
import {
  BrivlaType,
  analyseBrivla as analyseBrivlaFromJvotci,
  normalise as normaliseLojbanWord,
  searchSelrafsiFromRafsi,
} from "./vendor/latkerlo-jvotci.js";
import ortWasmThreadedMjsUrl from "./ort/ort-wasm-simd-threaded.jsep.mjs?url";
import ortWasmThreadedWasmUrl from "./ort/ort-wasm-simd-threaded.jsep.wasm?url";

const DICTIONARY_URL = "https://lensisku.lojban.org/api/export/cached/en/json";

const DB_NAME = "KlosisVectorStoreV3";
const DB_VERSION = 1;
const DB_META_STORE = "meta";
const DB_ENTRY_STORE = "entries";
const DICTIONARY_META_KEY = "dictionary";

const EMBEDDING_MODEL = "onnx-community/embeddinggemma-300m-ONNX";
const EMBEDDING_DTYPE = "q4";
const EMBEDDING_DEVICE = "wasm";
const EMBEDDING_SCHEMA_VERSION = 1;
const RETRIEVAL_QUERY_PREFIX = "task: search result | query: ";
const RETRIEVAL_DOCUMENT_PREFIX = "title: {title} | text: {text}";

const IMPORT_EMBED_BATCH_SIZE = 64;
const SCORE_BATCH_ROWS = 192;
const MAX_WASM_THREADS = 8;
const USE_WASM_PROXY = false;

const PAGE_SIZE = 20;
const PRELOAD_PAGES = 3;
const SEARCH_DEBOUNCE_MS = 350;
const SEARCH_QUERY_PARAM = "q";

let embeddingPipelinePromise = null;
const embeddingPipelineProgressSubscribers = new Set();
let mathJaxReadyPromise = null;
const rafsiDecompositionCache = new Map();

const elements = {
  emptyState: document.getElementById("empty-state"),
  importState: document.getElementById("import-state"),
  searchState: document.getElementById("search-state"),
  downloadButton: document.getElementById("download-button"),
  updateButton: document.getElementById("update-button"),
  queryInput: document.getElementById("query-input"),
  queryRafsi: document.getElementById("query-rafsi"),
  searchMeta: document.getElementById("search-meta"),
  results: document.getElementById("results"),
  sentinel: document.getElementById("results-sentinel"),
  downloadProgress: document.getElementById("download-progress"),
  downloadProgressLabel: document.getElementById("download-progress-label"),
  modelProgress: document.getElementById("model-progress"),
  modelProgressLabel: document.getElementById("model-progress-label"),
  importProgress: document.getElementById("import-progress"),
  importProgressLabel: document.getElementById("import-progress-label"),
  importStatusText: document.getElementById("import-status-text"),
  errorText: document.getElementById("error-text"),
};

const state = {
  db: null,
  dictionaryCount: 0,
  dictionaryMetadata: null,
  importInProgress: false,
  searchInProgress: false,
  searchToken: 0,
  currentQuery: "",
  queryRafsiBreakdown: null,
  resultOrder: [],
  resultScores: null,
  renderedResults: 0,
  corpus: makeEmptyCorpus(),
  corpusLoadPromise: null,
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
  restoreQueryFromUrl();
  window.addEventListener("popstate", handlePopState);
  void ensureMathJaxReady();
  await ensureVectorDb();
  sentinelObserver.observe(elements.sentinel);
  await refreshDictionaryState();
  if (elements.queryInput.value.trim().length > 0) {
    await runSearch();
  }
}

function makeEmptyCorpus() {
  return {
    loaded: false,
    importedAt: "",
    vectorDim: 0,
    entries: [],
    vectors: null,
    wordIndexesByKey: new Map(),
  };
}

function clearCorpusCache() {
  state.corpus = makeEmptyCorpus();
  state.corpusLoadPromise = null;
  rafsiDecompositionCache.clear();
}

function configureTransformers() {
  hfEnv.allowLocalModels = false;
  hfEnv.allowRemoteModels = true;

  if (hfEnv.backends?.onnx?.wasm) {
    hfEnv.backends.onnx.wasm.wasmPaths = {
      mjs: ortWasmThreadedMjsUrl,
      wasm: ortWasmThreadedWasmUrl,
    };

    const maxRequestedThreads = Math.max(
      1,
      Math.min(MAX_WASM_THREADS, navigator.hardwareConcurrency || 4),
    );
    const isCrossOriginIsolated = globalThis.crossOriginIsolated === true;
    hfEnv.backends.onnx.wasm.numThreads = isCrossOriginIsolated
      ? maxRequestedThreads
      : 1;

    // Proxy mode can fail to bootstrap in some browser/Vite combinations.
    hfEnv.backends.onnx.wasm.proxy = USE_WASM_PROXY;

    if (!isCrossOriginIsolated && maxRequestedThreads > 1) {
      console.warn(
        "crossOriginIsolated is false; falling back to single-threaded WASM. " +
          "Enable COOP/COEP on the page response to use multi-threaded WASM.",
      );
    }
  }
}

function dispatchEmbeddingPipelineProgress(event) {
  for (const callback of embeddingPipelineProgressSubscribers) {
    try {
      callback(event);
    } catch (error) {
      console.warn("Embedding progress callback failed:", error);
    }
  }
}

async function createEmbeddingPipeline() {
  return hfPipeline("feature-extraction", EMBEDDING_MODEL, {
    dtype: EMBEDDING_DTYPE,
    device: EMBEDDING_DEVICE,
    progress_callback: dispatchEmbeddingPipelineProgress,
  });
}

async function ensureEmbeddingPipeline(progressCallback = null) {
  if (typeof progressCallback === "function") {
    embeddingPipelineProgressSubscribers.add(progressCallback);
  }

  if (!embeddingPipelinePromise) {
    embeddingPipelinePromise = createEmbeddingPipeline().catch((error) => {
      embeddingPipelinePromise = null;
      throw error;
    });
  }

  try {
    return await embeddingPipelinePromise;
  } finally {
    if (typeof progressCallback === "function") {
      embeddingPipelineProgressSubscribers.delete(progressCallback);
    }
  }
}

async function embedTexts(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return {
      vectors: new Float32Array(0),
      rows: 0,
      dim: 0,
    };
  }

  const pipe = await ensureEmbeddingPipeline();
  const output = await pipe(texts, {
    pooling: "mean",
    normalize: true,
  });
  return tensorToMatrix(output, texts.length);
}

function tensorToMatrix(tensor, expectedRows) {
  const rawData = tensor?.data;
  const vectors =
    rawData instanceof Float32Array
      ? rawData
      : Float32Array.from(rawData ?? []);

  if (expectedRows <= 0) {
    return {
      vectors: new Float32Array(0),
      rows: 0,
      dim: 0,
    };
  }

  if (vectors.length % expectedRows !== 0) {
    throw new Error(
      `Unexpected embedding shape: rows=${expectedRows}, data=${vectors.length}`,
    );
  }

  const dim = vectors.length / expectedRows;
  if (!Number.isInteger(dim) || dim <= 0) {
    throw new Error(`Invalid embedding dimension: ${dim}`);
  }

  return {
    vectors,
    rows: expectedRows,
    dim,
  };
}

async function embedQueryText(content) {
  const matrix = await embedTexts([buildRetrievalQueryInput(content)]);
  return matrix.vectors.slice(0, matrix.dim);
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

async function ensureVectorDb() {
  if (state.db) {
    return state.db;
  }
  state.db = await openVectorDb();
  return state.db;
}

function openVectorDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_META_STORE)) {
        db.createObjectStore(DB_META_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(DB_ENTRY_STORE)) {
        db.createObjectStore(DB_ENTRY_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error ?? new Error("Failed to open vector database."));
    };

    request.onblocked = () => {
      reject(
        new Error(
          "Database upgrade is blocked by another open tab. Close other tabs and retry.",
        ),
      );
    };
  });
}

function requestToPromise(request, fallbackMessage) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error(fallbackMessage));
    };
  });
}

function transactionToPromise(tx, fallbackMessage) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => {
      resolve();
    };
    tx.onerror = () => {
      reject(tx.error ?? new Error(fallbackMessage));
    };
    tx.onabort = () => {
      reject(tx.error ?? new Error(fallbackMessage));
    };
  });
}

function getCurrentEmbeddingConfigSignature() {
  return [
    `schema:${EMBEDDING_SCHEMA_VERSION}`,
    `model:${EMBEDDING_MODEL}`,
    `dtype:${EMBEDDING_DTYPE}`,
    `device:${EMBEDDING_DEVICE}`,
    `documentPrefix:${RETRIEVAL_DOCUMENT_PREFIX}`,
    "documentFields:definition+glosses+title",
    "documentCleanup:stripDollarMarkup-v1",
  ].join("|");
}

async function readDictionaryMetadataFromDb() {
  const db = await ensureVectorDb();
  const tx = db.transaction(DB_META_STORE, "readonly");
  const raw = await requestToPromise(
    tx.objectStore(DB_META_STORE).get(DICTIONARY_META_KEY),
    "Could not read dictionary metadata.",
  );
  await transactionToPromise(tx, "Could not complete metadata read transaction.");

  if (!raw || typeof raw !== "object") {
    return null;
  }

  const entryCount = Number(raw.entryCount || 0);
  const vectorDim = Number(raw.vectorDim || 0);
  const embeddingSchemaVersion = Number(raw.embeddingSchemaVersion || 0);

  if (!Number.isFinite(entryCount) || entryCount < 0) {
    return null;
  }

  return {
    key: DICTIONARY_META_KEY,
    importedAt: stringValue(raw.importedAt),
    entryCount,
    vectorDim,
    embeddingSchemaVersion:
      Number.isFinite(embeddingSchemaVersion) && embeddingSchemaVersion >= 0
        ? embeddingSchemaVersion
        : 0,
    embeddingConfigSignature: stringValue(raw.embeddingConfigSignature),
    source: stringValue(raw.source),
    model: stringValue(raw.model),
    dtype: stringValue(raw.dtype),
    device: stringValue(raw.device),
  };
}

async function writeDictionaryMetadataToDb(metadata) {
  const db = await ensureVectorDb();
  const tx = db.transaction(DB_META_STORE, "readwrite");
  tx.objectStore(DB_META_STORE).put({
    key: DICTIONARY_META_KEY,
    importedAt: metadata.importedAt,
    entryCount: metadata.entryCount,
    vectorDim: metadata.vectorDim,
    embeddingSchemaVersion: metadata.embeddingSchemaVersion,
    embeddingConfigSignature: metadata.embeddingConfigSignature,
    source: metadata.source,
    model: metadata.model,
    dtype: metadata.dtype,
    device: metadata.device,
  });
  await transactionToPromise(tx, "Could not persist dictionary metadata.");
}

async function readExistingEntryIndex() {
  const db = await ensureVectorDb();
  const tx = db.transaction(DB_ENTRY_STORE, "readonly");
  const store = tx.objectStore(DB_ENTRY_STORE);
  const map = new Map();
  let vectorDim = 0;

  await iterateObjectStore(store, (record) => {
    if (!record || typeof record !== "object") {
      return;
    }

    const id = stringValue(record.id);
    if (!id) {
      return;
    }

    const hasVector = hasStoredVector(record.vector);
    if (vectorDim <= 0 && hasVector) {
      const vectorLength = toFloat32Array(record.vector).length;
      if (vectorLength > 0) {
        vectorDim = vectorLength;
      }
    }

    map.set(id, {
      hasVector,
      embeddingHash: stringValue(record.embeddingHash),
      entryHash: stringValue(record.entryHash),
      embeddingConfigSignature: stringValue(record.embeddingConfigSignature),
    });
  });

  await transactionToPromise(tx, "Could not read local entry index.");
  return { map, vectorDim };
}

async function upsertEmbeddedEntriesBatch(embedBatch, matrix, currentSignature) {
  if (!Array.isArray(embedBatch) || embedBatch.length === 0) {
    return;
  }

  if (matrix.rows !== embedBatch.length) {
    throw new Error(
      `Embedding batch mismatch: expected ${embedBatch.length}, got ${matrix.rows}.`,
    );
  }

  const db = await ensureVectorDb();
  const tx = db.transaction(DB_ENTRY_STORE, "readwrite");
  const store = tx.objectStore(DB_ENTRY_STORE);

  for (let i = 0; i < embedBatch.length; i += 1) {
    const item = embedBatch[i];
    const start = i * matrix.dim;
    const end = start + matrix.dim;
    const vectorSlice = matrix.vectors.subarray(start, end);
    const vectorCopy = new Float32Array(matrix.dim);
    vectorCopy.set(vectorSlice);

    store.put(
      buildStoredEntryRecord(
        item.entry,
        vectorCopy.buffer,
        item.embeddingHash,
        item.entryHash,
        currentSignature,
      ),
    );
  }

  await transactionToPromise(tx, "Could not write embedded entries.");
}

async function applyMetadataUpdatesWithoutEmbedding(
  metadataUpdates,
  currentSignature,
  existingIndexMap,
) {
  if (!Array.isArray(metadataUpdates) || metadataUpdates.length === 0) {
    return;
  }

  const db = await ensureVectorDb();
  const tx = db.transaction(DB_ENTRY_STORE, "readwrite");
  const store = tx.objectStore(DB_ENTRY_STORE);

  for (const update of metadataUpdates) {
    const existingRecord = await requestToPromise(
      store.get(update.entry.id),
      `Could not read existing entry ${update.entry.id}.`,
    );
    if (!existingRecord || !hasStoredVector(existingRecord.vector)) {
      continue;
    }

    store.put(
      buildStoredEntryRecord(
        update.entry,
        existingRecord.vector,
        update.embeddingHash,
        update.entryHash,
        currentSignature,
      ),
    );

    existingIndexMap.set(update.entry.id, {
      hasVector: true,
      embeddingHash: update.embeddingHash,
      entryHash: update.entryHash,
      embeddingConfigSignature: currentSignature,
    });
  }

  await transactionToPromise(tx, "Could not update local entry metadata.");
}

async function deleteEntriesById(ids) {
  if (!Array.isArray(ids) || ids.length === 0) {
    return;
  }

  const db = await ensureVectorDb();
  const tx = db.transaction(DB_ENTRY_STORE, "readwrite");
  const store = tx.objectStore(DB_ENTRY_STORE);

  for (const id of ids) {
    store.delete(id);
  }

  await transactionToPromise(tx, "Could not delete removed dictionary entries.");
}

async function countStoredEntriesInDb() {
  const db = await ensureVectorDb();
  const tx = db.transaction(DB_ENTRY_STORE, "readonly");
  const count = await requestToPromise(
    tx.objectStore(DB_ENTRY_STORE).count(),
    "Could not count local dictionary entries.",
  );
  await transactionToPromise(tx, "Could not finish counting local dictionary entries.");
  return Number(count || 0);
}

function buildStoredEntryRecord(
  entry,
  vector,
  embeddingHash,
  entryHash,
  currentSignature,
) {
  return {
    id: entry.id,
    word: entry.word,
    wordType: entry.wordType,
    selmaho: entry.selmaho,
    score: entry.score,
    definition: entry.definition,
    notes: entry.notes,
    glosses: entry.glosses,
    rafsi: entry.rafsi,
    vector,
    embeddingHash,
    entryHash,
    embeddingConfigSignature: currentSignature,
  };
}

async function refreshDictionaryState() {
  state.dictionaryMetadata = await readDictionaryMetadataFromDb();
  const storedCount = await countStoredEntriesInDb();
  state.dictionaryCount = storedCount;
  toggleButtons();

  if (state.dictionaryCount === 0) {
    clearCorpusCache();
    setQueryRafsiBreakdown(null);
    clearSearchResults();
    setMode("empty");
    elements.searchMeta.textContent =
      "Download the dictionary to start vector search.";
    return;
  }

  setMode("search");
  const metadata = state.dictionaryMetadata
    ? {
        ...state.dictionaryMetadata,
        entryCount: state.dictionaryCount,
      }
    : null;
  showImportSummary(metadata);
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
  setModelProgress(0, "Waiting for embedding model...");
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

    clearCorpusCache();
    clearSearchResults();

    const currentSignature = getCurrentEmbeddingConfigSignature();
    const existingIndex = await readExistingEntryIndex();
    const previousSignature = stringValue(
      state.dictionaryMetadata?.embeddingConfigSignature,
    );
    const signatureChanged =
      previousSignature.length > 0 && previousSignature !== currentSignature;
    let vectorDim =
      signatureChanged
        ? 0
        : Number(state.dictionaryMetadata?.vectorDim || 0) ||
          Number(existingIndex.vectorDim || 0);

    if (dictionary.length === 0) {
      const allExistingIds = Array.from(existingIndex.map.keys());
      if (allExistingIds.length > 0) {
        setImportStatus(
          `Dictionary source is empty. Removing ${formatNumber(allExistingIds.length)} local entries...`,
        );
        await deleteEntriesById(allExistingIds);
      }
      const metadata = {
        importedAt: new Date().toISOString(),
        entryCount: 0,
        vectorDim: 0,
        embeddingSchemaVersion: EMBEDDING_SCHEMA_VERSION,
        embeddingConfigSignature: currentSignature,
        source: DICTIONARY_URL,
        model: EMBEDDING_MODEL,
        dtype: EMBEDDING_DTYPE,
        device: EMBEDDING_DEVICE,
      };
      await writeDictionaryMetadataToDb(metadata);
      await refreshDictionaryState();
      setModelProgress(100, "No embedding needed for empty dictionary.");
      setImportStatus("Import complete: dictionary is empty.");
      return;
    }

    setImportProgress(0, dictionary.length);
    setImportStatus("Merging with local dictionary and generating embeddings...");

    const sourceIds = new Set();
    const pendingMetadataUpdates = [];
    let modelReady = false;
    let processed = 0;
    let reused = 0;
    let reembedded = 0;
    let metadataOnly = 0;
    let added = 0;
    let lastUiRefresh = performance.now();

    for (let start = 0; start < dictionary.length; start += IMPORT_EMBED_BATCH_SIZE) {
      const batch = dictionary.slice(start, start + IMPORT_EMBED_BATCH_SIZE);
      const entries = batch.map((rawEntry) => normalizeDictionaryEntry(rawEntry));

      const embedBatch = [];
      for (const entry of entries) {
        sourceIds.add(entry.id);

        const embeddingInput = buildRetrievalDocumentInput(entry.text, entry.word);
        const embeddingHash = hashString(embeddingInput);
        const entryHash = buildEntryMetadataHash(entry);
        const existing = existingIndex.map.get(entry.id);

        const needsEmbedding =
          !existing ||
          !existing.hasVector ||
          existing.embeddingHash !== embeddingHash ||
          existing.embeddingConfigSignature !== currentSignature;

        if (needsEmbedding) {
          embedBatch.push({
            entry,
            embeddingInput,
            embeddingHash,
            entryHash,
          });
          if (!existing) {
            added += 1;
          }
          continue;
        }

        if (existing.entryHash !== entryHash) {
          pendingMetadataUpdates.push({
            entry,
            embeddingHash,
            entryHash,
          });
          metadataOnly += 1;
        } else {
          reused += 1;
        }
      }

      if (embedBatch.length > 0) {
        if (!modelReady) {
          setImportStatus("Loading embedding model...");
          setModelProgressBusy("Starting model load...");
          await ensureEmbeddingPipeline(handleModelProgressEvent);
          modelReady = true;
          setModelProgress(100, "Model ready.");
          setImportStatus("Merging with local dictionary and generating embeddings...");
        }

        const embeddingInputs = embedBatch.map((item) => item.embeddingInput);
        const matrix = await embedTexts(embeddingInputs);

        if (vectorDim === 0) {
          vectorDim = matrix.dim;
        } else if (matrix.dim !== vectorDim) {
          throw new Error(
            `Embedding dimension mismatch: expected ${vectorDim}, got ${matrix.dim}.`,
          );
        }

        await upsertEmbeddedEntriesBatch(embedBatch, matrix, currentSignature);
        reembedded += embedBatch.length;

        for (const item of embedBatch) {
          existingIndex.map.set(item.entry.id, {
            hasVector: true,
            embeddingHash: item.embeddingHash,
            entryHash: item.entryHash,
            embeddingConfigSignature: currentSignature,
          });
        }
      }

      processed += entries.length;

      if (
        processed === dictionary.length ||
        performance.now() - lastUiRefresh > 100
      ) {
        setImportProgress(processed, dictionary.length);
        setImportStatus(
          `Merging entries: ${formatNumber(processed)} / ${formatNumber(dictionary.length)} (${formatNumber(reembedded)} re-embedded, ${formatNumber(reused)} reused)`,
        );
        lastUiRefresh = performance.now();
      }

      await delay(0);
    }

    if (!modelReady) {
      setModelProgress(100, "No re-embedding needed.");
    }

    if (pendingMetadataUpdates.length > 0) {
      setImportStatus(
        `Updating ${formatNumber(pendingMetadataUpdates.length)} entries without re-embedding...`,
      );
      await applyMetadataUpdatesWithoutEmbedding(
        pendingMetadataUpdates,
        currentSignature,
        existingIndex.map,
      );
    }

    const removedIds = [];
    for (const existingId of existingIndex.map.keys()) {
      if (!sourceIds.has(existingId)) {
        removedIds.push(existingId);
      }
    }
    if (removedIds.length > 0) {
      setImportStatus(
        `Removing ${formatNumber(removedIds.length)} entries no longer in source...`,
      );
      await deleteEntriesById(removedIds);
    }

    const finalEntryCount = sourceIds.size;
    if (finalEntryCount > 0 && vectorDim <= 0) {
      vectorDim = Number(existingIndex.vectorDim || 0);
    }
    if (finalEntryCount > 0 && vectorDim <= 0) {
      throw new Error("Could not determine embedding dimension for merged dictionary.");
    }

    const metadata = {
      importedAt: new Date().toISOString(),
      entryCount: finalEntryCount,
      vectorDim,
      embeddingSchemaVersion: EMBEDDING_SCHEMA_VERSION,
      embeddingConfigSignature: currentSignature,
      source: DICTIONARY_URL,
      model: EMBEDDING_MODEL,
      dtype: EMBEDDING_DTYPE,
      device: EMBEDDING_DEVICE,
    };

    await writeDictionaryMetadataToDb(metadata);

    state.dictionaryMetadata = metadata;
    state.dictionaryCount = metadata.entryCount;
    clearCorpusCache();

    setImportProgress(dictionary.length, dictionary.length);
    setImportStatus(
      `Import complete: ${formatNumber(finalEntryCount)} entries (${formatNumber(reembedded)} re-embedded, ${formatNumber(metadataOnly)} metadata-only, ${formatNumber(reused)} reused, ${formatNumber(removedIds.length)} removed, ${formatNumber(added)} added).`,
    );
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

async function ensureCorpusLoaded() {
  const metadata =
    state.dictionaryMetadata ??
    (await readDictionaryMetadataFromDb()) ?? {
      importedAt: "",
      vectorDim: 0,
    };
  const entryCount = state.dictionaryCount;

  if (entryCount === 0) {
    clearCorpusCache();
    return;
  }

  if (
    state.corpus.loaded &&
    state.corpus.importedAt === metadata.importedAt &&
    state.corpus.entries.length === entryCount &&
    state.corpus.vectorDim === metadata.vectorDim
  ) {
    return;
  }

  if (!state.corpusLoadPromise) {
    state.corpusLoadPromise = (async () => {
      elements.searchMeta.textContent =
        `Loading ${formatNumber(entryCount)} entries from local storage...`;
      const corpus = await readDictionaryCorpusFromDb(metadata);
      state.corpus = corpus;
    })().finally(() => {
      state.corpusLoadPromise = null;
    });
  }

  await state.corpusLoadPromise;
}

async function readDictionaryCorpusFromDb(metadata) {
  const metadataVectorDim = Number(metadata.vectorDim || 0);
  const entries = [];
  const vectorChunks = [];
  let vectorDim = metadataVectorDim > 0 ? metadataVectorDim : 0;

  const db = await ensureVectorDb();
  const tx = db.transaction(DB_ENTRY_STORE, "readonly");
  const store = tx.objectStore(DB_ENTRY_STORE);

  await iterateObjectStore(store, (record) => {
    if (!record || typeof record !== "object") {
      return;
    }

    const id = stringValue(record.id);
    if (!id) {
      return;
    }

    const vector = toFloat32Array(record.vector);
    if (vectorDim === 0) {
      vectorDim = vector.length;
    }

    if (vector.length !== vectorDim) {
      throw new Error(
        `Stored vector dimension mismatch for "${id}": expected ${vectorDim}, got ${vector.length}.`,
      );
    }
    if (vector.length === 0) {
      return;
    }

    const word = stringValue(record.word);
    vectorChunks.push(vector);
    entries.push({
      id,
      word,
      wordMatchKey: normalizeLojbanWordMatchKey(word),
      wordType: stringValue(record.wordType),
      selmaho: stringValue(record.selmaho),
      score: normalizeDictionaryScore(record.score),
      definition: stringValue(record.definition),
      notes: stringValue(record.notes),
      glosses: normalizeGlosses(record.glosses),
      rafsi: normalizeRafsi(record.rafsi),
    });
  });

  await transactionToPromise(tx, "Could not finish loading dictionary entries.");
  if (entries.length === 0 || vectorDim <= 0) {
    return makeEmptyCorpus();
  }

  const vectors = new Float32Array(entries.length * vectorDim);
  for (let i = 0; i < vectorChunks.length; i += 1) {
    vectors.set(vectorChunks[i], i * vectorDim);
  }
  const wordIndexesByKey = buildWordIndexesByKey(entries);

  return {
    loaded: true,
    importedAt: stringValue(metadata.importedAt),
    vectorDim,
    entries,
    vectors,
    wordIndexesByKey,
  };
}

function buildWordIndexesByKey(entries) {
  const map = new Map();
  for (let i = 0; i < entries.length; i += 1) {
    const key =
      stringValue(entries[i]?.wordMatchKey) ||
      normalizeLojbanWordMatchKey(entries[i]?.word);
    if (!key) {
      continue;
    }
    const existing = map.get(key);
    if (existing) {
      existing.push(i);
    } else {
      map.set(key, [i]);
    }
  }
  return map;
}

function iterateObjectStore(store, onValue) {
  return new Promise((resolve, reject) => {
    const request = store.openCursor();

    request.onerror = () => {
      reject(request.error ?? new Error("Failed to iterate IndexedDB cursor."));
    };

    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) {
        resolve();
        return;
      }

      try {
        onValue(cursor.value);
      } catch (error) {
        reject(error);
        return;
      }

      cursor.continue();
    };
  });
}

function toFloat32Array(value) {
  if (value instanceof Float32Array) {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new Float32Array(value);
  }
  if (ArrayBuffer.isView(value)) {
    return new Float32Array(
      value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength),
    );
  }
  if (Array.isArray(value)) {
    return Float32Array.from(value);
  }
  return new Float32Array(0);
}

function hasStoredVector(value) {
  if (value instanceof Float32Array) {
    return value.length > 0;
  }
  if (value instanceof ArrayBuffer) {
    return value.byteLength > 0;
  }
  if (ArrayBuffer.isView(value)) {
    return value.byteLength > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  return false;
}

async function runSearch() {
  const query = elements.queryInput.value.trim();
  state.currentQuery = query;
  syncQueryToUrl(query);
  clearError();

  if (state.importInProgress || state.dictionaryCount === 0) {
    return;
  }

  if (query.length === 0) {
    setQueryRafsiBreakdown(null);
    clearSearchResults();
    showImportSummary(
      state.dictionaryMetadata
        ? {
            ...state.dictionaryMetadata,
            entryCount: state.dictionaryCount,
          }
        : null,
    );
    return;
  }

  state.searchInProgress = true;
  const token = ++state.searchToken;

  try {
    elements.searchMeta.textContent =
      `Preparing search across ${formatNumber(state.dictionaryCount)} entries...`;

    await ensureCorpusLoaded();
    if (token !== state.searchToken) {
      return;
    }

    const corpus = state.corpus;
    if (!corpus.loaded || !corpus.vectors || corpus.entries.length === 0) {
      setQueryRafsiBreakdown(null);
      clearSearchResults();
      elements.searchMeta.textContent = "No dictionary entries are available.";
      return;
    }

    const queryRafsiBreakdown = decomposeWordToRafsi(query, {
      corpus,
      typeHint: "",
      requireSingleWord: true,
    });
    setQueryRafsiBreakdown(queryRafsiBreakdown);
    const queryRafsiPromotion = collectRafsiPromotionIndexes(
      queryRafsiBreakdown,
      corpus,
      query,
    );

    const mathJaxPromise = ensureMathJaxReady();
    elements.searchMeta.textContent = "Embedding query...";
    const queryEmbedding = await embedQueryText(query);
    if (token !== state.searchToken) {
      return;
    }

    const ranking = await scoreAndRankCorpus(queryEmbedding, token);
    if (!ranking || token !== state.searchToken) {
      return;
    }

    await mathJaxPromise;
    if (token !== state.searchToken) {
      return;
    }

    state.resultOrder = promoteExactAndRafsiWordMatches(
      ranking.order,
      ranking.scores,
      query,
      corpus.entries,
      queryRafsiPromotion,
    );
    state.resultScores = ranking.scores;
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

async function scoreAndRankCorpus(queryVector, token) {
  const corpus = state.corpus;
  const vectors = corpus.vectors;
  const entryCount = corpus.entries.length;
  const vectorDim = corpus.vectorDim;

  if (!vectors) {
    return {
      scores: new Float32Array(0),
      order: [],
    };
  }

  if (queryVector.length !== vectorDim) {
    throw new Error(
      `Query vector dimension mismatch: expected ${vectorDim}, got ${queryVector.length}.`,
    );
  }

  const scores = new Float32Array(entryCount);
  const unrolledLimit = vectorDim - (vectorDim % 4);
  let row = 0;
  let lastYield = performance.now();

  while (row < entryCount) {
    const end = Math.min(row + SCORE_BATCH_ROWS, entryCount);

    for (let i = row; i < end; i += 1) {
      const base = i * vectorDim;
      let sum = 0;

      let d = 0;
      for (; d < unrolledLimit; d += 4) {
        sum += vectors[base + d] * queryVector[d];
        sum += vectors[base + d + 1] * queryVector[d + 1];
        sum += vectors[base + d + 2] * queryVector[d + 2];
        sum += vectors[base + d + 3] * queryVector[d + 3];
      }
      for (; d < vectorDim; d += 1) {
        sum += vectors[base + d] * queryVector[d];
      }

      scores[i] = sum;
    }

    row = end;

    if (row < entryCount && performance.now() - lastYield > 16) {
      if (token !== state.searchToken) {
        return null;
      }
      elements.searchMeta.textContent =
        `Scoring ${formatNumber(row)} / ${formatNumber(entryCount)} entries...`;
      await delay(0);
      lastYield = performance.now();
    }
  }

  const order = Array.from({ length: entryCount }, (_, i) => i);
  order.sort((a, b) => scores[b] - scores[a]);

  return {
    scores,
    order,
  };
}

function renderNextResultBatch(batchSize) {
  if (state.resultOrder.length === 0) {
    return;
  }

  const start = state.renderedResults;
  if (start >= state.resultOrder.length) {
    return;
  }

  const end = Math.min(start + batchSize, state.resultOrder.length);
  const fragment = document.createDocumentFragment();

  for (let rank = start; rank < end; rank += 1) {
    const entryIndex = state.resultOrder[rank];
    const entry = state.corpus.entries[entryIndex] ?? {};
    const similarity = state.resultScores ? state.resultScores[entryIndex] : null;
    const card = buildResultCard(entry, similarity, rank);
    fragment.append(card);
  }

  elements.results.append(fragment);
  state.renderedResults = end;
  updateSearchMeta();
}

function buildResultCard(entry, similarity, index) {
  const card = document.createElement("article");
  card.className = "result-card";
  card.style.setProperty("--card-delay", `${(index % 8) * 16}ms`);

  const header = document.createElement("header");
  header.className = "result-header";

  const word = document.createElement("h3");
  word.className = "word";
  word.textContent = stringValue(entry.word) || "(unknown)";
  header.append(word);

  const tags = document.createElement("div");
  tags.className = "tag-row";
  tags.append(makeTag("type", stringValue(entry.wordType) || "unknown"));

  const type = stringValue(entry.wordType).toLowerCase();
  const selmaho = stringValue(entry.selmaho);
  if (type.includes("cmavo") && selmaho) {
    tags.append(makeTag("selma'o", selmaho));
  }

  const dictionaryScore = formatDictionaryScore(entry.score);
  if (dictionaryScore) {
    tags.append(makeTag("score", dictionaryScore));
  }

  const similarityPercentage = formatSimilarityPercentage(similarity);
  if (similarityPercentage) {
    tags.append(makeTag("similarity", similarityPercentage));
  }

  header.append(tags);
  card.append(header);

  const rafsi = normalizeRafsi(entry.rafsi);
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

  const rafsiDecomposition = decomposeWordToRafsi(stringValue(entry.word), {
    corpus: state.corpus,
    typeHint: stringValue(entry.wordType),
    requireSingleWord: true,
  });
  if (rafsiDecomposition) {
    card.append(sectionTitle("Rafsi decomposition"));
    card.append(buildRafsiBreakdownRow(rafsiDecomposition.components));
  }

  const definition = stringValue(entry.definition);
  if (definition) {
    card.append(sectionTitle("Definition"));
    const definitionBlock = document.createElement("p");
    definitionBlock.className = "block definition";
    appendDefinitionContent(definitionBlock, definition);
    card.append(definitionBlock);
  }

  const glosses = normalizeGlosses(entry.glosses ?? entry.gloss_keywords);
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

  const notes = stringValue(entry.notes);
  if (notes) {
    card.append(sectionTitle("Notes"));
    const notesBlock = document.createElement("p");
    notesBlock.className = "block notes";
    appendNotesContent(notesBlock, notes);
    card.append(notesBlock);
  }

  return card;
}

function appendDefinitionContent(container, definitionText) {
  const segments = splitDollarMathSegments(definitionText);
  const hasMath = segments.some((segment) => segment.type === "math");
  if (!hasMath) {
    container.textContent = definitionText;
    return;
  }

  for (const segment of segments) {
    if (segment.type === "text") {
      if (segment.value.length > 0) {
        container.append(document.createTextNode(segment.value));
      }
      continue;
    }

    container.append(createInlineMathNode(segment.value));
  }
}

function splitDollarMathSegments(text) {
  const segments = [];
  const regex = /\$([^$]*)\$/g;
  let lastIndex = 0;

  while (true) {
    const match = regex.exec(text);
    if (!match) {
      break;
    }

    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: text.slice(lastIndex, match.index),
      });
    }

    segments.push({
      type: "math",
      value: match[1] ?? "",
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({
      type: "text",
      value: text.slice(lastIndex),
    });
  }

  return segments.length > 0
    ? segments
    : [{ type: "text", value: text }];
}

function createInlineMathNode(texSource) {
  const tex = stringValue(texSource);
  if (!tex) {
    return document.createTextNode(" ");
  }

  const mathJax = globalThis.MathJax;
  if (!mathJax || typeof mathJax.tex2mml !== "function") {
    return document.createTextNode(`$${texSource}$`);
  }

  try {
    const mml = mathJax.tex2mml(tex, { display: false });
    const template = document.createElement("template");
    template.innerHTML = mml.trim();
    const mathNode = template.content.firstElementChild;
    return mathNode ?? document.createTextNode(`$${texSource}$`);
  } catch {
    return document.createTextNode(`$${texSource}$`);
  }
}

function appendNotesContent(container, notesText) {
  const segments = splitDollarMathSegments(notesText);
  for (const segment of segments) {
    if (segment.type === "math") {
      container.append(createInlineMathNode(segment.value));
      continue;
    }

    appendNotesTextWithLinks(container, segment.value);
  }
}

function appendNotesTextWithLinks(container, text) {
  const plainText = typeof text === "string" ? text : "";
  if (!plainText) {
    return;
  }

  const regex = /\{([^{}]+)\}/g;
  let lastIndex = 0;
  let matchedAny = false;

  while (true) {
    const match = regex.exec(plainText);
    if (!match) {
      break;
    }

    matchedAny = true;
    if (match.index > lastIndex) {
      container.append(document.createTextNode(plainText.slice(lastIndex, match.index)));
    }

    const linkedWord = stringValue(match[1]);
    if (linkedWord) {
      container.append(createNoteWordLink(linkedWord));
    } else {
      container.append(document.createTextNode(match[0]));
    }

    lastIndex = match.index + match[0].length;
  }

  if (!matchedAny) {
    container.append(document.createTextNode(plainText));
    return;
  }

  if (lastIndex < plainText.length) {
    container.append(document.createTextNode(plainText.slice(lastIndex)));
  }
}

function createNoteWordLink(word) {
  return createWordSearchLink(word, "notes-link");
}

function createWordSearchLink(word, className = "notes-link") {
  const text = stringValue(word);
  const link = document.createElement("a");
  link.className = className;
  link.href = buildSearchUrl(text);
  link.textContent = text;
  link.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    setSearchQuery(text, true);
  });
  return link;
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

function setQueryRafsiBreakdown(breakdown) {
  state.queryRafsiBreakdown = breakdown;
  elements.queryRafsi.innerHTML = "";

  if (!breakdown || !Array.isArray(breakdown.components) || breakdown.components.length < 2) {
    elements.queryRafsi.classList.add("hidden");
    return;
  }

  const label = document.createElement("span");
  label.className = "query-rafsi-label";
  label.textContent = "Rafsi:";
  elements.queryRafsi.append(label);
  elements.queryRafsi.append(buildRafsiBreakdownRow(breakdown.components));
  elements.queryRafsi.classList.remove("hidden");
}

function buildRafsiBreakdownRow(components) {
  const row = document.createElement("div");
  row.className = "rafsi-breakdown-row";

  for (const component of components) {
    const rafsi = stringValue(component?.rafsi);
    if (!rafsi) {
      continue;
    }

    const part = document.createElement("span");
    part.className = "rafsi-breakdown-item";

    const rafsiChip = document.createElement("span");
    rafsiChip.className = "chip rafsi-chip";
    rafsiChip.textContent = rafsi;
    part.append(rafsiChip);

    const word = stringValue(component?.word);
    if (word) {
      const arrow = document.createElement("span");
      arrow.className = "rafsi-breakdown-arrow";
      arrow.textContent = "\u2192";
      part.append(arrow);
      part.append(createWordSearchLink(word, "rafsi-link"));
    }

    row.append(part);
  }

  return row;
}

function decomposeWordToRafsi(
  word,
  { corpus = state.corpus, typeHint = "", requireSingleWord = true } = {},
) {
  const wordText = stringValue(word);
  if (!wordText) {
    return null;
  }
  if (requireSingleWord && /\s/.test(wordText)) {
    return null;
  }
  if (typeHint && !shouldTryRafsiDecomposition(typeHint)) {
    return null;
  }

  const normalized = normalizeForRafsiAnalysis(wordText);
  if (!normalized) {
    return null;
  }

  let cached = rafsiDecompositionCache.get(normalized);
  if (cached === undefined) {
    try {
      const [type, pieces] = analyseBrivlaFromJvotci(normalized);
      cached = {
        type: stringValue(type),
        pieces: Array.isArray(pieces)
          ? pieces.map((piece) => stringValue(piece)).filter(Boolean)
          : [],
      };
    } catch {
      cached = null;
    }
    rafsiDecompositionCache.set(normalized, cached);
  }

  if (!cached) {
    return null;
  }
  if (
    ![BrivlaType.LUJVO, BrivlaType.EXTENDED_LUJVO, BrivlaType.CMEVLA].includes(
      cached.type,
    )
  ) {
    return null;
  }

  const components = [];
  for (const piece of cached.pieces) {
    if (isRafsiHyphenPiece(piece)) {
      continue;
    }

    const rafsi = stringValue(piece);
    if (!rafsi) {
      continue;
    }

    components.push({
      rafsi,
      word: resolveRafsiToWord(rafsi, corpus),
    });
  }

  if (components.length < 2) {
    return null;
  }

  return {
    type: cached.type,
    components,
  };
}

function shouldTryRafsiDecomposition(typeHint) {
  const type = stringValue(typeHint).toLowerCase();
  return type.includes("lujvo") || type.includes("cmevla");
}

function isRafsiHyphenPiece(piece) {
  return ["y", "r", "n", "'y"].includes(piece);
}

function resolveRafsiToWord(rafsi, corpus) {
  const directWord = stringValue(searchSelrafsiFromRafsi(rafsi));
  if (directWord) {
    return findCorpusWordForKey(corpus, normalizeLojbanWordMatchKey(directWord)) || directWord;
  }

  return findCorpusWordForKey(corpus, normalizeLojbanWordMatchKey(rafsi));
}

function findCorpusWordForKey(corpus, key) {
  if (!key) {
    return "";
  }

  const matchIndexes = corpus?.wordIndexesByKey?.get(key);
  if (!Array.isArray(matchIndexes) || matchIndexes.length === 0) {
    return "";
  }

  const index = matchIndexes[0];
  return stringValue(corpus?.entries?.[index]?.word);
}

function collectRafsiPromotionIndexes(breakdown, corpus, query) {
  if (!breakdown || !Array.isArray(breakdown.components) || breakdown.components.length === 0) {
    return [];
  }

  const queryKey = normalizeLojbanWordMatchKey(query);
  const seen = new Set();
  const promoted = [];

  for (const component of breakdown.components) {
    const word = stringValue(component?.word);
    if (!word) {
      continue;
    }

    const key = normalizeLojbanWordMatchKey(word);
    if (!key || key === queryKey) {
      continue;
    }

    const indexes = corpus?.wordIndexesByKey?.get(key);
    if (!Array.isArray(indexes)) {
      continue;
    }

    for (const index of indexes) {
      if (!seen.has(index)) {
        seen.add(index);
        promoted.push(index);
      }
    }
  }

  return promoted;
}

function clearSearchResults() {
  state.resultOrder = [];
  state.resultScores = null;
  state.renderedResults = 0;
  elements.results.innerHTML = "";
}

function updateSearchMeta() {
  const query = state.currentQuery.trim();
  if (query.length === 0) {
    return;
  }

  const total = state.resultOrder.length;
  const shown = state.renderedResults;
  elements.searchMeta.textContent =
    `Query "${query}" - showing ${formatNumber(shown)} of ${formatNumber(total)} results.`;
}

function showImportSummary(metadata) {
  if (!metadata) {
    elements.searchMeta.textContent =
      `Dictionary ready with ${formatNumber(state.dictionaryCount)} entries. Enter a query to search.`;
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

  const currentSignature = getCurrentEmbeddingConfigSignature();
  const signatureOutdated =
    metadata.embeddingConfigSignature &&
    metadata.embeddingConfigSignature !== currentSignature;

  const suffix = signatureOutdated
    ? " Embedding configuration changed since this import. Re-download to refresh stale vectors."
    : "";

  elements.searchMeta.textContent =
    `Dictionary ready: ${formatNumber(metadata.entryCount)} entries imported on ${timestamp}.${suffix}`;
}

function restoreQueryFromUrl() {
  const query = readQueryFromUrl();
  elements.queryInput.value = query;
  state.currentQuery = query;
}

function readQueryFromUrl() {
  const searchParams = new URLSearchParams(window.location.search);
  return stringValue(searchParams.get(SEARCH_QUERY_PARAM));
}

function buildSearchUrl(query) {
  const url = new URL(window.location.href);
  if (query) {
    url.searchParams.set(SEARCH_QUERY_PARAM, query);
  } else {
    url.searchParams.delete(SEARCH_QUERY_PARAM);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

function syncQueryToUrl(query, pushHistory = false) {
  const nextUrl = buildSearchUrl(query);
  const currentUrl =
    `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl === currentUrl) {
    return;
  }

  if (pushHistory) {
    history.pushState(null, "", nextUrl);
  } else {
    history.replaceState(null, "", nextUrl);
  }
}

function setSearchQuery(query, pushHistory = false) {
  const normalized = stringValue(query);
  elements.queryInput.value = normalized;
  state.currentQuery = normalized;
  syncQueryToUrl(normalized, pushHistory);
  void runSearch();
}

function handlePopState() {
  const query = readQueryFromUrl();
  if (elements.queryInput.value !== query) {
    elements.queryInput.value = query;
  }
  state.currentQuery = query;
  void runSearch();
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

function setDownloadProgress(downloadedBytes, totalBytes) {
  const total = totalBytes && totalBytes > 0 ? totalBytes : null;
  const percent = total ? (downloadedBytes / total) * 100 : 0;
  elements.downloadProgress.value = Math.min(percent, 100);

  if (total) {
    elements.downloadProgressLabel.textContent =
      `${percent.toFixed(1)}% (${formatBytes(downloadedBytes)} / ${formatBytes(total)})`;
  } else {
    elements.downloadProgressLabel.textContent = `${formatBytes(downloadedBytes)}`;
  }
}

function setModelProgress(percent, label) {
  if (elements.modelProgress.hasAttribute("value")) {
    elements.modelProgress.value = Math.min(Math.max(percent, 0), 100);
  } else {
    elements.modelProgress.setAttribute(
      "value",
      String(Math.min(Math.max(percent, 0), 100)),
    );
  }
  elements.modelProgressLabel.textContent = label;
}

function setModelProgressBusy(label) {
  elements.modelProgress.removeAttribute("value");
  elements.modelProgressLabel.textContent = label;
}

function handleModelProgressEvent(event) {
  const status = stringValue(event?.status).toLowerCase();
  const artifact = formatModelArtifactName(event?.file || event?.name);
  const loaded = Number(event?.loaded);
  const total = Number(event?.total);
  const progress = Number(event?.progress);

  if (status === "download") {
    setModelProgressBusy(`Downloading ${artifact}...`);
    return;
  }

  if (status === "progress") {
    if (Number.isFinite(progress)) {
      if (Number.isFinite(loaded) && Number.isFinite(total) && total > 0) {
        setModelProgress(
          progress,
          `${progress.toFixed(1)}% ${artifact} (${formatBytes(loaded)} / ${formatBytes(total)})`,
        );
      } else if (Number.isFinite(loaded) && loaded >= 0) {
        setModelProgress(
          progress,
          `${progress.toFixed(1)}% ${artifact} (${formatBytes(loaded)})`,
        );
      } else {
        setModelProgress(progress, `${progress.toFixed(1)}% ${artifact}`);
      }
      return;
    }

    if (Number.isFinite(loaded) && Number.isFinite(total) && total > 0) {
      const computed = (loaded / total) * 100;
      setModelProgress(
        computed,
        `${computed.toFixed(1)}% ${artifact} (${formatBytes(loaded)} / ${formatBytes(total)})`,
      );
      return;
    }

    setModelProgressBusy(`Loading ${artifact}...`);
    return;
  }

  if (status === "done") {
    setModelProgressBusy(`Loaded ${artifact}; initializing model...`);
    return;
  }

  if (status === "ready") {
    setModelProgress(100, "Model ready.");
    return;
  }

  if (Number.isFinite(progress)) {
    setModelProgress(progress, `${progress.toFixed(1)}% ${artifact}`);
    return;
  }

  setModelProgressBusy("Loading embedding model...");
}

function formatModelArtifactName(value) {
  const raw = stringValue(value);
  if (!raw) {
    return "model artifact";
  }
  const slash = raw.lastIndexOf("/");
  return slash >= 0 ? raw.slice(slash + 1) : raw;
}

function setImportProgress(done, total) {
  const safeTotal = Math.max(total, 1);
  const percent = (done / safeTotal) * 100;
  elements.importProgress.value = Math.min(percent, 100);
  elements.importProgressLabel.textContent =
    `${percent.toFixed(1)}% (${formatNumber(done)} / ${formatNumber(total)})`;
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
  const definitionId = stringValue(entry.definition_id);
  const wordType = stringValue(entry.word_type);
  const selmaho = stringValue(entry.selmaho);
  const score = normalizeDictionaryScore(entry.score);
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

  const embeddingText = stripDollarMarkup(embeddingParts.join("\n").trim());
  const id = createDictionaryEntryId({
    word,
    definitionId,
    wordType,
    selmaho,
    definition,
  });

  return {
    id,
    text: embeddingText || word || "lojban word",
    word,
    wordType,
    selmaho,
    score,
    definition,
    notes,
    glosses,
    rafsi,
  };
}

function createDictionaryEntryId(parts) {
  if (parts.word) {
    return parts.word;
  }
  if (parts.definitionId) {
    return `def:${parts.definitionId}`;
  }
  const fallbackSeed = [
    parts.wordType,
    parts.selmaho,
    parts.definition,
  ].join("\u241D");
  return `entry:${hashString(fallbackSeed || "unknown-entry")}`;
}

function buildEntryMetadataHash(entry) {
  const scoreToken =
    typeof entry.score === "number" && Number.isFinite(entry.score)
      ? String(entry.score)
      : stringValue(entry.score);
  return hashString(
    [
      entry.word,
      entry.wordType,
      entry.selmaho,
      scoreToken,
      entry.definition,
      entry.notes,
      entry.glosses.join("\u241F"),
      entry.rafsi.join("\u241E"),
    ].join("\u241D"),
  );
}

function stripDollarMarkup(text) {
  if (!text) {
    return "";
  }
  return text.replace(/\$[^$]*\$/g, " ");
}

function hashString(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function normalizeDictionaryScore(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const text = stringValue(value);
  if (!text) {
    return null;
  }

  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : text;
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

  return raw
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function stringValue(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function formatDictionaryScore(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    if (Number.isInteger(value)) {
      return String(value);
    }
    return value.toFixed(3).replace(/\.?0+$/, "");
  }

  if (typeof value === "string") {
    return value;
  }

  return "";
}

function formatSimilarityPercentage(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "";
  }
  const percentage = Math.round(value * 100);
  return `${percentage}%`;
}

function promoteExactAndRafsiWordMatches(
  order,
  scores,
  query,
  entries,
  rafsiPromotionOrder = [],
) {
  const queryKey = normalizeLojbanWordMatchKey(query);
  if (!Array.isArray(order) || order.length === 0) {
    return order;
  }

  const exactMatches = [];
  const rafsiMatches = [];
  const remainder = [];
  const rafsiMatchSet = new Set(
    Array.isArray(rafsiPromotionOrder) ? rafsiPromotionOrder : [],
  );

  for (const index of order) {
    const entry = entries[index];
    const entryKey =
      stringValue(entry?.wordMatchKey) || normalizeLojbanWordMatchKey(entry?.word);

    if (queryKey && entryKey && entryKey === queryKey) {
      exactMatches.push(index);
    } else if (rafsiMatchSet.has(index)) {
      rafsiMatches.push(index);
    } else {
      remainder.push(index);
    }
  }

  exactMatches.sort((a, b) => {
    const scoreA = Number(scores?.[a]);
    const scoreB = Number(scores?.[b]);
    if (Number.isFinite(scoreA) && Number.isFinite(scoreB) && scoreA !== scoreB) {
      return scoreB - scoreA;
    }

    const wordA = stringValue(entries[a]?.word);
    const wordB = stringValue(entries[b]?.word);
    return wordA.localeCompare(wordB);
  });

  const rafsiMatchesSet = new Set(rafsiMatches);
  const orderedRafsiMatches = [];
  for (const index of rafsiPromotionOrder) {
    if (rafsiMatchesSet.has(index)) {
      orderedRafsiMatches.push(index);
      rafsiMatchesSet.delete(index);
    }
  }
  for (const index of rafsiMatches) {
    if (rafsiMatchesSet.has(index)) {
      orderedRafsiMatches.push(index);
      rafsiMatchesSet.delete(index);
    }
  }

  return exactMatches.concat(orderedRafsiMatches, remainder);
}

function normalizeLojbanWordMatchKey(value) {
  const text = stringValue(value);
  if (!text) {
    return "";
  }

  return text
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/['’ʼh]/g, "h");
}

function normalizeForRafsiAnalysis(value) {
  const text = stringValue(value);
  if (!text) {
    return "";
  }
  return normaliseLojbanWord(
    text.normalize("NFD").replace(/\p{M}+/gu, ""),
  );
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

async function ensureMathJaxReady() {
  if (globalThis.MathJax && typeof globalThis.MathJax.tex2mml === "function") {
    return globalThis.MathJax;
  }

  if (!mathJaxReadyPromise) {
    const existingConfig =
      globalThis.MathJax && typeof globalThis.MathJax === "object"
        ? globalThis.MathJax
        : {};

    globalThis.MathJax = {
      ...existingConfig,
      startup: {
        ...(existingConfig.startup || {}),
        typeset: false,
      },
    };

    mathJaxReadyPromise = import("mathjax/tex-mml-chtml.js")
      .then(() => globalThis.MathJax?.startup?.promise ?? null)
      .then(() => {
        if (!globalThis.MathJax || typeof globalThis.MathJax.tex2mml !== "function") {
          throw new Error("MathJax loaded but tex2mml is unavailable.");
        }
        return globalThis.MathJax;
      })
      .catch((error) => {
        console.warn("MathJax initialization failed.", error);
        mathJaxReadyPromise = null;
        return null;
      });
  }

  return mathJaxReadyPromise;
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
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch((error) => {
      console.error("Service worker registration failed:", error);
      });
  });
}
