import { useState } from "react";

// The API serves files through signed links that expire after an hour. When the
// image fails to load, `fallback` is shown in its place.
export default function SignedImage({ src, fallback = null, ...imgProps }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (!src || failedSrc === src) return fallback;
  return <img src={src} {...imgProps} onError={() => setFailedSrc(src)} />;
}
