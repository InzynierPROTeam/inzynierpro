# Review cards use the current review rules

A review card is a projection of the question's learning events ([ADR-0005](0005-srs-evidence-and-written-oral-separation.md)). Rebuilding one replays the answers to the question's current substantive content through the current rating mapping and scheduler, including answers given before those last changed. What an answer recorded, such as its result, time, assistance level or self-assessment, is used as stored. The `rules_version` kept on events and cards is not read back.

We accept this while there is a single version of the rules: replaying an answer under the rules of its time and recalculating it under the current ones then give the same card. So we do not tell the two apart or keep a second set of rules that nothing would run.

The first change of the mapping, the scheduler or its parameters revisits this decision, tracked in [#323](https://github.com/InzynierPROTeam/inzynierpro/issues/323): either earlier answers keep the rules they were given under, or the whole history is recalculated with the new ones. As the code stands, such a change would recalculate a card's history only when its question is next answered, and every other card would stay as stored.
