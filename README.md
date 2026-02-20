# Klosis

Klosis is a client-side Lojban dictionary and semantic search app. It runs in your browser, can work offline, and uses local vector embeddings for search.

## What It Does

- Downloads the English Lensisku dictionary export and stores it locally.
- Builds local embeddings for dictionary entries.
- Lets you search by meaning/concept with semantic ranking.
- Pins exact Lojban word matches to the top.
- Supports rafsi decomposition:
  - If your query can be decomposed, it shows the rafsi breakdown under the search box.
  - Matching component words are promoted near the top of results.
- Shows rich entry data: word, type, selma'o (for cmavo), score, similarity, rafsi, definition, glosses, notes.
- Renders `$...$` math in definitions and notes as MathML.
- Supports links in notes like `{valsi}`.

## Using Klosis

1. Open the app.
2. If the dictionary is empty, click `Download dictionary`.
3. Wait for import:
   - `Download` progress shows dictionary JSON download.
   - `Embedding model` shows model download/load progress.
   - `Import` shows merge/embedding progress.
4. Type a query in the search box.
5. Scroll to load more results.

## Search Behavior

- Semantic search uses local embeddings.
- Exact-word override:
  - Case-insensitive.
  - Ignores diacritics.
  - Ignores `.` and `,`.
  - Treats `'` and `h` as equivalent for Lojban matching.
- Query text is stored in the URL (`?q=...`) so searches are bookmarkable/shareable.

## Updating The Dictionary

Use `Re-download dictionary` in the top-right. Klosis does a smart merge and only recomputes embeddings when needed.

## Privacy And Storage

- Dictionary data, vectors, and metadata are stored in browser `IndexedDB`.
- The app is client-side only; search does not send your queries to a server.
- The embedding model and dictionary JSON are downloaded from remote sources during setup/update.

## Repository

- [https://github.com/int19h/klosis](https://github.com/int19h/klosis)
