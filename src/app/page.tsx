"use client";

import { Anybody } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, useCallback, useRef, useState } from "react";
import { BrandMark } from "./BrandMark";
import { FluidBackdrop } from "./FluidBackdrop";
import { GitHubIcon } from "./GitHubIcon";
import styles from "./page.module.css";

// Display type with a width axis, so titles can start condensed and widen as they arrive.
const anybody = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-anybody",
});

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://jackalope.digital/#organization",
      name: "Jackalope Digital LLC",
      url: "https://jackalope.digital",
      email: "contact@jackalope.digital",
      description: "Jackalope Digital builds software, tools, and services.",
      sameAs: ["https://github.com/Jackalope-Dev", "https://jackalope.dev"],
      founder: { "@id": "https://jackalope.digital/#founder" },
    },
    {
      "@type": "Person",
      "@id": "https://jackalope.digital/#founder",
      name: "Caden Sumner",
      jobTitle: "Founder",
      image: "https://jackalope.digital/caden.jpg",
      sameAs: ["https://x.com/cadensumner", "https://github.com/ghosts"],
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://jackalope.dev/#software",
      name: "Jackalope",
      url: "https://jackalope.dev",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Windows",
      description:
        "A desktop app and CLI to run coding agents in parallel, manage project context, and review their changes.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://moxiedocs.com/#software",
      name: "Moxie Docs",
      url: "https://moxiedocs.com",
      description: "Living documentation for GitHub repositories.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://allmcps.com/#software",
      name: "AllMCPs",
      url: "https://allmcps.com",
      description: "Directory for Model Context Protocol servers.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://resumeskip.com/#software",
      name: "ResumeSkip",
      url: "https://resumeskip.com",
      description:
        "ATS-tailored resumes and application tracker, with extensions for Chrome and Firefox.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://lopebase.com/#software",
      name: "LopeBase",
      url: "https://lopebase.com",
      description:
        "One ops console for every SaaS product you run, covering SEO, analytics, and uptime from an MCP server or the CLI.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://hauntsapp.com/#software",
      name: "Haunts",
      url: "https://hauntsapp.com",
      operatingSystem: "iOS",
      description:
        "A personal map of the places you keep going back to, and the friends out near you right now.",
    },
  ],
};

type Product = {
  name: string;
  href: string;
  desc: string;
  /**
   * Screenshot of the product's own site, without size or extension: public/products holds it
   * as WebP at 640 and 1280 wide (390 and 780 for a phone), and the browser picks one.
   */
  shot: string;
  /** Shown as a phone, not a browser window, because the product is an iPhone app. */
  phone?: boolean;
  logo?: string;
  /** The logo is already a full rounded tile, so it needs no frame. */
  tile?: boolean;
  /** Three colors the shader eases toward while this product is hovered or focused. */
  palette: string;
  /** Where its window lies on the desk: left, top and width in % of the desk, and a tilt. */
  place: { x: number; y: number; w: number; r: number; z: number };
};

const products: Product[] = [
  {
    name: "Jackalope",
    href: "https://jackalope.dev",
    desc: "Run coding agents in parallel, keep project context, and review every change.",
    shot: "/products/jackalope",
    palette: "#e3d9ff,#8f6bff,#3a1cc4",
    place: { x: 22, y: 13, w: 44, r: 0, z: 5 },
  },
  {
    name: "Moxie Docs",
    href: "https://moxiedocs.com",
    desc: "Living documentation for GitHub repos.",
    shot: "/products/moxie-docs",
    logo: "/moxie-fox.svg",
    palette: "#b9f6d8,#2ccf86,#0a4a31",
    place: { x: 2, y: 5, w: 29, r: -3, z: 3 },
  },
  {
    name: "AllMCPs",
    href: "https://allmcps.com",
    desc: "A directory of Model Context Protocol servers.",
    shot: "/products/allmcps",
    logo: "/allmcps-icon.svg",
    palette: "#00e5ff,#007bff,#0a1a6b",
    place: { x: 69, y: 4, w: 29, r: 3, z: 3 },
  },
  {
    name: "ResumeSkip",
    href: "https://resumeskip.com",
    desc: "ATS resume tailor, tracker and browser extension.",
    shot: "/products/resumeskip",
    logo: "/resumeskip-icon.svg",
    tile: true,
    palette: "#ffd9a8,#ff6b35,#8a2a00",
    place: { x: 3, y: 60, w: 27, r: 2, z: 4 },
  },
  {
    name: "LopeBase",
    href: "https://lopebase.com",
    desc: "One ops console for every SaaS product you run.",
    shot: "/products/lopebase",
    logo: "/lopebase-icon.svg",
    tile: true,
    palette: "#cdb4ff,#7b52c9,#27105e",
    place: { x: 71, y: 56, w: 27, r: -2, z: 4 },
  },
  {
    name: "Haunts",
    href: "https://hauntsapp.com",
    desc: "A map of your places and the friends near you.",
    shot: "/products/haunts",
    phone: true,
    logo: "/haunts-icon.svg",
    palette: "#ffc2b8,#ff463a,#101533",
    place: { x: 58, y: 20, w: 13, r: 4, z: 6 },
  },
];

