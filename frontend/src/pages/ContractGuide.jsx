import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { contractGuide } from "../features/help/contractGuide";
import DocumentDialog from "../features/documents/DocumentDialog";
import "../features/help/contractGuide.css";

export default function ContractGuide() {
  const { hash } = useLocation();
  const [image, setImage] = useState(null);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <article className="user-guide">
      <header className="guide-heading">
        <div>
          <h1>Korisničko uputstvo</h1>
          <p>Evidencija ugovora · Poslovni portal</p>
          <small>Poslednje ažuriranje: 02.12.2026.</small>
        </div>
        <button className="button" onClick={() => window.print()}>
          Štampaj / Sačuvaj kao PDF
        </button>
      </header>
      <nav
        className="guide-contents"
        aria-label="Sadržaj uputstva"
        id="sadrzaj"
      >
        <h2>Sadržaj</h2>
        <ol>
          {contractGuide.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{section.title}</a>
            </li>
          ))}
        </ol>
      </nav>
      {contractGuide.map((section, index) => (
        <section
          className="guide-section"
          id={section.id}
          key={section.id}
          aria-labelledby={`heading-${section.id}`}
        >
          <h2 id={`heading-${section.id}`}>
            {index + 1}. {section.title}
          </h2>
          {section.paragraphs?.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {section.markers && (
            <div className="guide-table">
              <table>
                <thead>
                  <tr>
                    <th>Oznaka u šablonu</th>
                    <th>Podatak</th>
                  </tr>
                </thead>
                <tbody>
                  {section.markers.map(([marker, description]) => (
                    <tr key={marker}>
                      <td>
                        <code>{marker}</code>
                      </td>
                      <td>{description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {section.bullets && (
            <ul>
              {section.bullets.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          )}
          {section.steps && (
            <ol>
              {section.steps.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ol>
          )}
          {section.note && (
            <p className="guide-note">
              <strong>Napomena: </strong>
              {section.note}
            </p>
          )}
          {section.image && (
            <figure>
              <button
                className="guide-image-button"
                onClick={() => setImage(section.image)}
                aria-label={`Uvećaj sliku: ${section.image.alt}`}
              >
                <img
                  src={section.image.src}
                  alt={section.image.alt}
                  loading="lazy"
                />
              </button>
              <figcaption>{section.image.caption}</figcaption>
            </figure>
          )}
          <a className="guide-back" href="#sadrzaj">
            Nazad na sadržaj
          </a>
        </section>
      ))}
      {image && (
        <DocumentDialog
          title={image.caption || image.alt}
          onClose={() => setImage(null)}
        >
          <img
            className="guide-image-preview"
            src={image.src}
            alt={image.alt}
          />
        </DocumentDialog>
      )}
    </article>
  );
}
