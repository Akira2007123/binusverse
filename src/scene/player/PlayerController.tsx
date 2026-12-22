"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { type Camera, PerspectiveCamera, Plane, Vector3 } from "three";
import { CAMERA, MOVEMENT, TOUR } from "@/config/experience";
import { useInputStore } from "@/stores/inputStore";
import { areaAt, SPAWN, TELEPORT_SPOTS, zoneAt } from "@/scene/campus/layout";
import { useExplorerStore } from "@/stores/explorerStore";
import { useGuideStore } from "@/stores/guideStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useAriyaStore } from "@/stores/ariyaStore";
import { useTeleportStore } from "@/stores/teleportStore";
import { useTourStore } from "@/stores/tourStore";
import { tourView } from "@/scene/guide/tourSpots";
import { resolveCollision } from "./collision";

const KEYS: Record<string, "forward" | "back" | "left" | "right"> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
};

/** HP, menu Teleport, atau panduan Ariya terbuka: pemain diam dan tombol dipakai UI itu. */
const uiOpen = () =>
  usePhoneStore.getState().open ||
  useTeleportStore.getState().menuOpen ||
  useGuideStore.getState().open;

/** Taruh pemain di lantai pada (x, z), keluar dari dinding/perabot, dan perbarui HUD. */
function placePlayer(camera: Camera, x: number, z: number) {
  const p = resolveCollision(x, z, x, z, MOVEMENT.bodyRadius);
  camera.position.set(p.x, CAMERA.eyeHeight, p.z);
  const zone = zoneAt(p.x, p.z);
  const store = useExplorerStore.getState();
  if (zone) store.setCurrentZone(zone);
  store.setCurrentArea(areaAt(p.x, p.z));
}

/**
 * Gerakan dasar first-person (dimajukan dari Week 3 untuk ruang uji):
 * WASD/panah + mouse look (pointer lock) di desktop, joystick + geser layar
 * di HP dan tablet. Spasi atau tombol Lompat untuk melompat. Kamera dibuat
 * menghadap -Z saat mulai. Selama HP di dalam game atau menu Teleport
 * terbuka, pemain diam. Memilih ruangan di menu Teleport memindahkan pemain.
 * Berhenti di titik tur memutar pandangan sekali ke Ariya dan gedungnya.
 */
