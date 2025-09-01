import React from "react";

export default function Modal({ open, onClose, article }) {
  if (!open || !article) return null;
  const { title, url, image, publishedAt, source } = article;
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-card" onClick={(e)=>e.stopPropagation()}>
        <div className="modal-header">
          <strong>{title}</strong>
          <button className="close" onClick={onClose}>Закрити</button>
        </div>
        <div className="modal-content">
          {image && <img className="thumb" style={{height:320}} src={image} alt="" />}
          <div className="meta">{source || "UNIAN"} {publishedAt ? `• ${publishedAt}` : ""}</div>
          <div><a className="button link" href={url} target="_blank" rel="noreferrer">Перейти до джерела</a></div>
        </div>
      </div>
    </div>
  );
}
