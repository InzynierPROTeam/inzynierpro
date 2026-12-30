# Candidate export v2

The exporter in `inzynier-data` prepares one private ZIP for the initial catalogue. InżynierPRO owns the contract (#369) and imports it once (#371). The producer handoff is #373. The [JSON Schema](../packages/api-contracts/src/modules/candidates/schema.json) and [synthetic example](../packages/api-contracts/src/modules/candidates/fixture.json) group the individual files by role. Decode each file with candidateValidation to reject excess properties. Effect also validates calendar days, evidence and path subsets.

## Producer checklist

1. Preserve original data, identifiers and the private mapping in the source project. Select only final candidates after upstream deduplication. Exclude archives, raw dumps, logs, manifests from earlier runs and rejected material.
2. Assign a random UUIDv4 once per exported entity, including assets, groups and merged record aliases. Reuse it across references and any rebuild. Never derive it from a question or expose the mapping. Official publication and qualification codes remain public identifiers.
3. Build a fresh allowlisted export. Remove provider names and prefixes, author details, posts, contact details, handles, watermarks, source URLs other than official references, filenames and embedded metadata. Inspect free text, rendered images, links and archive entries. Omit an unsafe attachment and its reference. Fail the export on unresolved identifying content. Never copy raw metadata wholesale.
4. Decode stringified arrays, maps, numbers and booleans. Omit unavailable optional fields. Zero, false and empty lists are valid observations. Use UTF-8 JSON, ISO calendar dates (YYYY-MM-DD) for source days, and no unknown fields. Check all files against the generated schema and validate references across files.
5. Reconcile exported counts by kind and file with the selected input. Deliver the ZIP privately. Keep real records, mappings and assets out of the application repository, fixtures and issue tracker.

## Archive

Root `manifest.json` lists all data files. Paths are relative, unique and confined to the archive. Use regular files only. No nested archives. Example with one batch:

```json
{
  "format": "inzynierpro.candidates",
  "version": 2,
  "catalogue": "catalogue.json",
  "batches": ["batches/001.json"],
  "assets": [],
  "counts": { "oral": 1, "written": 0 }
}
```

Each batch is an array of 1–5000 candidates. Each asset entry has `id` (UUID), `path` (`assets/<id>.png`, .jpg or .webp) and `mediaType` matching the actual file. Convert vector drawings to clean raster images during export. In Markdown use the standard image syntax with `asset:<id>` as the destination only for declared assets. These files are private editorial evidence. Never publish or copy asset references into a draft.

`catalogue.json` contains three arrays. Array order proposes the initial order. Editors approve the tree in bulk and may rename, merge or reorder entries.

```json
{
  "documents": [],
  "categories": [
    { "id": "46573c44-5404-4c33-9ecc-b5ae2683eece", "kind": "topic", "name": "Beton i żelbet" }
  ],
  "subcategories": [
    {
      "id": "b9cee37c-458c-48af-a180-9704a7311d88",
      "categoryId": "46573c44-5404-4c33-9ecc-b5ae2683eece",
      "name": "Pielęgnacja betonu"
    }
  ]
}
```

Documents have UUID `id`, `title` and optional `publicationId` (ELI or EUR-Lex identifier), `officialUrl`. A document category uses `kind: "document"` and requires `documentId`. At most one root per document. Topics omit that field. Resolve official identities to V2 documents, leaving title-only matches for review. Select editions during verification. A valid external reference with no V2 match can wait for editorial resolution. A broken archive reference is invalid.

## Candidate

```json
[
  {
    "externalId": "8ac563cd-d675-4121-a53c-3da958419371",
    "kind": "oral",
    "question": "Jak pielęgnować beton po ułożeniu?",
    "classification": {
      "categoryId": "46573c44-5404-4c33-9ecc-b5ae2683eece",
      "subcategoryId": "b9cee37c-458c-48af-a180-9704a7311d88"
    },
    "assessment": { "usefulness": "core", "difficulty": 2, "requiresDrawing": false },
    "statistics": { "independentReports": 7, "occurrences": 12 }
  }
]
```

Only `externalId` (unique UUIDv4), `kind` (oral or written) and nonblank Markdown `question` are mandatory for imported records. Direct intake in InżynierPRO omits the external ID. Optional fields follow. All IDs below refer to exported UUIDs except official codes.

- `answers` for written material is an array of objects with Markdown `text` and optional boolean `correct`. Oral `answer`, shared `explanation` and `legalBasisHint` are Markdown strings. Incomplete answers are allowed at intake.
- `classification` accepts `documentId` (from legalActId), oral `categoryId` and `subcategoryId` belonging to that category, `semanticGroupId`, `variantGroupId`, and text `learningObjective`, `topic`, `domain`, `questionType`, `knowledgeType`. Group IDs are editorial hints only.
- `classification.paths` and `recommendedPaths` are arrays of exact strings such as `PIIB/konstrukcyjno-budowlana/kierowanie/bez-ograniczen`. Prefix each existing triple with its general chamber (PIIB or IARP). Validate against #368. Never multiply independent lists. Recommendations must be a subset. Empty or absent recommendations require assessment. `specialtyRelevance` maps specialty codes to integers 0–3.
- `classification.pathEvidence` is an array of objects with required `path` from paths and `basis` (piib-act, piib-standard, iarp-act or ai), optional `syllabusSession`, `reference`, `officialUrl`, `stateDate` and `depth` (general or detailed). Use IARP evidence for architecture. A syllabus session never counts as an exam report.
- `assessment` accepts `usefulness` (core, standard, supplementary, doubtful), integer `difficulty` and `confidence` (1–3), boolean `requiresDrawing`, `requiresCalculation`, `requiresExperience`, string array `risks`, text `legal`, `legalEvidence`, `legalUnit`, `sourceStatus` and date `repealDate`. Model agreement never verifies a draft.
- `statistics` accepts nonnegative integers `independentReports`, `occurrences`, `sourceRecordCount` (from facebookThreads, facebookOccurrences and sourceRecords), `reportsByYear` (year to nonnegative count), dates `firstSeenAt`, `lastSeenAt`, `addedAt`, numeric `freshnessScore` (0–100), and optional `mergedIds` array of remapped aliases. Derive popularity from independent reports. Never sum annual counts to estimate unique reports.
- `statistics.reportedRegions` and `reportedSessions` are separate arrays of strings containing explicit chamber and session hints. Preserve uncertainty. Do not infer pairs, invent individual reports or substitute observation dates. Only confirmed matches feed learner details.

## Import acceptance

Run `pnpm --filter @inzpro/backend import-candidates ./candidates.zip` after reference setup. Validate before storing. Report file, item and field for errors without echoing payloads. Store original sanitized records and private assets, skip already imported external IDs and report totals. No automatic content matching, synchronization, admin upload or publication. Compare stored counts with the manifest, inspect the proposed tree and test a sample through independent editing, verification and human publication.
