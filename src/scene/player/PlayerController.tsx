"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { CAMERA, MOVEMENT } from "@/config/experience";
import { useInputStore } from "@/stores/inputStore";
import { areaAt, zoneAt } from "@/scene/campus/layout";
import { useExplorerStore } from "@/stores/explorerStore";
import { usePhoneStore } from "@/stores/phoneStore";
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

/**
 * Gerakan dasar first-person (dimajukan dari Week 3 untuk ruang uji):
 * WASD/panah + mouse look (pointer lock) di desktop, joystick + geser layar
 * di HP dan tablet. Spasi atau tombol Lompat untuk melompat. Kamera dibuat
 * menghadap -Z saat mulai. Selama HP di dalam game terbuka, pemain diam.
 */
export function PlayerController() {
  const canvas = useThree((s) => s.gl.domElement);
  const yaw = useRef(0);
  const pitch = useRef(0);
  const pressed = useRef({ forward: false, back: false, left: false, right: false });
  /** Shift ditahan = lari. */
  const running = useRef(false);
  /** Kamera bebas dari ?cam= (tampilan atas seluruh gedung), tanpa gerak jalan. */
  const free = useRef(false);
  /** Lompat: tinggi kaki di atas lantai (m) dan kecepatan naik (m/s). */
  const jumpY = useRef(0);
  const velY = useRef(0);
  /** Sisa waktu tombol lompat yang ditekan sebelum mendarat (detik). */
  const jumpBuffer = useRef(0);
  /** Kamera turun sesaat setelah mendarat (m), meluruh ke 0. */
  const dip = useRef(0);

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
    if (x === undefined || z === undefined || Number.isNaN(x) || Number.isNaN(z)) return;
    const p = resolveCollision(x, z, x, z, MOVEMENT.bodyRadius);
    yaw.current = ((deg ?? 0) * Math.PI) / 180;
    queueMicrotask(() => {
      camera.position.set(p.x, CAMERA.eyeHeight, p.z);
      const zone = zoneAt(p.x, p.z);
      const store = useExplorerStore.getState();
      if (zone) store.setCurrentZone(zone);
      store.setCurrentArea(areaAt(p.x, p.z));
    });
  }, [camera]);

  // Keyboard
  useEffect(() => {
    const set = (e: KeyboardEvent, down: boolean) => {
      // HP terbuka: tombol dipakai aplikasi di HP, bukan untuk bergerak.
      if (usePhoneStore.getState().open) return;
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
    // Membuka HP melepas semua tombol yang sedang ditahan.
    const unsub = usePhoneStore.subscribe((s, prev) => {
      if (s.open && !prev.open) clear();
    });
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
      unsub();
    };
  }, []);

  // Mouse look dengan pointer lock: klik kanvas untuk mulai, Esc untuk lepas.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (usePhoneStore.getState().open) return;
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
    const delta = Math.min(rawDelta, 0.1);
    const input = useInputStore.getState();
    const phoneOpen = usePhoneStore.getState().open;

    const look = input.takeLook();
    if (phoneOpen) look.x = look.y = 0;
    const touch = document.pointerLockElement !== canvas;
    const sens = touch ? MOVEMENT.touchSensitivity : MOVEMENT.mouseSensitivity;
    yaw.current -= look.x * sens;
    pitch.current = Math.max(
      -MOVEMENT.maxPitch,
      Math.min(MOVEMENT.maxPitch, pitch.current - look.y * sens),
    );
    camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
    if (free.current) return;

    // Lompat: hanya dari lantai. Tekan sedikit sebelum mendarat tetap dihitung.
    const wantsJump = input.takeJump();
    if (wantsJump && !phoneOpen) jumpBuffer.current = MOVEMENT.jumpBuffer;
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
    const moveX = phoneOpen ? 0 : input.move.x;
    const moveY = phoneOpen ? 0 : input.move.y;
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
      const nx = camera.position.x + (-sin * forward + cos * strafe) * step;
      const nz = camera.position.z + (-cos * forward - sin * strafe) * step;
      const p = resolveCollision(camera.position.x, camera.position.z, nx, nz, MOVEMENT.bodyRadius);
      camera.position.set(p.x, eyeY, p.z);
      const zone = zoneAt(p.x, p.z);
      const store = useExplorerStore.getState();
      if (zone && zone !== store.currentZone) store.setCurrentZone(zone);
      const area = areaAt(p.x, p.z);
      if (area !== store.currentArea) store.setCurrentArea(area);
    } else if (camera.position.y !== eyeY) {
      camera.position.y = eyeY;
    }
  });

  return null;
}
