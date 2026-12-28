# Agent-led editing and verification

The catalogue is built from question candidates (ADR-0018) by editors' AI clients through MCP (ADR-0033). A person does not review every question: agents develop and verify, and a person publishes verified work in batches after a glance at a summary. The system still calls no model API (ADR-0009); every agent is a client an editor connected.

## Guidelines per content kind

Editorial guidelines are several documents, each versioned on its own as in ADR-0033: general, written questions, oral questions, knowledge checks, verification, images, site articles and FAQ. `read_guidelines` takes a kind and returns the general guidelines with that kind's. Every proposal and verification records the versions it read. The development seed has a sample of each; production versions are written in admin.

## Editing

`next_candidates` claims a batch of new candidates, by default ten, filtered by kind, batch or source, for two hours; an expired claim returns them to `new`. `read_candidate` returns a candidate as delivered. A proposal that develops a candidate names it, and the candidate becomes `converted` with a link to the draft; `resolve_candidate` rejects one with a reason (ADR-0018) or marks it a duplicate of a question or candidate. One candidate may produce several drafts and several candidates may produce one.

Path assignment follows ADR-0030: a written question defaults to every path whose scope includes its document, an oral question to every path with its category. An oral proposal may carry regional links from the candidate's chamber and session hints (ADR-0008); a repeated question from another chamber adds a link to the existing question instead of a new one.

Oral categories have a kind (ADR-0008). A `document` category belongs to a reference document, and a document may have several for its topics; an agent creates one without approval, because it follows from the document, and it joins the end of each path order where the document is in scope. A `topic` category has no document and covers practical knowledge; it is proposed and approved in admin with its paths, because unchecked topical categories multiply.

## Verification

`verify_draft` needs `content:verify`. For each essential reference the agent names a unit of an edition and quotes the words that support the content. The server accepts it only if the quote occurs in that unit's text, ignoring differences in whitespace and quotation marks, and the edition is the one in force for the scope of every path the question is on (ADR-0032). A question in a `topic` category, or a practical question without a legal basis, is verified by expert judgement with reasoning alone (ADR-0030). A verification records its origin, so admin shows whether a person or an AI client verified it; learners see one verified state, because both rest on the same evidence. A verifier that finds a problem records a failed verification with its reasons, and the draft returns to editing.

Author and verifier are separated by convention, not by the server: verification runs in a new conversation started from the verification runbook, never in the editing conversation. We rejected enforcing it through MCP sessions or separate OAuth clients, because the current MCP protocol has no sessions and separate clients add friction for little gain.

## Publication

Publication stays with a person holding `content:publish`. Admin groups verified drafts into batches by document or oral category with a summary: new questions, fixes, rejected and duplicate candidates, verification origin and a random sample to read. The person publishes a batch at once, with the suggested change kind per draft (ADR-0030), and may leave out single drafts first.

## Images

An image appears only where it helps a learner remember: a spatial arrangement, dimensions on a drawing, a sequence, a comparison clearer as a diagram, or recognising what something looks like. Definitions, deadlines, one-sentence formalities, quotations and decoration get none, and each explanation, oral answer or knowledge check has at most one image. The images guidelines hold these rules and the style prompt for illustrations.

Deciding and making are separate. The editing agent files an image request with its place, kind (illustration or act figure), what it shows, the reason from the list above and, for an illustration, a ready prompt. The verification agent confirms or rejects the need against the same rules. A confirmed illustration waits in an admin queue, where a person makes it in an external image generator and uploads it; the system calls no image API. A confirmed act figure is cut by the agent from the official PDF of the edition, with its source in the caption. Inserting an image creates a draft, which clears verification, so the image and any values on it are verified before publication like the rest of the content.
