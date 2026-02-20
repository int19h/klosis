import "./styles.css";
import {
  env as hfEnv,
  pipeline as hfPipeline,
} from "@huggingface/transformers";
import ortWasmThreadedMjsUrl from "./ort/ort-wasm-simd-threaded.jsep.mjs?url";
import ortWasmThreadedWasmUrl from "./ort/ort-wasm-simd-threaded.jsep.wasm?url";

const DICTIONARY_URL = "https://lensisku.lojban.org/api/export/cached/en/json";

const DB_NAME = "KlosisVectorStoreV2";
const DB_VERSION = 1;
const DB_META_STORE = "meta";
const DB_CHUNK_STORE = "chunks";
const DICTIONARY_META_KEY = "dictionary";

const EMBEDDING_MODEL = "onnx-community/embeddinggemma-300m-ONNX";
const EMBEDDING_DTYPE = "q4";
const EMBEDDING_DEVICE = "wasm";
const RETRIEVAL_QUERY_PREFIX = "task: search result | query: ";
const RETRIEVAL_DOCUMENT_PREFIX = "title: {title} | text: {text}";

const IMPORT_EMBED_BATCH_SIZE = 64;
const SCORE_BATCH_ROWS = 192;
const MAX_WASM_THREADS = 8;
const USE_WASM_PROXY = false;

const PAGE_SIZE = 20;
const PRELOAD_PAGES = 3;
const SEARCH_DEBOUNCE_MS = 350;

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
  dictionaryMetadata: null,
  importInProgress: false,
  searchInProgress: false,
  searchToken: 0,
  currentQuery: "",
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
  await ensureVectorDb();
  sentinelObserver.observe(elements.sentinel);
  await refreshDictionaryState();
}

function makeEmptyCorpus() {
  return {
    loaded: false,
    importedAt: "",
    vectorDim: 0,
    entries: [],
    vectors: null,
  };
}

function clearCorpusCache() {
  state.corpus = makeEmptyCorpus();
  state.corpusLoadPromise = null;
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

async function createEmbeddingPipeline() {
  return hfPipeline("feature-extraction", EMBEDDING_MODEL, {
    dtype: EMBEDDING_DTYPE,
    device: EMBEDDING_DEVICE,
  });
}

async function embedTexts(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return {
      vectors: new Float32Array(0),
      rows: 0,
      dim: 0,
    };
  }

  if (!embeddingPipelinePromise) {
    embeddingPipelinePromise = createEmbeddingPipeline().catch((error) => {
      embeddingPipelinePromise = null;
      throw error;
    });
  }

  const pipe = await embeddingPipelinePromise;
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
      if (!db.objectStoreNames.contains(DB_CHUNK_STORE)) {
        db.createObjectStore(DB_CHUNK_STORE, { keyPath: "id" });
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
  const chunkCount = Number(raw.chunkCount || 0);

  if (!Number.isFinite(entryCount) || entryCount < 0) {
    return null;
  }

  return {
    key: DICTIONARY_META_KEY,
    importedAt: stringValue(raw.importedAt),
    entryCount,
    vectorDim,
    chunkCount,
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
    chunkCount: metadata.chunkCount,
    source: metadata.source,
    model: metadata.model,
    dtype: metadata.dtype,
    device: metadata.device,
  });
  await transactionToPromise(tx, "Could not persist dictionary metadata.");
}

async function clearDictionaryDataInDb() {
  const db = await ensureVectorDb();
  const tx = db.transaction([DB_META_STORE, DB_CHUNK_STORE], "readwrite");
  tx.objectStore(DB_META_STORE).clear();
  tx.objectStore(DB_CHUNK_STORE).clear();
  await transactionToPromise(tx, "Could not reset local dictionary data.");
}

async function writeDictionaryChunkToDb(chunkId, vectorDim, entries, vectorsBuffer) {
  const db = await ensureVectorDb();
  const tx = db.transaction(DB_CHUNK_STORE, "readwrite");
  tx.objectStore(DB_CHUNK_STORE).put({
    id: chunkId,
    dim: vectorDim,
    count: entries.length,
    entries,
    vectors: vectorsBuffer,
  });
  await transactionToPromise(tx, `Could not write chunk ${chunkId}.`);
}

