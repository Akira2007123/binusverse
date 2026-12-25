import {
  FREE,
  HERO_STATS,
  LANDING,
  PROGRAM_COUNT,
  SPOT_COUNT,
  type LandingText,
} from "@/content/landing";
import { ZONES } from "@/content/zones";
import { ACCOUNTS_ENABLED, REGISTRATION_OPEN } from "@/lib/authApi";
import type { Translated } from "@/lib/locale";

/**
 * Landing page berbahasa Inggris (/en). Isinya terjemahan landing.ts dan tidak menambah info
 * apa pun; penjelasan tiap teks ada di sana. Ikon, foto, dan tautannya harus sama.
 *
 * Halaman akun, privasi, dan kampus 3D masih berbahasa Indonesia, dan itu disebut di sini
 * (serta di ACCOUNT_NAV_EN) supaya pengunjung tidak kaget.
 */
const SECTION = {
  tour: "Virtual Campus Tour",
  simulation: "Learning Simulation",
  studentLife: "Student Life",
  majors: "Explore Majors",
  howItWorks: "How It Works",
} as const;

const ENTRY_STEP = REGISTRATION_OPEN
  ? "then log in. No account yet? Sign up first, it's free."
  : ACCOUNTS_ENABLED
    ? "then log in with your account."
    : "no account needed.";

const { schools, links, sourceHref, fallbackHref, emptySuggestions } = LANDING.majors;