export function PlayerController() {
  const canvas = useThree((s) => s.gl.domElement);
  const yaw = useRef(0);
  const pitch = useRef((SPAWN.tilt * Math.PI) / 180);
  const pressed = useRef({ forward: false, back: false, left: false, right: false });
  /** Shift ditahan = lari. */
  const running = useRef(false);
  /** Kamera bebas dari ?cam= (tampilan atas seluruh gedung), tanpa gerak jalan. */
  const free = useRef(false);
  /** Tampak atas lurus untuk gambar denah (?denah=...), kamera tidak diputar lagi. */
  const topView = useRef(false);
  /** Lompat: tinggi kaki di atas lantai (m) dan kecepatan naik (m/s). */
  const jumpY = useRef(0);
  const velY = useRef(0);
  /** Sisa waktu tombol lompat yang ditekan sebelum mendarat (detik). */
  const jumpBuffer = useRef(0);
  /** Kamera turun sesaat setelah mendarat (m), meluruh ke 0. */
  const dip = useRef(0);
  /** Baru sampai di titik tur dengan berjalan: pandangan akan diputar ke Ariya. */
  const turnToAriya = useRef(false);

  // Posisi awal opsional lewat URL (?pos=x,z,arahDerajat), untuk uji dan screenshot.
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    // ?cam=x,y,z,arahDerajat,dongakDerajat: kamera melayang untuk screenshot gedung.
    const cam = new URLSearchParams(window.location.search).get("cam");
    const c = (cam ?? "").split(",").map(Number);
    if (c.length === 5 && c.every((n) => !Number.isNaN(n))) {
      const [cx = 0, cy = 0, cz = 0, cyaw = 0, cpitch = 0] = c;
      free.current = true;
      yaw.current = (cyaw * Math.PI) / 180;
      pitch.current = (cpitch * Math.PI) / 180;
      queueMicrotask(() => camera.position.set(cx, cy, cz));
      return;
    }
    const raw = new URLSearchParams(window.location.search).get("pos");
    const [x, z, deg] = (raw ?? "").split(",").map(Number);
    if (x === undefined || z === undefined || Number.isNaN(x) || Number.isNaN(z)) {
      // Tetap di titik mulai; hanya nama area di HUD yang diisi sejak awal.
      queueMicrotask(() => placePlayer(camera, camera.position.x, camera.position.z));
      return;
    }
    yaw.current = ((deg ?? 0) * Math.PI) / 180;
    pitch.current = 0;
    queueMicrotask(() => placePlayer(camera, x, z));
  }, [camera]);

  const getThree = useThree((s) => s.get);
  useEffect(() => {
    // ?denah=x0,z0,x1,z1,potong: tampak atas lurus (utara di atas) yang membingkai
    // persegi itu, dengan semua yang lebih tinggi dari `potong` meter dibuang
    // supaya isi ruangan terlihat. Hanya untuk membuat gambar denah.
    const plan = (new URLSearchParams(window.location.search).get("denah") ?? "")
      .split(",")
      .map(Number);
    if (plan.length !== 5 || plan.some((n) => Number.isNaN(n))) return;
    const [x0 = 0, z0 = 0, x1 = 0, z1 = 0, cut = 2.4] = plan;
    const { camera: cam, gl: renderer, scene } = getThree();
    if (!(cam instanceof PerspectiveCamera)) return;
    free.current = true;
    topView.current = true;
    const fov = 12;
    cam.fov = fov;
    cam.far = 2000;
    // Tinggi kamera supaya persegi (plus tepi 6%) pas di layar.
    const half = Math.max((z1 - z0) / 2, (x1 - x0) / 2 / cam.aspect) * 1.06;
    const h = half / Math.tan(((fov / 2) * Math.PI) / 180);
    // Bidang dekat tepat di atas benda tertinggi yang digambar: presisi depth
    // tetap baik walau kamera ratusan meter di atas (AO tidak menghitamkan lantai).
    cam.near = Math.max(0.05, h - Math.min(cut, 80) - 5);
    cam.updateProjectionMatrix();
    cam.position.set((x0 + x1) / 2, h, (z0 + z1) / 2);
    cam.rotation.set(-Math.PI / 2, 0, 0, "YXZ");
    renderer.clippingPlanes = [new Plane(new Vector3(0, -1, 0), cut)];
    // Kamera denah area besar bisa ratusan meter di atas tanah: tanpa kabut.
    const fog = scene.fog;
    scene.fog = null;
    return () => {
      renderer.clippingPlanes = [];
      scene.fog = fog;
    };
  }, [getThree]);

  // Teleport: pindah ke titik ruangan yang dipilih di menu, menghadap ke dalam ruangan.
  useEffect(
    () =>
      useTeleportStore.subscribe((s, prev) => {
        if (!s.request || s.request === prev.request) return;
        const spot = TELEPORT_SPOTS[s.request.id];
        free.current = false;
        yaw.current = (spot.deg * Math.PI) / 180;
        pitch.current = (spot.tilt * Math.PI) / 180;
        jumpY.current = 0;
        velY.current = 0;
        jumpBuffer.current = 0;
        dip.current = 0;
        turnToAriya.current = false;
        placePlayer(camera, spot.x, spot.z);
      }),
    [camera],
  );

  // Sampai di titik tur lewat arah mana pun, Ariya dan gedungnya harus terlihat.
  useEffect(
    () =>
      useTourStore.subscribe((s, prev) => {
        if (s.phase !== prev.phase) {
          turnToAriya.current = prev.phase === "walk" && s.phase === "stop";
        }
      }),
    [],
  );

  // Keyboard
  useEffect(() => {
    const set = (e: KeyboardEvent, down: boolean) => {
      // HP atau menu Teleport terbuka: tombol dipakai UI itu, bukan untuk bergerak.
      if (uiOpen()) return;
      if (e.code === "Space") {
        // Jangan sampai Spasi menekan tombol HUD yang sedang fokus.
        e.preventDefault();
        if (down && !e.repeat) useInputStore.getState().queueJump();
        return;
      }
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        running.current = down;
        return;
      }
      const dir = KEYS[e.code];
      if (!dir) return;
      pressed.current[dir] = down;
      e.preventDefault();
    };
    const onDown = (e: KeyboardEvent) => set(e, true);
    const onUp = (e: KeyboardEvent) => set(e, false);
    const clear = () => {
      pressed.current = { forward: false, back: false, left: false, right: false };
      running.current = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", clear);
    // Membuka HP atau menu Teleport melepas semua tombol yang sedang ditahan.
    const unsubPhone = usePhoneStore.subscribe((s, prev) => {
      if (s.open && !prev.open) clear();
    });
    const unsubMenu = useTeleportStore.subscribe((s, prev) => {
      if (s.menuOpen && !prev.menuOpen) clear();
    });
    const unsubGuide = useGuideStore.subscribe((s, prev) => {
      if (s.open && !prev.open) clear();
    });
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
      unsubPhone();
      unsubMenu();
      unsubGuide();
    };
  }, []);

  // Mouse look dengan pointer lock: klik kanvas untuk mulai, Esc untuk lepas.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (uiOpen()) return;
      if (e.button === 0 && document.pointerLockElement !== canvas) {
        canvas.requestPointerLock()?.catch?.(() => {});
      }
    };
    const onMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return;
      useInputStore.getState().addLook(e.movementX, e.movementY);
    };
    canvas.addEventListener("click", onClick);
    document.addEventListener("mousemove", onMove);
    return () => {
      canvas.removeEventListener("click", onClick);
      document.removeEventListener("mousemove", onMove);
    };
  }, [canvas]);

  useFrame(({ camera }, rawDelta) => {
    if (topView.current) return;
    const delta = Math.min(rawDelta, 0.1);
    const input = useInputStore.getState();
    const paused = uiOpen();

    const look = input.takeLook();
    if (paused) look.x = look.y = 0;
    const touch = document.pointerLockElement !== canvas;
    const sens = touch ? MOVEMENT.touchSensitivity : MOVEMENT.mouseSensitivity;
    yaw.current -= look.x * sens;
    pitch.current = Math.max(
      -MOVEMENT.maxPitch,
      Math.min(MOVEMENT.maxPitch, pitch.current - look.y * sens),
    );
    camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
    if (free.current) return;
    const looked = look.x !== 0 || look.y !== 0;

    // Lompat: hanya dari lantai. Tekan sedikit sebelum mendarat tetap dihitung.
    const wantsJump = input.takeJump();
    if (wantsJump && !paused) jumpBuffer.current = MOVEMENT.jumpBuffer;
    else jumpBuffer.current = Math.max(0, jumpBuffer.current - delta);
    const grounded = jumpY.current <= 0 && velY.current <= 0;
    if (grounded && jumpBuffer.current > 0) {
      velY.current = Math.sqrt(2 * MOVEMENT.gravity * MOVEMENT.jumpHeight);
      jumpBuffer.current = 0;
    }
    if (!grounded || velY.current > 0) {
      // Rumus gerak jatuh yang tepat, jadi tinggi lompatan sama di FPS berapa pun.
      jumpY.current += velY.current * delta - 0.5 * MOVEMENT.gravity * delta * delta;
      velY.current -= MOVEMENT.gravity * delta;
      if (jumpY.current <= 0) {
        jumpY.current = 0;
        velY.current = 0;
        dip.current = MOVEMENT.landingDip;
      }
    }
    dip.current *= Math.exp(-delta * 12);
    if (dip.current < 0.001) dip.current = 0;
    const eyeY = CAMERA.eyeHeight + jumpY.current - dip.current;

    const k = pressed.current;
    const moveX = paused ? 0 : input.move.x;
    const moveY = paused ? 0 : input.move.y;
    let forward = (k.forward ? 1 : 0) - (k.back ? 1 : 0) + moveY;
    let strafe = (k.right ? 1 : 0) - (k.left ? 1 : 0) + moveX;
    const len = Math.hypot(forward, strafe);
    if (len > 1) {
      forward /= len;
      strafe /= len;
    }
    if (len > 0.001) {
      const run = running.current || input.run;
      const step = (run ? MOVEMENT.runSpeed : MOVEMENT.walkSpeed) * delta;
      const sin = Math.sin(yaw.current);
      const cos = Math.cos(yaw.current);
      // Langkah dipecah (lihat MOVEMENT.collisionStep): langkah lari di FPS rendah
      // bisa hampir 0,5 m dan melompati tengah tiang atau perabot tipis.
      const parts = Math.max(1, Math.ceil(step / MOVEMENT.collisionStep));
      const dx = ((-sin * forward + cos * strafe) * step) / parts;
      const dz = ((-cos * forward - sin * strafe) * step) / parts;
      let p = { x: camera.position.x, z: camera.position.z };
      for (let i = 0; i < parts; i++) {
        p = resolveCollision(p.x, p.z, p.x + dx, p.z + dz, MOVEMENT.bodyRadius);
      }
      camera.position.set(p.x, eyeY, p.z);
      const zone = zoneAt(p.x, p.z);
      const store = useExplorerStore.getState();
      if (zone && zone !== store.currentZone) store.setCurrentZone(zone);
      const area = areaAt(p.x, p.z);
      if (area !== store.currentArea) store.setCurrentArea(area);
    } else if (camera.position.y !== eyeY) {
      camera.position.y = eyeY;
    }

    if (turnToAriya.current && len <= 0.001 && !paused) {
      const view = tourView(useTourStore.getState().index, camera.position);
      const dy = view.yaw - yaw.current;
      const left = Math.atan2(Math.sin(dy), Math.cos(dy));
      const up = view.pitch - pitch.current;
      // Pengunjung menggeser pandangan sendiri atau sudah pergi: jangan dilawan.
      if (looked || !useAriyaStore.getState().near || Math.hypot(left, up) < 0.01) {
        turnToAriya.current = false;
      } else {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const part = calm ? 1 : 1 - Math.exp(-delta * TOUR.turnRate);
        yaw.current += left * part;
        pitch.current += up * part;
        camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
      }
    }
  });

  return null;
}
