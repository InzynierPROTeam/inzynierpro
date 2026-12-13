# Faithful document structure

A reference document is shown the way its source prints it. A statute reads "Art. 18." with "1.", "1)" and "a)" under it, not "art. 18 ust. 1 pkt 1", and text that follows a list of points, such as "– przez osoby o odpowiednich kwalifikacjach zawodowych.", keeps its place. The citation and the display are separate data.

**Citation.** The `DocumentSectionAddress` stays a normalized path of `kind:designation` segments (ADR-0007) and the label derived from it ("art. 18 ust. 1 pkt 3") is used wherever a unit is cited. Kinds are generic units; the grammar in `@inzpro/domain` lists which kind may sit under which. A statute uses `cz`, `ks`, `tyt`, `dz`, `rozdz`, `odd`, `art`, `par`, `ust`, `pkt`, `lit`, `tir` and `dtir`, plus `tab` and `zal`. Norms and manuals add kinds to the same grammar.

**Display.** Every unit stores its `marker` as printed in the source and a `status` of `in_force` or `repealed`. A unit without a stored marker falls back to the default marker of its kind. The client prints the marker and never rebuilds it from the address. A letter-index suffix such as in "29a" is shown as a superscript through the rich-content `superscript` and `subscript` marks.

**Unnumbered text.** Text without a designation is a unit of kind `txt`, a sibling of the numbered units ordered by `position`. A closing part after a list is therefore a `txt` after the points, and an introduction is a `txt` before them. A `txt` unit is not citable and has no label.

**Profiles.** The set of kinds, their nesting and their default markers is a profile in code. Only the statute and regulation profile exists; a profile for another kind of document is added together with the first such document, not before.

## Considered options

- **Print the citation label as the unit's heading**: rejected because the source never prints "ust." or "pkt." and the learner reads a different document than the original.
- **Free-form markers in the address**: rejected because the address would stop being a stable, normalized identity of the fragment.
- **One `closing` field on the unit that has points**: rejected because other documents interleave text and units in other ways, and a single wrap-up field would need a new column for each of them.
- **Amendment footnotes and a parser for ELI or ISAP**: out of scope. The seed holds verbatim text of the cited units, and footnote anchors are dropped.
