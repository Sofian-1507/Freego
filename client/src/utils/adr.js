// The design shows IDs like ADR-042. The API has no such field, so number by creation order.
export const adr = (number) => `ADR-${String(number).padStart(3, '0')}`;

export const numberDecisions = (all) => {
  const oldestFirst = [...all].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a._id.localeCompare(b._id)
  );
  return new Map(oldestFirst.map((d, i) => [d._id, adr(i + 1)]));
};
