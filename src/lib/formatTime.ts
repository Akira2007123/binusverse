import type { Lang } from "./locale";

const format = (locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
const time: Record<Lang, Intl.DateTimeFormat> = { id: format("id-ID"), en: format("en-GB") };

export const formatTime = (value: string | Date, lang: Lang = "id") =>
  `${time[lang].format(new Date(value))} WIB`;
