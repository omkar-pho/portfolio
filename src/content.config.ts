// The site's editable copy lives in src/content/*.json. Each file is checked against a schema here when the site
// builds, so a missing field or a typo in a file fails the build instead of breaking the page.
import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { z } from "astro/zod";

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "a colour like #4B2A86");
const img = z.string().regex(/^img\/[\w.-]+\.(webp|jpg|png)$/, "a picture in public/img, like img/aug-home.webp");
const icon = z.string(); // a pixel icon by name (see ICONS in src/scripts/pixels.js)
const pair = z.tuple([z.string(), z.string()]);

// pictures in a case study: [file, width, height, alt text], or with a caption: [file, width, height, caption, alt text]
const pic = z.tuple([img, z.number().int().positive(), z.number().int().positive(), z.string()]);
const shot = z.tuple([img, z.number().int().positive(), z.number().int().positive(), z.string(), z.string()]);
const list = z.object({ t: z.string(), items: z.array(z.string()) });

// ---- case-study blocks: each "type" is one kind of section on the page
const context = z.object({
  type: z.literal("context"), label: z.string().optional(), h: z.string(), p: z.string(), tags: z.array(z.string()),
  goals: list.optional(), before: list.optional(),
  pair: z.object({ wide: z.boolean().optional(), old: pic, now: pic, cap: z.string().optional() }).optional(),
  compare: z.object({ wide: z.boolean().optional(), old: pic, now: pic, cap: z.string(), label: z.string().optional() }).optional(),
});
const persona = z.object({
  type: z.literal("persona"), label: z.string(), h: z.string(), p: z.string(),
  persona: z.object({ name: z.string(), meta: z.string(), bio: z.string(), rows: z.array(z.tuple([z.string(), z.array(z.string())])) }),
  rivals: z.object({ t: z.string(), items: z.array(z.tuple([z.string(), z.string(), z.array(z.string())])), note: z.string().optional() }).optional(),
  past: z.object({ t: z.string(), items: z.array(pic), note: z.string().optional() }).optional(),
});
const pairs = z.object({
  type: z.literal("pairs"), label: z.string(), h: z.string(), p: z.string().optional(),
  items: z.array(z.tuple([z.string(), z.string(), z.string(), z.string()])), // problem, its detail, what we did, its detail
});
const flow = z.object({
  type: z.literal("flow"), label: z.string(), h: z.string(), p: z.string(),
  who: z.record(z.string(), z.string()), // step kind -> who does it, e.g. { "u": "User", "s": "System" }
  steps: z.array(z.union([z.tuple([z.string(), z.string()]), z.tuple([z.string(), z.string(), z.string()])])),
  shots: z.array(shot).optional(),
  wins: z.array(z.tuple([img, z.number(), z.number(), pair, z.string()])).optional(),
});
const move = z.object({
  k: z.string().optional(), g: z.number().int().optional(), t: z.string(), p: z.string(),
  scroll: shot.optional(), shots: z.array(shot).optional(),
  full: z.string().optional(), // the long screen's caption when the case study shows it whole (bigScreens)
  pip: z.object({ wf: pic, now: pic, cap: z.string() }).optional(),
  ba: z.object({ name: z.string(), old: pic, now: pic, cap: z.string() }).optional(),
});
const moves = z.object({
  type: z.literal("moves"), label: z.string().optional(), h: z.string(), p: z.string().optional(),
  goals: z.array(pair).optional(), items: z.array(move),
});
const learned = z.object({ type: z.literal("learned"), label: z.string().optional(), h: z.string(), p: z.string(), items: z.array(pair) });
const process = z.object({
  type: z.literal("process"), label: z.string().optional(), h: z.string(), steps: z.array(pair), note: z.string().optional(),
  inv: z.object({ t: z.string(), groups: z.array(z.tuple([z.string(), z.string(), z.number().int()])), p: z.string() }).optional(),
});
const data = z.object({ type: z.literal("data"), label: z.string(), h: z.string(), p: z.string(), items: z.array(shot) });
const strip = z.object({ type: z.literal("strip"), label: z.string(), h: z.string(), p: z.string(), imgs: z.array(shot) });
const system = z.object({
  type: z.literal("system"), label: z.string(), h: z.string(), p: z.string(),
  fonts: z.array(pair), colors: z.array(z.tuple([z.string(), z.array(z.string())])), img: pic, cap: z.string(),
});
const views = z.object({
  type: z.literal("views"), label: z.string(), h: z.string(), p: z.string(), aria: z.string(),
  items: z.array(z.object({ t: z.string(), p: z.string(), img: pic })),
});
const bento = z.object({
  type: z.literal("bento"), label: z.string(), h: z.string(), p: z.string(),
  items: z.array(z.object({ span: z.number().int(), modal: z.boolean().optional(), img: pic, k: z.string(), p: z.string() })),
});
export const block = z.discriminatedUnion("type", [context, persona, pairs, flow, moves, learned, process, data, strip, system, views, bento]);

