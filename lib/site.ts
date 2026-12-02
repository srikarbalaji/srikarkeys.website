/**
 * Public origin used for canonical URLs, sitemap entries and social previews.
 * Placeholder domain — replace at launch, or set NEXT_PUBLIC_SITE_URL.
 */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.srikeysacademy.com";

export const academy = {
  name: "SriKeys Academy",
  tagline: "Piano · Keyboard · Music Theory",
  promise: "Where every learner finds their note.",
  /** Official published contact number. Every public page reads it from here. */
  phone: "8074258677",
  /** Official published contact email. Every public page reads it from here. */
  email: "srikeys.music@gmail.com",
  address: "Studio address to be confirmed",
  hours: "Mon–Sat · 9:00 am – 8:00 pm",
};

/** Dialable form of the official number, used for clickable tel: links. */
const telHref = "tel:+918074258677";

/** Contact actions, centralised so the official details change in one place. */
export const enquiry = {
  mailto: `mailto:${academy.email}?subject=Enquiry%20about%20music%20lessons`,
  tel: telHref,
  whatsapp: "https://wa.me/918074258677",
};

/** Internal destination for every "Enquire Now" action — the Contact page form. */
export const enquiryHref = "/contact#enquiry";

/**
 * Link from a course card to the existing enquiry form with that programme
 * already selected. The Contact page validates the value before using it.
 */
export function courseEnquiryHref(course: string) {
  return `/contact?course=${encodeURIComponent(course)}#enquiry`;
}

/**
 * Academy WhatsApp line used by the floating chat button on public pages.
 * Digits only, with country code. Override with NEXT_PUBLIC_WHATSAPP_NUMBER.
 */
const whatsappNumber = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918074258677"
).replace(/\D/g, "");

const whatsappMessage =
  "Hello SriKeys Academy! I'm interested in learning more about your music classes.";

export const whatsapp = {
  number: whatsappNumber,
  display: academy.phone,
  message: whatsappMessage,
  label: "Chat with SriKeys",
  href: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`,
};

/** Single sign-in destination for every "Login / Portal" link on the public site. */
export const portalHref = "/login";

/** Public site navigation. Every item is a real page, never a homepage anchor. */
export const siteNav = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Courses", href: "/courses" },
  { label: "Gallery", href: "/gallery" },
  { label: "Student Corner", href: "/student-corner" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

/** Design-system preview navigation (internal page only). */
export const primaryNav = [
  { label: "About", href: "#" },
  { label: "Courses", href: "#" },
  { label: "Faculty", href: "#" },
  { label: "Student Corner", href: "#" },
  { label: "Gallery", href: "#" },
  { label: "Blog", href: "#" },
  { label: "Contact", href: "#" },
];

export const footerNav = [
  {
    title: "Programmes",
    links: [
      { label: "Piano", href: "#" },
      { label: "Keyboard", href: "#" },
      { label: "Music Theory", href: "#" },
      { label: "Exam Preparation", href: "#" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "About Us", href: "#" },
      { label: "Faculty", href: "#" },
      { label: "Student Corner", href: "#" },
      { label: "Gallery", href: "#" },
      { label: "Blog", href: "#" },
    ],
  },
  {
    title: "Academy",
    links: [
      { label: "Enrolment", href: "#" },
      { label: "Book a Free Trial", href: "#" },
      { label: "Contact", href: "#" },
      { label: "Privacy Policy", href: "#" },
    ],
  },
];

/** Public footer — every link resolves to a real page or section. */
export const siteFooterNav = [
  {
    title: "Programmes",
    links: [
      { label: "Piano", href: "/courses" },
      { label: "Keyboard", href: "/courses" },
      { label: "Music Theory", href: "/courses" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Courses", href: "/courses" },
      { label: "Gallery", href: "/gallery" },
      { label: "Student Corner", href: "/student-corner" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Academy",
    links: [
      { label: "Login / Portal", href: "/login" },
      { label: "Enquire Now", href: "/contact#enquiry" },
      { label: "Book a Free Trial", href: "/contact#enquiry" },
      { label: "Our Approach", href: "/about#approach" },
      { label: "Learning Journey", href: "/courses#journey" },
    ],
  },
];
