import { GUIDE, type GuideAnswer, type GuideCategory } from "@/content/guide";
import { HERO_STATS_EN, LANDING_EN, ZONES_EN } from "@/content/landing.en";
import { TELEPORT } from "@/content/teleport";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";
import { BACKEND_ENABLED } from "@/lib/visitorApi";
import type { TeleportSpotId } from "@/scene/campus/layout";

/**
 * Menu Ariya di landing berbahasa Inggris (/en): terjemahan GUIDE (guide.ts), dengan urutan dan
 * ID yang sama, jadi pilihan dan sumber jawaban AI tetap menunjuk ke jawaban yang sama. Yang
 * disimpan ke database dan dibaca AI tetap GUIDE.
 *
 * Nama tombol dan tempat di kampus 3D ditulis seperti yang tampil di sana (bahasa Indonesia),
 * dengan artinya, supaya pengunjung menemukannya.
 */
const { tour, simulation, studentLife, majors, howItWorks } = LANDING_EN;
const programCount = majors.schools.flatMap((school) => school.majors).length;
const free = HERO_STATS_EN[2]!;

/** Nama Inggris dan keterangan tempat di menu Teleport. */
const SPOTS: Record<TeleportSpotId, readonly [name: string, desc: string]> = {
  plazaDepan: ["front plaza", "the starting point, facing the 21-storey tower"],
  terasLobi: ["tower lobby terrace", "a covered terrace at the foot of the tower"],
  dropoff: ["drop-off canopy", "the canopy in front of the building south of the garden"],
  taman: ["BINUS garden", "the BINUS letters and the stepped terraces"],
  admission: ["ADMISSION building", "the building north of the garden, 6 floors"],
  sampingKanan: ["side building", "two floors with an open roof"],
  belakangMenara: ["behind the tower", "the tower seen from the north"],
};

const accountStorage = ACCOUNTS_ENABLED
  ? " After you log in, the browser also remembers that you are logged in, for at most 7 days."
  : "";
const accountData = ACCOUNTS_ENABLED
  ? "The main page can be opened without an account; the 3D campus needs one. When you sign up, BINUSVERSE stores your name, Gmail address, phone number, and school. You can see them under My account. Messages you write to the person who runs the site, through Live Agent here or the Support menu on the phone in the 3D campus, are stored too. Questions you type to Ariya are sent to an AI service without your name or email, and are stored for 90 days without recording who asked. The details, including how to ask for your account to be deleted, are in the privacy notice shown at sign-up (in Indonesian)."
  : "BINUSVERSE does not ask for your name, email, phone number, or a login.";

const storedData: GuideAnswer = {
  paragraphs: BACKEND_ENABLED
    ? [
        accountData,
        "When you pick a question in Ariya or try the attendance simulation, the server records the choice and its time with a random session code. That code is kept in one cookie for 24 hours. The class name, your IP address, and your device type are not stored in the database, and the records are deleted from 30 days after the session ends.",
        `Your browser also stores your choice of language, light or dark theme, and graphics quality for the 3D campus, so you do not have to set them again on your next visit.${accountStorage}`,
      ]
    : [
        `${accountData} There are no visitor tracking tools.`,
        `Your browser ${ACCOUNTS_ENABLED ? "" : "only "}stores your choice of language, light or dark theme, and graphics quality for the 3D campus, so you do not have to set them again on your next visit.${accountStorage} Attendance in the simulation is gone when you close the page.`,
      ],
  source: "Written for Ariya from how the site works",
  draft: true,
};

/** Menu fasilitas: ID-nya dibuat dari judul Indonesia di guide.ts. */
const facilities = GUIDE.find(({ id }) => id === "fasilitas")!.options;

