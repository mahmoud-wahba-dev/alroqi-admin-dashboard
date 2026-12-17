import { useState } from "react";
import { technicianName } from "../../utils/requestStatus.js";

// The photo link is signed and expires after an hour. When it fails to load,
// the first letter of the name is shown instead.
export default function TechnicianAvatar({ technician, size = "2.25rem" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const src = technician?.photo;
  const style = { width: size, height: size };

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt=""
        style={style}
        className="shrink-0 rounded-full bg-base-200 object-cover"
        onError={() => setFailedSrc(src)}
      />
    );
  }
  return (
    <span className="avatar-initial" style={style} aria-hidden="true">
      {technicianName(technician).trim().charAt(0) || "؟"}
    </span>
  );
}