const cases = defineCollection({
  loader: file("src/content/cases.json"),
  schema: z.object({
    v: z.literal(2),
    name: z.string(), domain: z.string(), lede: z.string(),
    hero: z.object({ src: img.optional(), shots: z.array(pic).optional(), wins: z.array(pic).optional(), w: z.number().optional(), h: z.number().optional(), alt: z.string().optional() }),
    chips: z.array(pair), facts: z.array(pair), tldr: z.array(pair),
    draft: z.string().optional(),
    // true: screens get more room. Long screens show whole beside their pinned text, screen rows run the full width,
    // and on phones the key screens swipe at full size instead of sitting small inside cards.
    bigScreens: z.boolean().optional(),
    blocks: z.array(block),
    outcome: z.object({ h: z.string(), kpi: pair.optional(), p: z.string(), modules: z.array(z.string()), context: z.string().optional(), note: z.string().optional() }),
    // A short summary anyone can open, before the password, written to be safe to show: three "in short" lines and the
    // key ideas, each shown with a generalised wireframe instead of a screen. `wires` are those wireframes, each a list of
    // rows (see src/components/case/WireMock.astro); `hero` and each idea name one. `inside` lists what the detailed study
    // covers, in general terms. A case without a summary asks for the password straight away.
    summary: z.object({
      hero: z.array(z.string()),
      short: z.array(pair),
      ideas: z.object({ h: z.string(), items: z.array(z.object({ k: z.string(), t: z.string(), wire: z.string() })) }),
      wires: z.record(z.string(), z.object({ label: z.string(), rows: z.array(z.string()) })),
      inside: z.array(z.string()),
    }).optional(),
  }),
});

// Highlights: which screens each case study shows in its short version; tour stops are [left, top, right, bottom] as
// fractions of the picture, then a title and a line
const highlights = defineCollection({
  loader: file("src/content/highlights.json"),
  schema: z.object({
    screens: z.array(img), wf: z.array(img).optional(), sys: img.optional(), data: z.boolean().optional(),
    tour: z.object({ src: img, stops: z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.string(), z.string()])) }).optional(),
  }),
});

// the four project cards in the room, in this order; the same order runs through the case studies ("Next")
const projects = defineCollection({
  loader: file("src/content/projects.json"),
  schema: z.object({
    order: z.number().int(), // position in the room and in "Next", 1 first
    tag: z.string(), title: z.string(), line: z.string(),
    color: hex, tint: hex, text: hex, // card and page colour, the lighter tint on the dark card, and text on the page colour
    icon, peek: img, wide: z.boolean().optional(),
  }),
});

const nav = defineCollection({ loader: file("src/content/nav.json"), schema: z.object({ order: z.number().int(), label: z.string(), icon }) });

const profiles = defineCollection({
  loader: file("src/content/profiles.json"),
  schema: z.object({ order: z.number().int(), label: z.string(), ariaLabel: z.string().optional(), icon, href: z.url().optional() }),
});

const stats = defineCollection({
  loader: file("src/content/stats.json"),
  schema: z.object({
    order: z.number().int(),
    tag: z.string(), value: z.number().int().nonnegative(), plus: z.boolean().optional(), unit: z.string().optional(),
    color: hex, tint: hex, icon,
    link: z.object({ href: z.url(), label: z.string() }).optional(),
    tip: z.object({ title: z.string(), text: z.string() }).optional(),
  }),
});

const games = defineCollection({
  loader: file("src/content/games.json"),
  schema: z.object({ order: z.number().int(), name: z.string(), url: z.url(), color: hex, icon, blurb: z.string() }),
});

