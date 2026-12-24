// Dates for people. toUTCString() looks the same on every computer: "Thu, 24 Dec 2026 18:57:00 GMT".
export const day = (date: string) => new Date(date).toUTCString().slice(5, 16);
export const dayAndTime = (date: string) => new Date(date).toUTCString().slice(5, 22);
