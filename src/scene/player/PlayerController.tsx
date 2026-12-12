"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { CAMERA, MOVEMENT } from "@/config/experience";
import { useInputStore } from "@/stores/inputStore";
import { areaAt, zoneAt } from "@/scene/campus/layout";
import { useExplorerStore } from "@/stores/explorerStore";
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
 * di HP dan tablet. Kamera dibuat menghadap -Z saat mulai.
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
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
    };
  }, []);

  // Mouse look dengan pointer lock: klik kanvas untuk mulai, Esc untuk lepas.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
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

    const look = input.takeLook();
    const touch = document.pointerLockElement !== canvas;
    const sens = touch ? MOVEMENT.touchSensitivity : MOVEMENT.mouseSensitivity;
    yaw.current -= look.x * sens;
    pitch.current = Math.max(
      -MOVEMENT.maxPitch,
      Math.min(MOVEMENT.maxPitch, pitch.current - look.y * sens),
    );
    camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
    if (free.current) return;

    const k = pressed.current;
    let forward = (k.forward ? 1 : 0) - (k.back ? 1 : 0) + input.move.y;
    let strafe = (k.right ? 1 : 0) - (k.left ? 1 : 0) + input.move.x;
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
      camera.position.set(p.x, CAMERA.eyeHeight, p.z);
      const zone = zoneAt(p.x, p.z);
      const store = useExplorerStore.getState();
      if (zone && zone !== store.currentZone) store.setCurrentZone(zone);
      const area = areaAt(p.x, p.z);
      if (area !== store.currentArea) store.setCurrentArea(area);
    }
  });

  return null;
}
