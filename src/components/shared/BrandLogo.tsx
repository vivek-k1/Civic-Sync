import Image from "next/image";

import { cn } from "@/lib/utils";



/** Native asset dimensions — /public/civicsync_icon.png */

const LOGO_WIDTH = 677;

const LOGO_HEIGHT = 369;

const LOGO_ASPECT = LOGO_WIDTH / LOGO_HEIGHT;



interface BrandLogoProps {

  className?: string;

  /** Render height in px — width follows the logo's native aspect ratio */

  height?: number;

  priority?: boolean;

}



/**

 * Official CivicSync lockup (shield + wordmark + tagline).

 * Served from /public/civicsync_icon.png.

 */

export function BrandLogo({ className, height = 40, priority = false }: BrandLogoProps) {

  const width = Math.round(height * LOGO_ASPECT);



  return (

    <Image

      src="/civicsync_icon.png"

      alt="CivicSync — Government Policy Explained"

      width={width}

      height={height}

      priority={priority}

      quality={100}

      className={cn("block shrink-0 object-contain object-left", className)}

      style={{ width, height, maxWidth: "none" }}

    />

  );

}



export { LOGO_ASPECT, LOGO_HEIGHT, LOGO_WIDTH };


