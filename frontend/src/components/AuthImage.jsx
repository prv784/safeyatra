import { useEffect, useState } from 'react';
import api from '../api/client.js';

// Private images need the login token, so fetch them as a blob instead of using a plain <img src>.
export default function AuthImage({ url, alt, className }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl;
    api
      .get(url, { responseType: 'blob' })
      .then(({ data }) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(data);
        setSrc(objectUrl);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (failed) return <p className="text-sm text-slate-500">The image could not be loaded.</p>;
  if (!src) return <div className={`animate-pulse rounded bg-slate-100 ${className}`} style={{ minHeight: 120 }} />;
  return <img src={src} alt={alt} className={className} />;
}
