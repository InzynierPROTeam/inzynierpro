# Document editions built from ELI according to the syllabus

Candidates study the law named in the chamber's syllabus for their session, not the law in force on the day they study. A PIIB syllabus names, for each act, a consolidated text (for example `t.j.: Dz.U.25.418`), the amending provisions to include (for example `Zmiany: Dz.U.25.1080 art.41`) and one legal state date for the whole syllabus. Some acts have no consolidated text and are named by their original publication. An IARP syllabus instead names the consolidated text "ze zm." and one date by which every amendment in force counts. Non-statutory documents, such as codes of professional ethics and standards, appear without any of this.

## Automatic editions

Nobody will check thousands of units by hand, so editions of acts are built automatically from the Sejm ELI API and a person only reviews a summary. ELI serves act metadata, the official PDF and, for most acts, HTML whose units carry structural classes and path identifiers (`unit_arti`, `unit_pass`, `unit_pint`, `unit_lett`, `unit_chpt`, `unit_part`). Text quoted inside an act is marked separately. The mapping to our addresses (ADR-0007) is therefore deterministic, not a heuristic parse of plain text.

From a consolidated or original text, the amending provisions and the legal state date, the build:

1. imports the base text's structure and PDF;
2. imports each named amending provision, or, when the syllabus names none, finds through ELI every act amending the base text after it was consolidated and in force by the state date, and the articles in them that amend it;
3. applies the amendment instructions in force by the state date, recognizing the standard forms ("otrzymuje brzmienie", "dodaje się", "uchyla się", "wyrazy … zastępuje się wyrazami …"), and records for each changed unit which provision changed it;
4. validates numbering continuity, unique addresses, units without content or children, and the article count against the PDF;
5. compares the result with the document's previous edition.

An instruction the build does not recognize is never guessed. It becomes a warning naming the instruction and the unit, and an editor applies it in the tree editor; unresolved warnings block publication. Without amendments the edition is `official_consolidated` (or `original`); with them it is `editorial_consolidation`, labelled as the text according to the syllabus at its state date, never presented as an official consolidated text. The same base text, amendment set and state date always yield the same edition, so syllabi and chambers share it.

Each build opens an `edition_review` work item (ADR-0029) with a summary of units, changes and warnings and a side-by-side view of the changed units only. Publishing from it is the human check.

Acts without HTML and documents outside ELI get `pdf_only` editions from an uploaded PDF, or `metadata_only` ones; we do not parse structure out of PDFs. Copyrighted standards are normally `metadata_only`. A manual tree editor exists for rare corrections, and explicit relocations still never repoint references.

## Discarding a draft

Staff may discard an edition that was never published. Its units, the relocations recorded in it, its list of official files and its ELI builds are deleted with it, its open `edition_review` work item is dismissed, and a later build report no longer offers a comparison with it. A later draft that was compared with it is reviewed against the published edition before that draft, or without a baseline when there is none. Open reference checks that compare the edition are dismissed and the comparisons they stored are deleted; their work items and history stay. The next import of the same act builds the edition again. Uploaded and imported PDFs stay in storage.

Discarding is refused while something else rests on the draft: a later edition records relocations from it. A published edition is never discarded.

## Files

An editorial consolidation has no official PDF. Learners read it in the fragment viewer. For download and document packages (ADR-0020), the edition carries the official ELI PDFs of the base text and of each amending act, which packages include in order under their own titles. We never generate a PDF that imitates an official document.

Official syllabus files are kept for editors only, because their publishers forbid redistribution; learners see our interpretation of them (ADR-0007).

## Impact on questions

The impact of a new edition on questions is computed between any two editions of a document: changed, added, removed and relocated units, and the published question revisions with essential references to them. Each affected question gets a `reference_check` work item. An editor either records that the change between the two fragment versions does not affect correctness, which closes every other check for the same pair, confirms the published revision against the new edition by adding verification evidence without a new revision, or fixes the question through a draft (ADR-0030), after which the editor closes the check with a reason (ADR-0029). Until then learners see the question unchanged, with references opening the edition they were verified against. Confirming a new syllabus for a path triggers this analysis when a document moves to another edition (ADR-0032).
