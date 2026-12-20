// "ADR-042". The number is stored by the server (adrNumber) and never reused.
export const adr = (number) => `ADR-${String(number).padStart(3, '0')}`;

// { _id -> "ADR-042" } for a list of decisions
export const numberDecisions = (all) =>
  new Map(all.filter((d) => d.adrNumber).map((d) => [d._id, adr(d.adrNumber)]));

