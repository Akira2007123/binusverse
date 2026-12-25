"use client";

import { Component, type ReactNode } from "react";
import { HomeLink } from "@/components/HomeLink";
import { EXPLORER } from "@/content/explorer";
import { TwoDOptions } from "./ExplorerFallback";

type Props = { children: ReactNode; onRetry: () => void };
type State = { failed: boolean; chunk: boolean };

/**
 * Menangkap kegagalan memuat kode 3D atau aset kampus (F-02, N-10) dan
 * menampilkan tombol "Coba lagi" yang memuat ulang scene tanpa refresh halaman.
 */
export class SceneErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false, chunk: false };

  static getDerivedStateFromError(error: unknown): State {
    // Kode 3D gagal diunduh: browser menyimpan kegagalan impor, jadi perlu muat ulang halaman.
    const chunk = error instanceof Error && error.name === "ChunkLoadError";
    return { failed: true, chunk };
  }

  override componentDidCatch(error: unknown) {
    console.error("Scene gagal dimuat", error);
  }

  retry = () => {
    if (this.state.chunk) {
      window.location.reload();
      return;
    }
    this.setState({ failed: false, chunk: false });
    this.props.onRetry();
  };

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="landing-bg absolute inset-0 z-40 flex flex-col items-center justify-center gap-5 px-6 text-center text-white">
        <p role="alert" className="max-w-sm text-base leading-7">
          {EXPLORER.loading.failed}
        </p>
        <button
          type="button"
          onClick={this.retry}
          className="rounded-full bg-white px-6 py-3 text-base font-semibold text-[#003a6b] transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300"
        >
          {EXPLORER.loading.retry}
        </button>
        <TwoDOptions />
        <HomeLink className="text-sm font-semibold text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300">
          {EXPLORER.loading.exit}
        </HomeLink>
        <p className="text-xs text-slate-300">{EXPLORER.independent}</p>
      </div>
    );
  }
}