export const LANDING_EN: LandingText = {
  nav: [
    { href: "#tur", label: SECTION.tour },
    { href: "#simulasi", label: SECTION.simulation },
    { href: "#student-life", label: SECTION.studentLife },
    { href: "#jurusan", label: SECTION.majors },
    { href: "#cara", label: SECTION.howItWorks },
  ],
  home: { href: "#beranda", label: "Home" },
  logoAlt: "BINUS University logo",
  toTop: "BINUSVERSE, to the top of the page",
  languages: "Choose a language",
  eyebrow: "For prospective BINUS students",
  title: "Experience your future campus",
  titleAccent: "before your first day of college.",
  subtitle:
    "BINUSVERSE helps you get to know BINUS @Alam Sutera right from your browser: see real photos of the campus facilities, look up majors, and try a class attendance simulation, all without having to visit the campus.",
  heroStatus: "The 3D campus is still an early version and is being developed further.",
  cta: "Enter Campus",
  ctaNotice: "The 3D campus is still being developed and optimized",
  ctaNoticeClose: "Close notification",
  ctaSecondary: "See how it works",
  skipLink: "Skip to main content",
  zonesLabel: "Zones you can explore",
  heroPhoto: {
    src: "/images/landing/gedung-alam-sutera.jpg",
    alt: "The tall BINUS @Alam Sutera campus building with palm trees in front of it",
    caption: "BINUS @Alam Sutera campus, Tangerang",
  },
  ctaPhoto: "/images/landing/gedung-alam-sutera.jpg",

  tour: {
    eyebrow: SECTION.tour,
    title: "Five campus zones being built in 3D",
    body: `Get to know these five zones through photos of the real campus first. The early version of the 3D campus only has the outside of the buildings: walk around freely, or open the Teleport menu to go straight to any of ${SPOT_COUNT} places.`,
    stopLabel: "Zone",
    totalLabel: "About 10 minutes in total",
    minuteLabel: "min",
    devNote:
      "Status: the 3D campus is still in development. The photos above show the real campus. The buildings in the 3D version do not match it exactly yet, and the rooms inside have not been added.",
    stops: {
      lobby: {
        minutes: 2,
        body: "The entrance, the lobby with its pillars, and the atrium.",
        photo: "/images/landing/zona-lobi-pintu-kaca.jpg",
        photoAlt:
          "Glass-walled entrance of the BINUS @Alam Sutera building with potted plants on both sides of the door",
      },
      koridor: {
        minutes: 1,
        body: "A corridor with lockers and the lift lobby that lead to the other rooms.",
        photo: "/images/landing/zona-lift-lobby.jpg",
        photoAlt:
          "Campus lift lobby with marble walls, a row of lift doors, and an information screen at the end of the hallway",
      },
      perpustakaan: {
        minutes: 2,
        body: "Bookshelves, study tables, and quiet reading corners.",
        photo: "/images/landing/zona-perpustakaan.jpg",
        photoAlt: "Campus library with bookshelves and study tables",
      },
      outdoor: {
        minutes: 2,
        body: "The covered walkway, the BINUS garden, and the drop-off area.",
        photo: "/images/landing/zona-outdoor.jpg",
        photoAlt:
          "Campus garden with a stone path, colourful BINUS letters, and a building covered in climbing plants",
      },
      kelas: {
        minutes: 3,
        body: "Lecture rooms with whiteboards and lecture chairs.",
        photo: "/images/landing/zona-kelas.jpg",
        photoAlt: "Classroom with colourful lecture chairs and a whiteboard",
      },
    },
  },

  simulation: {
    eyebrow: SECTION.simulation,
    title: "Experience a demonstration of a student attendance flow",
    body: "In BINUS classes, attendance is recorded through an app while you are connected to the campus WiFi. In BINUSVERSE you can try the steps with the in-game phone.",
    stepLabel: "Step",
    steps: [
      {
        icon: "door",
        title: "Enter the 3D campus",
        body: "The classrooms have not been added to the 3D campus yet, so you can try taking attendance from anywhere in the campus area.",
      },
      {
        icon: "phone",
        title: "Open the phone and pick a class",
        body: "Tap the HP (phone) button or press P, open BinusMaya, then pick the class that is in progress.",
      },
      {
        icon: "check",
        title: "Take attendance",
        body: "Tap Take Attendance, and your sample attendance is recorded right away in the imitation app.",
      },
    ],
    mockBadge: "SIMULATION",
    mock: {
      clock: "07:25",
      classCode: "XX01 - LEC",
      course: "Sample Course",
      sessionTitle: "Session 1: Introduction",
      start: "1 Sep 2026 · 07:20",
      end: "1 Sep 2026 · 09:00",
      mode: "Onsite · Classroom",
      wifiStatus: "Attendance Recorded · 07:25",
      task: "Sample assignment",
      taskDue: "Due in 2 weeks",
      footnote: "Demonstration, sample data",
    },
    mockCaption:
      "This picture only shows what the imitation BinusMaya app in the game looks like. To try taking attendance, open the phone in the 3D campus.",
    limits: {
      title: "Important: this is only a demonstration",
      items: [
        "Not official BINUS attendance. No attendance is actually recorded.",
        "Not connected to BinusMaya. The app in the game is an imitation with sample data.",
        "Does not check the real campus WiFi. In the simulation, you count as connected for as long as you are in the 3D campus.",
        ACCOUNTS_ENABLED
          ? "Does not ask for a student ID (NIM), a BINUS account, or a BINUS password."
          : "Does not ask for a login, a name, or any account details.",
      ],
    },
  },

  studentLife: {
    eyebrow: SECTION.studentLife,
    title: "Get to know the places that will be part of your everyday life",
    body: "Real photos of the Alam Sutera campus facilities. Pick a place, then swipe the photo or click a small photo to see it from other angles.",
    photoUnavailable: "This photo could not be loaded",
    placesLabel: "Pick a place",
    photosLabel: "photos",
    items: [
      {
        id: "entrance-lobby",
        icon: "door",
        title: "Entrance & Lobby",
        body: "You'll pass through here every morning. While you wait for your friends, you can sit on the lobby sofas, then walk to class together.",
        tags: ["Lobby & atrium", "Garden & walkway"],
        photos: [
          {
            src: "/images/landing/zona-lobi.jpg",
            caption: "Main lobby",
            alt: "Campus lobby with white pillars, a shiny granite floor, black sofas, and a glass wall facing the garden",
          },
          {
            src: "/images/landing/zona-lobi-granit.jpg",
            caption: "Main lobby",
            alt: "Lobby with a patterned black and grey granite floor, large white pillars, an information board, and a row of black sofas",
          },
          {
            src: "/images/landing/zona-lobi-pintu-kaca.jpg",
            caption: "Entrance",
            alt: "Glass-walled building entrance with potted plants on both sides of the door",
          },
          {
            src: "/images/landing/zona-lobi-selasar.jpg",
            caption: "Covered walkway",
            alt: "Covered walkway with slim pillars in front of the building, a patterned grey floor, metal benches, and a garden beside it",
          },
          {
            src: "/images/landing/zona-lobi-selasar-kaca.jpg",
            caption: "Covered walkway",
            alt: "Covered walkway along the glass wall of the building, leading to a garden with colourful BINUS letters",
          },
          {
            src: "/images/landing/zona-lobi-atrium.jpg",
            caption: "Atrium",
            alt: "Open atrium with a curtain of hanging plants, large slanted columns, and a shiny floor",
          },
          {
            src: "/images/landing/zona-lobi-taman-selasar.jpg",
            caption: "Front garden",
            alt: "Flower garden in front of a building with a curtain of climbing plants, seen from under the walkway roof",
          },
          {
            src: "/images/landing/zona-lobi-jalan-taman.jpg",
            caption: "Garden path",
            alt: "Concrete path through the garden towards the canopy and the drop-off area",
          },
          {
            src: "/images/landing/zona-lobi-batu-pijakan.jpg",
            caption: "Stepping stones",
            alt: "Stepping stones on the grass between colourful shrubs, leading to the campus building",
          },
          {
            src: "/images/landing/zona-outdoor.jpg",
            caption: "BINUS garden",
            alt: "Campus garden with a stone path, green shrubs, colourful BINUS letters, and a building covered in climbing plants",
          },
          {
            src: "/images/landing/zona-outdoor-teras.jpg",
            caption: "Open terrace",
            alt: "Open terrace overlooking the parking area, trees, and tall buildings in the distance",
          },
        ],
      },
      {
        id: "perpustakaan",
        icon: "book",
        title: "Library",
        body: "Need a quiet place to study on your own? There's a calm reading room. Doing group work? Use the learning space. If you want to borrow a book, just go to the circulation desk.",
        tags: ["Reading room", "Learning space"],
        photos: [
          {
            src: "/images/landing/zona-perpustakaan.jpg",
            caption: "Library",
            alt: "Library with tall wooden bookshelves and rows of orange study tables near a large window",
          },
          {
            src: "/images/landing/zona-perpus-learning-space.jpg",
            caption: "Learning space",
            alt: "Spacious learning space with round white tables, yellow chairs, orange sofas, and white stairs to the upper floor",
          },
          {
            src: "/images/landing/zona-perpus-ruang-kaca.jpg",
            caption: "Learning space",
            alt: "Learning space with yellow-framed glass rooms, round blue and orange stools, and white stairs",
          },
          {
            src: "/images/landing/zona-perpus-pintu.jpg",
            caption: "Library entrance",
            alt: "Library entrance with security gates, round blue stools, and a black circulation desk",
          },
          {
            src: "/images/landing/zona-perpus-sirkulasi.jpg",
            caption: "Circulation desk",
            alt: "Circulation desk with a black top and wooden panels, with bookshelves and computers behind it",
          },
          {
            src: "/images/landing/zona-perpus-ruang-baca.jpg",
            caption: "Reading room",
            alt: "Long reading room with tall glass windows and a row of wooden chairs facing outside",
          },
        ],
      },
      {
        id: "ruang-kelas",
        icon: "class",
        title: "Classrooms",
        body: "This is where you'll sit most often: regular classrooms for studying, discussion rooms for group work, and even the auditorium. Attendance is taken through an app, as long as your phone is connected to the campus WiFi.",
        tags: ["Auditorium", "WiFi attendance"],
        photos: [
          {
            src: "/images/landing/zona-kelas.jpg",
            caption: "Collaborative classroom",
            alt: "Classroom with white tables, colourful chairs, a projector, and a presentation screen",
          },
          {
            src: "/images/landing/zona-kelas-diskusi.jpg",
            caption: "Discussion room",
            alt: "Discussion room with a wooden floor, round yellow tables, black office chairs, and a ceiling with circles",
          },
          {
            src: "/images/landing/zona-kelas-kolaborasi.jpg",
            caption: "Collaboration room",
            alt: "Collaboration room with round white tables, mesh chairs, and TV screens on the wall",
          },
          {
            src: "/images/landing/zona-kelas-studio.jpg",
            caption: "Studio",
            alt: "Studio with long wooden tables on steel legs and a white tiled floor",
          },
          {
            src: "/images/landing/zona-kelas-loker.jpg",
            caption: "Classroom with lockers",
            alt: "Long classroom with lecture chairs with armrests, lockers along the wall, and a TV at the front",
          },
          {
            src: "/images/landing/zona-kelas-auditorium.jpg",
            caption: "Auditorium",
            alt: "Auditorium with rows of blue theatre seats, a stage, and a large screen",
          },
          {
            src: "/images/landing/zona-kelas-lab-mun.jpg",
            caption: "MUN room",
            alt: "Model United Nations room with a ring-shaped table, black chairs, a round black ceiling, and tiered seating",
          },
        ],
      },
      {
        id: "lab-ruang-khusus",
        icon: "lab",
        title: "Labs & Special Rooms",
        body: "A place for hands-on practice in your major. You can code in the computer lab or the Mac lab, and there are kitchen and chemistry labs for doing research.",
        tags: ["Practical labs", "Research"],
        photos: [
          {
            src: "/images/landing/zona-kelas-lab-mac.jpg",
            caption: "Mac lab",
            alt: "Computer lab with long white tables, rows of iMacs, and a yellow-framed whiteboard",
          },
          {
            src: "/images/landing/zona-kelas-lab-komputer.jpg",
            caption: "Computer lab",
            alt: "Computer lab with wooden desk cubicles with red panels and a monitor on each desk",
          },
          {
            src: "/images/landing/zona-kelas-lab-komputer-2.jpg",
            caption: "Computer lab",
            alt: "Computer lab with a blue accent wall, wooden desk cubicles with red panels, and a folding partition wall",
          },
          {
            src: "/images/landing/zona-kelas-carrel.jpg",
            caption: "Study carrels",
            alt: "Row of study carrels with grey wooden walls and black chairs",
          },
          {
            src: "/images/landing/zona-kelas-dapur.jpg",
            caption: "Kitchen lab",
            alt: "Kitchen lab with an island table, extractor hoods, a fridge, and refrigerated cabinets",
          },
        ],
      },
    ],
  },

  majors: {
    eyebrow: SECTION.majors,
    title: "Majors at BINUS @Alam Sutera",
    body: `${PROGRAM_COUNT} study programs at the Alam Sutera campus. Search for a major or a faculty, or pick a faculty below.`,
    searchLabel: "Search study programs",
    searchPlaceholder: "Search majors or faculties, e.g. Design",
    filterLabel: "Filter by faculty",
    all: "All",
    empty: "No study programs found for",
    emptyInFilter: "in",
    emptyHint: "Try another keyword, for example:",
    emptySuggestions,
    reset: "Show all majors",
    clear: "Clear search & filter",
    perSchool: ["program", "programs"],
    degree: "Bachelor's (S1)",
    newTab: "(opens in a new tab)",
    count: ["study program", "study programs"],
    schools,
    sourceLabel: "See the full list on the official BINUS website",
    sourceHref,
    fallbackHref,
    links,
  },

  howItWorks: {
    eyebrow: SECTION.howItWorks,
    title: "Get started in three steps",
    stepLabel: "Step",
    steps: [
      {
        icon: "click",
        title: "Click Enter Campus",
        body: `Open it in the browser on your phone or laptop, ${ENTRY_STEP} Wait until the campus has finished loading. On a phone, turn the screen sideways.`,
        hint: "Loading time depends on your connection",
      },
      {
        icon: "walk",
        title: "Explore the campus",
        body: `Walk anywhere you like, or open the Teleport menu to go straight to any of ${SPOT_COUNT} places.`,
        hint: "Early version, in Indonesian for now",
        keys: [
          { keys: ["W", "A", "S", "D"], label: "walk" },
          { keys: ["T"], label: "teleport" },
        ],
        touch: "Phone: joystick on the screen, Teleport button at the top",
      },
      {
        icon: "phone",
        title: "Try the attendance simulation",
        body: "Open the in-game phone and take attendance in the imitation BinusMaya app.",
        keys: [{ keys: ["P"], label: "open the phone" }],
        touch: "Phone: tap the HP (phone) button at the top of the screen",
        hint: "A simulation, not official attendance",
      },
    ],
  },

  finalCta: {
    eyebrow: "Ready?",
    title: "Go in now, starting from the front plaza.",
    body: "Try the early version of the 3D campus: once it has loaded, you are standing in the front plaza, facing the tower. Use the Teleport menu if you want to go straight to a certain place.",
    perks: [
      "Laptop: WASD + mouse",
      "Phone: joystick, screen sideways",
      `Teleport to ${SPOT_COUNT} places`,
    ],
  },

  theme: {
    toLight: "Switch to light mode",
    toDark: "Switch to dark mode",
  },

  footer: {
    tagline:
      "Get to know the BINUS @Alam Sutera campus before you start college. The 3D campus is still in development.",
    madeBy: "Made by a BINUS Computer Science student",
    linksTitle: "Explore",
    backToTop: "Back to top",
    menu: "Menu",
    closeMenu: "Close menu",
    menuNav: "Page sections",
    sidebarNav: "Side navigation",
    year: "2026",
    status: "in development, early version of the 3D campus",
    versionLabel: "Version",
  },

  unsupported:
    "This browser does not support WebGL2 yet, so the 3D campus cannot be opened. Try the latest version of Chrome, Edge, or Safari.",
  disclaimer:
    "An independent project by a BINUS Computer Science student, not officially affiliated with BINUS. The 3D model is still in development and is conceptual, not an official floor plan.",
};

export const FREE_EN: Translated<typeof FREE> = {
  value: "Free",
  label: ACCOUNTS_ENABLED ? "nothing to install" : "no account, nothing to install",
};

export const HERO_STATS_EN: Translated<typeof HERO_STATS> = [
  { value: HERO_STATS[0]!.value, label: "study programs" },
  { value: HERO_STATS[1]!.value, label: "real campus photos" },
  FREE_EN,
];

const ZONE_NAMES = {
  lobby: "Entrance & Lobby",
  koridor: "Corridor & Lift Lobby",
  perpustakaan: "Learning Space / Library",
  outdoor: "Outdoor Area",
  kelas: "Classrooms",
} as const;

export const ZONES_EN = ZONES.map(({ id }) => ({ id, name: ZONE_NAMES[id] }));
