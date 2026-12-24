import { useState } from "react";
import JoditEditor from "jodit-react";

const BUTTONS = [
  "paragraph", "|",
  "bold", "italic", "strikethrough", "|",
  "ul", "ol", "|",
  "link", "eraser", "|",
  "undo", "redo",
];

/** Ready-made Jodit editor. `value` and `onChange` carry HTML. Load it with lazy(): it is heavy. */
export default function RichTextEditor({ value, onChange, label, dir, lang }) {
  // Jodit rebuilds the whole editor when the config object changes, so keep one.
  const [config] = useState(() => ({
    language: "ar", // toolbar labels, not the content
    direction: dir,
    minHeight: 240,
    buttons: BUTTONS,
    toolbarAdaptive: false,
    statusbar: false,
    link: { noFollowCheckbox: false, modeClassName: false },
    disablePlugins: ["source"], // it loads scripts from a CDN
    events: {
      afterInit({ editor }) {
        editor.setAttribute("role", "textbox");
        editor.setAttribute("aria-multiline", "true");
        editor.setAttribute("aria-label", label);
        editor.setAttribute("lang", lang);
      },
    },
  }));

  return <JoditEditor config={config} value={value} onChange={onChange} />;
}
