# Qualification catalogue for launch

Use the [Construction Law, Dz.U. 2026 poz. 524](https://eli.gov.pl/eli/DU/2026/524/ogl), [updated text including positions 605, 646, 1161 and 1347][PB]. Article 14(1) enumerates specialities and 14(3)(1–6) defines the six routes. Article 15a(1) includes site development plans within the designer's speciality. The scope limits below come from Article 15a. The [professional preparation regulation, Dz.U. 2019 poz. 831](https://eli.gov.pl/api/acts/DU/2019/831/text.html) under Article 16 governs eligibility (annexes 2 and 3). ELI lists the original regulation in force without a separate consolidated text.

## PIIB

Every populated cell gives **three** paths. Read each under [Art. 14(3) and Art. 15a, Dz.U. 2026 poz. 524 as amended][PB]. Paragraph numbers link to that text. Use these syllabus letters per column ([ADR-0032](../adr/0032-syllabi-and-path-scope-per-session.md)).

| Scope                   | Design (projektowanie) | Site management (kierowanie) | Both (laczne) |
| ----------------------- | ---------------------- | ---------------------------- | ------------- |
| bez-ograniczen          | P                      | W                            | P or W        |
| w-ograniczonym-zakresie | Po                     | Wo                           | Po or Wo      |

Take the union for both. Ignore M (master craftsman, Art. 15a(24), no separate V2 path).

| Column and specialization                   | Unrestricted                                                                                                                                                                                       | Restricted                                                                                                                                                                                                                               |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kb konstrukcyjno-budowlana                  | [§4][PB] Structural design, management of structural and architectural works                                                                                                                       | [§5][PB] Structure only, ≤1000 m³, height ≤12 m, ≤3 above-ground storeys each ≤4.8 m, direct foundations ≤3 m deep on stable bearing ground, spans ≤6 m, cantilevers ≤2 m, no on-site prestressing or need to account for mining effects |
| ID inzynieryjna-drogowa                     | [§9][PB] Roads including aircraft movement and parking roads, excluding engineering structures except culverts                                                                                     | [§10][PB] Local, access and internal roads with the same exclusion, airport roads outside aircraft movement and parking                                                                                                                  |
| IM inzynieryjna-mostowa                     | [§§6–7][PB] Road engineering structures, railway bridges, viaducts, culverts, retaining walls, line tunnels and pedestrian overpasses and underpasses. Designers also calculate hydraulic openings | [§8][PB] Culverts and single prefabricated spans ≤21 m on stable ground                                                                                                                                                                  |
| IKl inzynieryjna-kolejowa-obiekty-budowlane | [§11][PB] Stations, lines, sidings and other railway structures excluding §6(2) structures, §22 railway power and electrical systems and signalling                                                | [§12][PB] Railway structures including stations, lines and sidings, excluding lines designed for >200 km/h                                                                                                                               |
| IKz inzynieryjna-kolejowa-sterowanie-ruchem | [§13][PB] Railway safety and traffic control equipment                                                                                                                                             | [§14][PB] Same except stations with >50 turnouts and automatic block signalling on lines                                                                                                                                                 |
| IH inzynieryjna-hydrotechniczna             | [§15][PB] Marine, temporary and permanent hydraulic structures                                                                                                                                     | [§16][PB] Importance class IV or marine protected area class IV                                                                                                                                                                          |
| IW inzynieryjna-wyburzeniowa                | [§17][PB] Demolition using explosives                                                                                                                                                              | —                                                                                                                                                                                                                                        |
| IT instalacyjna-teletechniczna              | [§18][PB] Wired and wireless telecommunications and associated infrastructure                                                                                                                      | [§19][PB] Local lines and installations with telecommunications infrastructure                                                                                                                                                           |
| IS instalacyjna-sanitarna                   | [§20][PB] Heating, ventilation, gas, hydrogen, water and sewer networks and installations                                                                                                          | [§21][PB] Installations, connections and equipment installation for structures ≤1000 m³                                                                                                                                                  |
| IE instalacyjna-elektryczna                 | [§22][PB] Electrical and power networks, installations and equipment including traction, supply and turnout heating                                                                                | [§23][PB] Installations and connections ≤1 kV in structures ≤1000 m³                                                                                                                                                                     |

## IARP

Use architektoniczna. Each line is a separate path under [Art. 14(1)(1), 14(3) and 15a, Dz.U. 2026 poz. 524 as amended][PB].

| Lines in order                          | Scope                   | Permitted work                                                                                              |
| --------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1 projektowanie, 2 kierowanie, 3 laczne | bez-ograniczen          | [Art. 15a(2)][PB] Architecture of the structure                                                             |
| 4 projektowanie, 5 kierowanie, 6 laczne | w-ograniczonym-zakresie | [Art. 15a(3)][PB] Architecture of structures ≤1000 m³ in farmstead development or on land designated for it |

## Entry at launch

In specializations select the general chamber and enter each stable code with its Polish name, distinguishing the two railway descriptions. Reuse the three codes in qualification-kinds and two in qualification-scopes. In path-catalogue create one named unpublished path per permitted triple. Check 57 PIIB and 6 IARP paths before publication. Exam access and sessions are separate ([ADR-0025](../adr/0025-configured-paths-goals-and-access.md)).

For SQL entry in one transaction resolve general_chambers by code, populate specializations with general_chamber_id and reuse qualification_kinds and qualification_scopes by code. Insert each approved row as follows, checking each insert returns one ID before committing.

```sql
INSERT INTO qualification_paths (name, specialization_id, qualification_kind_id, qualification_scope_id)
SELECT $1, s.id, k.id, q.id
FROM specializations s
JOIN general_chambers c ON c.id = s.general_chamber_id
JOIN qualification_kinds k ON k.code = $2
JOIN qualification_scopes q ON q.code = $3
WHERE s.code = $4 AND c.code = $5
RETURNING id;
```

Open points for review: Article 15a(12) does not repeat the exclusions in (11), and (21) does not name hydrogen explicitly. Confirm borderline work with the chamber before describing it as covered. Neither question creates an extra path.

[PB]: https://eli.gov.pl/api/acts/DU/1994/414/text/U/D19940414Lj.pdf#page=22
