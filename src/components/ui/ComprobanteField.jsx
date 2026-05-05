import { useRef, useState } from "react";
import "./ComprobanteField.css";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/** Opens a comprobante (image or PDF) in a new browser tab. */
export function openComprobante({ base64, type, name }) {
  if (type === "application/pdf") {
    const byteStr = atob(base64.split(",")[1]);
    const arr = new Uint8Array(byteStr.length);
    for (let i = 0; i < byteStr.length; i++) arr[i] = byteStr.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([arr], { type }));
    const w = window.open(url, "_blank");
    if (w) setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } else {
    const w = window.open("", "_blank");
    if (w) {
      w.document.write(
        `<html><head><title>${name}</title></head>` +
          `<body style="margin:0;background:#111;display:flex;justify-content:center">` +
          `<img src="${base64}" style="max-width:100%;height:auto" /></body></html>`,
      );
      w.document.close();
    }
  }
}

/**
 * File-picker field for receipts / invoices.
 * Props:
 *   label     — string label above the button
 *   value     — { name, type, base64 } | null
 *   onChange  — (value) => void   (null = cleared)
 *   className — extra CSS class (e.g. "field--wide" for 2-col grid span)
 */
export function ComprobanteField({ label = "Comprobante / Factura", value, onChange, className = "" }) {
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const handleFile = (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // reset so same file can be re-selected
    if (!file) return;

    if (file.size > MAX_BYTES) {
      setError("El archivo no debe superar 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setError("");
      onChange({ name: file.name, type: file.type, base64: ev.target.result });
    };
    reader.readAsDataURL(file);
  };

  const remove = () => {
    setError("");
    onChange(null);
  };

  return (
    <div className={`comp-field ${className}`}>
      <span className="field__label">{label}</span>
      <div className="comp-field__row">
        <button type="button" className="comp-field__btn" onClick={() => inputRef.current.click()}>
          📎 Adjuntar
        </button>

        {value?.type?.startsWith("image/") && (
          <img
            alt={value.name}
            className="comp-field__thumb"
            src={value.base64}
            title={value.name}
            onClick={() => openComprobante(value)}
          />
        )}

        {value?.type === "application/pdf" && (
          <span className="comp-field__pdf" title={value.name}>
            📄 {value.name}
          </span>
        )}

        {value && (
          <button type="button" className="icon-button comp-field__clear" onClick={remove} title="Quitar">
            ✕
          </button>
        )}
      </div>

      {error && <span className="comp-field__error">{error}</span>}

      <input
        ref={inputRef}
        accept="image/*,application/pdf"
        className="comp-field__input"
        onChange={handleFile}
        type="file"
      />
    </div>
  );
}
