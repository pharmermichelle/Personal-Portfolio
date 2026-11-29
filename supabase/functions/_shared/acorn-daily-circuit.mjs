const tiers = [3, 6, 9];

// The caller supplies the server UTC day and the branch from an accepted proof receipt.
export function recordVerifiedAcornBranch(previous, day, branch) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || (previous && day < previous.day)) {
    throw new RangeError('Invalid circuit day');
  }
  if (!Number.isInteger(branch) || branch < 1 || branch > 10) {
    throw new RangeError('Invalid verified branch');
  }
  const baseline = previous?.day === day ? previous.branches : [];
  if (baseline.includes(branch)) return { state: previous, tiersCrossed: [] };
  const branches = [...baseline, branch].sort((left, right) => left - right);
  return {
    state: { day, branches },
    tiersCrossed: tiers.filter(tier => baseline.length < tier && branches.length >= tier),
  };
}
