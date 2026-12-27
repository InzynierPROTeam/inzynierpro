# Syllabi and path scope per session

## Model

A Syllabus is a series published by a general chamber, such as PIIB's list of legal acts, PIIB's list of standards or IARP's list of legal acts. A SyllabusEdition is one published list: its number and date, the legal state date, the exam sessions it covers, a link to the previous edition and the original file. Publishers forbid redistributing these files, so the original stays visible to editors only. A SyllabusInterpretation is our structured reading of an edition, versioned so that fixing our mistake never changes the official edition (ADR-0007).

An interpretation item names a document and how its edition is built (ADR-0031): a consolidated or original text with either the amendments the list names (PIIB) or every amendment in force by the state date (IARP's "ze zm."), or a document outside ELI. It also records the paths the item applies to, the required depth of knowledge per path when the list gives one (IARP's detailed or general knowledge), and an optional partial scope: the list's note, such as "Rozdział I w zakresie dostępności architektonicznej", with the units it covers when known.

Each general chamber has a mapping from its list to paths, kept in code. PIIB maps a specialty column and the letters P, Po, W and Wo to kind and scope; combined paths take the union of design and construction letters; M is ignored while no master path exists. IARP's six permission lines map directly to the kinds and scopes of the architectural specialization.

## Reading a list

Editors upload the list's PDF and choose its sessions. A parser per format proposes the interpretation: PIIB's table is read from text positions, IARP's numbered items from text. Every citation is checked against ELI, unknown markings are rejected, and the result is compared with the previous edition's interpretation. A `syllabus_review` work item shows a summary and the differences only. Rows that cannot be read with confidence become blocking warnings and go to a form. The form is always available, side by side with the PDF, to enter a list without parsing or to complete a partial reading; both paths end in the same review.

Depth of knowledge is shown in the path's sources and never changes question selection. A partial scope is shown and highlighted in the fragment viewer; questions are not filtered by it automatically, because "within accessibility" is a judgement. The review lists the path's questions whose essential references fall outside the covered units, and editors decide their path assignment (ADR-0030).

## Path scope per session

Confirming an interpretation creates, for every path it applies to, a new path scope version bound to the sessions of that list: the documents, each document's edition, their order, depth and partial scope. Earlier versions remain. A learner studies the scope of the list for their own target session: its documents, the editions the fragment viewer opens and the questions from those documents. Someone sitting the spring exam keeps the spring list after the autumn list is confirmed. When no confirmed list names the learner's session, the learner studies the scope of the latest session and moves to the new list automatically once it is confirmed, with a material update notice. Learning history and SRS remain shared per path and study kind, independent of scope versions (ADR-0005).

The list of legal acts and the list of standards are confirmed separately, and each is current for a session only once an edition of its own kind names that session. The list of legal acts is what matters most: the learner is told prominently whether it is current for their session or not out yet, and the standards get a quieter line of their own. A version therefore records which list of each kind its documents come from, which sessions each kind is confirmed for and which version it was built from. An edition that names several sessions builds one version per distinct earlier scope, so a session keeps the other list it already had.

A material update compares a new version with the one it was built from: added and dropped documents count their written questions as new and withdrawn, and a changed edition, depth, partial scope or covered units counts written and oral questions on that document as updated.

A new document takes its list position by default; editors may reorder documents per path, and the order carries over to the next version for documents that stay (ADR-0008). A document dropped from a list leaves the scope: its questions leave new sessions while history and SRS stay. A new document brings all its published questions, and the review warns about documents without questions. Confirmation triggers impact analysis (ADR-0031) for every document whose edition differs from the path's previous scope version.

Mock exam blueprints stay per path (ADR-0004). A draw uses the learner's scope, so a section whose documents are missing from it is unavailable like a section with too few questions. The review warns when a new scope invalidates a blueprint; nothing changes a blueprint automatically. Oral categories are not part of any list and stay assigned to paths directly.
