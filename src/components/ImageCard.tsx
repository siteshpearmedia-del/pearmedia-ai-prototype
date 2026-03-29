/**
 * @module ImageCard
 * @description Reusable card component for displaying AI-generated images.
 * Renders the image with rounded corners and a shadow. On hover, reveals
 * an overlay with "open full size" and "download" action buttons.
 *
 * @example
 * ```tsx
 * <ImageCard
 *   imageUrl="https://example.com/image.png"
 *   title="AI Generated Image"
 *   subtitle="A cat in a garden at sunset..."
 * />
 * ```
 */

import { Download, ExternalLink } from "lucide-react";

/** Props accepted by the {@link ImageCard} component. */
interface ImageCardProps {
  /** URL of the image to display. */
  imageUrl: string;
  /** Title text shown below the image. */
  title: string;
  /** Optional description text shown below the title. */
  subtitle?: string;
}

export default function ImageCard({ imageUrl, title, subtitle }: ImageCardProps) {
  return (
    <div className="image-card">
      <div className="image-card-wrapper">
        <img src={imageUrl} alt={title} className="image-card-img" />
        <div className="image-card-overlay">
          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="image-card-action"
            title="Open full size"
          >
            <ExternalLink size={18} />
          </a>
          <a
            href={imageUrl}
            download={`${title.replace(/\s+/g, "-").toLowerCase()}.png`}
            className="image-card-action"
            title="Download"
          >
            <Download size={18} />
          </a>
        </div>
      </div>
      <div className="image-card-info">
        <h3 className="image-card-title">{title}</h3>
        {subtitle && <p className="image-card-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
}
