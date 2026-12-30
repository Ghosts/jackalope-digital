"use client";

import { Anybody } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import {
  type CSSProperties,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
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
  ],
};

type Product = {
  name: string;
  href: string;
  desc: string;
  details: string;
  logo?: string;
  /** The logo is already a full rounded tile, so it fills the icon frame. */
  tile?: boolean;
  /** Three colors the shader eases toward while this product is hovered or focused. */
  palette: string;
  /**
   * The width axis value that sets this name as wide as the column, so the five names stand
   * flush on both sides. Measured in Chrome; useFittedWidths refines it once the font loads.
   */
  wdth: number;
};

const products: Product[] = [
  {
    name: "Jackalope",
    href: "https://jackalope.dev",
    desc: "Run coding agents in parallel",
    details: "Keep project context and review every change. A calm desktop app and CLI.",
    palette: "#e3d9ff,#8f6bff,#3a1cc4",
    wdth: 107.4,
  },
  {
    name: "Moxie Docs",
    href: "https://moxiedocs.com",
    desc: "Living documentation for GitHub repos",
    details:
      "Keeps your docs in step with your code. Moxie reads your repos, flags the docs a change makes stale, and gives coding agents your conventions over MCP.",
    logo: "/moxie-fox.svg",
    palette: "#ffb199,#ed4530,#7a1206",
    wdth: 100.8,
  },
  {
    name: "AllMCPs",
    href: "https://allmcps.com",
    desc: "Model Context Protocol server directory",
    details:
      "Find Model Context Protocol servers for the tools you already use, so your AI assistant can work with them directly.",
    logo: "/allmcps-icon.svg",
    palette: "#00e5ff,#007bff,#0a1a6b",
    wdth: 132.2,
  },
  {
    name: "ResumeSkip",
    href: "https://resumeskip.com",
    desc: "ATS resume tailor, tracker and browser extension",
    details:
      "Tailor your resume to each job's ATS keywords and track every application in one place. Extensions for Chrome and Firefox work right from the job listing.",
    logo: "/resumeskip-icon.svg",
    tile: true,
    palette: "#ffd9a8,#ff6b35,#8a2a00",
    wdth: 96.8,
  },
  {
    name: "LopeBase",
    href: "https://lopebase.com",
    desc: "Ops console for every SaaS product you run",
    details:
      "SEO, analytics, uptime, and content for all your products in one place. Ask questions and make changes from your AI agent over MCP, or from the CLI.",
    logo: "/lopebase-icon.svg",
    tile: true,
    palette: "#cdb4ff,#7b52c9,#27105e",
    wdth: 122.3,
  },
];

const statement = "Building software, better";
const email = "contact@jackalope.digital";

function rowStyle(wdth: number, index: number) {
  return { "--wdth": wdth, "--i": index } as CSSProperties;
}

/** Anybody's width axis runs from 50 to 150. */
const WDTH_MIN = 50;
const WDTH_MAX = 150;

/**
 * The measured values above are close; this makes the edges exact once the font is in. Each
 * name is set off screen at two widths, and the width axis value that makes it as wide as the
 * column is read off the line through them. The type scales with the column, so the result
 * holds at every screen width; it is only redone when the column changes.
 */
