const time = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export const formatTime = (value: string | Date) => `${time.format(new Date(value))} WIB`;
