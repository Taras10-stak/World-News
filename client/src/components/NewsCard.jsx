import React from "react";

export default function NewsCard({ article, onOpen }) {
  const { title, url, image, publishedAt, source } = article;
  return (
    <div className="card">
      {image && <img className="thumb" src={image} alt="" onError={(e)=>{e.currentTarget.style.display='none'}} />}
      <div className="card-body">
        <h3 className="card-title">{title}</h3>
        <div className="meta">{source || "UNIAN"} {publishedAt ? `• ${publishedAt}` : ""}</div>
      </div>
      <div className="footer">
        <button className="button" onClick={() => onOpen(article)}>Деталі</button>
        <a className="button link" href={url} target="_blank" rel="noreferrer">Джерело</a>
      </div>
    </div>
  );
}