const ym = z.tuple([z.number().int(), z.number().int().min(1).max(12)]); // [year, month]
const resume = defineCollection({
  loader: file("src/content/resume.json"),
  schema: z.object({
    where: z.string(), role: z.string(), at: z.string(), start: ym, summary: z.string(),
    // each company: its roles, newest first: [title, from, to (null while it's current), colour, points]
    cos: z.array(z.object({
      name: z.string(), mark: z.string(), place: z.string(), c: hex,
      roles: z.array(z.tuple([z.string(), ym, ym.nullable(), hex, z.array(z.string())])),
    })),
    skills: z.array(z.tuple([z.string(), z.array(z.string())])),
    edu: z.array(z.tuple([z.string(), z.string(), z.string()])), // what, where, year
    certs: z.array(z.string()),
    langs: z.array(z.tuple([z.string(), z.string(), z.number().int().min(0).max(6)])), // language, level, bars out of 6
    traits: z.array(z.string()),
    pdf: z.string(), file: z.string(), size: z.string(), // size: {kb} becomes the PDF's real size at build time
  }),
});

const about = defineCollection({
  loader: file("src/content/about.json"),
  schema: z.object({
    draft: z.boolean(), // true shows the "To fill in" notes
    values: z.array(z.string()), notes: z.array(z.string()),
    chapters: z.array(z.object({
      k: z.string(), c: hex, x: z.enum(["clock", "path", "notes", "values", "seven", "next"]), dark: z.boolean().optional(),
      h: z.string(), p: z.array(z.string()), small: z.string().optional(), draft: z.string().optional(),
      tags: z.array(z.string()).optional(), // small tags under the words
      link: z.object({ href: z.url(), text: z.string(), sr: z.string() }).optional(), // sr: words only screen readers hear
      ctas: z.array(z.object({ href: z.string(), text: z.string(), pri: z.boolean().optional() })).optional(),
    })),
  }),
});

const contact = defineCollection({
  loader: file("src/content/contact.json"),
  schema: z.object({
    title: z.string(), lead: z.string(),
    fields: z.object({
      name: z.object({ label: z.string(), hint: z.string() }),
      email: z.object({ label: z.string(), hint: z.string() }),
      message: z.object({ label: z.string(), hint: z.string() }),
    }),
    send: z.string(), mailNote: z.string(), emailHeading: z.string(), elsewhereHeading: z.string(),
  }),
});

const site = defineCollection({
  loader: file("src/content/site.json"),
  schema: z.object({
    name: z.string(), role: z.string(), description: z.string(), email: z.email(),
    formKey: z.string(), // the Web3Forms access key for the contact form; empty = Send opens the visitor's email app
    shareAlt: z.string(), // describes public/share.png, the picture shown when the link is shared
  }),
});

// interface text around the content: the dialogs, the drawer, the résumé headings, the Highlights end card
const ui = defineCollection({
  loader: file("src/content/ui.json"),
  schema: z.object({
    scene: z.object({ label: z.string(), no3d: z.string() }), // label: what screen readers hear for the 3D room
    lock: z.object({ title: z.string(), sub: z.string(), label: z.string(), unlock: z.string(), hint: z.string(), ask: z.string() }),
    summary: z.object({
      kicker: z.string(), detail: z.string(), locked: z.string(), read: z.string(), minRead: z.string(), top: z.string(),
      ideas: z.string(), wireNote: z.string(), wireAlt: z.string(),
    }),
    playground: z.object({ title: z.string(), intro: z.string(), leaving: z.string(), opensOn: z.string(), staysOpen: z.string(), open: z.string(), stay: z.string() }),
    drawer: z.object({ kicker: z.string(), title: z.string(), back: z.string() }),
    resume: z.object({
      title: z.string(), years: z.string(), career: z.string(), experience: z.string(), skills: z.string(), education: z.string(),
      certs: z.string(), languages: z.string(), offClock: z.string(), endTitle: z.string(), endText: z.string(),
    }),
    highlights: z.object({ keepScrolling: z.string(), deepTitle: z.string(), deepText: z.string() }),
    about: z.object({ title: z.string() }),
    // the page GitHub Pages shows for an address that doesn't exist (src/pages/404.astro)
    notFound: z.object({ title: z.string(), kicker: z.string(), heading: z.string(), text: z.string(), back: z.string(), more: z.string() }),
  }),
});

export const collections = { cases, highlights, projects, nav, profiles, stats, games, resume, about, contact, site, ui };