const statement = "Building software, better";

type CopyState = "idle" | "copied" | "failed";

const copyLabels: Record<CopyState, string> = {
  idle: "Copy",
  copied: "Copied",
  failed: "Couldn't copy",
};

/** Read out by screen readers, which may not notice the button's own label change. */
const copyAnnouncements: Record<CopyState, string> = {
  idle: "",
  copied: "Email address copied",
  failed: "Couldn't copy the email address",
};

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
const email = "contact@jackalope.digital";

function hostname(href: string) {
  return new URL(href).hostname;
}

function placeStyle(product: Product, index: number) {
  const { x, y, w, r, z } = product.place;
  return {
    "--x": `${x}%`,
    "--y": `${y}%`,
    "--w": `${w}%`,
    "--r": `${r}deg`,
    "--z": z,
    "--i": index,
  } as CSSProperties;
}

function Logo({ product }: { product: Product }) {
  if (!product.logo) return <BrandMark className={`${styles.logo} ${styles.logoMark}`} />;
  return (
    <Image
      src={product.logo}
      alt=""
      width={64}
      height={64}
      unoptimized
      className={`${styles.logo} ${product.tile ? styles.logoTile : ""}`}
    />
  );
}

/**
 * The site's screenshot in two sizes. Next's image optimizer does not run on Workers, so the
 * sizes are files and the browser chooses: windows on the desk take a share of the width, and
 * below 1024px each one is most of the screen. The flagship's is the page's largest picture,
 * so it is fetched first; the rest wait until they are near the screen.
 */
function Screenshot({ product, first }: { product: Product; first: boolean }) {
  const [small, large] = product.phone ? [390, 780] : [640, 1280];
  const narrow = product.phone ? "48vw" : "84vw";
  return (
    // biome-ignore lint/performance/noImgElement: unoptimized next/image cannot take a srcset
    <img
      src={`${product.shot}-${large}.webp`}
      srcSet={`${product.shot}-${small}.webp ${small}w, ${product.shot}-${large}.webp ${large}w`}
      sizes={`(max-width: 1023px) ${narrow}, ${product.place.w}vw`}
      alt={`The ${product.name} website`}
      width={small}
      height={product.phone ? 844 : 400}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : "auto"}
      decoding="async"
      className={styles.shot}
    />
  );
}

function Header({ standIn = false }: { standIn?: boolean }) {
  const Title = standIn ? "p" : "h1";
  return (
    <header className={styles.top}>
      <Title className={styles.studio}>
        <BrandMark className={styles.studioMark} />
        Jackalope Digital
      </Title>
      <p className={styles.statement}>{statement}</p>
    </header>
  );
}

