let pendingRecentSearchSelection = '';

export const setPendingRecentSearchSelection = (value: string) => {
  pendingRecentSearchSelection = value;
};

export const consumePendingRecentSearchSelection = () => {
  const value = pendingRecentSearchSelection;
  pendingRecentSearchSelection = '';
  return value;
};
