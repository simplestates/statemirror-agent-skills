// Easily reconstructable presentation state, with no material external action.
export const selectTab = (tab, validTabs) => validTabs.includes(tab) ? tab : validTabs[0];
export const chooseTheme = (preference) => preference === 'dark' ? 'dark' : 'light';
