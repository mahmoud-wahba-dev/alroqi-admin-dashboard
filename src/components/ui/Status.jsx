// A state chip. Tones: success, warning, danger, info, or none for off/inactive.
export default function Status({ tone, children }) {
  return (
    <span className="state-label" data-tone={tone}>
      {children}
    </span>
  );
}
