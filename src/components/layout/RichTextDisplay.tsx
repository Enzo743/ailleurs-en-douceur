"use client";

import { useMemo } from "react";
import styles from "./richtextdisplay.module.scss";

type HeadingTag = "h1" | "h2" | "h3";

interface RichTextDisplayProps {
  html: string;
  className?: string;
  /**
   * Si défini, le contenu est rendu dans une balise de titre (h1, h2 ou h3)
   * au lieu d'un <div> de paragraphes — utile pour la hiérarchie SEO des pages.
   */
  as?: HeadingTag;
}

// Retire les paragraphes vides (ex: "<p></p>" laissé par TipTap en fin de contenu)
function stripEmptyParagraphs(html: string): string {
  return html.replace(/<p[^>]*>\s*(?:&nbsp;)?\s*<\/p>/gi, "").trim();
}

/**
 * Affiche du contenu HTML généré par TipTap (ou autre éditeur RichText)
 * Utilise dangerouslySetInnerHTML pour rendre le HTML correctement
 */
export default function RichTextDisplay({ html, className = "", as }: RichTextDisplayProps) {
  // Sanitize basic HTML to prevent XSS (simple check for script tags)
  const sanitizedHtml = useMemo(() => {
    if (!html) return "";

    // Basic sanitization - remove script and other dangerous tags
    // Note: For production, consider using a proper sanitizer like DOMPurify
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
      .replace(/javascript:/gi, "")
      .replace(/on\w+="[^"]*"/g, "");
  }, [html]);

  const content = stripEmptyParagraphs(sanitizedHtml);

  if (!content) {
    if (as) {
      const Tag = as;
      return <Tag className={className}>&nbsp;</Tag>;
    }
    return <p className={className}>&nbsp;</p>;
  }

  if (as) {
    const Tag = as;
    // Cas 1 : un seul paragraphe "<p>...</p>" → on garde uniquement le contenu intérieur
    // (le contenu intérieur ne doit pas contenir de </p>, sinon ce sont plusieurs paragraphes)
    const single = content.match(/^<p[^>]*>([\s\S]*)<\/p>$/i);
    if (single && !/<\/p>/i.test(single[1])) {
      return <Tag className={className} dangerouslySetInnerHTML={{ __html: single[1] }} />;
    }
    // Cas 2 : plusieurs blocs → le premier <p> devient le titre, le reste est rendu à la suite
    const first = content.match(/^<p[^>]*>([\s\S]*?)<\/p>/i);
    if (first) {
      const rest = content.slice(first[0].length);
      return (
        <>
          <Tag className={className} dangerouslySetInnerHTML={{ __html: first[1] }} />
          {rest && (
            <div
              className={`${styles.richText} ${className}`}
              dangerouslySetInnerHTML={{ __html: rest }}
            />
          )}
        </>
      );
    }
    // Cas 3 : contenu inline sans <p> → on l'enveloppe directement dans le titre
    return <Tag className={className} dangerouslySetInnerHTML={{ __html: content }} />;
  }

  return (
    <div
      className={`${styles.richText} ${className}`}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}
