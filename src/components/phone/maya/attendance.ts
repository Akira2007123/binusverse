import { PLACES, type Place } from "@/content/phone";
import { recordCheckIn } from "@/lib/visitorApi";
import { useExplorerStore } from "@/stores/explorerStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useTeleportStore } from "@/stores/teleportStore";
import type { ClassMeeting } from "./data";

/**
 * Pemain tersambung ke "WiFi kampus" untuk kelas itu? Kalau ruangannya ada di
 * kampus 3D, hanya bila berdiri di dalamnya. Ruangan yang belum ada di model
 * (lihat PLACES) dianggap tersambung di mana saja.
 */
export function isAt(place: Place): boolean {
  const { area } = PLACES[place];
  return !area || useExplorerStore.getState().currentArea === area;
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
  const start = m.start.getTime();
  if (ok && !already) {
    store.markAttended(m.key);
    recordCheckIn(start > Date.now() ? "early" : "present");
  }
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
