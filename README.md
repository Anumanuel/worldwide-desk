# Worldwide Desk — Business Outsourcing website

A five-page static marketing site for **Worldwide Desk**: Home, About Us, Our Services, Industries and Contact.
It uses plain HTML, CSS and JavaScript with no framework and no build step.

| Page | File | Highlights |
|---|---|---|
| Home | `index.html` | Interactive "operations desk" hero (pick a service area), vendor-vs-partner diagram, services explorer, bento benefits, scroll-filled process timeline, engagement models, industries, trust, FAQ |
| About Us | `about.html` | Photo collage with abstract shapes, vision & mission, 3-step approach with a connector drawn on scroll, values (hover to reveal), comparison table, where we work |
| Our Services | `services.html` | Interactive service wheel, sticky category sub-navigation with scrollspy, 5 category sections, **package builder** that sends the selection to the contact form |
| Industries | `industries.html` | Rotating industry orbit, industry explorer with deep links (`industries.html#healthcare`) |
| Contact | `contact.html` | Sample chat hero, 4 quick contact options, 3-step enquiry form with validation, review step and success state |

---

## Run it locally

Any static server works. From the project folder, run one of:

```bash
npx serve .
# or
python -m http.server 8080
```

Then open the URL it prints (for example http://localhost:3000).

> Opening the files straight from disk mostly works too. A local server is recommended so links, fonts and history behave exactly as they will online.

## Deploy on Vercel

1. Push this folder to a Git repository (GitHub, GitLab or Bitbucket).
2. In Vercel choose **Add New → Project** and import the repository.
3. Set **Framework preset** to *Other*. Leave the build command **empty** and set the output directory to the project root (`.`).
4. Click **Deploy**.

Alternatively, run `npx vercel` in this folder and accept the defaults.

After deploying, update the Open Graph image URL to an absolute URL, as described in *Placeholders* below.

---

## Project structure

```
index.html  about.html  services.html  industries.html  contact.html
assets/
  css/style.css        tokens → base → layout → components → pages → motion
  js/main.js           shared UI (Lenis, header, mega menu, mobile menu, reveals,
                       counters, parallax, accordions, explorer, connectors)
  js/home.js           hero operations desk + vendor/partner diagram
  js/services.js       scrollspy, service wheel, package builder
  js/contact.js        multi-step form, URL pre-fill, sample chat
  img/                 favicon PNGs, apple-touch icon, og-image.png
  svg/                 logo.svg, favicon.svg, world-dots.svg, world-dots-dark.svg
partials/              header.html + footer.html (source of the shared markup)
tools/sync-partials.mjs  optional helper that copies the partials into every page
```

### Header and footer

The header (with the inline icon sprite, mega menu and mobile menu) and the footer are repeated in every page, so the site runs as plain files.
To change them everywhere at once:

1. Edit `partials/header.html` or `partials/footer.html`.
2. Run `node tools/sync-partials.mjs`.

The script also sets the active nav link based on `<body data-page="…">`. You can also edit each page by hand; the markup sits between `<!-- @header -->` / `<!-- /@header -->` and `<!-- @footer -->` / `<!-- /@footer -->`.

---

## Where to change things

| What | Where |
|---|---|
| **Colours, fonts, spacing, radius, shadows** | CSS custom properties at the top of `assets/css/style.css` (`:root`). There is one accent: teal `#0F766E` on light backgrounds and `#2DD4BF` on navy. |
| Page copy | Directly in each `.html` file |
| Service lists | `services.html` (sections and package builder), `index.html` (services explorer) and the mega menu in `partials/header.html` |
| Industry content | `industries.html` (each explorer panel) |
| Home hero task feed | `FEED` object in `assets/js/home.js` |
| Contact chat messages | `contact.html` (`.chat__body`) |
| Form behaviour and messages | `assets/js/contact.js` and the `data-msg` attributes in `contact.html` |
| Icons | Inline SVG sprite at the top of `partials/header.html` (Lucide style, 1.5px stroke). Use `<svg class="icon"><use href="#i-name"/></svg>`. |
| Photos | `about.html` and `services.html`. Every photo has a fallback that shows a branded gradient and icon if it fails to load. |

### Connecting the enquiry form

There is no backend. In `assets/js/contact.js`, do one of the following:

- **Formspree:** set `FORM_ENDPOINT = 'https://formspree.io/f/your-id'`. The form posts all fields as `FormData`.
- **EmailJS:** replace the body of `sendEnquiry()` with `emailjs.sendForm(...)` and return its promise.

While `FORM_ENDPOINT` is empty, the form simulates a successful send. A hidden honeypot field (`website`) filters out simple bots.

### URL parameters understood by `contact.html`

| Parameter | Example | Effect |
|---|---|---|
| `service` | `?service=finance-accounting` | Pre-selects the service (`business-support`, `back-office`, `digital-marketing`, `finance-accounting`, `hr-recruitment`, `multiple`, `not-sure`) |
| `services` | built by the package builder | Pre-fills the message with the grouped selection and shows an "Edit selection" link back to the builder |
| `engagement` | `?engagement=part-time` | Pre-selects `dedicated`, `part-time`, `project` or `not-sure` |
| `industry` | `?industry=healthcare` | Adds "Industry: …" to the message |

---

## Libraries (pinned, loaded from jsDelivr)

- jQuery 3.7.1: UI logic (tabs, accordions, menu, form steps)
- GSAP 3.14.2 with ScrollTrigger, SplitText and DrawSVGPlugin (all free since GSAP 3.13)
- Lenis 1.3.4: light smooth scrolling
- Fonts: General Sans (Fontshare) and Instrument Serif italic (Google Fonts, only for 1–3 highlighted headline words)

### Motion and accessibility notes

- Content stays visible if JavaScript fails. Elements are only hidden for animation when `<html>` has the `js` class, and a 2.5-second safety timer reveals everything if the scripts never load.
- `prefers-reduced-motion` turns off smooth scrolling, parallax, reveals, autoplay and looping animations.
- The home hero autoplay pauses on hover and keyboard focus, and stops when a visitor chooses a service area.
- There is one `h1` per page. The site uses semantic landmarks, a skip link, visible focus styles, a keyboard-usable mega menu, a mobile menu with focus trap, accordions/tabs with ARIA, and form errors linked with `aria-describedby`.

---

## Placeholders to confirm with the client

- [ ] **Contact details:** `hello@worldwidedesk.com`, `+1 (555) 000-0000`, "Your Business Address, City, Country"
- [ ] **WhatsApp number:** every `https://wa.me/15550000000` link (header mobile menu, footer, floating button, CTAs, contact page)
- [ ] **Social profiles:** LinkedIn, Facebook and Instagram links are `#` placeholders (footer and contact card)
- [ ] **Privacy Policy and Terms of Service:** links are placeholders; pages still need to be written
- [ ] **Engagement models:** Dedicated Resource, Flexible Part-Time Support and Project-Based. Confirm names, descriptions and "best for" points.
- [ ] **Office hours:** "Mon–Fri 9:00 am – 6:00 pm, Saturday by appointment, Sunday closed", plus time-zone wording
- [ ] **Example client markets:** UAE, UK, USA, Singapore and Australia appear on maps and in copy as examples. Confirm or edit.
- [ ] **Delivery base:** the About map and the home hero label India as the delivery hub. Confirm.
- [ ] **Illustrative content:** the hero task feed, the sample chat and the "sample update" chips on service photos are labelled as samples. Adjust wording if needed.
- [ ] **Commitments:** NDA on request, access limited to the assigned team, regular reporting. Confirm these match how the client works.
- [ ] **Photos:** seven Unsplash images are hot-linked from `images.unsplash.com` (all checked and returning HTTP 200). Replace them with the client's own photos or download them into `assets/img/` for production.
  - About: `photo-1522071820081-009f0129c71c`, `photo-1551836022-d5d88e9218df`
  - Services: `photo-1586281380349-632531db7ed4`, `photo-1573164713988-8665fc963095`, `photo-1460925895917-afdab827c52f`, `photo-1554224155-6726b3ff858f`, `photo-1565688534245-05d6b5be184a`
- [ ] **Domain and sharing:** after deploying, change `og:image` to an absolute URL (for example `https://yourdomain.com/assets/img/og-image.png`) and add `<link rel="canonical">` to each page.

No client counts, years in business, certifications, ratings or testimonials are used. The only figures on the site are 5 service categories, 30+ (33) services, 8 industries and 1 accountable partner.

---

Designed & developed by [Manuel](https://anush-kr.vercel.app/).
