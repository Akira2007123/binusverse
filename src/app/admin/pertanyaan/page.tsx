import { Suspense } from "react";
import { hint } from "@/components/account/styles";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { QuestionList } from "@/components/admin/QuestionList";
import { ADMIN } from "@/content/admin";
import { GUIDE } from "@/content/guide";
import { guideOptionId } from "@/lib/guideOptionId";
import { requireAdmin } from "@/server/requireAdmin";

/** Judul jawaban yang dipakai Ariya, dari ID yang tercatat. */
const TITLES = Object.fromEntries(
  GUIDE.flatMap(({ id, options }) =>
    options.map((option) => [guideOptionId(id, option.id), option.title]),
  ),
);

/** Pertanyaan ke Ariya. Bingkainya langsung tampil, isinya setelah sesinya terbukti berlaku. */
export default function AdminQuestionsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl">
      <Suspense fallback={<p className={hint}>{ADMIN.home.checking}</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const admin = await requireAdmin();
  return (
    <>
      <AdminHeader admin={admin} page="questions" />
      <QuestionList titles={TITLES} />
    </>
  );
}