function useFittedWidths(list: RefObject<HTMLOListElement | null>) {
  const [widths, setWidths] = useState(() => products.map((product) => product.wdth));

  useEffect(() => {
    const index = list.current;
    if (!index) return;
    let cancelled = false;

    const fit = () => {
      const sample = index.querySelector<HTMLElement>("[data-name]");
      if (!sample || cancelled) return;
      const probe = sample.cloneNode() as HTMLElement;
      probe.style.cssText = "position:absolute;visibility:hidden;animation:none;margin:0";
      index.appendChild(probe);
      const fontSize = Number.parseFloat(getComputedStyle(probe).fontSize);
      // Let the letters, not their boxes, touch both edges.
      const target = index.clientWidth + 0.05 * fontSize;
      const widthAt = (name: string, wdth: number) => {
        probe.textContent = name;
        probe.style.fontVariationSettings = `"wdth" ${wdth}`;
        return probe.getBoundingClientRect().width;
      };
      const next = products.map((product) => {
        const low = widthAt(product.name, WDTH_MIN);
        const high = widthAt(product.name, WDTH_MAX);
        const wdth = WDTH_MIN + ((target - low) / (high - low)) * (WDTH_MAX - WDTH_MIN);
        return Math.round(Math.min(WDTH_MAX, Math.max(WDTH_MIN, wdth)) * 10) / 10;
      });
      probe.remove();
      setWidths(next);
    };

    document.fonts.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(index);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [list]);

  return widths;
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

/** The part of each row under its name: what it is, and where it lives. */
function Meta({ product }: { product: Product }) {
  return (
    <span className={styles.meta}>
      <span className={styles.desc}>
        {product.logo ? (
          <Image
            src={product.logo}
            alt=""
            width={64}
            height={64}
            unoptimized
            className={`${styles.logo} ${product.tile ? styles.logoTile : ""}`}
          />
        ) : (
          <BrandMark className={`${styles.logo} ${styles.logoMark}`} />
        )}
        {product.desc}
      </span>
      <span className={styles.details}>{product.details}</span>
      <span className={styles.domain}>
        {new URL(product.href).hostname} <span aria-hidden="true">&#8599;</span>
      </span>
    </span>
  );
}

export default function Home() {
  const [hot, setHot] = useState<number | null>(null);
  const veilIndex = useRef<HTMLOListElement>(null);
  const widths = useFittedWidths(veilIndex);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCopyEmail = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(email);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      setToast(`${email} copied`);
      toastTimeoutRef.current = setTimeout(() => setToast(null), 2500);
    }
  }, []);

  const cool = () => setHot(null);

  return (
    <div className={`${styles.page} ${anybody.variable}`} data-hot={hot !== null}>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD built from constants
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <FluidBackdrop />

      {/*
        The veil blends with the canvas, so the names drawn in it in ink are windows onto the
        field. It repeats the header and the list with invisible stand-ins for everything but
        the names, so the readable layer above lines up with it exactly.
      */}
      <div className={styles.veil} aria-hidden="true">
        <div className={styles.frame}>
          <div className={styles.standIn}>
            <Header standIn />
          </div>
          <ol className={styles.index} ref={veilIndex}>
            {products.map((product, index) => (
              <li
                key={product.name}
                className={styles.row}
                data-hot={hot === index}
                style={rowStyle(widths[index], index)}
              >
                <span className={styles.name} data-name>
                  {product.name}
                </span>
                <span className={styles.standIn}>
                  <Meta product={product} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className={styles.grain} aria-hidden="true" />

      <div className={styles.content}>
        <div className={styles.frame}>
          <Header />

          <main>
            <ol className={styles.index}>
              {products.map((product, index) => (
                <li
                  key={product.name}
                  className={styles.row}
                  data-hot={hot === index}
                  style={rowStyle(widths[index], index)}
                >
                  <a
                    href={product.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.link}
                    data-palette={product.palette}
                    // A finger scrolling over the list is not pointing at a product.
                    onPointerEnter={(event) => event.pointerType !== "touch" && setHot(index)}
                    onPointerLeave={cool}
                    onFocus={(event) =>
                      event.currentTarget.matches(":focus-visible") && setHot(index)
                    }
                    onBlur={cool}
                  >
                    {/* The visible letters are the window in the veil; these are for reading. */}
                    <h2 className={`${styles.name} ${styles.nameText}`}>{product.name}</h2>
                    <Meta product={product} />
                  </a>
                </li>
              ))}
            </ol>
          </main>

          <footer className={styles.footer}>
            <div className={styles.contact}>
              <p className={styles.ask}>Questions or ideas?</p>
              <div className={styles.emailRow}>
                <a href={`mailto:${email}`} className={styles.email}>
                  {email}
                </a>
                <button type="button" onClick={handleCopyEmail} className={styles.copy}>
                  Copy
                </button>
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

      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