async function refreshDictionaryState() {
  state.dictionaryMetadata = await readDictionaryMetadataFromDb();
  state.dictionaryCount = Number(state.dictionaryMetadata?.entryCount || 0);
  toggleButtons();

  if (state.dictionaryCount === 0) {
    clearCorpusCache();
    clearSearchResults();
    setMode("empty");
    elements.searchMeta.textContent =
      "Download the dictionary to start vector search.";
    return;
  }

  setMode("search");
  showImportSummary(state.dictionaryMetadata);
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

    await clearDictionaryDataInDb();
    clearCorpusCache();
    clearSearchResults();

    if (dictionary.length === 0) {
      const metadata = {
        importedAt: new Date().toISOString(),
        entryCount: 0,
        vectorDim: 0,
        chunkCount: 0,
        source: DICTIONARY_URL,
        model: EMBEDDING_MODEL,
        dtype: EMBEDDING_DTYPE,
        device: EMBEDDING_DEVICE,
      };
      await writeDictionaryMetadataToDb(metadata);
      await refreshDictionaryState();
      setImportStatus("Import complete: dictionary is empty.");
      return;
    }

    setImportProgress(0, dictionary.length);
    setImportStatus("Generating embeddings and importing entries...");

    const inMemoryEntries = new Array(dictionary.length);
    let inMemoryVectors = null;
    let vectorDim = 0;
    let imported = 0;
    let chunkId = 0;
    let lastUiRefresh = performance.now();

    for (let start = 0; start < dictionary.length; start += IMPORT_EMBED_BATCH_SIZE) {
      const batch = dictionary.slice(start, start + IMPORT_EMBED_BATCH_SIZE);
      const entries = batch.map((rawEntry) => normalizeDictionaryEntry(rawEntry));
      const embeddingInputs = entries.map((entry) =>
        buildRetrievalDocumentInput(entry.text, entry.word),
      );

      const matrix = await embedTexts(embeddingInputs);
      if (matrix.rows !== entries.length) {
        throw new Error(
          `Embedding batch mismatch: expected ${entries.length}, got ${matrix.rows}.`,
        );
      }

      if (vectorDim === 0) {
        vectorDim = matrix.dim;
        inMemoryVectors = new Float32Array(dictionary.length * vectorDim);
      } else if (matrix.dim !== vectorDim) {
        throw new Error(
          `Embedding dimension mismatch: expected ${vectorDim}, got ${matrix.dim}.`,
        );
      }

      const batchVectors =
        matrix.vectors instanceof Float32Array
          ? matrix.vectors
          : Float32Array.from(matrix.vectors);

      if (batchVectors.length !== entries.length * vectorDim) {
        throw new Error(
          `Unexpected vector payload size: expected ${entries.length * vectorDim}, got ${batchVectors.length}.`,
        );
      }

      const batchBufferCopy = new Float32Array(batchVectors);
      await writeDictionaryChunkToDb(
        chunkId,
        vectorDim,
        entries,
        batchBufferCopy.buffer,
      );

      if (!inMemoryVectors) {
        throw new Error("Internal error: vector matrix was not initialized.");
      }

      inMemoryVectors.set(batchVectors, imported * vectorDim);
      for (let i = 0; i < entries.length; i += 1) {
        inMemoryEntries[imported + i] = entries[i];
      }

      imported += entries.length;
      chunkId += 1;

      if (
        imported === dictionary.length ||
        performance.now() - lastUiRefresh > 100
      ) {
        setImportProgress(imported, dictionary.length);
        setImportStatus(
          `Importing entries: ${formatNumber(imported)} / ${formatNumber(dictionary.length)}`,
        );
        lastUiRefresh = performance.now();
      }

      await delay(0);
    }

    const metadata = {
      importedAt: new Date().toISOString(),
      entryCount: dictionary.length,
      vectorDim,
      chunkCount: chunkId,
      source: DICTIONARY_URL,
      model: EMBEDDING_MODEL,
      dtype: EMBEDDING_DTYPE,
      device: EMBEDDING_DEVICE,
    };

    await writeDictionaryMetadataToDb(metadata);

    state.dictionaryMetadata = metadata;
    state.dictionaryCount = metadata.entryCount;
    state.corpus = {
      loaded: true,
      importedAt: metadata.importedAt,
      vectorDim,
      entries: inMemoryEntries,
      vectors: inMemoryVectors,
    };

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

async function ensureCorpusLoaded() {
  const metadata = state.dictionaryMetadata ?? (await readDictionaryMetadataFromDb());
  if (!metadata || metadata.entryCount === 0) {
    clearCorpusCache();
    return;
  }

  if (
    state.corpus.loaded &&
    state.corpus.importedAt === metadata.importedAt &&
    state.corpus.entries.length === metadata.entryCount &&
    state.corpus.vectorDim === metadata.vectorDim
  ) {
    return;
  }

  if (!state.corpusLoadPromise) {
    state.corpusLoadPromise = (async () => {
      elements.searchMeta.textContent =
        `Loading ${formatNumber(metadata.entryCount)} entries from local storage...`;
      const corpus = await readDictionaryCorpusFromDb(metadata);
      state.corpus = corpus;
    })().finally(() => {
      state.corpusLoadPromise = null;
    });
  }

  await state.corpusLoadPromise;
}

async function readDictionaryCorpusFromDb(metadata) {
  const entryCount = Number(metadata.entryCount || 0);
  const vectorDim = Number(metadata.vectorDim || 0);

  if (entryCount <= 0 || vectorDim <= 0) {
    return makeEmptyCorpus();
  }

  const entries = new Array(entryCount);
  const vectors = new Float32Array(entryCount * vectorDim);
  let loadedEntries = 0;

  const db = await ensureVectorDb();
  const tx = db.transaction(DB_CHUNK_STORE, "readonly");
  const store = tx.objectStore(DB_CHUNK_STORE);

  await iterateObjectStore(store, (chunk) => {
    if (!chunk || typeof chunk !== "object") {
      return;
    }

    const chunkEntries = Array.isArray(chunk.entries) ? chunk.entries : [];
    const chunkCount = Number(chunk.count || chunkEntries.length);
    const chunkDim = Number(chunk.dim || vectorDim);

    if (chunkCount <= 0) {
      return;
    }
    if (chunkDim !== vectorDim) {
      throw new Error(
        `Stored vector dimension mismatch: expected ${vectorDim}, got ${chunkDim}.`,
      );
    }

    const chunkVectors = toFloat32Array(chunk.vectors);
    if (chunkVectors.length !== chunkCount * vectorDim) {
      throw new Error(
        `Corrupt chunk data: expected ${chunkCount * vectorDim} floats, got ${chunkVectors.length}.`,
      );
    }
    if (loadedEntries + chunkCount > entryCount) {
      throw new Error("Stored chunk data exceeds declared dictionary size.");
    }

    vectors.set(chunkVectors, loadedEntries * vectorDim);
    for (let i = 0; i < chunkCount; i += 1) {
      entries[loadedEntries + i] = chunkEntries[i] ?? {};
    }
    loadedEntries += chunkCount;
  });

  await transactionToPromise(tx, "Could not finish loading dictionary chunks.");

  if (loadedEntries !== entryCount) {
    throw new Error(
      `Incomplete local dictionary data: expected ${entryCount} entries, loaded ${loadedEntries}.`,
    );
  }

  return {
    loaded: true,
    importedAt: stringValue(metadata.importedAt),
    vectorDim,
    entries,
    vectors,
  };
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

async function runSearch() {
  if (state.importInProgress || state.dictionaryCount === 0) {
    return;
  }

  const query = elements.queryInput.value.trim();
  state.currentQuery = query;
  clearError();

  if (query.length === 0) {
    clearSearchResults();
    showImportSummary(state.dictionaryMetadata);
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
      clearSearchResults();
      elements.searchMeta.textContent = "No dictionary entries are available.";
      return;
    }

    elements.searchMeta.textContent = "Embedding query...";
    const queryEmbedding = await embedQueryText(query);
    if (token !== state.searchToken) {
      return;
    }

    const ranking = await scoreAndRankCorpus(queryEmbedding, token);
    if (!ranking || token !== state.searchToken) {
      return;
    }

    state.resultOrder = ranking.order;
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
    const score = state.resultScores ? state.resultScores[entryIndex] : null;
    const card = buildResultCard(entry, score, rank);
    fragment.append(card);
  }

  elements.results.append(fragment);
  state.renderedResults = end;
  updateSearchMeta();
}

function buildResultCard(entry, score, index) {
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

  if (typeof score === "number" && Number.isFinite(score)) {
    tags.append(makeTag("score", score.toFixed(4)));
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

  const definition = stringValue(entry.definition);
  if (definition) {
    card.append(sectionTitle("Definition"));
    const definitionBlock = document.createElement("p");
    definitionBlock.className = "block definition";
    definitionBlock.textContent = definition;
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

  elements.searchMeta.textContent =
    `Dictionary ready: ${formatNumber(metadata.entryCount)} entries imported on ${timestamp}.`;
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

  const embeddingText = stripDollarMarkup(embeddingParts.join("\n").trim());

  return {
    text: embeddingText || word || "lojban word",
    word,
    wordType,
    selmaho,
    definition,
    notes,
    glosses,
    rafsi,
  };
}

function stripDollarMarkup(text) {
  if (!text) {
    return "";
  }
  return text.replace(/\$[^$]*\$/g, " ");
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
