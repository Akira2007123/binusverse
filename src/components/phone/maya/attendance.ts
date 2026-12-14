import { PLACES, type Place } from "@/content/phone";
import { useExplorerStore } from "@/stores/explorerStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useTeleportStore } from "@/stores/teleportStore";
import type { ClassMeeting } from "./data";

/**
 * Pemain berada di tempat kuliah itu di kampus 3D? Inilah "WiFi kampus" di
 * simulasi absen: hanya tersambung bila berdiri di dalam ruangannya.
 */
export function isAt(place: Place): boolean {
  if (place === "online") return true;
  const { currentZone, currentArea } = useExplorerStore.getState();
  if (place === "r0512") return currentZone === "kelas" && currentArea === null;
  if (place === "r0510") return currentArea === "Ruang International Relations";
  return currentZone === "perpustakaan";
}

/**
 * Tombol Take Attendance / Wifi Attendance: absen bila di ruangan, lalu
 * tampilkan hasilnya. Kelas yang belum mulai tetap bisa dicoba (supaya
 * simulasi bisa dimainkan kapan saja), tetapi hasilnya ditandai `early` agar
 * tidak tampak seperti absen sungguhan untuk kelas yang belum berlangsung.
 */
export function tryAttendance(m: ClassMeeting) {
  const store = usePhoneStore.getState();
  const already = store.attended[m.key];
  const ok = Boolean(already) || isAt(m.item.place);
  if (ok && !already) store.markAttended(m.key);
  const start = m.start.getTime();
  store.openSheet({
    kind: "attendance",
    ok,
    place: m.item.place,
    course: m.course.name,
    at: already ?? Date.now(),
    early: start > Date.now() ? start : undefined,
  });
}

/** Tutup HP lalu pindahkan pemain ke ruangan tempat kuliah. */
export function teleportTo(place: Place) {
  const spot = PLACES[place].spot;
  if (!spot) return;
  const phone = usePhoneStore.getState();
  phone.openSheet(null);
  phone.setOpen(false);
  useTeleportStore.getState().teleport(spot);
}
