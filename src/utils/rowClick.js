// Controls inside a row keep their own click. `dialog` is here because some
// rows hold one (see OwnershipActions), and its clicks bubble up to the row.
const OWN_CLICK = "a, button, input, select, textarea, label, dialog";

/**
 * Props for a <tr> that opens its record on click. Give the row a button too
 * (RowActions `onView`): a <tr> can't be reached from the keyboard.
 */
export function rowClick(open) {
  return {
    className: "row-clickable",
    onClick(e) {
      if (e.target.closest(OWN_CLICK)) return;
      // Selecting text, e.g. to copy a phone number, ends with a click as well.
      const selection = window.getSelection();
      if (!selection.isCollapsed && e.currentTarget.contains(selection.anchorNode)) return;
      open();
    },
  };
}