export const GUIDE_EN: readonly GuideCategory[] = [
  {
    id: "tentang",
    title: "About BINUSVERSE",
    description: "What this is, who made it, and what data is stored",
    options: [
      {
        id: "apa",
        title: "What is BINUSVERSE?",
        answer: { paragraphs: [LANDING_EN.subtitle], source: "Main page, Home section" },
      },
      {
        id: "resmi",
        title: "Is this an official BINUS website?",
        answer: { paragraphs: [LANDING_EN.disclaimer], source: "Main page, footer" },
      },
      {
        id: "akun",
        title: "Do I need an account, or have to pay?",
        answer: {
          paragraphs: [`${free.value}, ${free.label}.`, howItWorks.steps[0].body],
          source: "Main page, Home and How It Works",
        },
      },
      { id: "data", title: "What data is stored?", answer: storedData },
    ],
  },
  {
    id: "kampus",
    title: "BINUS @Alam Sutera",
    description: "Get to know the real campus, and its address",
    options: [
      {
        id: "apa",
        title: "What is BINUS @Alam Sutera?",
        answer: {
          paragraphs: [
            "BINUS @Alam Sutera is a BINUS University campus in Alam Sutera, Tangerang. It started operating in September 2014, for students from Tangerang and the surrounding area.",
            `The building complex covers 18,410 m² and can hold at least 5,600 students. There are ${programCount} bachelor's (S1) study programs you can choose from here.`,
            "Its facilities include a lobby and atrium, a library, classrooms, discussion rooms, an auditorium, and computer labs.",
          ],
          link: {
            label: "Open the official BINUS @Alam Sutera website",
            href: "https://binus.ac.id/alsut/",
          },
          source:
            "BINUS Curriculum Center (updated 29 July 2026), plus Student Life and Explore Majors on the main page",
        },
      },
      {
        id: "alamat",
        title: "What is the campus address?",
        answer: {
          paragraphs: [
            "The Alam Sutera campus is at Jl. Jalur Sutera Barat Kav. 21, Alam Sutera, Serpong, Tangerang.",
            "There is also the Mall Alam Sutera campus, in Mall @ Alam Sutera on the East Side, Jl. Jalur Sutera Barat Kav. 16.",
          ],
          link: {
            label: "See the official address on BINUS Support",
            href: "https://support.binus.ac.id/919-1911607/",
          },
          source: "BINUS Support, Bina Nusantara University campuses (updated 27 November 2026)",
        },
      },
    ],
  },
  {
    id: "kampus-3d",
    title: "3D campus",
    description: "Development status, zones, places, and how to move",
    options: [
      {
        id: "status",
        title: "Is the 3D campus finished?",
        answer: {
          paragraphs: [LANDING_EN.heroStatus, tour.devNote],
          source: "Main page, Home and Virtual Campus Tour",
        },
      },
      {
        id: "zona",
        title: "Which zones are there?",
        answer: {
          paragraphs: [`${tour.title}:`],
          list: ZONES_EN.map((z) => `${z.name}. ${tour.stops[z.id].body}`),
          link: { label: "See photos of each zone", href: "/en#tur" },
          source: "Main page, Virtual Campus Tour",
        },
      },
      {
        id: "ruangan",
        title: "Which places can I visit?",
        answer: {
          paragraphs: [
            "Pick a place in the Teleport menu, and you move there right away to see it up close. The names in the menu are in Indonesian:",
          ],
          list: TELEPORT.groups.flatMap(({ spots }) =>
            spots.map(({ id, name }) => `${name} (${SPOTS[id][0]}): ${SPOTS[id][1]}`),
          ),
          source: "3D campus, Teleport menu",
        },
      },
      {
        id: "laptop",
        title: "How to move on a laptop",
        answer: {
          paragraphs: [
            "Click the screen, then move the mouse to look around. Press Esc to release the mouse.",
          ],
          list: [
            "W A S D: Walk (or the arrow keys)",
            "Shift: Run (hold while walking)",
            "Space: Jump",
            "P: Open or close the phone",
            "T: Teleport to another place",
            "Mouse: Look around (click the screen first)",
            "Esc: Release the mouse",
          ],
          source: "3D campus, Kontrol (controls) panel",
        },
      },
      {
        id: "hp",
        title: "How to move on a phone",
        answer: {
          paragraphs: [
            "The 3D campus is easiest to explore with the phone held sideways. Turn your phone, and the campus appears right away.",
          ],
          list: [
            "Slide the joystick at the bottom left to walk.",
            "Slide your finger on the right half of the screen to look around.",
            "Tap the Lompat (jump) button to jump, and the HP (phone) button to open the campus app.",
            "Tap the Teleport button at the top to move straight to another place.",
          ],
          source: "3D campus, tips while loading",
        },
      },
    ],
  },
  {
    id: "absensi",
    title: "Attendance simulation",
    description: "How to try it, and its limits",
    options: [
      {
        id: "apa",
        title: "What is the attendance simulation?",
        answer: {
          paragraphs: [`${simulation.title}.`, simulation.body],
          source: "Main page, Learning Simulation",
        },
      },
      {
        id: "langkah",
        title: "How do I try it?",
        answer: {
          paragraphs: [],
          list: simulation.steps.map((s) => `${s.title}. ${s.body}`),
          link: { label: "See what it looks like", href: "/en#simulasi" },
          source: "Main page, Learning Simulation",
        },
      },
      {
        id: "resmi",
        title: "Is the attendance official?",
        answer: {
          paragraphs: [`${simulation.limits.title}.`],
          list: simulation.limits.items,
          source: "Main page, Learning Simulation",
        },
      },
    ],
  },
  {
    id: "fasilitas",
    title: "Campus facilities",
    description: "Places that will be part of your everyday life in Alam Sutera",
    options: studentLife.items.map((item, i) => ({
      id: facilities[i]!.id,
      title: item.title,
      answer: {
        paragraphs: [item.body],
        link: {
          label: `See ${item.photos.length} real photos in Student Life`,
          href: "/en#student-life",
        },
        source: "Main page, Student Life",
      },
    })),
  },
  {
    id: "jurusan",
    title: "Majors",
    description: "Bachelor's (S1) study programs at the Alam Sutera campus",
    options: [
      {
        id: "jumlah",
        title: "How many study programs are there?",
        answer: {
          paragraphs: [majors.body],
          link: { label: "Search majors on the main page", href: "/en#jurusan" },
          source: "Main page, Explore Majors",
        },
      },
      {
        id: "fakultas",
        title: "Faculties and their study programs",
        answer: {
          paragraphs: [],
          list: majors.schools.map((s) => `${s.name}: ${s.majors.join(", ")}`),
          link: { label: majors.sourceLabel, href: majors.sourceHref },
          source: "Main page, Explore Majors",
        },
      },
    ],
  },
];