export default function Home() {
  const [hot, setHot] = useState<number | null>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The button says what happened, and only once the clipboard has answered: some browsers
  // refuse (no permission, or no clipboard at all), and then it says so.
  const handleCopyEmail = useCallback(async () => {
    let next: CopyState = "failed";
    try {
      await navigator.clipboard.writeText(email);
      next = "copied";
    } catch {
      // Stays "failed"; the address is still a mailto link and can be selected by hand.
    }
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    setCopyState(next);
    copyTimeoutRef.current = setTimeout(() => setCopyState("idle"), 2000);
  }, []);

  const cool = () => setHot(null);
  // The caption names what is pointed at, and the flagship when nothing is.
  const captioned = products[hot ?? 0];

  return (
    <div className={`${styles.page} ${anybody.variable}`} data-hot={hot !== null}>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD built from constants
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <FluidBackdrop />

      {/*
        The veil blends with the canvas, so whatever is drawn in it in ink is a window onto the
        field: here, the desk the products lie on. It repeats the header and the desk's box
        with invisible stand-ins, so the readable layer above lines up with it.
      */}
      <div className={styles.veil} aria-hidden="true">
        <div className={styles.frame}>
          <div className={styles.standIn}>
            <Header standIn />
          </div>
          <div className={`${styles.desk} ${styles.deskField}`}>
            {products.map((product, index) => (
              <span
                key={product.name}
                className={`${styles.window} ${product.phone ? styles.phone : ""} ${styles.standIn}`}
                style={placeStyle(product, index)}
              >
                <span className={styles.bar} />
                <span className={styles.shot} />
                <span className={styles.caption}>
                  <strong>{product.name}</strong> {product.desc}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.grain} aria-hidden="true" />

      <div className={styles.content}>
        <div className={styles.frame}>
          <Header />

          <main>
            <h2 className={styles.visuallyHidden}>Products</h2>
            <ul className={styles.desk}>
              {products.map((product, index) => (
                <li
                  key={product.name}
                  className={`${styles.window} ${product.phone ? styles.phone : ""}`}
                  data-hot={hot === index}
                  style={placeStyle(product, index)}
                >
                  <a
                    href={product.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.windowLink}
                    data-palette={product.palette}
                    // A finger swiping the row is not pointing at a product.
                    onPointerEnter={(event) => event.pointerType !== "touch" && setHot(index)}
                    onPointerLeave={cool}
                    onFocus={(event) =>
                      event.currentTarget.matches(":focus-visible") && setHot(index)
                    }
                    onBlur={cool}
                  >
                    <span className={styles.bar} aria-hidden="true">
                      <span className={styles.dots} />
                      <span className={styles.address}>
                        <Logo product={product} />
                        {hostname(product.href)}
                      </span>
                    </span>
                    <Screenshot product={product} first={index === 0} />
                    <span className={styles.caption}>
                      <strong>{product.name}</strong> {product.desc}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {/* On wide screens one caption under the desk speaks for the window in front. */}
            <p className={styles.deskCaption} aria-hidden="true">
              <strong>{captioned.name}</strong> {captioned.desc}{" "}
              <span className={styles.deskDomain}>{hostname(captioned.href)} &#8599;</span>
            </p>
          </main>

          <footer className={styles.footer}>
            <div className={styles.contact}>
              <p className={styles.ask}>Questions or ideas?</p>
              <div className={styles.emailRow}>
                <a href={`mailto:${email}`} className={styles.email}>
                  {email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={styles.copy}
                  data-state={copyState}
                >
                  {copyState === "copied" && <CheckIcon />}
                  {copyLabels[copyState]}
                </button>
                <span className={styles.visuallyHidden} role="status">
                  {copyAnnouncements[copyState]}
                </span>
              </div>
              <p className={styles.owner}>
                Jackalope Digital LLC is run by Caden Sumner.{" "}
                <Link href="/about" className={styles.inlineLink}>
                  About Caden
                </Link>
              </p>
            </div>
            <nav className={styles.footerNav} aria-label="Footer">
              <a
                href="https://github.com/Jackalope-Dev"
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.footerLink} ${styles.iconLink}`}
              >
                <GitHubIcon />
                GitHub
              </a>
              <Link href="/about" className={styles.footerLink}>
                About
              </Link>
              <Link href="/privacy" className={styles.footerLink}>
                Privacy
              </Link>
              <Link href="/terms" className={styles.footerLink}>
                Terms
              </Link>
            </nav>
          </footer>
        </div>
      </div>
    </div>
  );
}
